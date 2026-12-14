"""Tests for POST /traducir and bilingual POST /audio. Run: cd backend && python3 -m unittest discover -s tests"""

import io
import json
import unittest
from unittest.mock import MagicMock, patch

import _env  # noqa: F401
import app


def _post(route, body):
    return app.handler({"routeKey": route, "body": json.dumps(body)}, None)


class _DummyAudioStream(io.BytesIO):
    pass


class TestTraducirValidaciones(unittest.TestCase):
    def test_missing_or_invalid_idioma(self):
        r = _post("POST /traducir", {"texto": "Hola"})
        self.assertEqual(r["statusCode"], 400)
        self.assertIn("idioma_destino", json.loads(r["body"])["error"])

        r = _post("POST /traducir", {"idioma_destino": "fr", "texto": "Hola"})
        self.assertEqual(r["statusCode"], 400)
        self.assertIn("'idioma' debe ser 'es' o 'en'", json.loads(r["body"])["error"])

    def test_missing_doc_pair_or_payload(self):
        r = _post("POST /traducir", {"idioma_destino": "en", "session_id": "s1"})
        self.assertEqual(r["statusCode"], 400)

        r = _post("POST /traducir", {"idioma_destino": "en"})
        self.assertEqual(r["statusCode"], 400)

    def test_document_not_found(self):
        fake_table = MagicMock()
        fake_table.get_item.return_value = {}
        with patch.object(app, "table", fake_table):
            r = _post("POST /traducir", {"session_id": "s1", "doc_id": "missing", "idioma_destino": "en"})
        self.assertEqual(r["statusCode"], 404)


class TestTraducirDocumento(unittest.TestCase):
    def _doc(self, idioma="es", traducciones=None):
        d = {
            "session_id": "s1",
            "doc_id": "d1",
            "s3_key": "documentos/s1/d1.png",
            "categoria": "salud",
            "tipo_documento": "Receta médica",
            "resumen": "Receta con Losartán 50 mg.",
            "pasos": ["Toma Losartán 50 mg cada 24 horas.", "⚠️ No se lee bien: la firma."],
            "aviso": "Esta información no sustituye la consulta con un profesional de salud.",
            "idioma": idioma,
        }
        if traducciones is not None:
            d["traducciones"] = traducciones
        return d

    def test_same_language_reuses_without_calling_bedrock(self):
        fake_table = MagicMock()
        fake_table.get_item.return_value = {"Item": self._doc(idioma="es")}
        fake_bedrock = MagicMock()
        with patch.object(app, "table", fake_table), patch.object(app, "bedrock", fake_bedrock):
            r = _post("POST /traducir", {"session_id": "s1", "doc_id": "d1", "idioma_destino": "es"})
        self.assertEqual(r["statusCode"], 200)
        body = json.loads(r["body"])
        self.assertTrue(body["reutilizado"])
        self.assertEqual(body["idioma"], "es")
        self.assertEqual(len(body["pasos"]), 2)
        fake_bedrock.converse.assert_not_called()

    def test_cache_hit_in_dynamodb_skips_bedrock(self):
        cached_en = {
            "tipo_documento": "Medical prescription",
            "resumen": "Prescription for Losartán 50 mg.",
            "pasos": ["Take Losartán 50 mg once a day (every 24 hours).", "⚠️ Hard to read: the signature."],
            "aviso": "This information does not replace a consultation with a health professional.",
        }
        fake_table = MagicMock()
        fake_table.get_item.return_value = {"Item": self._doc(idioma="es", traducciones={"en": cached_en})}
        fake_bedrock = MagicMock()
        with patch.object(app, "table", fake_table), patch.object(app, "bedrock", fake_bedrock):
            r = _post("POST /traducir", {"session_id": "s1", "doc_id": "d1", "idioma_destino": "en"})
        self.assertEqual(r["statusCode"], 200)
        body = json.loads(r["body"])
        self.assertTrue(body["reutilizado"])
        self.assertEqual(body["resumen"], cached_en["resumen"])
        fake_bedrock.converse.assert_not_called()

    def test_cache_miss_calls_bedrock_and_saves_to_dynamodb(self):
        fake_table = MagicMock()
        fake_table.get_item.return_value = {"Item": self._doc(idioma="es")}
        nova_json = {
            "tipo_documento": "Medical prescription",
            "resumen": "Prescription with Losartán 50 mg.",
            "explicacion_sencilla": "This prescription helps control blood pressure using Losartán 50 mg.",
            "pasos": ["Take Losartán 50 mg every 24 hours.", "No se lee bien: the signature."],
            "aviso": "This information does not replace a consultation with a health professional.",
        }
        fake_bedrock = MagicMock()
        fake_bedrock.converse.return_value = {
            "output": {"message": {"content": [{"text": json.dumps(nova_json)}]}}
        }
        with patch.object(app, "table", fake_table), patch.object(app, "bedrock", fake_bedrock):
            r = _post("POST /traducir", {"session_id": "s1", "doc_id": "d1", "idioma_destino": "en"})
        self.assertEqual(r["statusCode"], 200)
        body = json.loads(r["body"])
        self.assertFalse(body["reutilizado"])
        self.assertEqual(body["idioma"], "en")
        # English output uses the English drug name even if Nova kept the Spanish one.
        self.assertEqual(body["explicacion_sencilla"], "This prescription helps control blood pressure using Losartan 50 mg.")
        self.assertEqual(body["pasos"][0], "Take Losartan 50 mg once a day (every 24 hours).")
        self.assertEqual(body["pasos"][1], "⚠️ Hard to read: the signature.")
        fake_bedrock.converse.assert_called_once()
        fake_table.update_item.assert_called_once()
        saved_map = fake_table.update_item.call_args.kwargs["ExpressionAttributeValues"][":tr"]
        self.assertIn("en", saved_map)

    def test_direct_payload_and_free_text(self):
        nova_json = {
            "tipo_documento": "Bill",
            "resumen": "Electricity bill for C$ 850.00.",
            "pasos": ["Pay C$ 850.00 by 15/12/2026."],
            "aviso": "Confirm amounts with the institution.",
        }
        fake_bedrock = MagicMock()
        fake_bedrock.converse.return_value = {
            "output": {"message": {"content": [{"text": json.dumps(nova_json)}]}}
        }
        with patch.object(app, "bedrock", fake_bedrock):
            r = _post(
                "POST /traducir",
                {
                    "idioma_destino": "en",
                    "tipo_documento": "Recibo",
                    "resumen": "Recibo de luz por C$ 850.00.",
                    "pasos": ["Paga C$ 850.00 antes del 15/12/2026."],
                    "aviso": "Confirma los montos.",
                },
            )
            self.assertEqual(r["statusCode"], 200)
            b = json.loads(r["body"])
            self.assertFalse(b["reutilizado"])
            self.assertEqual(b["pasos"], ["Pay C$ 850.00 by 15/12/2026."])

            r2 = _post("POST /traducir", {"idioma_destino": "en", "texto": "Hola"})
            self.assertEqual(r2["statusCode"], 200)
            self.assertEqual(json.loads(r2["body"])["texto"], "Electricity bill for C$ 850.00.")


class TestAudioBilingue(unittest.TestCase):
    def test_audio_uses_cached_translation_and_voice(self):
        doc = {
            "session_id": "s1",
            "doc_id": "d1",
            "idioma": "es",
            "categoria": "salud",
            "resumen": "Receta.",
            "pasos": ["Toma agua."],
            "aviso": "Consulta a tu médico.",
            "traducciones": {
                "en": {
                    "tipo_documento": "Prescription",
                    "resumen": "Prescription.",
                    "explicacion_sencilla": "This medicine helps relieve discomfort.",
                    "pasos": ["Drink water."],
                    "aviso": "Consult your doctor.",
                }
            },
        }
        fake_table = MagicMock()
        fake_table.get_item.return_value = {"Item": doc}
        fake_s3 = MagicMock()
        fake_s3.list_objects_v2.return_value = {"Contents": []}
        fake_s3.generate_presigned_url.return_value = "https://example.com/audio_en.mp3"
        fake_polly = MagicMock()
        fake_polly.synthesize_speech.return_value = {"AudioStream": _DummyAudioStream(b"ID3")}

        with (
            patch.object(app, "table", fake_table),
            patch.object(app, "s3", fake_s3),
            patch.object(app, "polly", fake_polly),
        ):
            r = _post("POST /audio", {"session_id": "s1", "doc_id": "d1", "idioma": "en"})
        self.assertEqual(r["statusCode"], 200)
        self.assertFalse(json.loads(r["body"])["reutilizado"])
        self.assertEqual(fake_polly.synthesize_speech.call_args.kwargs["VoiceId"], "Joanna")
        self.assertIn(
            "This medicine helps relieve discomfort. Step 1: Drink water.",
            fake_polly.synthesize_speech.call_args.kwargs["Text"],
        )
        self.assertEqual(fake_s3.put_object.call_args.kwargs["Key"], "audio/s1/d1_en.mp3")

    def test_audio_without_translation_returns_400(self):
        doc = {"session_id": "s1", "doc_id": "d1", "idioma": "es", "resumen": "R", "pasos": ["P"]}
        fake_table = MagicMock()
        fake_table.get_item.return_value = {"Item": doc}
        with patch.object(app, "table", fake_table):
            r = _post("POST /audio", {"session_id": "s1", "doc_id": "d1", "idioma": "en"})
        self.assertEqual(r["statusCode"], 400)
        self.assertIn("POST /traducir", json.loads(r["body"])["error"])


if __name__ == "__main__":
    unittest.main()
