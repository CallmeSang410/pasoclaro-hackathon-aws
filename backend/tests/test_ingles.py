"""English output ("idioma": "en"). Run: cd backend && python3 -m unittest discover -s tests"""

import json
import unittest

import _env  # noqa: F401
from app import (
    BadRequest,
    _texto_documento,
    handler,
    idioma_param,
    normalizar_analisis,
    normalizar_frecuencias,
)

HEALTH = "This information does not replace a consultation with a health professional."
WARNING = "Warning signs, seek medical care right away if:"
HARD = "⚠️ Hard to read:"


def en(data):
    return normalizar_analisis(data, "en")


class TestFrequencies(unittest.TestCase):
    def test_times_a_day(self):
        self.assertEqual(normalizar_frecuencias("Take Metformin 850 mg every 12 hours.", "en"),
                         "Take Metformin 850 mg 2 times a day (every 12 hours).")
        self.assertEqual(normalizar_frecuencias("Take it once every 8 hours with food.", "en"),
                         "Take it 3 times a day (every 8 hours) with food.")
        # Wrong arithmetic from the model is overwritten.
        self.assertEqual(normalizar_frecuencias("1 time a day (every 12 hours)", "en"), "2 times a day (every 12 hours)")

    def test_other_intervals(self):
        self.assertEqual(normalizar_frecuencias("every 24 hours", "en"), "once a day (every 24 hours)")
        self.assertEqual(normalizar_frecuencias("every 6 hrs", "en"), "4 times a day (every 6 hours)")
        self.assertEqual(normalizar_frecuencias("every 48 hours", "en"), "once every 2 days (every 48 hours)")
        self.assertEqual(normalizar_frecuencias("every 5 hours", "en"), "every 5 hours")

    def test_dose_is_not_swallowed(self):
        self.assertEqual(normalizar_frecuencias("Take 1 every 8 hours.", "en"), "Take 1 3 times a day (every 8 hours).")

    def test_already_correct_is_not_duplicated(self):
        s = "Take Amoxicillin 3 times a day (every 8 hours)."
        self.assertEqual(normalizar_frecuencias(s, "en"), s)

    def test_spanish_is_unchanged(self):
        self.assertEqual(normalizar_frecuencias("Tomar 1 cada 8 horas.", "es"), "Tomar 1 3 veces al día (cada 8 horas).")


class TestFixedTexts(unittest.TestCase):
    def test_default_aviso_per_category(self):
        self.assertEqual(en({"categoria": "salud"})["aviso"], HEALTH)
        self.assertEqual(en({"categoria": "tramite"})["aviso"],
                         "Confirm the requirements, amounts and dates directly with the corresponding institution.")
        self.assertEqual(en({"categoria": "formulario"})["aviso"],
                         "Review everything before submitting or handing in the form.")
        self.assertEqual(en({})["aviso"],
                         "If you have questions about this document, ask the person or institution that issued it.")
        self.assertEqual(en({})["idioma"], "en")

    def test_alarm_signs(self):
        r = en({"categoria": "salud", "senales_alarma": ["Go to the ER if chest pain", "BP above 180/110"]})
        self.assertEqual(r["aviso"], f"{HEALTH} {WARNING} chest pain; BP above 180/110.")

    def test_alarm_fallback_from_steps(self):
        r = en({"categoria": "salud", "pasos": ["Drink water.", "Go to the emergency room if you have chest pain."]})
        self.assertEqual(r["aviso"], f"{HEALTH} {WARNING} you have chest pain.")

    def test_hard_to_read_prefix(self):
        r = en({"categoria": "salud", "pasos": ["hard to read - the drug name", "No se lee bien: the dose"]})
        self.assertEqual(r["pasos"], [f"{HARD} the drug name", f"{HARD} the dose"])
        self.assertTrue(r["requiere_verificacion"])
        self.assertTrue(r["resumen"].startswith("Attention: part of this document is hard to read."))

    def test_guessed_values(self):
        r = en({"categoria": "salud", "pasos": ["Take Amoxicillin 875 mg every 12 hours.", "Rest."],
                "datos_clave": [{"tipo": "medicamento", "texto_original": "Amxclvnto", "interpretacion": "Amoxicillin"}]})
        self.assertEqual(r["pasos"][0], f'{HARD} Take Amoxicillin 875 mg 2 times a day (every 12 hours). '
                                        '(the document says "Amxclvnto"; check it with the pharmacist)')
        r = en({"categoria": "tramite", "pasos": ["Pay"],
                "datos_clave": [{"tipo": "monto", "texto_original": "C$ 8?0", "interpretacion": "C$ 850"}]})
        self.assertEqual(r["pasos"][0], f'{HARD} "C$ 8?0". Check it with the corresponding institution.')

    def test_payment_step(self):
        r = en({"categoria": "tramite",
                "pago": {"monto": "C$ 850.00", "fecha_limite": "15/12/2026", "fecha_corte": "22/12/2026"},
                "pasos": ["Pay C$ 850 before December 15, 2026.", "Keep this bill."]})
        self.assertEqual(r["pasos"], [
            "Pay C$ 850.00 by 15/12/2026 (payment due date). "
            "If you don't pay, your service may be cut off starting 22/12/2026 (cut-off date).",
            "Keep this bill.",
        ])

    def test_form_steps(self):
        campos = [
            {"nombre": "Número de cédula", "que_escribir": "write your ID number", "donde_encontrarlo": "you know it"},
            {"nombre": "Contraseña", "que_escribir": "choose a password", "donde_encontrarlo": "you choose it"},
            {"nombre": "Social security number", "que_escribir": "write your number"},
        ]
        r = en({"categoria": "formulario", "campos": campos})
        self.assertEqual(r["pasos"], [
            "Field 'Número de cédula': write your ID number, it's on your ID document (cédula, DNI, INE, etc.).",
            "Field 'Contraseña': choose a password, you choose it. Write this yourself, don't share it with anyone.",
            "Field 'Social security number': write your number, "
            "it's on your social security card (INSS, IMSS, IESS, etc.).",
        ])

    def test_grouped_form_step(self):
        campos = [{"nombre": n, "que_escribir": f"write your {n.lower()}", "donde_encontrarlo": "you know it"}
                  for n in ("Name", "Surname", "Address", "Phone")]
        campos += [{"nombre": f"Data {i}", "que_escribir": "write it"} for i in range(8)]
        pasos = en({"categoria": "formulario", "campos": campos})["pasos"]
        self.assertEqual(pasos[0], "Fields 'Name', 'Surname', 'Address' and 'Phone': "
                                   "write your name, your surname, your address and your phone; you know it.")

    def test_audio_text(self):
        doc = en({"categoria": "salud", "resumen": "A prescription.", "pasos": ["Drink water."],
                  "senales_alarma": ["chest pain"]})
        self.assertEqual(_texto_documento(doc),
                         f"A prescription. Step 1: Drink water. Remember: {HEALTH} {WARNING} chest pain.")


class TestIdiomaValidation(unittest.TestCase):
    def test_values(self):
        self.assertEqual(idioma_param(None), "es")
        self.assertEqual(idioma_param("es"), "es")
        self.assertEqual(idioma_param("en"), "en")
        for malo in ("fr", "EN", "", "english", 1, ["en"]):
            with self.subTest(valor=malo), self.assertRaises(BadRequest):
                idioma_param(malo)

    def _post(self, route, body):
        return handler({"routeKey": route, "body": json.dumps(body)}, None)

    def test_bad_idioma_returns_400_before_any_aws_call(self):
        # No AWS call is made: validation runs before the image is decoded, uploaded or sent to Nova.
        r = self._post("POST /documentos", {"idioma": "fr", "imagen_base64": "no-importa"})
        self.assertEqual(r["statusCode"], 400)
        self.assertEqual(json.loads(r["body"]), {"error": "'idioma' debe ser 'es' o 'en' (recibido: \"fr\")"})
        r = self._post("POST /audio", {"texto": "hola", "idioma": "pt"})
        self.assertEqual(r["statusCode"], 400)
        self.assertIn("'idioma' debe ser 'es' o 'en'", json.loads(r["body"])["error"])


if __name__ == "__main__":
    unittest.main()
