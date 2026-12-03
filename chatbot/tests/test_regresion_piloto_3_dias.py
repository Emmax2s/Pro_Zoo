import unicodedata
from unittest.mock import patch
import pytest

import app
import enrutador_semantico
import motor_rag


def norm(texto):
    """Normaliza eliminando acentos y convirtiendo a minúsculas para comparaciones estables."""
    t = unicodedata.normalize("NFD", (texto or "").lower())
    return "".join(c for c in t if unicodedata.category(c) != "Mn")


class TestRegresionPiloto3Dias:
    """Pruebas de regresión para los 7 hallazgos detectados en la auditoría piloto de 3 jornadas."""

    # 1. Plural en visitas guiadas vs tarifa general
    def test_visitas_guiadas_plural_prioridad_servicio(self):
        preguntas = [
            "tienen visitas guiadas de dia y cuanto cobran",
            "cuanto cobran por recorridos guiados",
            "tienen recorrido guiado y cual es el costo",
        ]
        for p in preguntas:
            decision = enrutador_semantico.analizar_intencion(p)
            assert decision == {"ruta": "mysql", "entidad": "servicio", "tipo": "guiado_diurno"}, f"Fallo en {p}: {decision}"
            resp = norm(app.procesar_logica_hibrida(p, idioma="es"))
            assert "20 pesos" in resp, f"Debió responder 20 pesos para '{p}': {resp}"
            assert "35 pesos" not in resp

        # Control: tarifa general sigue intacta
        resp_ctrl = norm(app.procesar_logica_hibrida("cuales son los costos de entrada", idioma="es"))
        assert "35 pesos" in resp_ctrl and "25 pesos" in resp_ctrl

    # 2. Prioridad de seguridad sobre filtro multimedia
    def test_seguridad_andadores_prevalece_sobre_fotos(self):
        preguntas_seguridad = [
            "nos podemos salir de los andadores para tomar fotos",
            "puedo cruzar el barandal para sacar una foto del jaguar",
        ]
        for p in preguntas_seguridad:
            resp = norm(app.procesar_logica_hibrida(p, idioma="es"))
            assert "no puedo mostrar fotografias" not in resp
            assert "andadores" in resp or "senderos" in resp
            assert "obligatorio" in resp or "salirse" in resp

        # Control: petición legítima de ver foto sí activa el aviso multimedia
        for p_foto in ["muéstrame una foto del jaguar", "tienes fotos de las especies?"]:
            resp_foto = norm(app.procesar_logica_hibrida(p_foto, idioma="es"))
            assert "no puedo mostrar fotografias" in resp_foto

    # 3. Consultas históricas de ubicación previa -> RAG histórico
    def test_ubicacion_historica_previa_va_a_rag(self):
        p = "donde estaba el zoologico antes de el zapotal"
        decision = enrutador_semantico.analizar_intencion(p)
        assert decision["ruta"] == "rag"
        assert decision["entidad"] == "institucional"
        assert decision["tipo"] == "historia"
        assert motor_rag.es_consulta_historia(p) is True

        with patch("app.generar_audio_hibrido"):
            resp = norm(app.procesar_logica_hibrida(p, idioma="es"))
        assert any(sede in resp for sede in ["parque centenario", "parque madero", "avenida central"])

        # Control: ubicación actual sigue yendo al fast-path de Calzada Cerro Hueco
        resp_actual = norm(app.procesar_logica_hibrida("dónde queda el zoológico", idioma="es"))
        assert "calzada cerro hueco" in resp_actual

    # 4. Restaurantes o precios externos al zoológico no devuelven 35 pesos
    def test_restaurantes_externos_no_devuelven_boleto(self):
        p = "cuanto cuesta comer en un restaurante afuera del zoologico"
        assert app.es_consulta_boleto_valida(p) is False
        decision = enrutador_semantico.analizar_intencion(p)
        assert decision.get("entidad") != "boleto"

        resp = norm(app.procesar_logica_hibrida(p, idioma="es"))
        assert "35 pesos" not in resp
        assert "externos" in resp or "no cuento con informacion" in resp

        # Control: horario de restaurantes internos sigue funcionando y consulta con 'entrada' mantiene boleto
        resp_rest = norm(app.procesar_logica_hibrida("a que hora abren los restaurantes o kioscos de comida", idioma="es"))
        assert "09:00 horas" in resp_rest
        assert app.es_consulta_boleto_valida("cuánto cuesta la entrada y dónde comer") is True

    # 5. Consultas sobre estacionamiento
    def test_estacionamiento_respuesta_institucional(self):
        for p in ["tienen estacionamiento o donde dejan los carros", "¿Tienen estacionamiento?"]:
            resp = norm(app.procesar_logica_hibrida(p, idioma="es"))
            assert "estacionamiento" in resp
            assert "calzada cerro hueco" in resp
            assert "no cuento con informacion confirmada" in resp

        # Control: responder_consulta_existencia_animal no debe interceptar estacionamiento
        assert app.responder_consulta_existencia_animal("¿Tienen estacionamiento?") is None

    # 6. Auditoría y corrección de Cigüeñón (Cigueñon.docx -> Mycteria americana)
    def test_ciguenon_recuperacion_y_ortografia(self):
        assert motor_rag.detectar_especie("que es el ciguenon") == "Cigueñon"
        assert motor_rag.detectar_especie("que es el cigüeñón") == "Cigueñon"

        with patch("app.generar_audio_hibrido"):
            resp = app.procesar_logica_hibrida("que es el ciguenon", idioma="es")
        resp_norm = norm(resp)
        assert "ciguajon" not in resp_norm
        assert "eudocimus ruber" not in resp_norm
        assert "cigüeñón" in resp.lower()
        assert "mycteria americana" in resp_norm or "ciconiidae" in resp_norm or "acuatica" in resp_norm or "vadeadora" in resp_norm

    # 7. Normalización TTS para gramos pegados y separados
    def test_normalizacion_tts_gramos(self):
        assert app.normalizar_unidades_medida("pesa entre 900g a 1.1 kilogramos", idioma="es") == "pesa entre 900 gramos a 1.1 kilogramos"
        texto_tts = app.preprocesar_texto_para_tts("Pesa 450 g o 250gr y los pollos de 57 a 62 gr.", idioma="es")
        assert "450 gramos" in texto_tts
        assert "250 gramos" in texto_tts
        assert "62 gramos" in texto_tts

        # Control: no debe alterar palabras normales ni otras unidades/palabras como 'grados'
        ctrl = app.normalizar_unidades_medida("Un gato toma agua a 900 grados", idioma="es")
        assert ctrl == "Un gato toma agua a 900 grados"

        # Inglés
        en_txt = app.normalizar_unidades_medida("weighs 900g or 450 g", idioma="en")
        assert en_txt == "weighs 900 grams or 450 grams"
