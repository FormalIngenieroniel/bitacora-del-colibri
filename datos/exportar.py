#!/usr/bin/env python3
"""Descarga los datos de la Bitácora del Colibrí listos para analizar.

Crea una carpeta con:
  bitacora.xlsx             una hoja por tabla + «diccionario» (para abrir en Excel)
  csv/<hoja>.csv            separados por comas, UTF-8 (Power BI, Google Sheets, R, Python)
  parquet/<hoja>.parquet    conserva los tipos (pandas, R, DuckDB, Power BI); solo si está pyarrow

Uso:
  pip install "psycopg[binary]>=3.1,<4" "openpyxl>=3.1,<4" pyarrow
  PowerShell:  $env:DATABASE_URL = "postgresql://usuario:clave@servidor:5432/base"
  bash:        export DATABASE_URL="postgresql://usuario:clave@servidor:5432/base"
  python exportar.py [carpeta]

Basta un usuario de solo lectura con el rol bitacora_analista. Si las tablas
están en otro esquema, agreguen ?options=-csearch_path%3Dnombre a la URL.
Por defecto todo queda en ~/bitacora-exportes/AAAA-MM-DD_HHMM, nunca dentro de
la carpeta de la web, para que los datos no terminen publicados en el hosting.
"""
from __future__ import annotations

import csv
import datetime as dt
import json
import os
import sys
import uuid
from pathlib import Path

try:
    import psycopg  # psycopg 3
except ImportError:  # también sirve psycopg2
    try:
        import psycopg2 as psycopg
    except ImportError:
        sys.exit('Falta el conector de PostgreSQL:  pip install "psycopg[binary]"')

try:
    from openpyxl import Workbook
    from openpyxl.cell.cell import ILLEGAL_CHARACTERS_RE
    from openpyxl.styles import Font
    from openpyxl.utils import get_column_letter
except ImportError:
    sys.exit("Falta openpyxl:  pip install openpyxl")

try:
    import pyarrow as pa
    import pyarrow.parquet as pq
except ImportError:
    pa = pq = None

# hoja → (vista o tabla de donde sale, consulta)
HOJAS = {
    "respuestas": ("v_respuestas", "SELECT * FROM v_respuestas ORDER BY fecha_hora, respuesta_id, pregunta_codigo, opcion_codigo"),
    "cantos": ("v_cantos", "SELECT * FROM v_cantos ORDER BY fecha_hora"),
    "trinos": ("v_trinos", "SELECT * FROM v_trinos ORDER BY fecha_hora"),
    "participantes": ("v_participantes", "SELECT * FROM v_participantes ORDER BY fecha_hora"),
    "conteo_pais_pregunta": ("v_conteo_pais_pregunta",
                             "SELECT * FROM v_conteo_pais_pregunta ORDER BY pregunta_codigo, pais, respuesta"),
    "escuchas_entre_paises": ("v_escuchas_entre_paises",
                              "SELECT * FROM v_escuchas_entre_paises ORDER BY escuchas DESC, pais_que_escucha, pais_que_canta"),
    "eventos": ("v_eventos", "SELECT * FROM v_eventos ORDER BY fecha_hora"),
    "preguntas": ("preguntas", "SELECT codigo, bloque, tipo, texto_es, texto_en, arbol_es, escala_etiquetas_es, orden, activa "
                               "FROM preguntas ORDER BY orden"),
    "opciones": ("opciones", "SELECT pregunta_codigo, codigo, texto_es, texto_en, orden FROM opciones ORDER BY pregunta_codigo, orden"),
}
WEB = Path(__file__).resolve().parent.parent


def destino() -> Path:
    base = Path(sys.argv[1]).expanduser() if len(sys.argv) > 1 else Path.home() / "bitacora-exportes"
    carpeta = (base / dt.datetime.now().strftime("%Y-%m-%d_%H%M")).resolve()
    if carpeta == WEB or WEB in carpeta.parents:
        sys.exit(f"No exporto dentro de la carpeta de la web ({WEB}): se publicaría con ella. Elijan otra carpeta.")
    return carpeta


def para_excel(v):
    if v is None:
        return None
    if isinstance(v, uuid.UUID):
        return str(v)
    if isinstance(v, str):
        return ILLEGAL_CHARACTERS_RE.sub("", v)
    if isinstance(v, dt.datetime) and v.tzinfo is not None:
        return v.isoformat()            # las vistas ya entregan la hora de Colombia sin zona
    if isinstance(v, (list, tuple)):
        return "; ".join(map(str, v))
    if isinstance(v, dict):
        return json.dumps(v, ensure_ascii=False)
    return v


def para_csv(v):
    if v is None:
        return ""
    if isinstance(v, bool):
        return "true" if v else "false"
    if isinstance(v, dt.datetime):
        return v.replace(microsecond=0).isoformat(sep=" ")
    if isinstance(v, dt.date):
        return v.isoformat()
    if isinstance(v, (list, tuple)):
        return "; ".join(map(str, v))
    return str(v)


def para_parquet(v):
    return str(v) if isinstance(v, uuid.UUID) else v


def hoja_excel(libro, titulo, columnas, filas):
    hoja = libro.create_sheet(titulo)
    hoja.append(columnas)
    for celda in hoja[1]:
        celda.font = Font(bold=True)
    for n, fila in enumerate(filas, start=2):
        for c, valor in enumerate(fila, start=1):
            celda = hoja.cell(row=n, column=c, value=para_excel(valor))
            if isinstance(celda.value, str) and celda.value.startswith("="):
                celda.data_type = "s"   # un texto que empieza con «=» es texto, no una fórmula
    hoja.freeze_panes = "A2"
    if filas:
        hoja.auto_filter.ref = f"A1:{get_column_letter(len(columnas))}{len(filas) + 1}"
    for c, nombre in enumerate(columnas, start=1):
        largo = max([len(nombre)] + [len(para_csv(f[c - 1])) for f in filas[:300]])
        hoja.column_dimensions[get_column_letter(c)].width = min(max(largo + 2, 8), 60)


def main():
    url = os.environ.get("DATABASE_URL")
    if not url:
        sys.exit("Falta DATABASE_URL (ver las instrucciones al inicio de este archivo).")
    carpeta = destino()
    (carpeta / "csv").mkdir(parents=True, exist_ok=True)
    if pa is not None:
        (carpeta / "parquet").mkdir(exist_ok=True)

    libro = Workbook()
    dicc = libro.active
    dicc.title = "diccionario"
    resumen = []
    with psycopg.connect(url) as conn:
        cur = conn.cursor()
        # una sola foto de la base para todas las hojas, sin escribir nada
        cur.execute("SET TRANSACTION ISOLATION LEVEL REPEATABLE READ, READ ONLY")
        cur.execute("SELECT to_char(now() AT TIME ZONE 'America/Bogota', 'YYYY-MM-DD HH24:MI')")
        cuando = cur.fetchone()[0]
        dicc.append(["Bitácora del Colibrí · datos exportados", f"{cuando} (hora de Colombia)"])
        dicc.append([])
        dicc.append(["hoja", "columna", "tipo", "qué es"])
        for celda in dicc[3]:
            celda.font = Font(bold=True)

        for titulo, (origen, consulta) in HOJAS.items():
            cur.execute(consulta)
            columnas = [d.name for d in cur.description]
            filas = cur.fetchall()
            resumen.append((titulo, len(filas)))

            hoja_excel(libro, titulo, columnas, filas)
            with open(carpeta / "csv" / f"{titulo}.csv", "w", newline="", encoding="utf-8-sig") as f:
                w = csv.writer(f)
                w.writerow(columnas)
                w.writerows([para_csv(v) for v in fila] for fila in filas)
            if pa is not None:
                tabla = pa.table({c: [para_parquet(f[i]) for f in filas] for i, c in enumerate(columnas)})
                pq.write_table(tabla, carpeta / "parquet" / f"{titulo}.parquet")

            cur.execute("SELECT obj_description(to_regclass(%s), 'pg_class')", (origen,))
            dicc.append([titulo, "", "", cur.fetchone()[0] or ""])
            cur.execute("""SELECT a.attname, format_type(a.atttypid, a.atttypmod), col_description(a.attrelid, a.attnum)
                             FROM pg_attribute a
                            WHERE a.attrelid = to_regclass(%s) AND a.attnum > 0 AND NOT a.attisdropped""", (origen,))
            info = {nombre: (tipo, nota) for nombre, tipo, nota in cur.fetchall()}
            for c in columnas:
                tipo, nota = info.get(c, ("", ""))
                dicc.append(["", c, tipo, nota or ""])
    for letra, ancho in zip("ABCD", (24, 30, 26, 100)):
        dicc.column_dimensions[letra].width = ancho
    libro.save(carpeta / "bitacora.xlsx")

    print(f"Listo: {carpeta}")
    for titulo, n in resumen:
        print(f"  {titulo:<24}{n:>8} filas")
    if pa is None:
        print("  (sin Parquet: instalen pyarrow si lo quieren)")


if __name__ == "__main__":
    main()
