import os
import unicodedata
from unittest.mock import MagicMock, patch
import pytest

import app
import enrutador_semantico
import motor_rag


def norm(texto):
    """Normaliza eliminando acentos y convirtiendo a minúsculas para comparaciones estables."""
    t = unicodedata.normalize("NFD", (texto or "").lower())
    return "".join(c for c in t if unicodedata.category(c) != "Mn")


FRASES_METALENGUAJE_PROHIBIDAS = [
    "fragmento proporcionado",
    "texto proporcionado",
    "contexto proporcionado",
    "documento proporcionado",
    "en el fragmento",
    "segun el fragmento",
    "en la informacion proporcionada",
]


class TestAuditoriaLog01Dic:
    """Suite de regresión para la auditoría del log 01-12-2026 y selector de modelos Ollama."""

    # 1. Precedencia del selector rápido de modelos (OLLAMA_MODEL env vs MODELO_OLLAMA_LOCAL)
    def test_selector_modelo_ollama_precedencia(self, monkeypatch):
        capturados = []

        def fake_post(url, json=None, timeout=None):
            capturados.append({"url": url, "json": json, "timeout": timeout})
            resp = MagicMock()
            resp.status_code = 200
            resp.json.return_value = {"response": "Respuesta de prueba."}
            return resp

        monkeypatch.setattr(app.requests, "post", fake_post)

        # Caso A: sin OLLAMA_MODEL en entorno -> debe usar MODELO_OLLAMA_LOCAL (qwen2.5:14b)
        monkeypatch.delenv("OLLAMA_MODEL", raising=False)
        monkeypatch.delenv("OLLAMA_NUM_CTX", raising=False)
        monkeypatch.delenv("OLLAMA_TIMEOUT", raising=False)
        app.preguntar_a_llama("Hola", "Eres asistente")
        assert capturados[-1]["json"]["model"] == app.MODELO_OLLAMA_LOCAL
        assert capturados[-1]["json"]["options"]["num_ctx"] == 4096
        assert capturados[-1]["json"]["options"]["temperature"] == 0.0
        assert capturados[-1]["timeout"] == 150

        # Caso B: OLLAMA_MODEL en blanco -> también debe usar MODELO_OLLAMA_LOCAL
        monkeypatch.setenv("OLLAMA_MODEL", "   ")
        app.preguntar_a_llama("Hola", "Eres asistente")
        assert capturados[-1]["json"]["model"] == app.MODELO_OLLAMA_LOCAL

        # Caso C: OLLAMA_MODEL definido en entorno -> tiene prioridad sobre MODELO_OLLAMA_LOCAL
        monkeypatch.setenv("OLLAMA_MODEL", "llama3.2:3b")
        monkeypatch.setenv("OLLAMA_NUM_CTX", "8192")
        monkeypatch.setenv("OLLAMA_TIMEOUT", "180")
        app.preguntar_a_llama("Hola", "Eres asistente")
        assert capturados[-1]["json"]["model"] == "llama3.2:3b"
        assert capturados[-1]["json"]["options"]["num_ctx"] == 8192
        assert capturados[-1]["timeout"] == 180

    # 2. Sanitizador determinista de meta-lenguaje
    def test_sanitizador_metalenguaje(self):
        casos = [
            "No se cuantifican los lagartos en el fragmento proporcionado, pero sí se menciona que hay especies nativas.",
            "Según el texto proporcionado, el cocodrilo habita en ríos de Chiapas.",
            "En el contexto proporcionado se describe al sapo enano.",
            "El documento proporcionado indica que mide 43 milímetros.",
            "En el fragmento se señala su distribución.",
            "Según el fragmento, habita en bosques húmedos.",
            "En la información proporcionada se detalla su alimentación.",
        ]
        for crudo in casos:
            limpio = app.sanitizar_metalenguaje(crudo, idioma="es")
            limpio_norm = norm(limpio)
            for frase in FRASES_METALENGUAJE_PROHIBIDAS:
                assert frase not in limpio_norm, f"Persistió '{frase}' en: {limpio}"
            assert "registros oficiales del zoomat" in limpio_norm

        negacion_pura = app.sanitizar_metalenguaje(
            "El fragmento proporcionado no contiene información sobre el sonido del cocodrilo.",
            idioma="es",
        )
        assert "fragmento" not in norm(negacion_pura)
        assert "registros oficiales del zoomat" in norm(negacion_pura)

    def test_preguntar_a_llama_aplica_sanitizador_metalenguaje(self, monkeypatch):
        def fake_post(url, json=None, timeout=None):
            resp = MagicMock()
            resp.status_code = 200
            resp.json.return_value = {
                "response": "Según el texto proporcionado, en el fragmento proporcionado el cocodrilo vive en el río Grijalva."
            }
            return resp

        monkeypatch.setattr(app.requests, "post", fake_post)
        salida = app.preguntar_a_llama("¿Dónde vive?", "Eres el asistente oficial del ZooMAT.")
        salida_norm = norm(salida)
        for frase in FRASES_METALENGUAJE_PROHIBIDAS:
            assert frase not in salida_norm

    # 3. Regresión del bug "adulto" vs consultas legítimas de tarifas
    def test_regresion_bug_adulto_consulta_biologica(self):
        preguntas_biologicas = [
            "qué tamaño es el adulto el águila arpía",
            "qué tamaño tiene el adulto del cocodrilo de río",
            "cuánto mide el macho adulto de sapo enano",
            "qué color tiene el estudiante o adulto del jaguar",
        ]
        for pregunta in preguntas_biologicas:
            decision = enrutador_semantico.analizar_intencion(pregunta)
            assert decision.get("entidad") != "boleto", f"Falso positivo boleto en: {pregunta} -> {decision}"
            assert app.es_consulta_boleto_valida(pregunta, especie_detectada=motor_rag.detectar_especie(pregunta)) is False

        # Verificación con la pregunta exacta del log 12:31:30
        with patch("app.preguntar_a_llama", return_value="__MOCK_RAG__|aguila harpia"), \
             patch("app.generar_audio_hibrido"):
            resp = app.procesar_logica_hibrida("qué tamaño es el adulto el águila arpía", idioma="es")
        assert "35 pesos" not in norm(resp)
        assert "boleto" not in norm(resp)
        assert resp.startswith("__MOCK_RAG__|")

    def test_consultas_legitimas_tarifas_siguen_fast_path(self):
        casos_tarifas = [
            ("cuánto cuesta el boleto de adulto", ["35 pesos", "adulto"]),
            ("cuáles son los costos de entrada", ["35 pesos", "25 pesos"]),
            ("precio para estudiantes", ["25 pesos", "estudiantes"]),
            ("cuánto pagan los maestros", ["25 pesos", "maestros"]),
            ("Mi niño mide 95 centímetros, ¿paga entrada?", ["gratis", "25 pesos"]),
        ]
        for pregunta, esperados in casos_tarifas:
            resp = norm(app.procesar_logica_hibrida(pregunta, idioma="es"))
            for kw in esperados:
                assert kw in resp, f"Faltó '{kw}' para '{pregunta}': {resp}"

    # 4. Regresión de preguntas cuantitativas y frases recortadas por voz
    def test_pregunta_cuantitativa_recortada_por_voz(self):
        pregunta = "cuántos animales o especies hay en el"
        resp = norm(app.procesar_logica_hibrida(pregunta, idioma="es"))
        total_esperado = str(len(app.obtener_especies_registradas()))
        assert total_esperado in resp
        assert "especies regionales documentadas" in resp
        assert "te gustaria consultar sobre alguna de ellas" not in resp

    def test_pregunta_cuantitativa_lagartos_sin_metalenguaje_ni_crias(self):
        with patch("app.generar_audio_hibrido"):
            resp = app.procesar_logica_hibrida("Cuántos lagartos existen", idioma="es")
        resp_norm = norm(resp)
        for frase in FRASES_METALENGUAJE_PROHIBIDAS:
            assert frase not in resp_norm, f"Meta-lenguaje detectado: {resp}"
        assert "3 a 6 crias" not in resp_norm
        assert "crias" not in resp_norm
        assert "poblacion de 3 a 6" not in resp_norm

    # 5. Validación real con qwen2.5:14b (sin TTS) de fichas del log 01-12-2026
    def test_cocodrilo_de_rio_sonido_sin_alucinacion(self):
        with patch("app.generar_audio_hibrido"):
            resp = app.procesar_logica_hibrida("Qué sonido hace el cocodrilo de río", idioma="es")
        resp_norm = norm(resp)
        for frase in FRASES_METALENGUAJE_PROHIBIDAS:
            assert frase not in resp_norm
        assert "estado emocional" not in resp_norm
        assert "rugido" not in resp_norm
        assert "grunido" not in resp_norm
        assert "chillido" not in resp_norm
        assert (
            "no cuento con informacion especifica" in resp_norm
            or "no se contiene informacion" in resp_norm
            or "vocalizaciones" in resp_norm
        )

    def test_sapo_enano_ficha_oficial_coherente(self):
        with patch("app.generar_audio_hibrido"):
            resp = app.procesar_logica_hibrida("Sapo enano", idioma="es")
        resp_norm = norm(resp)
        for frase in FRASES_METALENGUAJE_PROHIBIDAS:
            assert frase not in resp_norm
        assert "dependiendo de la especie" not in resp_norm
        assert "43 milimetros" in resp_norm
        assert "53 milimetros" in resp_norm

    def test_aguila_harpia_adulto_tamano_real_con_llm(self):
        with patch("app.generar_audio_hibrido"):
            resp = app.procesar_logica_hibrida("qué tamaño es el adulto el águila arpía", idioma="es")
        resp_norm = norm(resp)
        assert "35 pesos" not in resp_norm
        assert "boleto" not in resp_norm
        for frase in FRASES_METALENGUAJE_PROHIBIDAS:
            assert frase not in resp_norm
