from fastapi import FastAPI
from fastapi.staticfiles import StaticFiles
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from typing import List, Dict, Tuple
from datetime import datetime
import networkx as nx
import unicodedata
import random
import re
import json
import os
import sqlite3
import time
import threading
lock_memoria_ia = threading.Lock()
from fastapi.middleware.gzip import GZipMiddleware


# --- FUNCIÓN PARA IGNORAR ACENTOS AL COMPARAR CATEGORÍAS Y PERFILES ---
def normalizar_texto(texto: str) -> str:
    if not texto:
        return ""
    texto_limpio = str(texto).strip().lower()
    return "".join(
        c for c in unicodedata.normalize("NFD", texto_limpio)
        if unicodedata.category(c) != "Mn"
    )

# --- EXTRACTOR DE ESPECIE BASE (EVITA REPETIR TAPIR y TAPIR_2 EN LA MISMA RUTA) ---
def obtener_clave_especie(nombre_nodo: str, info: dict = None) -> str:
    base = normalizar_texto(nombre_nodo)
    if base.startswith("nodo_"):
        base = base[5:]
    base = re.sub(r'[_\s]*\d+$', '', base)
    clave = re.sub(r'[_\s]+', '', base)
    return clave

# --- DETECTOR DE MUSEOS VS SERVICIOS LOGÍSTICOS ---
PALABRAS_SERVICIO_PURO = [
    "bano", "sanitario", "wc", "restaurante", "cafeteria", "comida",
    "taquilla", "entrada", "salida", "descanso", "enfermeria", "tienda",
    "souvenir", "estacionamiento", "bifurcacion"
]

def es_museo_o_cultural(nombre_nodo: str, info: dict) -> bool:
    nombre_norm = normalizar_texto(nombre_nodo)
    nombre_of = normalizar_texto(info.get("nombre_oficial", ""))
    categorias = [normalizar_texto(c) for c in info.get("categorias", [])]
    texto_completo = f"{nombre_norm} {nombre_of} {' '.join(categorias)}"
    return "museo" in texto_completo or "cultural" in texto_completo or "exposicion" in texto_completo

def es_parada_valida_tour(nombre_nodo: str, info: dict) -> bool:
    if nombre_nodo in ["Nodo_Entrada", "Nodo_Salida"]:
        return False
    nombre_norm = normalizar_texto(nombre_nodo)
    if es_museo_o_cultural(nombre_nodo, info):
        return True
    if info.get("es_servicio", False):
        return False
    for palabra in PALABRAS_SERVICIO_PURO:
        if palabra in nombre_norm:
            return False
    return True

# --- CONSTRUCTOR DEL MAPA AUTOMÁTICO ---
def construir_grafo_zoomat():
    G = nx.Graph()
    ruta_archivo = "mapa_zoomat.json"
    
    if not os.path.exists(ruta_archivo):
        print(f"No encuentro el archivo '{ruta_archivo}'. Asegúrate de haberlo pegado junto a main.py")
        return G
        
    with open(ruta_archivo, "r", encoding="utf-8") as f:
        datos_mapa = json.load(f)
        
    for nombre_nodo, atributos in datos_mapa["nodos"].items():
        G.add_node(nombre_nodo, x=atributos["x"], z=atributos["z"])
        
    for arista in datos_mapa["aristas"]:
        G.add_edge(arista["origen"], arista["destino"], distancia=arista["distancia"])
        
    print("="*40)
    print(f"GRAFO REAL CARGADO CON ÉXITO")
    print(f"Total de lugares (Nodos): {G.number_of_nodes()}")
    print(f"Total de caminos (Aristas): {G.number_of_edges()}")
    print("="*40)
    
    return G

grafo_zoomat = construir_grafo_zoomat()

# --- CARGAR EL CEREBRO DE DATOS ---
def cargar_base_datos_animales():
    ruta_db = "base_datos_zoomat.json"
    datos = {}
    if os.path.exists(ruta_db):
        with open(ruta_db, "r", encoding="utf-8") as f:
            datos = json.load(f)
            print(f"Base de datos enciclopédica cargada: {len(datos)} registros.")
    else:
        print("Advertencia: No se encontró 'base_datos_zoomat.json'. La IA no tendrá contexto extra.")
        
    for nodo in grafo_zoomat.nodes:
        if nodo not in datos and "museo" in normalizar_texto(nodo):
            datos[nodo] = {
                "nombre_oficial": nodo.replace("Nodo_", "").replace("_", " "),
                "categorias": ["Museo", "Cultura"],
                "alias": ["museo"],
                "es_servicio": False
            }
    return datos

base_datos_animales = cargar_base_datos_animales()

def cargar_pesos_gat():
    ruta = "pesos_gat.json"
    if os.path.exists(ruta):
        with open(ruta, "r", encoding="utf-8") as f:
            datos = json.load(f)
            metricas = datos.get("metricas_validacion", {})
            val_auc = metricas.get("val_roc_auc", metricas.get("mejor_val_roc_auc", "N/A"))
            epoca = metricas.get("epoca_optima", "N/A")
            print(f"Pesos GAT cargados | Aristas: {len(datos.get('atencion_aristas', {})) // 2} | Época: {epoca} | Val AUC: {val_auc}")
            return datos
    return {"atencion_aristas": {}, "afinidad_nodal": {}}

pesos_gat = cargar_pesos_gat()

# ==========================================================
# SISTEMA ANTI-AGLOMERACIONES (NODOS Y CAMINOS EN VIVO)
# ==========================================================
# Usamos claves normalizadas (sin tildes ni ñ) para evitar fallos de codificación
PESOS_POBLACIONALES_NORM = {
    "solo": 1,
    "jovenes": 5,
    "familia con ninos": 6,
    "adultos mayores": 7,
    "excursion escolar": 25
}

def obtener_peso_compania(compania: str) -> int:
    clave = normalizar_texto(compania)
    for k, val in PESOS_POBLACIONALES_NORM.items():
        if k in clave or clave in k:
            return val
    return 2

UMBRAL_CONGESTION_RECINTO = 18
UMBRAL_CONGESTION_CAMINO = 12   # Si el camino suma >= 12 personas (ej. Familia + Familia, o Excursión), se desvía
FACTOR_MISMO_SENTIDO = 1.2
FACTOR_CONTRAFLUJO = 3.5        # Penalización severa cuando un grupo viene caminando DE FRENTE
TIEMPO_EXPIRACION_SESION = 35.0 # Si una pestaña se cierra sin avisar, se descuenta en 35s

sesiones_activas: Dict[str, dict] = {}

def limpiar_sesiones_expiradas():
    ahora = time.time()
    expiradas = [sid for sid, d in sesiones_activas.items() if (ahora - d["last_seen"]) > TIEMPO_EXPIRACION_SESION]
    for sid in expiradas:
        del sesiones_activas[sid]

def calcular_ocupacion_por_recinto(excluir_id: str = "") -> Dict[str, int]:
    limpiar_sesiones_expiradas()
    ocupacion: Dict[str, int] = {}
    
    for sid, datos in sesiones_activas.items():
        if sid == excluir_id:
            continue
        personas = datos["personas"]
        rec_actual = datos.get("actual", "")
        rec_destino = datos.get("destino", "")
        
        if rec_actual and rec_actual not in ["Nodo_Entrada", "Nodo_Salida"]:
            ocupacion[rec_actual] = ocupacion.get(rec_actual, 0) + personas
            
        if rec_destino and rec_destino != rec_actual and rec_destino not in ["Nodo_Entrada", "Nodo_Salida"]:
            ocupacion[rec_destino] = ocupacion.get(rec_destino, 0) + max(1, int(personas * 0.6))
            
    return ocupacion

def calcular_trafico_por_arista(grafo, excluir_id: str = "") -> Dict[Tuple[str, str], int]:
    """
    Rastrea cuántas personas van caminando en cada sendero (u -> v) únicamente
    cuando están en tránsito real de un nodo hacia otro.
    """
    limpiar_sesiones_expiradas()
    trafico_dirigido: Dict[Tuple[str, str], int] = {}

    for sid, datos in sesiones_activas.items():
        if sid == excluir_id:
            continue
        personas = datos.get("personas", 1)
        actual = datos.get("actual", "")
        destino = datos.get("destino", "")

        # Solo penalizamos la arista si el grupo realmente se está desplazando hacia un destino
        if actual and destino and actual != destino and actual in grafo.nodes and destino in grafo.nodes:
            try:
                camino = nx.shortest_path(grafo, source=actual, target=destino, weight="distancia")
                num_tramos = len(camino) - 1
                for i in range(num_tramos):
                    u = camino[i]
                    v = camino[i + 1]
                    # Penalizamos solo el tramo inmediato por donde va caminando el grupo (máximo 2 aristas adelante)
                    if i < 2:
                        factor = 1.0 if i == 0 else 0.5
                        p_tramo = max(1, int(round(personas * factor)))
                        trafico_dirigido[(u, v)] = trafico_dirigido.get((u, v), 0) + p_tramo
            except nx.NetworkXNoPath:
                pass

    return trafico_dirigido
# --- INICIO DE FASTAPI ---
app = FastAPI()

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)
app.add_middleware(GZipMiddleware, minimum_size=1000)

class PayloadVisitante(BaseModel):
    tiempo_elegido: str
    intereses: List[str]
    compania: str
    requiere_accesibilidad: bool
    nodos_rechazados: List[str] = []

class PulsoPresencia(BaseModel):
    id_sesion: str
    compania: str
    cantidad_personas: int = 0
    recinto_actual: str = ""
    recinto_destino: str = ""
    timestamp: float = 0.0

class CierreSesion(BaseModel):
    id_sesion: str

class CalificacionRuta(BaseModel):
    estrellas: int
    nodos_visitados: List[str]

class MetricaZoo(BaseModel):
    evento: str
    recinto: str
    duracion: float
    timestamp: float

# --- EL TRADUCTOR DE DATOS ---
def interpretar_perfil(datos: PayloadVisitante):
    tiempo_minutos = 60
    max_paradas_meta = 7
    if datos.tiempo_elegido == "40 Min":
        tiempo_minutos = 40
        max_paradas_meta = 5
    elif datos.tiempo_elegido == "1h":
        tiempo_minutos = 60
        max_paradas_meta = 7
    elif datos.tiempo_elegido == "2h":
        tiempo_minutos = 120
        max_paradas_meta = 11
    elif datos.tiempo_elegido == "+3h":
        tiempo_minutos = 180
        max_paradas_meta = 15
    
    comp_norm = normalizar_texto(datos.compania)
    velocidad_m_min = 80
    if "adultos mayores" in comp_norm: velocidad_m_min = 40
    elif "excursion escolar" in comp_norm: velocidad_m_min = 45
    elif "familia" in comp_norm: velocidad_m_min = 50
    elif "jovenes" in comp_norm: velocidad_m_min = 85
    elif "solo" in comp_norm: velocidad_m_min = 90
        
    distancia_maxima_metros = tiempo_minutos * velocidad_m_min
    tamano_grupo = obtener_peso_compania(datos.compania)
    
    return {
        "minutos_disponibles": tiempo_minutos,
        "max_paradas_meta": max_paradas_meta,
        "velocidad": velocidad_m_min,
        "presupuesto_distancia_m": distancia_maxima_metros,
        "intereses": datos.intereses,
        "accesibilidad": datos.requiere_accesibilidad,
        "compania": datos.compania,
        "tamano_grupo": tamano_grupo,
        "nodos_rechazados": datos.nodos_rechazados
    }

# --- EL CEREBRO DE BÚSQUEDA (NODOS + ARISTAS + EVASIÓN ESTRICTA DE COLISIONES) ---
def calcular_ruta_optima(grafo, perfil, nodo_inicio, nodo_fin):
    ocupacion_actual = calcular_ocupacion_por_recinto()
    trafico_aristas = calcular_trafico_por_arista(grafo)
    rechazados = perfil.get("nodos_rechazados", [])
    es_reintento = len(rechazados) > 0
    
    print(f"Trazando ruta inteligente | Recintos ocupados: {ocupacion_actual} | Aristas con flujo: {trafico_aristas}")
    
    if nodo_inicio not in grafo.nodes or nodo_fin not in grafo.nodes:
        return {"ruta_tour": [nodo_inicio], "ruta_salida": [nodo_fin]}
        
    memoria_ia = {}
    with lock_memoria_ia:
        if os.path.exists("memoria_ia.json"):
            try:
                with open("memoria_ia.json", "r", encoding="utf-8") as f:
                    memoria_ia = json.load(f)
            except (json.JSONDecodeError, ValueError):
                memoria_ia = {}

    comp_norm = normalizar_texto(perfil.get("compania", ""))
    tamano_mi_grupo = perfil.get("tamano_grupo", 1)
    
    if "adultos mayores" in comp_norm:
        peso_distancia = 1.0
        peso_popularidad = 2
        peso_aglomeracion = 15.0
    elif "excursion escolar" in comp_norm:
        peso_distancia = 0.8
        peso_popularidad = 10
        peso_aglomeracion = 28.0
    elif "familia" in comp_norm:
        peso_distancia = 0.8
        peso_popularidad = 15
        peso_aglomeracion = 14.0
    else:
        peso_distancia = 0.5
        peso_popularidad = 35
        peso_aglomeracion = 8.0

    # FUNCIÓN DE PESO DINÁMICO POR ARISTA (CAMINOS Y CONTRAFLUJO)
    def peso_arista_dinamico(u, v, attrs):
        dist_base = attrs.get("distancia", 10.0)

        # Modulación con coeficiente de atención alpha_ij aprendido por la GAT
        alpha_gat = pesos_gat.get("atencion_aristas", {}).get(f"{u}|{v}", 0.5)
        dist_base = dist_base * max(0.75, 1.15 - (alpha_gat * 0.4))

# Modulación con coeficiente de atención alpha_ij aprendido por la GAT
        alpha_gat = pesos_gat.get("atencion_aristas", {}).get(f"{u}|{v}", 0.5)
        dist_base = dist_base * max(0.75, 1.15 - (alpha_gat * 0.4))
        
        personas_mismo_sentido = trafico_aristas.get((u, v), 0)
        personas_contraflujo = trafico_aristas.get((v, u), 0)
        # También penalizamos si el nodo de paso 'v' está lleno de gente estorbando el paso
        personas_nodo_paso = ocupacion_actual.get(v, 0)
        
        total_en_camino = personas_mismo_sentido + personas_contraflujo
        if total_en_camino == 0 and personas_nodo_paso == 0:
            return dist_base
            
        recargo_camino = (
            (personas_mismo_sentido * peso_aglomeracion * FACTOR_MISMO_SENTIDO) +
            (personas_contraflujo * peso_aglomeracion * FACTOR_CONTRAFLUJO) +
            (personas_nodo_paso * peso_aglomeracion * 0.8)
        )
        
        # Si cruzar por esta arista junta demasiada gente o hay contraflujo con un grupo mediano/grande
        if (total_en_camino + tamano_mi_grupo) >= UMBRAL_CONGESTION_CAMINO:
            recargo_camino += 1200.0
            if personas_contraflujo > 0:
                recargo_camino += 1500.0 # Choque frontal bloqueado
                
        return dist_base + recargo_camino

    def evaluar_tramo_dinamico(origen: str, destino: str) -> Tuple[float, float, bool]:
        """
        Busca el camino más despejado en el grafo.
        Retorna: (costo_dinamico, distancia_fisica_m, tiene_colision_inevitable)
        """
        camino = nx.shortest_path(grafo, source=origen, target=destino, weight=peso_arista_dinamico)
        costo_dinamico = 0.0
        distancia_fisica = 0.0
        colision_inevitable = False
        
        for i in range(len(camino) - 1):
            u, v = camino[i], camino[i + 1]
            attrs = grafo[u][v]
            d_base = attrs.get("distancia", 10.0)
            c_arista = peso_arista_dinamico(u, v, attrs)
            
            costo_dinamico += c_arista
            distancia_fisica += d_base
            # Si aún tomando el mejor camino alternativo del grafo, una arista tiene recargo >= 1000, hay colisión
            if (c_arista - d_base) >= 1000.0:
                colision_inevitable = True
                
        return costo_dinamico, distancia_fisica, colision_inevitable

    # 1. CONSTRUCCIÓN DE BOLSAS ESTRICTAMENTE POR LOS INTERESES DEL USUARIO
    bolsas_por_categoria = {}

    for interes in perfil["intereses"]:
        interes_norm = normalizar_texto(interes)
        if not interes_norm:
            continue
            
        candidatos_categoria = []
        for nombre_nodo, info in base_datos_animales.items():
            if nombre_nodo not in grafo.nodes or not es_parada_valida_tour(nombre_nodo, info):
                continue
                
            categorias_nodo = [normalizar_texto(cat) for cat in info.get("categorias", [])]
            nombre_of = normalizar_texto(info.get("nombre_oficial", ""))
            nombre_nd = normalizar_texto(nombre_nodo)
            datos_alias = info.get("alias", [])
            alias = normalizar_texto(" ".join(datos_alias)) if isinstance(datos_alias, list) else normalizar_texto(str(datos_alias))
                
            coincidencia = any((interes_norm in cat or cat in interes_norm) for cat in categorias_nodo)
            if not coincidencia and es_museo_o_cultural(nombre_nodo, info):
                if interes_norm == "reptiles" and ("cocodrilo" in nombre_nd or "cocodrilo" in nombre_of or "herpentario" in nombre_nd):
                    coincidencia = True
                    
            if coincidencia or interes_norm in nombre_of or interes_norm in alias:
                candidatos_categoria.append(nombre_nodo)
                
        if len(candidatos_categoria) > 0:
            random.shuffle(candidatos_categoria)
            bolsas_por_categoria[interes] = candidatos_categoria

    if len(bolsas_por_categoria) == 0:
        populares = [n for n in ["Nodo_Jaguar", "Nodo_Cocodrilo", "Nodo_Tapir", "Nodo_Aviario", "Nodo_Vivario"] if n in grafo.nodes]
        random.shuffle(populares)
        bolsas_por_categoria["General"] = populares

    # 2. SELECCIÓN ALEATORIA INTELIGENTE (TOP-K + ESTRICTO A GUSTOS + ANTI-COLISIÓN)
    especies_en_ruta = set()
    seleccionados = []
    amplitud_ruido = 260.0 if es_reintento else 180.0

    def elegir_mejor_de_bolsa(bolsa, origen_actual, permitir_rechazados=False, permitir_congestionados=False, es_semilla_inicial=False, categoria_actual=""):
        opciones_validas = []
        
        for cand in bolsa:
            if cand in seleccionados:
                continue
                
            clave_esp = obtener_clave_especie(cand, base_datos_animales.get(cand, {}))
            if clave_esp in especies_en_ruta:
                continue
                
            esta_rechazado = cand in rechazados
            if esta_rechazado and not permitir_rechazados:
                continue
                
            try:
                costo_camino, dist_fisica, hay_colision_camino = evaluar_tramo_dinamico(origen_actual, cand)
                personas_en_recinto = ocupacion_actual.get(cand, 0)
                nodo_saturado = (personas_en_recinto + tamano_mi_grupo) >= UMBRAL_CONGESTION_RECINTO and personas_en_recinto > 0
                
                if not permitir_congestionados and (nodo_saturado or hay_colision_camino):
                    continue
                    
                prestigio = memoria_ia.get(cand, {}).get("puntuacion", 0)
                penalizacion_multitud_nodo = personas_en_recinto * peso_aglomeracion
                if nodo_saturado:
                    penalizacion_multitud_nodo += 1500.0
                    
                # Si reutilizamos rechazados (porque se agotaron los inéditos), penalizamos más los rechazados más recientes
                penalizacion_rechazo = 0.0
                if esta_rechazado:
                    orden_rechazo = rechazados.index(cand) + 1
                    penalizacion_rechazo = 400.0 + (orden_rechazo * 60.0)
                    
                # En la primera parada bajamos el peso de la distancia para no empezar siempre pegado a la entrada
                # En la primera parada bajamos el peso de la distancia para no empezar siempre pegado a la entrada
                factor_dist = (peso_distancia * 0.25) if es_semilla_inicial else peso_distancia
                ruido = random.uniform(-amplitud_ruido, amplitud_ruido)
                cat_norm = normalizar_texto(categoria_actual)
                afinidad_gat = pesos_gat.get("afinidad_nodal", {}).get(cand, {}).get(cat_norm, 0.5)
                bono_gat = afinidad_gat * 45.0

                atractivo = (costo_camino * factor_dist) - (prestigio * peso_popularidad) - bono_gat + penalizacion_multitud_nodo + penalizacion_rechazo + ruido
                
                opciones_validas.append((atractivo, cand, dist_fisica))
            except nx.NetworkXNoPath:
                continue

        if not opciones_validas:
            return None, 0.0

        opciones_validas.sort(key=lambda x: x[0])
        # Elegimos al azar entre los mejores candidatos (Top-6 en la primera parada, Top-3 en las siguientes)
        top_k = min(len(opciones_validas), 6 if es_semilla_inicial else 3)
        _, mejor_nodo, mejor_dist_fisica = random.choice(opciones_validas[:top_k])
        return mejor_nodo, mejor_dist_fisica

    def registrar_seleccion(nodo, dist_tramo):
        nonlocal distancia_acumulada, nodo_referencia
        seleccionados.append(nodo)
        clave_esp = obtener_clave_especie(nodo, base_datos_animales.get(nodo, {}))
        especies_en_ruta.add(clave_esp)
        distancia_acumulada += (dist_tramo + costo_observacion_m)
        nodo_referencia = nodo

    # 3. SELECCIÓN POR RONDAS (100% RESPETANDO LAS CATEGORÍAS ELEGIDAS)
    nodo_referencia = nodo_inicio
    distancia_acumulada = 0.0
    presupuesto = perfil["presupuesto_distancia_m"]
    max_paradas = perfil["max_paradas_meta"]
    minutos_observacion_por_animal = 5
    costo_observacion_m = minutos_observacion_por_animal * perfil["velocidad"]
    
    categorias_activas = list(bolsas_por_categoria.keys())
    random.shuffle(categorias_activas)
    
    # --- RONDA 1: Garantiza al menos 1 animal aleatorio de cada categoría elegida ---
    for i, cat in enumerate(categorias_activas):
        es_semilla = (i == 0)
        ganador, dist_ganador = elegir_mejor_de_bolsa(
            bolsas_por_categoria[cat], nodo_referencia,
            permitir_rechazados=False, permitir_congestionados=False, es_semilla_inicial=es_semilla,
            categoria_actual=cat
        )
        if ganador is None:
            ganador, dist_ganador = elegir_mejor_de_bolsa(
                bolsas_por_categoria[cat], nodo_referencia,
                permitir_rechazados=True, permitir_congestionados=False, es_semilla_inicial=es_semilla,
                categoria_actual=cat
            )
        if ganador is not None:
            registrar_seleccion(ganador, dist_ganador)

    # --- RONDAS EXTRA (Primero inéditos; si se agotan en reintentos, rota dentro de las MISMAS categorías) ---
    presupuesto_agotado = False
    for permitir_reciclar in [False, True]:
        while not presupuesto_agotado and len(seleccionados) < max_paradas:
            se_agrego_alguno = False
            for cat in categorias_activas:
                if len(seleccionados) >= max_paradas:
                    break
                ganador, dist_ganador = elegir_mejor_de_bolsa(
                    bolsas_por_categoria[cat], nodo_referencia,
                    permitir_rechazados=permitir_reciclar, permitir_congestionados=False,
                    categoria_actual=cat
                )
                if ganador is None:
                    continue
                try:
                    _, dist_salida, _ = evaluar_tramo_dinamico(ganador, nodo_fin)
                except nx.NetworkXNoPath:
                    dist_salida = 0.0
                    
                if (distancia_acumulada + dist_ganador + costo_observacion_m + dist_salida) <= presupuesto:
                    registrar_seleccion(ganador, dist_ganador)
                    se_agrego_alguno = True
                else:
                    presupuesto_agotado = True
                    break
            if not se_agrego_alguno:
                break

    # Respaldo de emergencia solo si todos los caminos de esa categoría estuvieran congestionados
    if len(seleccionados) == 0:
        for cat in categorias_activas:
            ganador, dist_ganador = elegir_mejor_de_bolsa(
                bolsas_por_categoria[cat], nodo_referencia,
                permitir_rechazados=True, permitir_congestionados=True,
                categoria_actual=cat
            )
            if ganador is not None:
                registrar_seleccion(ganador, dist_ganador)

    # 4. ORDENAMIENTO GEOGRÁFICO PROGRESIVO Y ANTI-COLISIÓN
    itinerario_ordenado = []
    pendientes_por_ordenar = seleccionados.copy()
    actual = nodo_inicio
    primer_rechazado = rechazados[0] if len(rechazados) > 0 else None
    
    while len(pendientes_por_ordenar) > 0:
        mas_conveniente = None
        menor_costo = float('inf')
        for p in pendientes_por_ordenar:
            try:
                costo_camino_dinamico, _, hay_colision = evaluar_tramo_dinamico(actual, p)
            except nx.NetworkXNoPath:
                costo_camino_dinamico = 999999.0
                hay_colision = True
                
            personas_ahi = ocupacion_actual.get(p, 0)
            recargo_congestion_nodo = 0.0
            if personas_ahi >= UMBRAL_CONGESTION_RECINTO or (personas_ahi + tamano_mi_grupo) >= UMBRAL_CONGESTION_RECINTO:
                recargo_congestion_nodo = 1500.0 + (personas_ahi * 20.0)
            if hay_colision:
                recargo_congestion_nodo += 2000.0
                
            recargo_variedad_inicio = 0.0
            if len(itinerario_ordenado) == 0 and es_reintento:
                if p == primer_rechazado or p == rechazados[-1]:
                    recargo_variedad_inicio += 400.0
                elif p in rechazados:
                    recargo_variedad_inicio += 200.0
                recargo_variedad_inicio += random.uniform(0, 90.0)
                
            costo_total = costo_camino_dinamico + recargo_congestion_nodo + recargo_variedad_inicio
            if costo_total < menor_costo:
                menor_costo = costo_total
                mas_conveniente = p
                
        if mas_conveniente is None:
            mas_conveniente = pendientes_por_ordenar[0]
        itinerario_ordenado.append(mas_conveniente)
        pendientes_por_ordenar.remove(mas_conveniente)
        actual = mas_conveniente

    ruta_tour = [nodo_inicio] + itinerario_ordenado
    ruta_salida = [nodo_fin]
            
    print(f"Ruta Crowd-Aware Final ({len(itinerario_ordenado)} paradas): {itinerario_ordenado}")
    
    return {
        "ruta_tour": ruta_tour,
        "ruta_salida": ruta_salida
    }

# --- ENDPOINT: ACTUALIZAR PRESENCIA EN TIEMPO REAL ---
@app.post("/actualizar_presencia")
def actualizar_presencia(pulso: PulsoPresencia):
    prev = sesiones_activas.get(pulso.id_sesion, {})
    prev_actual = prev.get("actual", "")
    prev_anterior = prev.get("anterior", "")

    # Si el visitante va caminando entre dos nodos y 'recinto_actual' viene vacío,
    # conservamos su último nodo conocido para que NUNCA desaparezca de los senderos.
    nuevo_actual = pulso.recinto_actual if pulso.recinto_actual != "" else prev_actual
    nuevo_anterior = prev_actual if (pulso.recinto_actual != "" and pulso.recinto_actual != prev_actual) else prev_anterior

    personas = pulso.cantidad_personas if pulso.cantidad_personas > 0 else obtener_peso_compania(pulso.compania)

    sesiones_activas[pulso.id_sesion] = {
        "compania": pulso.compania,
        "personas": personas,
        "actual": nuevo_actual,
        "anterior": nuevo_anterior,
        "destino": pulso.recinto_destino,
        "last_seen": time.time()
    }
    
    ocupacion = calcular_ocupacion_por_recinto(excluir_id=pulso.id_sesion)
    trafico = calcular_trafico_por_arista(grafo_zoomat, excluir_id=pulso.id_sesion)
    trafico_legible = {f"{u} -> {v}": cant for (u, v), cant in trafico.items()}
    return {
        "status": "ok",
        "ocupacion_actual": ocupacion,
        "trafico_por_camino": trafico_legible
    }

# --- ENDPOINT: CERRAR SESIÓN Y DESCONTAR VISITANTES AL INSTANTE ---
@app.post("/cerrar_sesion")
def cerrar_sesion(datos: CierreSesion):
    if datos.id_sesion in sesiones_activas:
        del sesiones_activas[datos.id_sesion]
        print(f"Sesión cerrada: {datos.id_sesion} descontada del conteo activo.")
    return {"status": "ok", "grupos_activos": len(sesiones_activas)}

# --- ENDPOINT LIGERO PARA EL DASHBOARD: SOLO CONTEO DE SESIONES Y PERSONAS ACTIVAS ---
@app.get("/estado_multitudes")
def estado_multitudes():
    limpiar_sesiones_expiradas()
    total_personas = sum(d["personas"] for d in sesiones_activas.values())
    ocupacion = calcular_ocupacion_por_recinto()
    return {
        "grupos_activos": len(sesiones_activas),
        "total_personas_estimadas": total_personas,
        "ocupacion_por_recinto": ocupacion
    }

# --- EL RECEPTOR DE LA PETICIÓN DE RUTA ---
@app.post("/generar_ruta")
def generar_ruta_gnn(datos: PayloadVisitante):
    print("\n" + "="*40)
    print("¡NUEVO VISITANTE DETECTADO!")
    
    perfil = interpretar_perfil(datos)
    
    print(f"Tiempo: {perfil['minutos_disponibles']} min (Meta máx: {perfil['max_paradas_meta']} paradas)")
    print(f"Perfil: {perfil['compania']} (~{perfil['tamano_grupo']} personas)")
    print(f"Velocidad estimada: {perfil['velocidad']} m/min")
    print(f"Intereses: {perfil['intereses']}")
    print(f"Rechazados previos ({len(perfil['nodos_rechazados'])}): {perfil['nodos_rechazados']}")
    print("="*40)
    
    NOMBRE_MARCADOR_INICIO = "Nodo_Entrada" 
    NOMBRE_MARCADOR_FIN = "Nodo_Salida"
    
    rutas_limpias = calcular_ruta_optima(grafo_zoomat, perfil, NOMBRE_MARCADOR_INICIO, NOMBRE_MARCADOR_FIN)
    
    return {
        "status": "exito",
        "ruta_tour": rutas_limpias["ruta_tour"],
        "ruta_salida": rutas_limpias["ruta_salida"]
    }

# --- EL RECEPTOR DE CALIFICACIONES ---
@app.post("/calificar_ruta")
def recibir_calificacion(datos: CalificacionRuta):
    archivo_memoria = "memoria_ia.json"
    
    with lock_memoria_ia:
        memoria = {}
        if os.path.exists(archivo_memoria):
            try:
                with open(archivo_memoria, "r", encoding="utf-8") as f:
                    memoria = json.load(f)
            except (json.JSONDecodeError, ValueError):
                memoria = {}
                
        ajuste_prestigio = 0
        if datos.estrellas >= 4:
            ajuste_prestigio = 1
        elif datos.estrellas <= 2:
            ajuste_prestigio = -1
            
        for nodo in datos.nodos_visitados:
            if nodo in ["Nodo_Entrada", "Nodo_Salida"]: continue 
            if nodo not in memoria:
                memoria[nodo] = {"puntuacion": 0, "veces_visitado": 0}
            memoria[nodo]["puntuacion"] += ajuste_prestigio
            memoria[nodo]["veces_visitado"] += 1
            
        with open(archivo_memoria, "w", encoding="utf-8") as f:
            json.dump(memoria, f, indent=4)
        
    return {"status": "IA ha aprendido de esta experiencia"}

# --- EL RECEPTOR DE MÉTRICAS (SQLITE) ---
@app.post("/registrar_metrica")
def registrar_metrica(datos: MetricaZoo):
    fecha_legible = datetime.fromtimestamp(datos.timestamp).strftime('%Y-%m-%d %H:%M:%S')
    archivo_db = 'metricas_zoomat.db'
    
    try:
        conexion = sqlite3.connect(archivo_db)
        cursor = conexion.cursor()
        
        cursor.execute('''
            CREATE TABLE IF NOT EXISTS telemetria (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                fecha_hora TEXT,
                evento TEXT,
                recinto TEXT,
                duracion_segundos REAL
            )
        ''')
        
        cursor.execute('''
            INSERT INTO telemetria (fecha_hora, evento, recinto, duracion_segundos)
            VALUES (?, ?, ?, ?)
        ''', (fecha_legible, datos.evento, datos.recinto, datos.duracion))
        
        conexion.commit()
        conexion.close()
    except Exception as e:
        print(f"Error crítico al guardar en base de datos: {e}")
        
    return {"status": "Métrica guardada con éxito en la base de datos"}

# --- ENDPOINT: EXTRAER MÉTRICAS PARA EL DASHBOARD ---
@app.get("/obtener_metricas")
@app.get("/api/obtener_metricas")
def obtener_metricas():
    archivo_db = 'metricas_zoomat.db'
    if not os.path.exists(archivo_db):
        return {"error": "Base de datos no encontrada o sin registros."}
        
    try:
        conexion = sqlite3.connect(archivo_db)
        conexion.row_factory = sqlite3.Row 
        cursor = conexion.cursor()
        
        cursor.execute("SELECT * FROM telemetria")
        filas = cursor.fetchall()
        conexion.close()
        
        datos = [dict(fila) for fila in filas]
        return {"status": "ok", "datos": datos}
    except Exception as e:
        return {"error": str(e)}

app.mount("/", StaticFiles(directory="frontend", html=True), name="frontend")