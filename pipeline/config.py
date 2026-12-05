"""Static configuration: governments, sources and area keywords."""
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
DATA = ROOT / "data"
RAW = DATA / "raw"
CURATED = DATA / "curated"
SITE_DATA = ROOT / "site" / "data"

USER_AGENT = "SaidVsDone/0.1 (open-source promise tracker; +https://github.com/markyy8/PoliTruths)"

COUNTRY = {"code": "ES", "name": "España"}

# Spanish governments since 2000. `end: None` marks the government in office.
# Edit this list when a new government is formed.
GOVERNMENTS = [
    {"id": "aznar-2", "name": "Aznar II", "president": "José María Aznar", "party": "PP",
     "start": "2000-04-26", "end": "2004-04-17"},
    {"id": "zapatero-1", "name": "Zapatero I", "president": "José Luis Rodríguez Zapatero", "party": "PSOE",
     "start": "2004-04-17", "end": "2008-04-14"},
    {"id": "zapatero-2", "name": "Zapatero II", "president": "José Luis Rodríguez Zapatero", "party": "PSOE",
     "start": "2008-04-14", "end": "2011-12-21"},
    {"id": "rajoy-1", "name": "Rajoy I", "president": "Mariano Rajoy", "party": "PP",
     "start": "2011-12-21", "end": "2016-11-04"},
    {"id": "rajoy-2", "name": "Rajoy II", "president": "Mariano Rajoy", "party": "PP",
     "start": "2016-11-04", "end": "2018-06-07"},
    {"id": "sanchez-1", "name": "Sánchez I", "president": "Pedro Sánchez", "party": "PSOE",
     "start": "2018-06-07", "end": "2020-01-13"},
    {"id": "sanchez-2", "name": "Sánchez II", "president": "Pedro Sánchez", "party": "PSOE–UP",
     "start": "2020-01-13", "end": "2023-11-21"},
    {"id": "sanchez-3", "name": "Sánchez III", "president": "Pedro Sánchez", "party": "PSOE–Sumar",
     "start": "2023-11-21", "end": None},
    # Not in office yet: PP and Vox won a joint majority on 29 Nov 2026 (provisional
    # count) but no investiture or pact has happened. When the new government is
    # sworn in: set sanchez-3's "end", this entry's "start", and drop "projected".
    {"id": "pp-vox", "name": "PP–Vox", "president": "Alberto Núñez Feijóo (candidato)", "party": "PP–Vox",
     "start": None, "end": None, "projected": True,
     "note": "Tras las elecciones del 29 de noviembre de 2026, PP (132 escaños) y Vox (52) suman mayoría absoluta según el escrutinio provisional. Aún no hay investidura ni acuerdo de gobierno: estas son las promesas de sus programas electorales."},
]

# La Moncloa RSS feeds (each returns only the latest few items, so the
# pipeline must run often and keep what it has already seen).
MONCLOA_BASE = "https://www.lamoncloa.gob.es"
MONCLOA_FEEDS = {
    1: "Presidente: noticias destacadas",
    2: "Ministerios: noticias destacadas",
    15: "Consejo de Ministros: resúmenes",
    16: "Consejo de Ministros: referencias",
    20: "Presidente: noticias",
    42: "Notas de prensa",
}
MONCLOA_REFERENCIAS_INDEX = MONCLOA_BASE + "/consejodeministros/referencias/Paginas/index.aspx"

BOE_SUMARIO = "https://www.boe.es/datosabiertos/api/boe/sumario/{date}"

# Area taxonomy. The first matching area with the most keyword hits wins;
# "legislativo" is added as a second tag whenever the promise is a law.
AREAS = {
    "social": {
        "label": "Social y vivienda",
        "keywords": [
            "vivienda", "alquiler", "pension", "igualdad", "dependencia", "permiso",
            "familia", "infancia", "menor", "discapacidad", "violencia de género",
            "mujer", "jóvenes", "juventud", "cuidados", "ingreso mínimo",
            "pobreza", "aborto", "embarazo", "lgtbi", "migra", "asilo", "consum",
            "cultura", "deporte", "matrimonio",
        ],
    },
    "sanidad": {
        "label": "Sanidad",
        "keywords": [
            "sanidad", "sanitari", "salud", "hospital", "atención primaria",
            "médic", "farmaci", "listas de espera", "eutanasia", "paliativ",
            "salud mental",
        ],
    },
    "educacion": {
        "label": "Educación y ciencia",
        "keywords": [
            "educaci", "universidad", "beca", "escuela", "docente", "investigador",
            "ciencia", "i+d", "formación profesional",
        ],
    },
    "economia": {
        "label": "Economía y empleo",
        "keywords": [
            "impuesto", "fiscal", "tribut", "irpf", "iva", "empleo", "salario", "smi", "trabajador",
            "jornada", "autónomo", "empresa", "pyme", "banca", "financ", "presupuesto", "déficit",
            "deuda", "inversión", "ayudas", "subvenc", "precio", "inflación", "industria",
            "comercio", "turismo", "agricult", "ganader", "pesca", "laboral", "estatuto de los trabajadores",
        ],
    },
    "medioambiente": {
        "label": "Medio ambiente y energía",
        "keywords": [
            "clima", "climátic", "energ", "renovable", "emisiones", "agua", "hídric", "sequía",
            "incendio", "forestal", "biodiversidad", "residuo", "contaminación", "transición ecológica",
            "eléctric", "nuclear", "litoral", "costa", "hidrológic",
        ],
    },
    "infraestructuras": {
        "label": "Transporte e infraestructuras",
        "keywords": [
            "transporte", "tren", "ferroviari", "autobús", "carretera", "aeropuerto", "puerto",
            "movilidad", "infraestructura", "obra pública", "digital", "telecomunic", "internet",
        ],
    },
    "instituciones": {
        "label": "Justicia e instituciones",
        "keywords": [
            "justicia", "judicial", "tribunal", "constitución", "transparencia", "corrupción",
            "administración pública", "funcionari", "empleado público", "elecciones", "electoral",
            "memoria democrática", "libertad religiosa", "senado", "partidos", "amnistía",
        ],
    },
    "seguridad": {
        "label": "Seguridad y defensa",
        "keywords": [
            "defensa", "fuerzas armadas", "ejército", "policía", "guardia civil",
            "frontera", "seguridad ciudadana", "ciberseguridad", "interior", "mili", "servicio militar",
        ],
    },
    "exterior": {
        "label": "Política exterior",
        "keywords": [
            "unión europea", "otan", "internacional", "cooperación", "embajada", "exterior",
            "bilateral", "cumbre", "naciones unidas", "onu", "palestina", "ucrania", "iberoamerica", "irak",
        ],
    },
    "legislativo": {"label": "Legislativo", "keywords": []},
    "otros": {"label": "Otros", "keywords": []},
}

STATUSES = {
    "pending": "Aún no gobierna",
    "achieved": "Cumplida",
    "partial": "Parcial",
    "in_progress": "En curso",
    "not_achieved": "No cumplida",
}

# Matching thresholds (token-set similarity, 0..1).
MATCH_ACHIEVED = 0.55   # BOE law whose subject matches a bill promise
MATCH_EVIDENCE = 0.35   # attach as possible evidence, status unchanged
