"""Run: cd backend && python3 -m unittest discover -s tests"""

import json
import unittest
from decimal import Decimal

import _env  # noqa: F401
from app import BadRequest, _response, _texto_documento, limpiar_texto, validar_indices


class TestResponse(unittest.TestCase):
    def test_decimal_de_dynamodb_sale_como_numero(self):
        body = json.loads(_response(200, {"c": [Decimal("0"), Decimal("2")], "x": Decimal("1.5")})["body"])
        self.assertEqual(body, {"c": [0, 2], "x": 1.5})


class TestValidarIndices(unittest.TestCase):
    def test_ordena_y_quita_duplicados(self):
        self.assertEqual(validar_indices([2, 0, 2, 1], 8), [0, 1, 2])

    def test_lista_vacia_es_valida(self):
        self.assertEqual(validar_indices([], 8), [])

    def test_limites(self):
        self.assertEqual(validar_indices([0, 7], 8), [0, 7])
        with self.assertRaises(BadRequest):
            validar_indices([8], 8)
        with self.assertRaises(BadRequest):
            validar_indices([-1], 8)

    def test_tipos_invalidos(self):
        for valor in ["0,2", None, 3, [1, "2"], [1.0], [True], {"0": 1}]:
            with self.subTest(valor=valor), self.assertRaises(BadRequest):
                validar_indices(valor, 8)

    def test_documento_sin_pasos(self):
        self.assertEqual(validar_indices([], 0), [])
        with self.assertRaises(BadRequest):
            validar_indices([0], 0)


class TestLimpiarTexto(unittest.TestCase):
    def test_quita_markdown(self):
        md = "# Titulo\n**Tomar** _una_ pastilla.\n- paso uno\n* paso dos\n> nota\n[ver](http://x.com) `codigo`"
        self.assertEqual(limpiar_texto(md), "Titulo Tomar una pastilla. paso uno paso dos nota ver codigo")

    def test_quita_emojis(self):
        self.assertEqual(limpiar_texto("Toma tu pastilla \U0001f48a❤️ ya \U0001f44d\U0001f3fd"), "Toma tu pastilla ya")

    def test_conserva_acentos_y_simbolos_utiles(self):
        s = "Fiebre de 38 °C: acudir al médico, niño, señal 50% ¿sí? ¡ya!"
        self.assertEqual(limpiar_texto(s), s)

    def test_vacio(self):
        self.assertEqual(limpiar_texto("  \n \U0001f600 **  ** "), "")

    def test_texto_documento(self):
        doc = {"resumen": "Es una receta", "pasos": ["Tomar agua", "Descansar."], "aviso_medico": "aviso largo..."}
        texto = _texto_documento(doc)
        self.assertTrue(texto.startswith("Es una receta. Paso 1: Tomar agua. Paso 2: Descansar."))
        self.assertNotIn("aviso largo", texto)
        self.assertTrue(texto.endswith("consulta con tu medico."))


if __name__ == "__main__":
    unittest.main()
