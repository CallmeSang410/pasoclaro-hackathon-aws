"""POST /documentos/{id}/preguntar ("Pregúntale a ClarIA"). Mocks DynamoDB and Bedrock: never calls AWS.

Run: cd backend && python3 -m unittest discover -s tests
"""

import json
import unittest
from unittest.mock import MagicMock, patch

import _env  # noqa: F401
import app
from app import BadRequest, armar_respuesta, es_pregunta_de_salud, limitar_oraciones, validar_pregunta

RECORDATORIO_ES = "Ante cualquier duda, consulta a tu médico o farmacéutico."
RECORDATORIO_EN = "If you have any doubts, ask your doctor or pharmacist."
ROUTE = "POST /documentos/{id}/preguntar"

RECETA = {
    "session_id": "s1",
    "doc_id": "d1",
    "categoria": "salud",
    "tipo_documento": "Receta médica",
    "resumen": "Receta para la diabetes.",
    "explicacion_sencilla": "Esta receta es para controlar el azúcar.",
    "pasos": ["Toma 1 tableta de Metformina 850 mg 2 veces al día (cada 12 horas) con alimentos."],
    "aviso": "Esta información no sustituye la consulta con un profesional de salud.",
    "idioma": "es",
    "traducciones": {"en": {"pasos": ["Take 1 tablet of Metformina 850 mg 2 times a day (every 12 hours) with food."]}},
}
RECIBO = {
    "session_id": "s1",
    "doc_id": "d2",
    "categoria": "tramite",
    "tipo_documento": "Recibo de luz",
    "resumen": "Recibo de luz de diciembre.",
    "pasos": ["Paga C$ 850.00 a más tardar el 20/12/2026 (fecha límite de pago)."],
    "aviso": "Confirma los requisitos, montos y fechas directamente en la institución correspondiente.",
    "idioma": "es",
}


def _event(body, doc_id="d1"):
    return {"routeKey": ROUTE, "pathParameters": {"id": doc_id}, "body": json.dumps(body)}


def _nova(texto):
    return {"output": {"message": {"content": [{"text": texto}]}}}


class ReglasDeRespuesta(unittest.TestCase):
    def test_salud_termina_con_recordatorio_y_max_3_oraciones(self):
        data = {
            "en_documento": True,
            "respuesta": "No. Tómala con alimentos, como dice tu receta. Hazlo 2 veces al día. Otra oración más.",
        }
        resp, en_doc = armar_respuesta(data, "¿Puedo tomar la metformina sin comida?", "salud", "es")
        self.assertTrue(en_doc)
        self.assertTrue(resp.endswith(RECORDATORIO_ES))
        self.assertEqual(resp, f"No. Tómala con alimentos, como dice tu receta. {RECORDATORIO_ES}")

    def test_no_aparece_usa_texto_fijo_y_no_inventa(self):
        # Even if the model says "not in the document" but still writes a guess, the guess is never shown.
        data = {"en_documento": False, "respuesta": "Puedes tomar ibuprofeno sin problema."}
        resp, en_doc = armar_respuesta(data, "¿Puedo tomar ibuprofeno?", "salud", "es")
        self.assertFalse(en_doc)
        self.assertNotIn("ibuprofeno", resp)
        self.assertEqual(resp, app.TEXTOS["es"]["pregunta_no_aparece"]["salud"])
        self.assertIn("médico o farmacéutico", resp)

    def test_no_aparece_en_tramite_recomienda_la_institucion(self):
        resp, en_doc = armar_respuesta({"en_documento": False}, "¿Puedo pagar en el banco?", "tramite", "es")
        self.assertFalse(en_doc)
        self.assertIn("institución", resp)
        self.assertNotIn(RECORDATORIO_ES, resp)

    def test_tramite_sin_recordatorio_de_salud(self):
        data = {"en_documento": True, "respuesta": "Debes pagar C$ 850.00 a más tardar el 20/12/2026."}
        resp, _ = armar_respuesta(data, "¿Cuánto tengo que pagar?", "tramite", "es")
        self.assertEqual(resp, "Debes pagar C$ 850.00 a más tardar el 20/12/2026.")

    def test_pregunta_de_salud_sobre_documento_no_medico_lleva_recordatorio(self):
        data = {"en_documento": True, "respuesta": "El formulario pide el nombre de tu médico."}
        resp, _ = armar_respuesta(data, "¿Qué pongo en el campo del médico?", "formulario", "es")
        self.assertTrue(resp.endswith(RECORDATORIO_ES))

    def test_ingles(self):
        data = {"en_documento": True, "respuesta": "Take it with food, every 12 hours."}
        resp, _ = armar_respuesta(data, "Can I take metformin without food?", "salud", "en")
        self.assertTrue(resp.endswith(RECORDATORIO_EN))
        resp, en_doc = armar_respuesta({"en_documento": False}, "Can I drink alcohol?", "salud", "en")
        self.assertFalse(en_doc)
        self.assertEqual(resp, app.TEXTOS["en"]["pregunta_no_aparece"]["salud"])

    def test_respuesta_vacia_o_en_documento_como_texto(self):
        self.assertFalse(armar_respuesta({"en_documento": True, "respuesta": ""}, "x", "otro", "es")[1])
        self.assertTrue(armar_respuesta({"en_documento": "true", "respuesta": "Sí."}, "x", "otro", "es")[1])
        self.assertFalse(armar_respuesta({}, "x", "otro", "es")[1])

    def test_frecuencia_normalizada(self):
        data = {"en_documento": True, "respuesta": "Tómala cada 12 horas."}
        resp, _ = armar_respuesta(data, "¿Cada cuánto?", "salud", "es")
        self.assertIn("2 veces al día (cada 12 horas)", resp)

    def test_limitar_oraciones_no_corta_montos_ni_unidades(self):
        self.assertEqual(limitar_oraciones("Paga C$ 850.00 hoy. Luego guarda el recibo. Fin. Extra.", 2),
                         "Paga C$ 850.00 hoy. Luego guarda el recibo.")
        self.assertEqual(limitar_oraciones("Toma 500 mg. después de comer", 1), "Toma 500 mg. después de comer.")
        self.assertEqual(limitar_oraciones("¿Sí? ¡Claro! Bien.", 2), "¿Sí? ¡Claro!")

    def test_detector_de_salud(self):
        self.assertTrue(es_pregunta_de_salud("¿Cuánto pago?", "salud"))
        self.assertTrue(es_pregunta_de_salud("¿Me causa alergia?", "tramite"))
        self.assertTrue(es_pregunta_de_salud("Is this pill safe?", "otro"))
        self.assertFalse(es_pregunta_de_salud("¿Cuánto tengo que pagar?", "tramite"))
        self.assertFalse(es_pregunta_de_salud("How long does it take to pay?", "tramite"))


class ValidacionPregunta(unittest.TestCase):
    def test_valida(self):
        self.assertEqual(validar_pregunta("  ¿Puedo   tomarla\n de noche? "), "¿Puedo tomarla de noche?")
        for malo in (None, "", "   ", 5, ["x"]):
            with self.assertRaises(BadRequest):
                validar_pregunta(malo)
        with self.assertRaises(BadRequest):
            validar_pregunta("a" * 301)


class RutaPreguntar(unittest.TestCase):
    def setUp(self):
        self.table = MagicMock()
        self.bedrock = MagicMock()
        patcher_t = patch.object(app, "table", self.table)
        patcher_b = patch.object(app, "bedrock", self.bedrock)
        patcher_t.start()
        patcher_b.start()
        self.addCleanup(patcher_t.stop)
        self.addCleanup(patcher_b.stop)

    def _body(self, resp):
        return resp["statusCode"], json.loads(resp["body"])

    def test_responde_con_el_documento(self):
        self.table.get_item.return_value = {"Item": dict(RECETA)}
        self.bedrock.converse.return_value = _nova(
            '```json\n{"en_documento": true, "respuesta": "No. Tómala con alimentos."}\n```'
        )
        status, body = self._body(app.handler(_event({"session_id": "s1", "pregunta": "¿Sin comida?"}), None))
        self.assertEqual(status, 200)
        self.assertEqual(body["respuesta"], f"No. Tómala con alimentos. {RECORDATORIO_ES}")
        self.assertTrue(body["en_documento"])
        self.assertEqual(body["idioma"], "es")
        self.table.get_item.assert_called_once_with(Key={"session_id": "s1", "doc_id": "d1"})
        kwargs = self.bedrock.converse.call_args.kwargs
        self.assertEqual(kwargs["modelId"], app.MODEL_ID)
        enviado = kwargs["messages"][0]["content"][0]["text"]
        self.assertIn("Metformina 850 mg", enviado)
        self.assertIn("¿Sin comida?", enviado)

    def test_idioma_de_la_interfaz_usa_traduccion_guardada(self):
        self.table.get_item.return_value = {"Item": dict(RECETA)}
        self.bedrock.converse.return_value = _nova('{"en_documento": true, "respuesta": "Take it with food."}')
        status, body = self._body(
            app.handler(_event({"session_id": "s1", "pregunta": "Without food?", "idioma": "en"}), None)
        )
        self.assertEqual(status, 200)
        self.assertEqual(body["idioma"], "en")
        self.assertTrue(body["respuesta"].endswith(RECORDATORIO_EN))
        enviado = self.bedrock.converse.call_args.kwargs["messages"][0]["content"][0]["text"]
        self.assertIn("Idioma de la respuesta: 'en'", enviado)
        self.assertIn("with food", enviado)  # cached English steps, not the Spanish ones

    def test_json_invalido_del_modelo_responde_no_aparece(self):
        self.table.get_item.return_value = {"Item": dict(RECIBO)}
        self.bedrock.converse.return_value = _nova("Lo siento, no puedo ayudar con eso.")
        status, body = self._body(
            app.handler(_event({"session_id": "s1", "pregunta": "¿Puedo pagar con tarjeta?"}, "d2"), None)
        )
        self.assertEqual(status, 200)
        self.assertFalse(body["en_documento"])
        self.assertEqual(body["respuesta"], app.TEXTOS["es"]["pregunta_no_aparece"]["tramite"])

    def test_documento_no_existe(self):
        self.table.get_item.return_value = {}
        status, body = self._body(app.handler(_event({"session_id": "s1", "pregunta": "¿Hola?"}), None))
        self.assertEqual(status, 404)
        self.bedrock.converse.assert_not_called()

    def test_errores_400_antes_de_llamar_a_aws(self):
        for body in (
            {"pregunta": "¿Hola?"},
            {"session_id": "s1"},
            {"session_id": "s1", "pregunta": "   "},
            {"session_id": "s1", "pregunta": "¿Hola?", "idioma": "fr"},
            {"session_id": "x" * 129, "pregunta": "¿Hola?"},
            {"session_id": "s1", "pregunta": "a" * 301},
        ):
            status, resp = self._body(app.handler(_event(body), None))
            self.assertEqual(status, 400, body)
            self.assertIn("error", resp)
        self.table.get_item.assert_not_called()
        self.bedrock.converse.assert_not_called()

    def test_session_id_por_query(self):
        self.table.get_item.return_value = {"Item": dict(RECIBO)}
        self.bedrock.converse.return_value = _nova('{"en_documento": true, "respuesta": "Paga C$ 850.00."}')
        ev = _event({"pregunta": "¿Cuánto pago?"}, "d2")
        ev["queryStringParameters"] = {"session_id": "s1"}
        status, body = self._body(app.handler(ev, None))
        self.assertEqual(status, 200)
        self.assertEqual(body["respuesta"], "Paga C$ 850.00.")


if __name__ == "__main__":
    unittest.main()
