-- =====================================================================
--  Bitácora del Colibrí · esquema de la base de datos
--  PostgreSQL (probado en la versión 16).
--
--  Orden de instalación:  1) este archivo   2) catalogos.sql
--  Se puede volver a correr: crea lo que falta y reemplaza funciones y
--  vistas. Si después cambia una tabla, hagan una migración aparte.
--  La explicación completa está en LEEME.md (misma carpeta).
-- =====================================================================

SET client_encoding = 'UTF8';
SET client_min_messages = warning;
SET search_path = public, pg_temp;      -- para usar otro esquema, cámbienlo solo aquí

BEGIN;

-- ---------------------------------------------------------------------
-- 1. CATÁLOGOS
--    Códigos estables y textos en español e inglés. Las respuestas guardan
--    el código, nunca el texto: así una misma pregunta respondida en
--    español o en inglés queda junta. Se llenan con catalogos.sql, que se
--    genera desde listen-data.js y map-data.js (generar-catalogos.mjs).
-- ---------------------------------------------------------------------

CREATE TABLE IF NOT EXISTS paises (
  codigo     text PRIMARY KEY CHECK (codigo ~ '^[A-Z]{2}$'),   -- ISO 3166-1 alfa-2; XX = «Otro país»
  iso3       text CHECK (iso3 ~ '^[A-Z]{3}$'),                 -- para los mapas de Power BI, Looker, etc.
  nombre_es  text NOT NULL,
  nombre_en  text NOT NULL,
  subregion  text NOT NULL CHECK (subregion IN ('Norteamérica', 'Centroamérica', 'Caribe', 'Sudamérica', 'Otro'))
);

CREATE TABLE IF NOT EXISTS roles (
  codigo     text PRIMARY KEY,                                  -- joven, rover, dirigente, otro
  nombre_es  text NOT NULL,
  nombre_en  text NOT NULL,
  orden      smallint NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS preguntas (
  codigo               text PRIMARY KEY,           -- palma … ceiba, kronos, propuesta, section, map, tool, expect
  bloque               text NOT NULL CHECK (bloque IN ('arbol', 'cronosaurio', 'mapa', 'trinos')),
  tipo                 text NOT NULL CHECK (tipo IN ('abierta', 'opcion_unica', 'opcion_multiple', 'escala')),
  texto_es             text NOT NULL,
  texto_en             text NOT NULL,
  arbol                text,                       -- árbol donde vive la respuesta (kronos = guarida del cronosaurio)
  arbol_es             text,
  arbol_en             text,
  escala_min           smallint,
  escala_max           smallint,
  escala_etiquetas_es  text,                       -- «1 = Poco útil · 5 = Muy útil»
  escala_etiquetas_en  text,
  orden                smallint NOT NULL DEFAULT 0,
  activa               boolean NOT NULL DEFAULT true,
  CHECK ((tipo = 'escala') = (escala_min IS NOT NULL AND escala_max IS NOT NULL))
);

CREATE TABLE IF NOT EXISTS pistas (                -- las preguntas guía que se pueden elegir al cantar
  codigo           text PRIMARY KEY,               -- palma.1 …; proyecto.1 … (cuando el canto llega desde un proyecto)
  pregunta_codigo  text NOT NULL REFERENCES preguntas (codigo),
  contexto         text NOT NULL DEFAULT 'arbol' CHECK (contexto IN ('arbol', 'proyecto')),
  orden            smallint NOT NULL,
  texto_es         text NOT NULL,
  texto_en         text NOT NULL,
  UNIQUE (pregunta_codigo, codigo)
);

CREATE TABLE IF NOT EXISTS opciones (              -- opciones de los trinos de selección
  pregunta_codigo  text NOT NULL REFERENCES preguntas (codigo),
  codigo           text NOT NULL,
  texto_es         text NOT NULL,
  texto_en         text NOT NULL,
  orden            smallint NOT NULL DEFAULT 0,
  PRIMARY KEY (pregunta_codigo, codigo)
);

CREATE TABLE IF NOT EXISTS regiones (              -- departamentos del mapa y Bogotá D. C.
  codigo     text PRIMARY KEY,                     -- AMA, ANT, … (los mismos del mapa)
  nombre_es  text NOT NULL,
  nombre_en  text NOT NULL
);

CREATE TABLE IF NOT EXISTS ods (
  numero     smallint PRIMARY KEY CHECK (numero BETWEEN 1 AND 17),
  nombre_es  text NOT NULL,
  nombre_en  text NOT NULL
);

CREATE TABLE IF NOT EXISTS proyectos (
  codigo         text PRIMARY KEY,                 -- MET-1, DC-3 … (ver LEEME: fijarlo antes de usar datos reales)
  region_codigo  text NOT NULL REFERENCES regiones (codigo),
  nombre_es      text NOT NULL,
  nombre_en      text NOT NULL,
  ciudad         text,
  anio           smallint
);

CREATE TABLE IF NOT EXISTS proyectos_ods (
  proyecto_codigo  text NOT NULL REFERENCES proyectos (codigo) ON UPDATE CASCADE ON DELETE CASCADE,
  ods_numero       smallint NOT NULL REFERENCES ods (numero),
  PRIMARY KEY (proyecto_codigo, ods_numero)
);

-- ---------------------------------------------------------------------
-- 2. LO QUE LLEGA DESDE LA WEB
--    Los id los crea el navegador (crypto.randomUUID): si un envío se
--    repite por mala conexión, no se duplica. Nada se borra al retirar u
--    ocultar: queda marcado con fecha o estado.
-- ---------------------------------------------------------------------

CREATE TABLE IF NOT EXISTS participantes (         -- quien se presenta en «¿Quién llega al bosque?»
  id              uuid PRIMARY KEY,
  dispositivo_id  uuid NOT NULL,                   -- id anónimo del navegador (localStorage); no es la IP
  nombre          text NOT NULL CHECK (char_length(btrim(nombre)) BETWEEN 1 AND 40),
  pais_codigo     text NOT NULL REFERENCES paises (codigo),
  rol_codigo      text REFERENCES roles (codigo),  -- vacío si no eligió rol
  idioma          text NOT NULL CHECK (idioma IN ('es', 'en')),
  creado_en       timestamptz NOT NULL DEFAULT now(),
  actualizado_en  timestamptz
);

CREATE TABLE IF NOT EXISTS cantos (                -- respuestas abiertas: los 5 árboles, el cronosaurio y las propuestas del mapa
  id               uuid PRIMARY KEY,
  participante_id  uuid NOT NULL REFERENCES participantes (id),
  pregunta_codigo  text NOT NULL REFERENCES preguntas (codigo),
  pregunta_texto   text NOT NULL CHECK (char_length(pregunta_texto) <= 300),  -- la pregunta tal como la vio
  pista_codigo     text,                           -- la pista que eligió, si eligió una
  texto            text NOT NULL CHECK (char_length(btrim(texto)) BETWEEN 2 AND 400),
  idioma           text NOT NULL CHECK (idioma IN ('es', 'en')),
  traduccion       text,                           -- opcional: el canto en el otro idioma
  proyecto_codigo  text REFERENCES proyectos (codigo) ON UPDATE CASCADE,  -- llegó desde «Dejar mi nota»
  region_codigo    text REFERENCES regiones (codigo),                     -- llegó desde «Proponer un proyecto»
  aviso_version    text NOT NULL CHECK (char_length(aviso_version) BETWEEN 1 AND 40),
  estado           text NOT NULL DEFAULT 'pendiente'
                   CHECK (estado IN ('pendiente', 'publicado', 'oculto', 'spam')),
  moderado_en      timestamptz,
  creado_en        timestamptz NOT NULL DEFAULT now(),   -- cuándo lo escribió (hora del navegador, validada)
  recibido_en      timestamptz NOT NULL DEFAULT now(),   -- cuándo llegó a la base
  retirado_en      timestamptz,                    -- la persona lo quitó del bosque: no se muestra ni se analiza
  FOREIGN KEY (pregunta_codigo, pista_codigo) REFERENCES pistas (pregunta_codigo, codigo),
  CHECK (proyecto_codigo IS NULL OR region_codigo IS NULL)
);

CREATE TABLE IF NOT EXISTS trinos (                -- una vuelta a los trinos rápidos
  id               uuid PRIMARY KEY,
  participante_id  uuid REFERENCES participantes (id),  -- vacío si respondió sin presentarse
  dispositivo_id   uuid NOT NULL,
  idioma           text NOT NULL CHECK (idioma IN ('es', 'en')),
  creado_en        timestamptz NOT NULL DEFAULT now(),
  recibido_en      timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS trinos_respuestas (     -- una fila por respuesta; en «expect», una por opción elegida
  id               bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  trino_id         uuid NOT NULL REFERENCES trinos (id) ON DELETE CASCADE,
  pregunta_codigo  text NOT NULL REFERENCES preguntas (codigo),
  opcion_codigo    text,                           -- trinos de selección
  valor            smallint,                       -- trinos de escala (1 a 5)
  FOREIGN KEY (pregunta_codigo, opcion_codigo) REFERENCES opciones (pregunta_codigo, codigo),
  CHECK ((opcion_codigo IS NULL) <> (valor IS NULL))
);

CREATE TABLE IF NOT EXISTS escuchas (              -- «oídos»: qué cantos abrió cada navegador (una vez por canto)
  canto_id         uuid NOT NULL REFERENCES cantos (id) ON DELETE CASCADE,
  dispositivo_id   uuid NOT NULL,
  participante_id  uuid REFERENCES participantes (id) ON DELETE SET NULL,
  creado_en        timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (canto_id, dispositivo_id)
);

CREATE TABLE IF NOT EXISTS eventos (               -- opcional: lo que la gente descubre (no son respuestas)
  id               bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  dispositivo_id   uuid NOT NULL,
  participante_id  uuid REFERENCES participantes (id) ON DELETE SET NULL,
  tipo             text NOT NULL CHECK (tipo IN ('hallazgo', 'foto', 'recuerdo', 'carta')),
  objeto           text NOT NULL CHECK (char_length(objeto) <= 80),
  creado_en        timestamptz NOT NULL DEFAULT now(),
  UNIQUE (dispositivo_id, tipo, objeto)
);

-- ---------------------------------------------------------------------
-- 3. PARA EL ANÁLISIS: temas con que el equipo clasifica los cantos
-- ---------------------------------------------------------------------

CREATE TABLE IF NOT EXISTS temas (
  codigo       text PRIMARY KEY,
  nombre       text NOT NULL,
  descripcion  text
);

CREATE TABLE IF NOT EXISTS cantos_temas (
  canto_id     uuid NOT NULL REFERENCES cantos (id) ON DELETE CASCADE,
  tema_codigo  text NOT NULL REFERENCES temas (codigo) ON UPDATE CASCADE,
  PRIMARY KEY (canto_id, tema_codigo)
);

-- ---------------------------------------------------------------------
-- 4. ÍNDICES
-- ---------------------------------------------------------------------

CREATE INDEX IF NOT EXISTS participantes_dispositivo ON participantes (dispositivo_id);
CREATE INDEX IF NOT EXISTS participantes_pais       ON participantes (pais_codigo);
CREATE INDEX IF NOT EXISTS cantos_participante      ON cantos (participante_id);
CREATE INDEX IF NOT EXISTS cantos_pregunta          ON cantos (pregunta_codigo, creado_en);
CREATE INDEX IF NOT EXISTS cantos_visibles          ON cantos (creado_en DESC) WHERE estado = 'publicado' AND retirado_en IS NULL;
CREATE INDEX IF NOT EXISTS trinos_persona           ON trinos (participante_id, dispositivo_id, creado_en DESC);
CREATE UNIQUE INDEX IF NOT EXISTS trinos_respuestas_unica ON trinos_respuestas (trino_id, pregunta_codigo, coalesce(opcion_codigo, ''));
CREATE INDEX IF NOT EXISTS escuchas_participante    ON escuchas (participante_id);
CREATE INDEX IF NOT EXISTS eventos_participante     ON eventos (participante_id);

-- ---------------------------------------------------------------------
-- 5. REGLAS: la base no acepta respuestas incoherentes
-- ---------------------------------------------------------------------

-- Hora que manda el navegador: se acepta si es de los últimos 7 días; si no, la del servidor.
CREATE OR REPLACE FUNCTION hora_valida(t timestamptz) RETURNS timestamptz
LANGUAGE sql STABLE SET search_path FROM CURRENT AS $$
  SELECT CASE WHEN t BETWEEN now() - interval '7 days' AND now() + interval '5 minutes'
              THEN least(t, now()) ELSE now() END
$$;

CREATE OR REPLACE FUNCTION validar_canto() RETURNS trigger
LANGUAGE plpgsql SET search_path FROM CURRENT AS $$
DECLARE
  q preguntas%ROWTYPE;
  pista_contexto text;
BEGIN
  SELECT * INTO q FROM preguntas WHERE codigo = NEW.pregunta_codigo;
  IF NOT FOUND THEN RETURN NEW; END IF;          -- la llave foránea dará el error
  IF q.tipo <> 'abierta' THEN
    RAISE EXCEPTION 'La pregunta «%» no es abierta: sus respuestas van en trinos_respuestas', q.codigo;
  END IF;
  IF q.bloque = 'mapa' AND NEW.region_codigo IS NULL THEN
    RAISE EXCEPTION 'Una propuesta de proyecto necesita su región (region_codigo)';
  END IF;
  IF q.bloque <> 'mapa' AND NEW.region_codigo IS NOT NULL THEN
    RAISE EXCEPTION 'region_codigo solo va con la pregunta «propuesta»';
  END IF;
  IF NEW.proyecto_codigo IS NOT NULL AND q.bloque <> 'arbol' THEN
    RAISE EXCEPTION 'proyecto_codigo solo va con las preguntas de los árboles';
  END IF;
  IF NEW.pista_codigo IS NOT NULL THEN
    SELECT contexto INTO pista_contexto FROM pistas WHERE codigo = NEW.pista_codigo;
    IF pista_contexto = 'proyecto' AND NEW.proyecto_codigo IS NULL THEN
      RAISE EXCEPTION 'La pista «%» es para cantos que llegan desde un proyecto del mapa', NEW.pista_codigo;
    END IF;
    IF pista_contexto = 'arbol' AND NEW.proyecto_codigo IS NOT NULL THEN
      RAISE EXCEPTION 'Un canto que llega desde un proyecto usa las pistas proyecto.N';
    END IF;
  END IF;
  RETURN NEW;
END
$$;

CREATE OR REPLACE TRIGGER cantos_validar
  BEFORE INSERT OR UPDATE OF pregunta_codigo, pista_codigo, proyecto_codigo, region_codigo ON cantos
  FOR EACH ROW EXECUTE FUNCTION validar_canto();

CREATE OR REPLACE FUNCTION marcar_moderacion() RETURNS trigger
LANGUAGE plpgsql SET search_path FROM CURRENT AS $$
BEGIN
  NEW.moderado_en := now();
  RETURN NEW;
END
$$;

CREATE OR REPLACE TRIGGER cantos_moderado
  BEFORE UPDATE OF estado ON cantos
  FOR EACH ROW WHEN (OLD.estado IS DISTINCT FROM NEW.estado) EXECUTE FUNCTION marcar_moderacion();

CREATE OR REPLACE FUNCTION validar_trino_respuesta() RETURNS trigger
LANGUAGE plpgsql SET search_path FROM CURRENT AS $$
DECLARE
  q preguntas%ROWTYPE;
BEGIN
  SELECT * INTO q FROM preguntas WHERE codigo = NEW.pregunta_codigo;
  IF NOT FOUND THEN RETURN NEW; END IF;          -- la llave foránea dará el error
  IF q.bloque <> 'trinos' THEN
    RAISE EXCEPTION 'La pregunta «%» no es un trino', q.codigo;
  END IF;
  IF q.tipo = 'escala' THEN
    IF NEW.valor IS NULL OR NEW.valor NOT BETWEEN q.escala_min AND q.escala_max THEN
      RAISE EXCEPTION 'El trino «%» espera un número entre % y %', q.codigo, q.escala_min, q.escala_max;
    END IF;
  ELSIF NEW.opcion_codigo IS NULL THEN
    RAISE EXCEPTION 'El trino «%» espera una opción', q.codigo;
  ELSIF q.tipo = 'opcion_unica' AND EXISTS (
          SELECT 1 FROM trinos_respuestas r
          WHERE r.trino_id = NEW.trino_id AND r.pregunta_codigo = NEW.pregunta_codigo AND r.id <> NEW.id) THEN
    RAISE EXCEPTION 'El trino «%» admite una sola opción', q.codigo;
  END IF;
  RETURN NEW;
END
$$;

CREATE OR REPLACE TRIGGER trinos_respuestas_validar
  BEFORE INSERT OR UPDATE ON trinos_respuestas
  FOR EACH ROW EXECUTE FUNCTION validar_trino_respuesta();

-- ---------------------------------------------------------------------
-- 6. FUNCIONES QUE LLAMA LA WEB
--    La web no escribe en las tablas: llama estas funciones (por la API
--    propia o por RPC). Cada una comprueba que el participante sea de ese
--    navegador y es idempotente (repetirla con el mismo id no duplica).
-- ---------------------------------------------------------------------

CREATE OR REPLACE FUNCTION guardar_participante(
  p_id uuid, p_dispositivo uuid, p_nombre text, p_pais text, p_rol text, p_idioma text)
RETURNS void
LANGUAGE plpgsql SECURITY DEFINER SET search_path FROM CURRENT AS $$
DECLARE
  n integer;
BEGIN
  INSERT INTO participantes AS p (id, dispositivo_id, nombre, pais_codigo, rol_codigo, idioma)
  VALUES (p_id, p_dispositivo, btrim(p_nombre), p_pais, nullif(p_rol, ''), p_idioma)
  ON CONFLICT (id) DO UPDATE
     SET nombre = EXCLUDED.nombre, pais_codigo = EXCLUDED.pais_codigo, rol_codigo = EXCLUDED.rol_codigo,
         idioma = EXCLUDED.idioma, actualizado_en = now()
   WHERE p.dispositivo_id = EXCLUDED.dispositivo_id;   -- solo el mismo navegador corrige sus datos
  GET DIAGNOSTICS n = ROW_COUNT;
  IF n = 0 THEN
    RAISE EXCEPTION 'Ese participante pertenece a otro navegador';
  END IF;
END
$$;

CREATE OR REPLACE FUNCTION guardar_canto(
  p_id uuid, p_participante uuid, p_dispositivo uuid, p_pregunta text, p_pregunta_texto text,
  p_texto text, p_idioma text, p_aviso_version text,
  p_pista text DEFAULT NULL, p_proyecto text DEFAULT NULL, p_region text DEFAULT NULL,
  p_creado_en timestamptz DEFAULT NULL)
RETURNS void
LANGUAGE plpgsql SECURITY DEFINER SET search_path FROM CURRENT AS $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM participantes WHERE id = p_participante AND dispositivo_id = p_dispositivo) THEN
    RAISE EXCEPTION 'Participante desconocido para este navegador';
  END IF;
  INSERT INTO cantos (id, participante_id, pregunta_codigo, pregunta_texto, pista_codigo, texto, idioma,
                      proyecto_codigo, region_codigo, aviso_version, creado_en)
  VALUES (p_id, p_participante, p_pregunta, p_pregunta_texto, nullif(p_pista, ''), btrim(p_texto), p_idioma,
          nullif(p_proyecto, ''), nullif(p_region, ''), p_aviso_version, hora_valida(p_creado_en))
  ON CONFLICT (id) DO NOTHING;                   -- un reintento no duplica
END
$$;

CREATE OR REPLACE FUNCTION retirar_canto(p_id uuid, p_dispositivo uuid) RETURNS boolean
LANGUAGE sql SECURITY DEFINER SET search_path FROM CURRENT AS $$
  WITH r AS (
    UPDATE cantos c SET retirado_en = now()
      FROM participantes p
     WHERE c.id = p_id AND p.id = c.participante_id AND p.dispositivo_id = p_dispositivo
       AND c.retirado_en IS NULL
    RETURNING 1)
  SELECT EXISTS (SELECT 1 FROM r)
$$;

-- p_respuestas es el objeto que la web ya arma en finishTrinos(), p. ej.
-- {"section":"mapa","map":"algo","tool":4,"expect":["guias","ods"]}.
-- Se ignoran las claves de metadatos que la web guarda junto (t, lang, name, co, role).
CREATE OR REPLACE FUNCTION guardar_trinos(
  p_id uuid, p_participante uuid, p_dispositivo uuid, p_idioma text, p_respuestas jsonb,
  p_creado_en timestamptz DEFAULT NULL)
RETURNS void
LANGUAGE plpgsql SECURITY DEFINER SET search_path FROM CURRENT AS $$
DECLARE
  k text;
  v jsonb;
BEGIN
  IF p_participante IS NOT NULL AND NOT EXISTS (
       SELECT 1 FROM participantes WHERE id = p_participante AND dispositivo_id = p_dispositivo) THEN
    RAISE EXCEPTION 'Participante desconocido para este navegador';
  END IF;
  IF jsonb_typeof(p_respuestas) IS DISTINCT FROM 'object' THEN
    RAISE EXCEPTION 'p_respuestas debe ser un objeto JSON';
  END IF;
  INSERT INTO trinos (id, participante_id, dispositivo_id, idioma, creado_en)
  VALUES (p_id, p_participante, p_dispositivo, p_idioma, hora_valida(p_creado_en))
  ON CONFLICT (id) DO NOTHING;
  IF NOT FOUND THEN RETURN; END IF;              -- ya estaba: era un reintento
  FOR k, v IN SELECT key, value FROM jsonb_each(p_respuestas) LOOP
    CONTINUE WHEN k IN ('t', 'lang', 'name', 'co', 'role');
    CASE jsonb_typeof(v)
      WHEN 'array'  THEN INSERT INTO trinos_respuestas (trino_id, pregunta_codigo, opcion_codigo)
                         SELECT p_id, k, x FROM jsonb_array_elements_text(v) AS x;
      WHEN 'number' THEN INSERT INTO trinos_respuestas (trino_id, pregunta_codigo, valor)
                         VALUES (p_id, k, (v #>> '{}')::smallint);
      WHEN 'string' THEN INSERT INTO trinos_respuestas (trino_id, pregunta_codigo, opcion_codigo)
                         VALUES (p_id, k, v #>> '{}');
      ELSE NULL;                                 -- null: no respondió ese trino
    END CASE;
  END LOOP;
END
$$;

CREATE OR REPLACE FUNCTION guardar_escucha(
  p_canto uuid, p_dispositivo uuid, p_participante uuid DEFAULT NULL, p_creado_en timestamptz DEFAULT NULL)
RETURNS void
LANGUAGE sql SECURITY DEFINER SET search_path FROM CURRENT AS $$
  INSERT INTO escuchas (canto_id, dispositivo_id, participante_id, creado_en)
  SELECT p_canto, p_dispositivo, pa.id, hora_valida(p_creado_en)
    FROM (SELECT 1) AS x
    LEFT JOIN participantes pa ON pa.id = p_participante AND pa.dispositivo_id = p_dispositivo
  ON CONFLICT (canto_id, dispositivo_id) DO NOTHING
$$;

CREATE OR REPLACE FUNCTION guardar_evento(
  p_dispositivo uuid, p_tipo text, p_objeto text, p_participante uuid DEFAULT NULL, p_creado_en timestamptz DEFAULT NULL)
RETURNS void
LANGUAGE sql SECURITY DEFINER SET search_path FROM CURRENT AS $$
  INSERT INTO eventos (dispositivo_id, participante_id, tipo, objeto, creado_en)
  SELECT p_dispositivo, pa.id, p_tipo, p_objeto, hora_valida(p_creado_en)
    FROM (SELECT 1) AS x
    LEFT JOIN participantes pa ON pa.id = p_participante AND pa.dispositivo_id = p_dispositivo
  ON CONFLICT (dispositivo_id, tipo, objeto) DO NOTHING
$$;

-- Para atender una solicitud de borrado de datos personales: borra a la
-- persona y todo lo suyo. Solo para administradores (no se le da a la web).
CREATE OR REPLACE FUNCTION olvidar_participante(p_id uuid) RETURNS void
LANGUAGE sql SET search_path FROM CURRENT AS $$
  DELETE FROM escuchas WHERE participante_id = p_id;
  DELETE FROM eventos  WHERE participante_id = p_id;
  DELETE FROM cantos   WHERE participante_id = p_id;   -- arrastra sus escuchas y temas
  DELETE FROM trinos   WHERE participante_id = p_id;   -- arrastra sus respuestas
  DELETE FROM participantes WHERE id = p_id;
$$;

-- ---------------------------------------------------------------------
-- 7. VISTAS
--    cantos_publicos      → lo que la web muestra en el bosque
--    moderacion_pendiente → la cola del equipo
--    v_*                  → para analizar y descargar (exportar.py)
--    Las fechas salen en hora de Colombia (America/Bogota).
-- ---------------------------------------------------------------------

CREATE OR REPLACE VIEW cantos_publicos AS
SELECT c.id,
       coalesce(q.arbol, c.pregunta_codigo) AS arbol,
       c.pregunta_codigo,
       c.texto,
       c.idioma,
       c.traduccion,
       p.nombre,
       p.pais_codigo,
       p.rol_codigo,
       c.proyecto_codigo,
       c.region_codigo,
       c.creado_en
  FROM cantos c
  JOIN participantes p ON p.id = c.participante_id
  JOIN preguntas q ON q.codigo = c.pregunta_codigo
 WHERE c.estado = 'publicado' AND c.retirado_en IS NULL;

CREATE OR REPLACE VIEW moderacion_pendiente AS
SELECT c.id,
       c.creado_en AT TIME ZONE 'America/Bogota' AS fecha_hora,
       p.nombre,
       p.pais_codigo,
       c.pregunta_codigo,
       c.texto,
       c.idioma
  FROM cantos c
  JOIN participantes p ON p.id = c.participante_id
 WHERE c.estado = 'pendiente' AND c.retirado_en IS NULL;

-- La última vuelta de trinos de cada persona (o de cada navegador, si no se presentó).
CREATE OR REPLACE VIEW trinos_vigentes AS
SELECT DISTINCT ON (coalesce(t.participante_id, t.dispositivo_id)) t.*
  FROM trinos t
 ORDER BY coalesce(t.participante_id, t.dispositivo_id), t.creado_en DESC, t.recibido_en DESC;

-- EL ARCHIVO PRINCIPAL: una fila por respuesta (en «expect», una por opción elegida).
CREATE OR REPLACE VIEW v_respuestas AS
SELECT 'canto'::text                                          AS origen,
       c.id::text                                             AS respuesta_id,
       (c.creado_en AT TIME ZONE 'America/Bogota')::date      AS fecha,
       c.creado_en AT TIME ZONE 'America/Bogota'              AS fecha_hora,
       c.participante_id::text                                AS persona_id,
       pa.pais_codigo,
       pz.nombre_es                                           AS pais,
       pz.subregion,
       pa.rol_codigo,
       coalesce(r.nombre_es, 'Sin rol')                       AS rol,
       c.idioma,
       q.bloque,
       q.codigo                                               AS pregunta_codigo,
       replace(q.texto_es, '{r}', '[región]')                 AS pregunta,
       q.arbol_es                                             AS arbol,
       c.pista_codigo,
       ps.texto_es                                            AS pista,
       NULL::text                                             AS opcion_codigo,
       NULL::text                                             AS opcion,
       NULL::smallint                                         AS valor,
       c.texto,
       c.proyecto_codigo,
       pr.nombre_es                                           AS proyecto,
       (SELECT string_agg(po.ods_numero::text, ', ' ORDER BY po.ods_numero)
          FROM proyectos_ods po WHERE po.proyecto_codigo = c.proyecto_codigo) AS proyecto_ods,
       coalesce(c.region_codigo, pr.region_codigo)            AS region_codigo,
       rg.nombre_es                                           AS region,
       c.estado
  FROM cantos c
  JOIN participantes pa ON pa.id = c.participante_id
  JOIN paises pz        ON pz.codigo = pa.pais_codigo
  LEFT JOIN roles r     ON r.codigo = pa.rol_codigo
  JOIN preguntas q      ON q.codigo = c.pregunta_codigo
  LEFT JOIN pistas ps   ON ps.codigo = c.pista_codigo
  LEFT JOIN proyectos pr ON pr.codigo = c.proyecto_codigo
  LEFT JOIN regiones rg ON rg.codigo = coalesce(c.region_codigo, pr.region_codigo)
 WHERE c.retirado_en IS NULL AND c.estado <> 'spam'
UNION ALL
SELECT 'trino',
       t.id::text,
       (t.creado_en AT TIME ZONE 'America/Bogota')::date,
       t.creado_en AT TIME ZONE 'America/Bogota',
       coalesce(t.participante_id::text, 'anonimo-' || t.dispositivo_id),
       pa.pais_codigo,
       coalesce(pz.nombre_es, 'Sin presentarse'),
       coalesce(pz.subregion, 'Sin presentarse'),
       pa.rol_codigo,
       CASE WHEN pa.id IS NULL THEN 'Sin presentarse' ELSE coalesce(r.nombre_es, 'Sin rol') END,
       t.idioma,
       q.bloque,
       q.codigo,
       q.texto_es,
       NULL, NULL, NULL,
       tr.opcion_codigo,
       o.texto_es,
       tr.valor,
       NULL, NULL, NULL, NULL, NULL, NULL,
       NULL
  FROM trinos_vigentes t
  JOIN trinos_respuestas tr ON tr.trino_id = t.id
  JOIN preguntas q          ON q.codigo = tr.pregunta_codigo
  LEFT JOIN opciones o      ON o.pregunta_codigo = tr.pregunta_codigo AND o.codigo = tr.opcion_codigo
  LEFT JOIN participantes pa ON pa.id = t.participante_id
  LEFT JOIN paises pz       ON pz.codigo = pa.pais_codigo
  LEFT JOIN roles r         ON r.codigo = pa.rol_codigo;

-- Un canto por fila, para leerlos y citarlos.
CREATE OR REPLACE VIEW v_cantos AS
SELECT c.id::text                                             AS canto_id,
       (c.creado_en AT TIME ZONE 'America/Bogota')::date      AS fecha,
       c.creado_en AT TIME ZONE 'America/Bogota'              AS fecha_hora,
       c.participante_id::text                                AS persona_id,
       pa.nombre,
       pa.pais_codigo,
       pz.nombre_es                                           AS pais,
       pz.subregion,
       coalesce(r.nombre_es, 'Sin rol')                       AS rol,
       c.idioma,
       q.arbol_es                                             AS arbol,
       q.codigo                                               AS pregunta_codigo,
       replace(q.texto_es, '{r}', coalesce(rg.nombre_es, '[región]')) AS pregunta,
       ps.texto_es                                            AS pista,
       c.texto,
       c.traduccion,
       pr.nombre_es                                           AS proyecto,
       rg.nombre_es                                           AS region,
       (SELECT count(*) FROM escuchas e WHERE e.canto_id = c.id) AS escuchas,
       (SELECT string_agg(t.nombre, '; ' ORDER BY t.nombre)
          FROM cantos_temas ct JOIN temas t ON t.codigo = ct.tema_codigo
         WHERE ct.canto_id = c.id)                            AS temas,
       c.estado
  FROM cantos c
  JOIN participantes pa ON pa.id = c.participante_id
  JOIN paises pz        ON pz.codigo = pa.pais_codigo
  LEFT JOIN roles r     ON r.codigo = pa.rol_codigo
  JOIN preguntas q      ON q.codigo = c.pregunta_codigo
  LEFT JOIN pistas ps   ON ps.codigo = c.pista_codigo
  LEFT JOIN proyectos pr ON pr.codigo = c.proyecto_codigo
  LEFT JOIN regiones rg ON rg.codigo = coalesce(c.region_codigo, pr.region_codigo)
 WHERE c.retirado_en IS NULL AND c.estado <> 'spam';

-- Los trinos como encuesta: una persona por fila, una columna por pregunta.
-- Si se agrega un trino nuevo, hay que sumar su columna aquí (v_respuestas ya lo incluye solo).
CREATE OR REPLACE VIEW v_trinos AS
SELECT t.id::text                                             AS trino_id,
       (t.creado_en AT TIME ZONE 'America/Bogota')::date      AS fecha,
       t.creado_en AT TIME ZONE 'America/Bogota'              AS fecha_hora,
       coalesce(t.participante_id::text, 'anonimo-' || t.dispositivo_id) AS persona_id,
       pa.pais_codigo,
       coalesce(pz.nombre_es, 'Sin presentarse')              AS pais,
       coalesce(pz.subregion, 'Sin presentarse')              AS subregion,
       CASE WHEN pa.id IS NULL THEN 'Sin presentarse' ELSE coalesce(r.nombre_es, 'Sin rol') END AS rol,
       t.idioma,
       max(o.texto_es) FILTER (WHERE tr.pregunta_codigo = 'section')  AS seccion_que_mas_inspiro,
       max(o.texto_es) FILTER (WHERE tr.pregunta_codigo = 'map')      AS valor_del_mapa,
       max(tr.valor)   FILTER (WHERE tr.pregunta_codigo = 'tool')     AS utilidad_herramienta_1_a_5,
       string_agg(o.texto_es, '; ' ORDER BY o.orden) FILTER (WHERE tr.pregunta_codigo = 'expect') AS espera_encontrar
  FROM trinos_vigentes t
  LEFT JOIN trinos_respuestas tr ON tr.trino_id = t.id
  LEFT JOIN opciones o      ON o.pregunta_codigo = tr.pregunta_codigo AND o.codigo = tr.opcion_codigo
  LEFT JOIN participantes pa ON pa.id = t.participante_id
  LEFT JOIN paises pz       ON pz.codigo = pa.pais_codigo
  LEFT JOIN roles r         ON r.codigo = pa.rol_codigo
 GROUP BY t.id, t.creado_en, t.participante_id, t.dispositivo_id, t.idioma,
          pa.id, pa.pais_codigo, pz.nombre_es, pz.subregion, r.nombre_es;

CREATE OR REPLACE VIEW v_participantes AS
SELECT p.id::text                                             AS persona_id,
       (p.creado_en AT TIME ZONE 'America/Bogota')::date      AS fecha,
       p.creado_en AT TIME ZONE 'America/Bogota'              AS fecha_hora,
       p.nombre,
       p.pais_codigo,
       pz.nombre_es                                           AS pais,
       pz.subregion,
       p.rol_codigo,
       coalesce(r.nombre_es, 'Sin rol')                       AS rol,
       p.idioma,
       (SELECT count(*) FROM cantos c
         WHERE c.participante_id = p.id AND c.retirado_en IS NULL AND c.estado <> 'spam') AS cantos,
       EXISTS (SELECT 1 FROM trinos t WHERE t.participante_id = p.id)                    AS respondio_trinos,
       (SELECT count(*) FROM escuchas e WHERE e.participante_id = p.id)                  AS cantos_escuchados
  FROM participantes p
  JOIN paises pz    ON pz.codigo = p.pais_codigo
  LEFT JOIN roles r ON r.codigo = p.rol_codigo;

-- Tabla lista para gráficos: cuántas respuestas hay por pregunta, país y opción.
CREATE OR REPLACE VIEW v_conteo_pais_pregunta AS
SELECT bloque,
       pregunta_codigo,
       pregunta,
       pais_codigo,
       pais,
       subregion,
       coalesce(opcion, valor::text, '(respuesta abierta)') AS respuesta,
       count(*)                                             AS respuestas,
       count(DISTINCT persona_id)                           AS personas
  FROM v_respuestas
 GROUP BY bloque, pregunta_codigo, pregunta, pais_codigo, pais, subregion,
          coalesce(opcion, valor::text, '(respuesta abierta)');

-- Quién escucha a quién: país de quien abre el canto × país de quien lo escribió.
CREATE OR REPLACE VIEW v_escuchas_entre_paises AS
SELECT pe.pais_codigo                                   AS pais_que_escucha_codigo,
       coalesce(ze.nombre_es, 'Sin presentarse')        AS pais_que_escucha,
       pc.pais_codigo                                   AS pais_que_canta_codigo,
       zc.nombre_es                                     AS pais_que_canta,
       count(*)                                         AS escuchas
  FROM escuchas e
  JOIN cantos c         ON c.id = e.canto_id AND c.retirado_en IS NULL AND c.estado <> 'spam'
  JOIN participantes pc ON pc.id = c.participante_id
  JOIN paises zc        ON zc.codigo = pc.pais_codigo
  LEFT JOIN participantes pe ON pe.id = e.participante_id
  LEFT JOIN paises ze   ON ze.codigo = pe.pais_codigo
 GROUP BY pe.pais_codigo, ze.nombre_es, pc.pais_codigo, zc.nombre_es;

CREATE OR REPLACE VIEW v_eventos AS
SELECT e.tipo,
       CASE e.tipo WHEN 'hallazgo' THEN split_part(e.objeto, '|', 2) ELSE e.objeto END AS objeto,
       e.objeto                                         AS clave,
       pr.nombre_es                                     AS proyecto,
       (e.creado_en AT TIME ZONE 'America/Bogota')::date AS fecha,
       e.creado_en AT TIME ZONE 'America/Bogota'        AS fecha_hora,
       coalesce(e.participante_id::text, 'anonimo-' || e.dispositivo_id) AS persona_id,
       pa.pais_codigo,
       coalesce(pz.nombre_es, 'Sin presentarse')        AS pais,
       coalesce(pz.subregion, 'Sin presentarse')        AS subregion
  FROM eventos e
  LEFT JOIN participantes pa ON pa.id = e.participante_id
  LEFT JOIN paises pz        ON pz.codigo = pa.pais_codigo
  LEFT JOIN proyectos pr     ON e.tipo = 'carta' AND pr.codigo = e.objeto;

-- ---------------------------------------------------------------------
-- 8. PERMISOS
--    bitacora_web       → la cuenta con que se conecta la web o su API
--    bitacora_analista  → solo lectura de las vistas de análisis
--    Ejemplo de usuario para Power BI o exportar.py:
--      CREATE ROLE ana LOGIN PASSWORD '…' IN ROLE bitacora_analista;
-- ---------------------------------------------------------------------

DO $$
BEGIN
  IF NOT EXISTS (SELECT FROM pg_roles WHERE rolname = 'bitacora_web') THEN
    CREATE ROLE bitacora_web NOLOGIN;
  END IF;
  IF NOT EXISTS (SELECT FROM pg_roles WHERE rolname = 'bitacora_analista') THEN
    CREATE ROLE bitacora_analista NOLOGIN;
  END IF;
END
$$;

REVOKE ALL ON FUNCTION guardar_participante, guardar_canto, retirar_canto, guardar_trinos,
                       guardar_escucha, guardar_evento, olvidar_participante FROM PUBLIC;
GRANT EXECUTE ON FUNCTION guardar_participante, guardar_canto, retirar_canto, guardar_trinos,
                          guardar_escucha, guardar_evento TO bitacora_web;

GRANT SELECT ON cantos_publicos, paises, roles, preguntas, pistas, opciones,
                regiones, ods, proyectos, proyectos_ods TO bitacora_web;

GRANT SELECT ON v_respuestas, v_cantos, v_trinos, v_participantes, v_conteo_pais_pregunta,
                v_escuchas_entre_paises, v_eventos,
                paises, roles, preguntas, pistas, opciones, regiones, ods, proyectos, proyectos_ods,
                temas TO bitacora_analista;

-- ---------------------------------------------------------------------
-- 9. DESCRIPCIONES (exportar.py las usa para la hoja «diccionario»)
-- ---------------------------------------------------------------------

COMMENT ON TABLE participantes     IS 'Quien se presenta en el bosque: nombre, país y rol. Corregir sus datos actualiza la fila; «No soy yo» crea otra.';
COMMENT ON TABLE cantos            IS 'Respuestas abiertas: los 5 árboles, el cronosaurio y las propuestas de proyecto del mapa.';
COMMENT ON TABLE trinos            IS 'Cada vuelta a los trinos rápidos. Para analizar cuenta la última de cada persona (trinos_vigentes).';
COMMENT ON TABLE trinos_respuestas IS 'Respuestas de los trinos: una fila por respuesta y, en las de varias opciones, una por opción.';
COMMENT ON TABLE escuchas          IS 'Qué cantos abrió cada navegador (una vez por canto); con ellos el bosque recupera sus colores.';
COMMENT ON TABLE eventos           IS 'Opcional: hallazgos del subsuelo, fotos y recuerdos coleccionados, cartas del mapa abiertas.';
COMMENT ON TABLE temas             IS 'Temas con que el equipo clasifica los cantos al analizarlos (se llenan a mano).';

COMMENT ON VIEW v_respuestas            IS 'Una fila por respuesta (o por opción elegida). Sirve para agrupar por país, subregión, rol, idioma, pregunta, opción, fecha, proyecto o región.';
COMMENT ON VIEW v_cantos                IS 'Un canto por fila, con nombre, pista, temas y cuántas veces se escuchó. Para leer y citar.';
COMMENT ON VIEW v_trinos                IS 'Los trinos rápidos como encuesta: una persona por fila (su última vuelta), una columna por pregunta.';
COMMENT ON VIEW v_participantes         IS 'Una persona por fila, con cuántos cantos dejó y cuántos escuchó.';
COMMENT ON VIEW v_conteo_pais_pregunta  IS 'Conteos listos para gráficos por pregunta, país y respuesta.';
COMMENT ON VIEW v_escuchas_entre_paises IS 'Cuántas veces cada país escuchó cantos de cada país.';
COMMENT ON VIEW v_eventos               IS 'Lo que se descubre en la web (opcional).';

COMMENT ON COLUMN v_respuestas.origen          IS 'canto (respuesta abierta) o trino (respuesta rápida).';
COMMENT ON COLUMN v_respuestas.respuesta_id    IS 'Id del canto o de la vuelta de trinos. En «expect» se repite una vez por opción.';
COMMENT ON COLUMN v_respuestas.fecha           IS 'Día en Colombia.';
COMMENT ON COLUMN v_respuestas.fecha_hora      IS 'Fecha y hora en Colombia.';
COMMENT ON COLUMN v_respuestas.persona_id      IS 'Id anónimo de la persona (o «anonimo-…» del navegador si respondió sin presentarse). Para contar personas distintas.';
COMMENT ON COLUMN v_respuestas.pais_codigo     IS 'País que eligió la persona (ISO de 2 letras; XX = otro país).';
COMMENT ON COLUMN v_respuestas.pais            IS 'Nombre del país en español.';
COMMENT ON COLUMN v_respuestas.subregion       IS 'Clasificación de la ONU: Norteamérica (Canadá y EE. UU.), Centroamérica (con México), Caribe, Sudamérica.';
COMMENT ON COLUMN v_respuestas.rol_codigo      IS 'joven, rover, dirigente u otro.';
COMMENT ON COLUMN v_respuestas.rol             IS 'Rol en el escultismo.';
COMMENT ON COLUMN v_respuestas.idioma          IS 'Idioma en que respondió: es o en.';
COMMENT ON COLUMN v_respuestas.bloque          IS 'arbol, cronosaurio, mapa (propuestas) o trinos.';
COMMENT ON COLUMN v_respuestas.pregunta_codigo IS 'Código estable de la pregunta: agrupen por aquí.';
COMMENT ON COLUMN v_respuestas.pregunta        IS 'Texto de la pregunta en español.';
COMMENT ON COLUMN v_respuestas.arbol           IS 'Árbol del bosque donde vive la respuesta.';
COMMENT ON COLUMN v_respuestas.pista_codigo    IS 'Pregunta guía que eligió al cantar (si eligió una).';
COMMENT ON COLUMN v_respuestas.pista           IS 'Texto de la pregunta guía.';
COMMENT ON COLUMN v_respuestas.opcion_codigo   IS 'Opción elegida en los trinos de selección.';
COMMENT ON COLUMN v_respuestas.opcion          IS 'Texto de la opción elegida.';
COMMENT ON COLUMN v_respuestas.valor           IS 'Número elegido en los trinos de escala (1 a 5).';
COMMENT ON COLUMN v_respuestas.texto           IS 'Lo que escribió (solo cantos).';
COMMENT ON COLUMN v_respuestas.proyecto_codigo IS 'Proyecto del mapa desde el que llegó («Dejar mi nota»).';
COMMENT ON COLUMN v_respuestas.proyecto        IS 'Nombre del proyecto.';
COMMENT ON COLUMN v_respuestas.proyecto_ods    IS 'ODS del proyecto.';
COMMENT ON COLUMN v_respuestas.region_codigo   IS 'Región de la propuesta o del proyecto.';
COMMENT ON COLUMN v_respuestas.region          IS 'Nombre de la región.';
COMMENT ON COLUMN v_respuestas.estado          IS 'Moderación del canto: pendiente, publicado u oculto (oculto no se muestra, pero cuenta).';

COMMENT ON COLUMN v_cantos.escuchas            IS 'Cuántos navegadores abrieron este canto.';
COMMENT ON COLUMN v_cantos.temas               IS 'Temas que le asignó el equipo (tabla cantos_temas).';
COMMENT ON COLUMN v_cantos.traduccion          IS 'El canto en el otro idioma, si se tradujo.';
COMMENT ON COLUMN v_trinos.seccion_que_mas_inspiro    IS '¿Qué sección te inspiró más?';
COMMENT ON COLUMN v_trinos.valor_del_mapa             IS '¿El mapa fue valioso para conocer proyectos y conectar con ellos?';
COMMENT ON COLUMN v_trinos.utilidad_herramienta_1_a_5 IS '¿Qué tan útil sería una herramienta digital de formación? 1 = poco útil, 5 = muy útil.';
COMMENT ON COLUMN v_trinos.espera_encontrar           IS '¿Qué esperas encontrar allí? (varias opciones, separadas por «;»).';
COMMENT ON COLUMN v_participantes.respondio_trinos    IS 'true si respondió los trinos rápidos.';
COMMENT ON COLUMN v_participantes.cantos_escuchados   IS 'Cuántos cantos de otras personas abrió.';
COMMENT ON COLUMN v_conteo_pais_pregunta.respuesta    IS 'Opción o número elegido; «(respuesta abierta)» en los cantos.';
COMMENT ON COLUMN v_conteo_pais_pregunta.respuestas   IS 'Cuántas respuestas.';
COMMENT ON COLUMN v_conteo_pais_pregunta.personas     IS 'Cuántas personas distintas.';
COMMENT ON COLUMN v_eventos.objeto                    IS 'Hallazgo (cofre, reloj…), id de la foto o del recuerdo, o código del proyecto.';
COMMENT ON COLUMN v_eventos.clave                     IS 'Clave completa que guarda la web (en hallazgos: día|tipo|n).';

COMMIT;
