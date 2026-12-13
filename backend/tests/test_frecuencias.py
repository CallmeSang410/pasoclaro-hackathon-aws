"""Run: cd backend && python3 -m unittest discover -s tests"""

import os
import sys
import unittest

os.environ.setdefault("BUCKET_NAME", "test")
os.environ.setdefault("TABLE_NAME", "test")
os.environ.setdefault("AWS_DEFAULT_REGION", "us-east-2")
# Unit tests never call AWS; fake creds stop boto3 from resolving the real credential chain.
os.environ["AWS_ACCESS_KEY_ID"] = "testing"
os.environ["AWS_SECRET_ACCESS_KEY"] = "testing"
sys.path.insert(0, os.path.join(os.path.dirname(__file__), "..", "src"))

from app import normalizar_frecuencias as nf  # noqa: E402


class TestFrecuencias(unittest.TestCase):
    def test_casos_reales_de_nova(self):
        self.assertEqual(
            nf("Tomar Metformina 850 mg una vez cada 12 horas con alimentos."),
            "Tomar Metformina 850 mg 2 veces al día (cada 12 horas) con alimentos.",
        )
        # Wrong arithmetic from the model must be overwritten.
        self.assertEqual(
            nf("Tomar Metformina 850 mg 1 vez al dia (cada 12 horas) con alimentos."),
            "Tomar Metformina 850 mg 2 veces al día (cada 12 horas) con alimentos.",
        )
        self.assertEqual(
            nf("Tomar Paracetamol 500 mg 1 vez cada 8 horas en caso de dolor."),
            "Tomar Paracetamol 500 mg 3 veces al día (cada 8 horas) en caso de dolor.",
        )

    def test_ya_correcto_no_se_duplica(self):
        s = "Tomar Amoxicilina 500 mg 3 veces al día (cada 8 horas) durante 7 días."
        self.assertEqual(nf(s), s)

    def test_otros_intervalos(self):
        self.assertEqual(nf("cada 24 horas"), "1 vez al día (cada 24 horas)")
        self.assertEqual(nf("cada 6 hrs"), "4 veces al día (cada 6 horas)")
        self.assertEqual(nf("cada 48 horas"), "1 vez cada 2 días (cada 48 horas)")
        self.assertEqual(nf("cada 5 horas"), "cada 5 horas")

    def test_sin_frecuencia_no_cambia(self):
        s = "Caminar 30 minutos diarios."
        self.assertEqual(nf(s), s)


if __name__ == "__main__":
    unittest.main()
