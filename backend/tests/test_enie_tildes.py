"""ñ and accents must survive end to end and never be flagged as illegible.

Run: cd backend && python3 -m unittest discover -s tests
"""

import json
import unittest

import _env  # noqa: F401
from app import _response, dato_dudoso, normalizar_analisis, reparar_letras_es

PREFIJO = "⚠️ No se lee bien:"


def receta(texto_original, interpretacion, paso):
    return {
        "categoria": "salud",
        "tipo_documento": "Receta médica",
        "datos_clave": [
            {"tipo": "medicamento", "texto_original": "Losartán 50 mg", "interpretacion": "Losartán", "seguro": True},
            {"tipo": "dosis", "texto_original": texto_original, "interpretacion": interpretacion, "seguro": True},
        ],
        "resumen": "Receta para la presión arterial y el azúcar en la sangre.",
        "pasos": [paso, "Toma 1 tableta de Metformina 850 mg 2 veces al día (cada 12 horas) después del almuerzo."],
    }


class EnieYTildes(unittest.TestCase):
    def test_texto_correcto_con_enie_y_tildes_no_es_dudoso(self):
        data = receta(
            "1 tableta cada 24 h por la mañana",
            "1 tableta cada 24 horas en la mañana",
            "Toma 1 tableta de Losartán 50 mg 1 vez al día (cada 24 horas) por la mañana.",
        )
        out = normalizar_analisis(data)
        self.assertFalse(out["requiere_verificacion"])
        self.assertFalse(any(PREFIJO in p or "⚠️" in p for p in out["pasos"]))
        self.assertNotIn("no se lee bien", out["resumen"].lower())
        self.assertIn("mañana", out["pasos"][0])
        self.assertIn("después", out["pasos"][1])
        self.assertEqual(out["tipo_documento"], "Receta médica")

    def test_interrogacion_en_lugar_de_enie_es_falsa_alarma(self):
        # Real case: Nova wrote "ma?ana" in the quote although the steps say "mañana".
        data = receta(
            "1 tableta cada 24 h por la ma?ana",
            "1 tableta cada 24 horas en la mañana",
            "Toma 1 tableta de Losartán 50 mg 1 vez al día (cada 24 horas) por la mañana.",
        )
        out = normalizar_analisis(data)
        self.assertFalse(out["requiere_verificacion"])
        self.assertFalse(any("⚠️" in p for p in out["pasos"]))
        self.assertFalse(any("ma?ana" in p for p in out["pasos"]))
        self.assertNotIn("no se lee bien", out["resumen"].lower())

    def test_reparacion_con_palabras_comunes_y_mayusculas(self):
        data = {"resumen": "Hipertensión arterial sist?mica", "pasos": ["Toma 1 tableta cada d?a", "POR LA MA?ANA"]}
        out = reparar_letras_es(data)
        self.assertEqual(out["pasos"], ["Toma 1 tableta cada día", "POR LA MAÑANA"])
        # "sist?mica" is not a known word: left as is (not guessed).
        self.assertEqual(out["resumen"], "Hipertensión arterial sist?mica")

    def test_interrogacion_en_letra_ascii_sigue_siendo_dudosa(self):
        # "Lo?artan": the hidden letter is an "s", not a ñ/accent, so it is really illegible.
        dato = {"tipo": "medicamento", "texto_original": "Lo?artan", "interpretacion": "Losartán", "seguro": True}
        reparado = reparar_letras_es({"datos_clave": [dato], "pasos": ["Toma Losartán"]})["datos_clave"][0]
        self.assertTrue(dato_dudoso(reparado))

    def test_preguntas_no_se_alteran(self):
        data = {"pasos": ["¿Tienes dudas? Pregunta en la farmacia.", "¿Cuándo es tu cita?"]}
        self.assertEqual(reparar_letras_es(data), data)

    def test_respuesta_http_en_utf8_sin_escapes(self):
        body = _response(200, {"paso": "Toma la pastilla por la mañana, después del almuerzo"})["body"]
        self.assertIn("mañana", body)
        self.assertIn("después", body)
        self.assertEqual(json.loads(body.encode("utf-8").decode("utf-8"))["paso"].count("ñ"), 1)


if __name__ == "__main__":
    unittest.main()
