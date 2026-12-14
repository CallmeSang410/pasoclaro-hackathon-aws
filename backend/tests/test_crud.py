"""Tests for PUT /documentos/{id} and DELETE /documentos/{id}. Run: cd backend && python3 -m unittest discover -s tests"""

import json
import unittest
from decimal import Decimal
from unittest.mock import MagicMock, patch

import _env  # noqa: F401
import app


def _event(route, doc_id="d1", query=None, body=None):
    ev = {"routeKey": route, "pathParameters": {"id": doc_id}}
    if query is not None:
        ev["queryStringParameters"] = query
    if body is not None:
        ev["body"] = json.dumps(body)
    return ev


class TestActualizarDocumento(unittest.TestCase):
    def _doc(self):
        return {
            "session_id": "s1",
            "doc_id": "d1",
            "s3_key": "documentos/s1/d1.jpg",
            "categoria": "salud",
            "tipo_documento": "Receta médica",
            "resumen": "Tomar amoxicilina.",
            "pasos": [
                "Toma una cápsula cada 8 horas.",
                "⚠️ No se lee bien: confirmar duración.",
                "Guarda la receta.",
            ],
            "pasos_completados": [Decimal(0), Decimal(2)],
            "requiere_verificacion": True,
            "idioma": "es",
            "traducciones": {"en": {"tipo_documento": "Prescription"}},
        }

    def test_put_updates_fields_prunes_progress_and_clears_stale_audio(self):
        existing = self._doc()
        updated_doc = {
            **existing,
            "tipo_documento": "Receta de la presión",
            "nota_personal": "Comprar en farmacia del centro",
            "pasos": [
                "Toma una cápsula cada 8 horas.",
                "Confirmado: tomar por 7 días.",
            ],
            "pasos_completados": [Decimal(0)],
            "requiere_verificacion": False,
            "traducciones": {},
        }
        fake_table = MagicMock()
        fake_table.get_item.return_value = {"Item": existing}
        fake_table.update_item.return_value = {"Attributes": updated_doc}
        fake_s3 = MagicMock()

        with patch.object(app, "table", fake_table), patch.object(app, "s3", fake_s3):
            res = app.handler(
                _event(
                    "PUT /documentos/{id}",
                    body={
                        "session_id": "s1",
                        "tipo_documento": "  Receta de la presión ",
                        "nota_personal": " Comprar en farmacia del centro ",
                        "pasos": [
                            "Toma una cápsula cada 8 horas.",
                            "Confirmado: tomar por 7 días.",
                        ],
                    },
                ),
                None,
            )

        self.assertEqual(res["statusCode"], 200)
        body = json.loads(res["body"])
        self.assertEqual(body["tipo_documento"], "Receta de la presión")
        self.assertEqual(body["nota_personal"], "Comprar en farmacia del centro")
        self.assertEqual(body["pasos_completados"], [0])
        self.assertFalse(body["requiere_verificacion"])

        update_kwargs = fake_table.update_item.call_args.kwargs
        self.assertEqual(update_kwargs["ExpressionAttributeValues"][":pc"], [0])
        self.assertFalse(update_kwargs["ExpressionAttributeValues"][":rv"])
        self.assertEqual(update_kwargs["ExpressionAttributeValues"][":tr"], {})
        deleted_keys = [c.kwargs["Key"] for c in fake_s3.delete_object.call_args_list]
        self.assertIn("audio/s1/d1.mp3", deleted_keys)
        self.assertIn("audio/s1/d1_en.mp3", deleted_keys)

    def test_put_validations_and_not_found(self):
        r1 = app.handler(_event("PUT /documentos/{id}", body={"tipo_documento": "Nuevo"}), None)
        self.assertEqual(r1["statusCode"], 400)

        r2 = app.handler(_event("PUT /documentos/{id}", body={"session_id": "s1"}), None)
        self.assertEqual(r2["statusCode"], 400)

        r3 = app.handler(
            _event("PUT /documentos/{id}", query={"session_id": "s1"}, body={"tipo_documento": "   "}), None
        )
        self.assertEqual(r3["statusCode"], 400)

        r4 = app.handler(
            _event("PUT /documentos/{id}", body={"session_id": "s1", "pasos": ["ok", "  "]}), None
        )
        self.assertEqual(r4["statusCode"], 400)

        fake_table = MagicMock()
        fake_table.get_item.return_value = {}
        with patch.object(app, "table", fake_table):
            r5 = app.handler(
                _event("PUT /documentos/{id}", query={"session_id": "otra"}, body={"nota_personal": "Hola"}), None
            )
        self.assertEqual(r5["statusCode"], 404)


class TestEliminarDocumento(unittest.TestCase):
    def test_delete_via_query_removes_dynamo_and_s3(self):
        fake_table = MagicMock()
        fake_table.get_item.return_value = {
            "Item": {"session_id": "s1", "doc_id": "d1", "s3_key": "documentos/s1/d1.jpeg"}
        }
        fake_s3 = MagicMock()

        with patch.object(app, "table", fake_table), patch.object(app, "s3", fake_s3):
            res = app.handler(_event("DELETE /documentos/{id}", query={"session_id": "s1"}), None)

        self.assertEqual(res["statusCode"], 200)
        self.assertEqual(json.loads(res["body"]), {"eliminado": True, "doc_id": "d1"})
        fake_table.delete_item.assert_called_once()
        deleted_keys = [c.kwargs["Key"] for c in fake_s3.delete_object.call_args_list]
        self.assertEqual(
            deleted_keys,
            [
                "documentos/s1/d1.jpeg",
                "audio/s1/d1.mp3",
                "audio/s1/d1_es.mp3",
                "audio/s1/d1_en.mp3",
            ],
        )

    def test_delete_succeeds_even_if_s3_cleanup_raises(self):
        fake_table = MagicMock()
        fake_table.get_item.return_value = {
            "Item": {"session_id": "s1", "doc_id": "d1", "s3_key": "documentos/s1/d1.png"}
        }
        fake_s3 = MagicMock()
        fake_s3.delete_object.side_effect = RuntimeError("S3 unavailable")

        with patch.object(app, "table", fake_table), patch.object(app, "s3", fake_s3):
            res = app.handler(_event("DELETE /documentos/{id}", body={"session_id": "s1"}), None)

        self.assertEqual(res["statusCode"], 200)
        self.assertEqual(json.loads(res["body"]), {"eliminado": True, "doc_id": "d1"})

    def test_delete_missing_session_or_not_found(self):
        r1 = app.handler(_event("DELETE /documentos/{id}"), None)
        self.assertEqual(r1["statusCode"], 400)

        fake_table = MagicMock()
        fake_table.get_item.return_value = {}
        with patch.object(app, "table", fake_table):
            r2 = app.handler(_event("DELETE /documentos/{id}", query={"session_id": "s1"}), None)
        self.assertEqual(r2["statusCode"], 404)


if __name__ == "__main__":
    unittest.main()
