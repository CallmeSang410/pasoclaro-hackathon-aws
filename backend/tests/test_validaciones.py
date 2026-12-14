"""Run: cd backend && python3 -m unittest discover -s tests"""

import json
import unittest
from decimal import Decimal

import _env  # noqa: F401
from app import (
    BadRequest,
    _response,
    _texto_documento,
    compat_documento,
    dato_dudoso,
    limpiar_texto,
    normalizar_analisis,
    validar_indices,
)


SALUD = "Esta información no sustituye la consulta con un profesional de salud."
TRAMITE = "Confirma los requisitos, montos y fechas directamente en la institución correspondiente."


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

class TestTextoAudio(unittest.TestCase):
    def test_usa_solo_la_primera_frase_del_aviso(self):
        doc = {
            "categoria": "salud",
            "resumen": "Es una receta",
            "pasos": ["Tomar agua", "Descansar."],
            "aviso": "No sustituye la consulta medica. Acude a urgencias si hay dolor de pecho o fiebre alta.",
        }
        texto = _texto_documento(doc)
        self.assertEqual(
            texto, "Es una receta. Paso 1: Tomar agua. Paso 2: Descansar. Recuerda: No sustituye la consulta medica."
        )

    def test_no_repite_recuerda(self):
        # Real case: "Recuerda: Recuerde confirmar los montos..."
        texto = _texto_documento({"categoria": "tramite", "resumen": "Recibo.", "pasos": [],
                                  "aviso": "Recuerde confirmar los montos. Otra frase."})
        self.assertTrue(texto.endswith("Recibo. Recuerde confirmar los montos."))

    def test_tramite_sin_aviso_usa_el_de_la_categoria(self):
        texto = _texto_documento({"categoria": "tramite", "resumen": "Recibo de luz.", "pasos": []})
        self.assertTrue(texto.endswith(f"Recuerda: {TRAMITE}"))

    def test_documento_viejo_con_aviso_medico(self):
        texto = _texto_documento({"resumen": "Receta.", "pasos": [], "aviso_medico": "No reemplaza al medico."})
        self.assertTrue(texto.endswith("Recuerda: No reemplaza al medico."))

    def test_aviso_muy_largo_se_recorta(self):
        texto = _texto_documento({"categoria": "otro", "resumen": "x.", "pasos": [], "aviso": "palabra " * 80})
        self.assertLessEqual(len(texto.split("Recuerda: ", 1)[1]), 202)

    def test_prefijo_de_verificacion_no_se_lee_como_emoji(self):
        texto = limpiar_texto(_texto_documento(
            {"categoria": "salud", "resumen": "Receta.", "pasos": ["⚠️ No se lee bien: la dosis."]}
        ))
        self.assertIn("Paso 1: No se lee bien: la dosis.", texto)

    def test_audio_prioriza_explicacion_sencilla(self):
        texto = _texto_documento({
            "categoria": "salud",
            "resumen": "Resumen corto.",
            "explicacion_sencilla": "Esta receta ayuda a aliviar la fiebre y el dolor.",
            "pasos": ["Tomar agua."],
            "aviso": "Consulta a tu medico.",
        })
        self.assertTrue(texto.startswith("Esta receta ayuda a aliviar la fiebre y el dolor. Paso 1: Tomar agua."))


class TestNormalizarAnalisis(unittest.TestCase):
    def test_campos_y_valores_por_defecto(self):
        r = normalizar_analisis({"categoria": "Trámite", "tipo_documento": "Recibo", "resumen": "r", "pasos": ["Pagar"]})
        self.assertEqual(r["categoria"], "tramite")
        self.assertFalse(r["requiere_verificacion"])
        self.assertEqual(r["aviso"], TRAMITE)
        self.assertNotIn("aviso_medico", r)

    def test_categoria_desconocida_es_otro(self):
        self.assertEqual(normalizar_analisis({"categoria": "foto"})["categoria"], "otro")
        self.assertEqual(normalizar_analisis({})["categoria"], "otro")

    def test_prefijo_se_normaliza_y_marca_verificacion(self):
        r = normalizar_analisis({
            "categoria": "salud",
            "pasos": ["no se lee bien - el nombre del medicamento", "(!) No se lee bien: la dosis", "Tomar agua"],
            "requiere_verificacion": False,  # the model said false, but there are unreadable steps
        })
        self.assertEqual(r["pasos"][0], "⚠️ No se lee bien: el nombre del medicamento")
        self.assertEqual(r["pasos"][1], "⚠️ No se lee bien: la dosis")
        self.assertEqual(r["pasos"][2], "Tomar agua")
        self.assertTrue(r["requiere_verificacion"])

    def test_prefijo_correcto_no_se_duplica(self):
        paso = "⚠️ No se lee bien: la dosis"
        self.assertEqual(normalizar_analisis({"pasos": [paso]})["pasos"], [paso])

    def test_requiere_verificacion_como_texto(self):
        self.assertTrue(normalizar_analisis({"requiere_verificacion": "true"})["requiere_verificacion"])

    def test_pasos_limpios_no_activan_falsa_alarma(self):
        r = normalizar_analisis({
            "categoria": "salud",
            "resumen": "Indicaciones claras para tu receta médica.",
            "pasos": ["Toma Paracetamol 500 mg 4 veces al día (cada 6 horas)."],
            "datos_clave": [_dato("medicamento", "Paracetamol", "Paracetamol", seguro=True)],
            "requiere_verificacion": True,
        })
        self.assertFalse(r["requiere_verificacion"])
        self.assertEqual(r["resumen"], "Indicaciones claras para tu receta médica.")
        self.assertEqual(r["explicacion_sencilla"], "Indicaciones claras para tu receta médica.")

    def test_explicacion_sencilla_normaliza_frecuencias(self):
        r = normalizar_analisis({
            "categoria": "salud",
            "resumen": "Tu receta medica.",
            "explicacion_sencilla": "Esta receta ayuda a bajar la presion: toma Losartan cada 24 horas.",
            "pasos": ["Toma Losartan cada 24 horas."],
        })
        self.assertEqual(
            r["explicacion_sencilla"],
            "Esta receta ayuda a bajar la presion: toma Losartan 1 vez al día (cada 24 horas).",
        )

    def test_maximo_8_pasos_y_frecuencias(self):
        r = normalizar_analisis({"pasos": ["Tomar X una vez cada 12 horas"] + [f"p{i}" for i in range(10)]})
        self.assertEqual(len(r["pasos"]), 8)
        self.assertEqual(r["pasos"][0], "Tomar X 2 veces al día (cada 12 horas)")


def _dato(tipo, original, interp, seguro=True):
    return {"tipo": tipo, "texto_original": original, "interpretacion": interp, "seguro": seguro}


class TestDatosDudosos(unittest.TestCase):
    def test_nombre_adivinado(self):
        # Real case from Nova with a blurry handwritten prescription.
        self.assertTrue(dato_dudoso(_dato("medicamento", "Amxclvnto", "Amoxicilina")))
        self.assertTrue(dato_dudoso(_dato("medicamento", "Ibpfn", "Ibuprofeno")))

    def test_nombre_claro(self):
        self.assertFalse(dato_dudoso(_dato("medicamento", "Losartán 50 mg", "Losartan")))
        self.assertFalse(dato_dudoso(_dato("medicamento", "Amoxicilina", "Amoxicilina con acido clavulanico")))

    def test_numeros(self):
        self.assertTrue(dato_dudoso(_dato("dosis", "4?0 mg", "420 mg")))
        self.assertTrue(dato_dudoso(_dato("monto", "C$ 85O.00", "C$ 850.00")))
        self.assertFalse(dato_dudoso(_dato("dosis", "1 tab c/12h", "1 tableta cada 12 horas")))
        self.assertFalse(dato_dudoso(_dato("fecha", "15/12/2026", "15/12/2026")))

    def test_interpretacion_como_etiqueta_no_es_dudosa(self):
        # Real false positive: Nova put a label instead of the value in "interpretacion".
        self.assertFalse(dato_dudoso(_dato("monto", "C$ 850.00", "Monto total a pagar")))
        self.assertFalse(dato_dudoso(_dato("fecha", "15/12/2026", "Fecha limite de pago")))

    def test_modelo_dice_no_seguro(self):
        self.assertTrue(dato_dudoso(_dato("medicamento", "Losartan", "Losartan", seguro=False)))

    def test_analisis_marca_pasos_y_flag(self):
        r = normalizar_analisis({
            "categoria": "salud",
            "datos_clave": [_dato("medicamento", "Amxclvnto", "Amoxicilina"), _dato("dosis", "4?0 mg", "420 mg")],
            "pasos": ["Tomar Amoxicilina 875 mg cada 12 horas.", "Tomar Ibuprofeno 420 mg si hay dolor.", "Descansar."],
            "requiere_verificacion": False,
        })
        self.assertTrue(r["requiere_verificacion"])
        self.assertTrue(r["resumen"].startswith("Atencion: parte de este documento no se lee bien."))
        self.assertEqual(
            r["pasos"][0],
            '⚠️ No se lee bien: Tomar Amoxicilina 875 mg 2 veces al día (cada 12 horas). '
            '(en el documento dice "Amxclvnto"; confirmalo con el farmaceutico)',
        )
        self.assertTrue(r["pasos"][1].startswith("⚠️ No se lee bien: Tomar Ibuprofeno 420 mg"))
        self.assertIn('"4?0 mg"', r["pasos"][1])
        self.assertEqual(r["pasos"][2], "Descansar.")

    def test_asocia_aunque_el_modelo_reescriba_el_valor(self):
        # Real miss: interpretation "Loperamida 470 mg" vs step "Loperamida 470mg".
        r = normalizar_analisis({
            "categoria": "salud",
            "datos_clave": [_dato("medicamento", "lopfn", "Loperamida 470 mg"), _dato("dosis", "4?0mg", "470 mg")],
            "pasos": ["Tomar Loperamida 470mg cada 8 horas.", "Tomar agua."],
        })
        self.assertTrue(r["pasos"][0].startswith("⚠️ No se lee bien: Tomar Loperamida 470mg"))
        self.assertIn('"lopfn"', r["pasos"][0])
        self.assertIn('"4?0mg"', r["pasos"][0])
        self.assertEqual(r["pasos"][1], "Tomar agua.")

    def test_resumen_normaliza_frecuencias(self):
        r = normalizar_analisis({"resumen": "Tomar Metformina una vez cada 12 horas."})
        self.assertEqual(r["resumen"], "Tomar Metformina 2 veces al día (cada 12 horas).")

    def test_dudoso_sin_paso_no_desplaza_pasos_reales(self):
        ocho = [f"paso {i}" for i in range(8)]
        r = normalizar_analisis({"categoria": "tramite", "pasos": ocho,
                                 "datos_clave": [_dato("monto", "C$ 8?0", "C$ 850")]})
        self.assertEqual(r["pasos"], ocho)  # the 8 real steps stay
        self.assertTrue(r["aviso"].startswith('⚠️ No se lee bien: "C$ 8?0". Confirmalo con la institucion'))
        r = normalizar_analisis({"categoria": "tramite", "pasos": ["Pagar"],
                                 "datos_clave": [_dato("monto", "C$ 8?0", "C$ 850")]})
        self.assertEqual(r["pasos"][0], '⚠️ No se lee bien: "C$ 8?0". Confirmalo con la institucion correspondiente.')

    def test_documento_legible_no_se_marca(self):
        r = normalizar_analisis({"categoria": "tramite", "pasos": ["Pagar C$ 850.00 antes del 15/12/2026."],
                                 "datos_clave": [_dato("monto", "C$ 850.00", "C$ 850.00"),
                                                 _dato("fecha", "15/12/2026", "15/12/2026")]})
        self.assertFalse(r["requiere_verificacion"])
        self.assertEqual(r["pasos"], ["Pagar C$ 850.00 antes del 15/12/2026."])
        self.assertNotIn("Atencion", r["resumen"])


class TestFormulario(unittest.TestCase):
    def _form(self, pasos, **extra):
        return normalizar_analisis({"categoria": "formulario", "tipo_documento": "Formulario de registro",
                                    "resumen": "r", "pasos": pasos, **extra})

    def test_formulario_completo(self):
        r = self._form(
            [
                "Campo 'Nombres y apellidos': escribe tu nombre completo, está en tu cédula.",
                "Campo 'NSS': escribe tu número de seguro social, está en tu carnet del INSS.",
                "Campo 'Contraseña': inventa una clave segura",
                "Campo 'PIN': escribe tu PIN de 4 dígitos. Escribe esto tu mismo, no lo compartas con nadie.",
                "Campo 'Número de cuenta bancaria': escribe tu cuenta para el depósito, está en tu libreta del banco.",
            ],
            aviso="Revisa bien.",
            requiere_verificacion=False,
        )
        self.assertEqual(r["categoria"], "formulario")
        self.assertEqual(r["aviso"], "Revisa todo antes de enviar o entregar el formulario.")  # fixed, not the model's
        self.assertFalse(r["requiere_verificacion"])
        nota = "Escribe esto tú mismo, no lo compartas con nadie."
        self.assertNotIn(nota, r["pasos"][0])
        self.assertNotIn(nota, r["pasos"][1])
        self.assertEqual(r["pasos"][2], f"Campo 'Contraseña': inventa una clave segura. {nota}")
        self.assertEqual(r["pasos"][3].count("no lo compartas"), 1)  # already there (without accent): not repeated
        self.assertTrue(r["pasos"][4].endswith(f"libreta del banco. {nota}"))

    def test_formulario_hasta_10_pasos_y_otros_8(self):
        doce = [f"Campo 'C{i}': escribe el dato {i}." for i in range(12)]
        self.assertEqual(len(self._form(doce)["pasos"]), 10)
        self.assertEqual(len(normalizar_analisis({"categoria": "tramite", "pasos": doce})["pasos"]), 8)

    def test_campos_estructurados_arman_los_pasos(self):
        r = self._form([], campos=[
            {"nombre": "NSS", "que_escribir": "escribe tu número de seguro social",
             "donde_encontrarlo": "está en tu carnet del INSS", "privado": False},
            {"nombre": "Número de cédula *", "que_escribir": "escribe el número de tu cédula.",
             "donde_encontrarlo": "está en la tercera parte del formulario", "privado": False},
            {"nombre": "Clave", "que_escribir": "inventa una clave", "donde_encontrarlo": "la eliges tú"},
        ])
        self.assertEqual(r["pasos"], [
            "Campo 'NSS': escribe tu número de seguro social, está en tu carnet del INSS.",
            # Useless "donde" ("tercera parte del formulario") replaced by the known document.
            "Campo 'Número de cédula': escribe el número de tu cédula, está en tu documento de identidad (cédula, DNI, INE, etc.).",
            "Campo 'Clave': inventa una clave, la eliges tú. Escribe esto tú mismo, no lo compartas con nadie.",
        ])

    def test_12_campos_agrupa_faciles_y_conserva_privados(self):
        # Real failure: 12 fields, the model did not group and the cut at 10 dropped Contraseña and PIN.
        nombres = ["Nombres", "Apellidos", "Número de cédula", "Fecha de nacimiento", "Dirección domiciliar",
                   "Teléfono celular", "Número de seguro social (NSS)", "NIS (número de su recibo de luz)",
                   "Número de cuenta bancaria para depósito", "Correo electrónico", "Contraseña", "PIN de 4 dígitos"]
        campos = [{"nombre": n, "que_escribir": f"escribe {n.lower()}", "donde_encontrarlo": "lo sabes tú"}
                  for n in nombres]
        pasos = self._form([], campos=campos)["pasos"]
        self.assertLessEqual(len(pasos), 10)
        self.assertEqual(
            pasos[0],
            "Campos 'Nombres', 'Apellidos', 'Fecha de nacimiento', 'Dirección domiciliar', 'Teléfono celular' y "
            "'Correo electrónico': escribe nombres, apellidos, fecha de nacimiento, dirección domiciliar, "
            "teléfono celular y correo electrónico; lo sabes tú.",
        )
        privados = [p for p in pasos if p.endswith("no lo compartas con nadie.")]
        self.assertEqual([p.split("'")[1] for p in privados],
                         ["Número de cuenta bancaria para depósito", "Contraseña", "PIN de 4 dígitos"])
        # Real case: the model said "lo sabes tu" for data printed on known documents.
        self.assertEqual(pasos[1], "Campo 'Número de cédula': escribe número de cédula, está en tu documento de identidad (cédula, DNI, INE, etc.).")
        self.assertIn("está en tu carnet del seguro social (INSS, IMSS, IESS, etc.)", pasos[2])
        self.assertIn("está en tu recibo de luz", pasos[3])
        self.assertIn("está en tu libreta o estado de cuenta del banco", pasos[4])
        self.assertIn("'Contraseña': escribe contraseña, lo sabes tú.", pasos[5])  # no known document: kept

    def test_donde_conocido_en_otros_paises(self):
        campos = [{"nombre": n, "que_escribir": "escribe el dato", "donde_encontrarlo": "lo sabes tú"}
                  for n in ("DNI", "Clave de elector (INE)", "Número de afiliación IMSS", "Afiliado IESS")]
        pasos = self._form([], campos=campos)["pasos"]
        self.assertTrue(pasos[0].endswith("está en tu documento de identidad (cédula, DNI, INE, etc.)."))
        self.assertTrue(pasos[1].endswith("está en tu documento de identidad (cédula, DNI, INE, etc.)."))
        self.assertTrue(pasos[2].endswith("está en tu carnet del seguro social (INSS, IMSS, IESS, etc.)."))
        self.assertTrue(pasos[3].endswith("está en tu carnet del seguro social (INSS, IMSS, IESS, etc.)."))

    def test_clave_que_no_es_secreta(self):
        # "Clave de elector" (Mexico), "Clave Unica" (CURP) and "clave catastral" are IDs, not passwords.
        for nombre in ("Clave de elector", "Clave Única de Registro de Población", "Clave catastral"):
            paso = self._form([], campos=[{"nombre": nombre, "que_escribir": "escribe el dato"}])["pasos"][0]
            self.assertNotIn("no lo compartas", paso, nombre)
        paso = self._form([], campos=[{"nombre": "Clave de acceso", "que_escribir": "elige una clave"}])["pasos"][0]
        self.assertIn("no lo compartas", paso)

    def test_donde_concreto_del_modelo_no_se_reemplaza(self):
        pasos = self._form([], campos=[{"nombre": "NSS", "que_escribir": "escribe tu NSS",
                                        "donde_encontrarlo": "está en tu colilla de pago"}])["pasos"]
        self.assertEqual(pasos, ["Campo 'NSS': escribe tu NSS, está en tu colilla de pago."])

    def test_sobrantes_se_juntan_no_se_pierden(self):
        campos = [{"nombre": f"Dato {i}", "que_escribir": f"escribe el dato {i}"} for i in range(13)]
        pasos = self._form([], campos=campos)["pasos"]
        self.assertEqual(len(pasos), 10)
        self.assertIn("Campo 'Dato 12'", pasos[-1])
        self.assertIn("Campo 'Dato 9'", pasos[-1])

    def test_nota_solo_en_formularios(self):
        r = normalizar_analisis({"categoria": "tramite", "pasos": ["Llevar el número de cuenta del banco."]})
        self.assertEqual(r["pasos"], ["Llevar el número de cuenta del banco."])

    def test_audio_de_formulario_termina_con_el_aviso(self):
        doc = self._form(["Campo 'NSS': escribe tu número de seguro social, está en tu carnet del INSS."])
        self.assertTrue(_texto_documento(doc).endswith(
            "Recuerda: Revisa todo antes de enviar o entregar el formulario."))


ALARMA = "Señales de alarma, busca atención médica de inmediato si:"


class TestSenalesAlarma(unittest.TestCase):
    def test_siempre_en_el_aviso_aunque_falten_en_los_pasos(self):
        # Real failure: with 9 indications and an 8-step limit the urgency step was dropped.
        r = normalizar_analisis({
            "categoria": "salud",
            "pasos": ["Tomar Losartan 50 mg.", "Cita de control en 1 mes."],
            "senales_alarma": ["dolor de pecho", "presión arterial mayor a 180/110."],
        })
        self.assertEqual(r["aviso"], f"{SALUD} {ALARMA} dolor de pecho; presión arterial mayor a 180/110.")

    def test_respaldo_desde_los_pasos_si_el_modelo_no_las_lista(self):
        r = normalizar_analisis({"categoria": "salud", "senales_alarma": [],
                                 "pasos": ["Tomar agua.", "Acudir a urgencias si dolor de pecho o TA > 180/110."]})
        self.assertEqual(r["aviso"], f"{SALUD} {ALARMA} dolor de pecho o TA > 180/110.")
        self.assertEqual(r["pasos"][1], "Acudir a urgencias si dolor de pecho o TA > 180/110.")  # step stays

    def test_sin_senales_no_hay_seccion_de_alarma(self):
        r = normalizar_analisis({"categoria": "tramite",
                                 "pasos": ["Pagar antes del 15/12/2026.", "No suspendas el tramite de inmediato."]})
        self.assertEqual(r["aviso"], TRAMITE)

    def test_sin_duplicados(self):
        r = normalizar_analisis({"categoria": "salud", "senales_alarma": ["fiebre", "fiebre."]})
        self.assertEqual(r["aviso"], f"{SALUD} {ALARMA} fiebre.")

    def test_formulario_mantiene_su_aviso_y_agrega_alarma(self):
        r = normalizar_analisis({"categoria": "formulario", "senales_alarma": ["sangrado"]})
        self.assertEqual(r["aviso"], f"Revisa todo antes de enviar o entregar el formulario. {ALARMA} sangrado.")

    def test_senal_sin_la_accion(self):
        # Real cases: the model repeated the action inside the sign despite the prompt.
        r = normalizar_analisis({"categoria": "salud", "senales_alarma": [
            "si siente dolor de pecho", "acuda a urgencias si dolor de pecho o TA > 180/110.",
            "Acude a urgencias si tienes fiebre alta", "dolor de cabeza si caminas", "Dolor de pecho"]})
        self.assertEqual(r["aviso"], f"{SALUD} {ALARMA} siente dolor de pecho; dolor de pecho o TA > 180/110; "
                                     "tienes fiebre alta; dolor de cabeza si caminas; dolor de pecho.")

    def test_aviso_del_modelo_se_ignora(self):
        # Real cases: a prescription got the form text or the tramite text ("confirmar los montos y fechas").
        for copiado in ("Revisa todo antes de enviar o entregar el formulario.",
                        "Recuerda confirmar los montos y fechas directamente en la institución correspondiente."):
            r = normalizar_analisis({"categoria": "salud", "aviso": copiado, "senales_alarma": ["TA > 180/110"]})
            self.assertEqual(r["aviso"], f"{SALUD} {ALARMA} TA > 180/110.")

    def test_audio_lee_las_senales(self):
        doc = normalizar_analisis({"categoria": "salud", "resumen": "Receta.", "pasos": ["Tomar agua."],
                                   "senales_alarma": ["dolor de pecho"]})
        self.assertEqual(_texto_documento(doc), f"Receta. Paso 1: Tomar agua. Recuerda: {SALUD} {ALARMA} dolor de pecho.")


PAGO = {"monto": "C$ 850.00", "fecha_limite": "15/12/2026", "fecha_corte": "22/12/2026"}
PASO_PAGO = ("Paga C$ 850.00 a más tardar el 15/12/2026 (fecha límite de pago). "
             "Si no pagas, te pueden cortar el servicio a partir del 22/12/2026 (fecha de corte).")


class TestPagoRecibo(unittest.TestCase):
    def test_primer_paso_es_pagar_y_no_se_repite(self):
        # Real outputs: the model started with "Verifica el monto total" and split payment into several steps.
        r = normalizar_analisis({"categoria": "tramite", "pago": PAGO, "pasos": [
            "Verifica el monto total a pagar en el recibo.",
            "Paga C$ 850.00 antes del 15/12/2026 para evitar el corte del servicio.",
            "En caso de no pagar, tu servicio será cortado el 22/12/2026.",
            "Guarda este recibo como prueba de pago.",
        ]})
        self.assertEqual(r["pasos"], [PASO_PAGO, "Verifica el monto total a pagar en el recibo.",
                                      "Guarda este recibo como prueba de pago."])

    def test_repeticion_con_otro_formato(self):
        # Real case: "Paga 850 cordobas antes del 15 de diciembre de 2026..." was kept as a duplicate.
        r = normalizar_analisis({"categoria": "tramite", "pago": PAGO, "pasos": [
            "Paga 850 cordobas antes del 15 de diciembre de 2026, o tu servicio se suspendera el 22 de diciembre de 2026.",
            "El servicio se corta el 22 de dic. de 2026.",
            "Verifica el consumo de 182 kWh.",
        ]})
        self.assertEqual(r["pasos"], [PASO_PAGO, "Verifica el consumo de 182 kWh."])

    def test_montos_con_separadores(self):
        r = normalizar_analisis({"categoria": "tramite", "pago": {"monto": "$ 1,250.00"},
                                 "pasos": ["Pagar 1.250 pesos en el banco.", "Pagar la multa de 50 pesos aparte."]})
        self.assertEqual(r["pasos"], ["Paga $ 1,250.00.", "Pagar la multa de 50 pesos aparte."])

    def test_datos_que_faltan(self):
        self.assertEqual(
            normalizar_analisis({"categoria": "tramite", "pago": {"monto": "S/ 120.50", "fecha_limite": None,
                                                                   "fecha_corte": "null"}})["pasos"],
            ["Paga S/ 120.50."],
        )
        self.assertEqual(
            normalizar_analisis({"categoria": "tramite", "pago": {"monto": "Monto total", "fecha_limite": "el 3 de enero"}})
            ["pasos"],
            ["Paga el total del recibo a más tardar el 3 de enero (fecha límite de pago)."],
        )

    def test_sin_pago_no_cambia_nada(self):
        pasos = ["Llevar tu documento de identidad.", "Ir a la oficina."]
        for pago in (None, {"monto": None, "fecha_limite": None, "fecha_corte": None}, {"fecha_corte": "1/2/2027"}):
            self.assertEqual(normalizar_analisis({"categoria": "tramite", "pago": pago, "pasos": pasos})["pasos"], pasos)

    def test_solo_en_tramites(self):
        r = normalizar_analisis({"categoria": "salud", "pago": PAGO, "pasos": ["Tomar agua."]})
        self.assertEqual(r["pasos"], ["Tomar agua."])

    def test_limite_de_8_con_el_pago_primero(self):
        pasos = [f"Paso {i}." for i in range(8)]
        r = normalizar_analisis({"categoria": "tramite", "pago": PAGO, "pasos": pasos})
        self.assertEqual(r["pasos"], [PASO_PAGO] + pasos[:7])

    def test_aviso_de_dato_dudoso_va_despues_del_pago(self):
        r = normalizar_analisis({"categoria": "tramite", "pago": PAGO, "pasos": ["Ir a la oficina."],
                                 "datos_clave": [{"tipo": "fecha", "texto_original": "1?/01/2027",
                                                  "interpretacion": "10/01/2027", "seguro": False}]})
        self.assertEqual(r["pasos"][0], PASO_PAGO)
        self.assertTrue(r["pasos"][1].startswith("\u26a0\ufe0f No se lee bien:"))

    def test_monto_dudoso_marca_el_paso_de_pago(self):
        r = normalizar_analisis({"categoria": "tramite", "pago": {"monto": "C$ 850.00"}, "pasos": [],
                                 "datos_clave": [{"tipo": "monto", "texto_original": "C$ 8?0.00",
                                                  "interpretacion": "C$ 850.00", "seguro": False}]})
        self.assertTrue(r["pasos"][0].startswith("\u26a0\ufe0f No se lee bien: Paga C$ 850.00."))
        self.assertTrue(r["requiere_verificacion"])


class TestCompatDocumento(unittest.TestCase):
    def test_documento_viejo(self):
        d = compat_documento({"doc_id": "1", "aviso_medico": "a"})
        self.assertEqual(d, {"doc_id": "1", "aviso": "a", "categoria": "salud", "requiere_verificacion": False,
                             "idioma": "es"})

    def test_documento_nuevo_no_cambia(self):
        nuevo = {"aviso": "a", "categoria": "tramite", "requiere_verificacion": True, "idioma": "en"}
        self.assertEqual(compat_documento(dict(nuevo)), nuevo)


if __name__ == "__main__":
    unittest.main()
