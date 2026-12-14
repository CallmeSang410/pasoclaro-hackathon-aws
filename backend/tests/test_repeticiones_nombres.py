"""Repeated phrases, frequency rewrite after a comma and English drug names.

Run: cd backend && python3 -m unittest discover -s tests
"""

import unittest

import _env  # noqa: F401
from app import (
    armar_respuesta,
    medicamentos_en_ingles,
    normalizar_analisis,
    normalizar_frecuencias,
    quitar_repeticiones,
)


class Repeticiones(unittest.TestCase):
    def test_frecuencia_con_coma_no_se_duplica(self):
        self.assertEqual(
            normalizar_frecuencias("Tómala 2 veces al día, cada 12 horas."),
            "Tómala 2 veces al día (cada 12 horas).",
        )
        self.assertEqual(
            normalizar_frecuencias("Tómala 2 veces por día, es decir cada 12 horas."),
            "Tómala 2 veces al día (cada 12 horas).",
        )
        self.assertEqual(
            normalizar_frecuencias("Take it twice a day, every 12 hours.", "en"),
            "Take it 2 times a day (every 12 hours).",
        )

    def test_frase_repetida(self):
        self.assertEqual(
            quitar_repeticiones("Toma Metformina 2 veces al día, 2 veces al día (cada 12 horas)."),
            "Toma Metformina 2 veces al día (cada 12 horas).",
        )
        self.assertEqual(quitar_repeticiones("Take it with food with food."), "Take it with food.")

    def test_oracion_repetida(self):
        self.assertEqual(
            quitar_repeticiones("Tómala con comida. Tómala con comida. Guarda la receta."),
            "Tómala con comida. Guarda la receta.",
        )

    def test_no_toca_texto_normal(self):
        for texto in (
            "Toma 1 tableta de Losartán 50 mg 1 vez al día (cada 24 horas) por la mañana.",
            "Paga C$ 850.00 a más tardar el 20/12/2026.",
            "Toma 1 tableta en la mañana y 1 tableta en la noche.",
        ):
            self.assertEqual(normalizar_frecuencias(texto), texto)

    def test_respuesta_de_pregunta_sin_repetir(self):
        data = {"en_documento": True, "respuesta": "Tómala 2 veces al día, 2 veces al día, con alimentos."}
        resp, _ = armar_respuesta(data, "¿Cada cuánto tomo la pastilla?", "tramite", "es")
        self.assertEqual(resp.count("2 veces al día"), 1)


class NombresEnIngles(unittest.TestCase):
    def test_nombres(self):
        self.assertEqual(medicamentos_en_ingles("Take Metformina 850 mg and losartán 50 mg."),
                         "Take Metformin 850 mg and losartan 50 mg.")
        self.assertEqual(medicamentos_en_ingles("Take Ácido acetilsalicílico 100 mg."),
                         "Take Aspirin (acetylsalicylic acid) 100 mg.")
        self.assertEqual(medicamentos_en_ingles("Take Metformin."), "Take Metformin.")  # already English

    def test_respuesta_en_ingles(self):
        data = {"en_documento": True, "respuesta": "Take Metformina 2 times a day with meals."}
        resp, _ = armar_respuesta(data, "How often?", "salud", "en")
        self.assertIn("Metformin 2 times a day", resp)
        self.assertNotIn("Metformina", resp)

    def test_analisis_en_ingles_y_espanol(self):
        data = {"categoria": "salud", "tipo_documento": "Prescription", "resumen": "Metformina prescription.",
                "pasos": ["Take 1 tablet of Metformina 850 mg every 12 hours."]}
        out = normalizar_analisis(dict(data), "en")
        self.assertEqual(out["pasos"][0], "Take 1 tablet of Metformin 850 mg 2 times a day (every 12 hours).")
        self.assertEqual(out["resumen"], "Metformin prescription.")
        # Spanish output keeps the Spanish name.
        data_es = dict(data, pasos=["Toma 1 tableta de Metformina 850 mg cada 12 horas."])
        self.assertIn("Metformina", normalizar_analisis(data_es, "es")["pasos"][0])


if __name__ == "__main__":
    unittest.main()
