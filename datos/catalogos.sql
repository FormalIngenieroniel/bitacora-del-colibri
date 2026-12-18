-- GENERADO por generar-catalogos.mjs desde listen-data.js y map-data.js.
-- No editar a mano: cambien la web y vuelvan a generarlo. Se puede correr varias veces.
SET client_encoding = 'UTF8';
SET search_path = public, pg_temp;

BEGIN;

INSERT INTO paises (codigo, iso3, nombre_es, nombre_en, subregion) VALUES
  ('AR', 'ARG', 'Argentina', 'Argentina', 'Sudamérica'),
  ('BO', 'BOL', 'Bolivia', 'Bolivia', 'Sudamérica'),
  ('BR', 'BRA', 'Brasil', 'Brazil', 'Sudamérica'),
  ('CA', 'CAN', 'Canadá', 'Canada', 'Norteamérica'),
  ('CL', 'CHL', 'Chile', 'Chile', 'Sudamérica'),
  ('CO', 'COL', 'Colombia', 'Colombia', 'Sudamérica'),
  ('CR', 'CRI', 'Costa Rica', 'Costa Rica', 'Centroamérica'),
  ('CU', 'CUB', 'Cuba', 'Cuba', 'Caribe'),
  ('DO', 'DOM', 'República Dominicana', 'Dominican Republic', 'Caribe'),
  ('EC', 'ECU', 'Ecuador', 'Ecuador', 'Sudamérica'),
  ('SV', 'SLV', 'El Salvador', 'El Salvador', 'Centroamérica'),
  ('US', 'USA', 'Estados Unidos', 'United States', 'Norteamérica'),
  ('GT', 'GTM', 'Guatemala', 'Guatemala', 'Centroamérica'),
  ('HT', 'HTI', 'Haití', 'Haiti', 'Caribe'),
  ('HN', 'HND', 'Honduras', 'Honduras', 'Centroamérica'),
  ('JM', 'JAM', 'Jamaica', 'Jamaica', 'Caribe'),
  ('MX', 'MEX', 'México', 'Mexico', 'Centroamérica'),
  ('NI', 'NIC', 'Nicaragua', 'Nicaragua', 'Centroamérica'),
  ('PA', 'PAN', 'Panamá', 'Panama', 'Centroamérica'),
  ('PY', 'PRY', 'Paraguay', 'Paraguay', 'Sudamérica'),
  ('PE', 'PER', 'Perú', 'Peru', 'Sudamérica'),
  ('TT', 'TTO', 'Trinidad y Tobago', 'Trinidad and Tobago', 'Caribe'),
  ('UY', 'URY', 'Uruguay', 'Uruguay', 'Sudamérica'),
  ('VE', 'VEN', 'Venezuela', 'Venezuela', 'Sudamérica'),
  ('BZ', 'BLZ', 'Belice', 'Belize', 'Centroamérica'),
  ('BS', 'BHS', 'Bahamas', 'Bahamas', 'Caribe'),
  ('BB', 'BRB', 'Barbados', 'Barbados', 'Caribe'),
  ('GY', 'GUY', 'Guyana', 'Guyana', 'Sudamérica'),
  ('SR', 'SUR', 'Surinam', 'Suriname', 'Sudamérica'),
  ('AG', 'ATG', 'Antigua y Barbuda', 'Antigua and Barbuda', 'Caribe'),
  ('DM', 'DMA', 'Dominica', 'Dominica', 'Caribe'),
  ('GD', 'GRD', 'Granada', 'Grenada', 'Caribe'),
  ('KN', 'KNA', 'San Cristóbal y Nieves', 'Saint Kitts and Nevis', 'Caribe'),
  ('LC', 'LCA', 'Santa Lucía', 'Saint Lucia', 'Caribe'),
  ('VC', 'VCT', 'San Vicente y las Granadinas', 'Saint Vincent and the Grenadines', 'Caribe'),
  ('XX', NULL, 'Otro país', 'Another country', 'Otro')
ON CONFLICT (codigo) DO UPDATE SET iso3 = EXCLUDED.iso3, nombre_es = EXCLUDED.nombre_es, nombre_en = EXCLUDED.nombre_en, subregion = EXCLUDED.subregion;

INSERT INTO roles (codigo, nombre_es, nombre_en, orden) VALUES
  ('joven', 'Joven scout', 'Young scout', 1),
  ('rover', 'Rover', 'Rover', 2),
  ('dirigente', 'Dirigente', 'Leader', 3),
  ('otro', 'Otro', 'Other', 4)
ON CONFLICT (codigo) DO UPDATE SET nombre_es = EXCLUDED.nombre_es, nombre_en = EXCLUDED.nombre_en, orden = EXCLUDED.orden;

INSERT INTO preguntas (codigo, bloque, tipo, texto_es, texto_en, arbol, arbol_es, arbol_en, escala_min, escala_max, escala_etiquetas_es, escala_etiquetas_en, orden, activa) VALUES
  ('palma', 'arbol', 'abierta', '¿Qué debería aprender Colombia de tu país?', 'What should Colombia learn from your country?', 'palma', 'Palma de cera', 'Wax palm', NULL, NULL, NULL, NULL, 1, true),
  ('frailejon', 'arbol', 'abierta', '¿Qué experiencia de tu vida scout podría inspirar a otros?', 'What experience from your scout life could inspire others?', 'frailejon', 'Frailejón', 'Frailejón', NULL, NULL, NULL, NULL, 2, true),
  ('guayacan', 'arbol', 'abierta', '¿Qué desafío de liderazgo juvenil enfrenta tu país?', 'What youth leadership challenge does your country face?', 'guayacan', 'Guayacán amarillo', 'Yellow guayacán', NULL, NULL, NULL, NULL, 3, true),
  ('mangle', 'arbol', 'abierta', '¿Te sentiste identificado con algún proyecto y sus problemáticas?', 'Did you identify with any project and its challenges?', 'mangle', 'Mangle', 'Mangrove', NULL, NULL, NULL, NULL, 4, true),
  ('ceiba', 'arbol', 'abierta', '¿Qué idea te gustaría ver crecer entre varios países de América?', 'What idea would you like to see grow among several countries of the Americas?', 'ceiba', 'Ceiba', 'Ceiba', NULL, NULL, NULL, NULL, 5, true),
  ('kronos', 'cronosaurio', 'abierta', '¿Qué te llamó la atención de Colombia?', 'What caught your attention about Colombia?', 'kronos', 'Cronosaurio', 'Kronosaurus', NULL, NULL, NULL, NULL, 6, true),
  ('propuesta', 'mapa', 'abierta', '¿Qué proyecto de {r} merece estar en el mapa?', 'Which project from {r} deserves a place on the map?', 'mangle', 'Mangle', 'Mangrove', NULL, NULL, NULL, NULL, 7, true),
  ('section', 'trinos', 'opcion_unica', '¿Qué sección te inspiró más?', 'Which section inspired you most?', NULL, NULL, NULL, NULL, NULL, NULL, NULL, 21, true),
  ('map', 'trinos', 'opcion_unica', '¿El mapa fue valioso para conocer proyectos y conectar con ellos?', 'Was the map valuable for discovering projects and connecting with them?', NULL, NULL, NULL, NULL, NULL, NULL, NULL, 22, true),
  ('tool', 'trinos', 'escala', '¿Qué tan útil sería una herramienta digital de formación para dirigentes y Rovers?', 'How useful would a digital training tool for leaders and Rovers be?', NULL, NULL, NULL, 1, 5, '1 = Poco útil · 5 = Muy útil', '1 = Not useful · 5 = Very useful', 23, true),
  ('expect', 'trinos', 'opcion_multiple', '¿Y qué esperas encontrar allí?', 'And what would you expect to find there?', NULL, NULL, NULL, NULL, NULL, NULL, NULL, 24, true)
ON CONFLICT (codigo) DO UPDATE SET bloque = EXCLUDED.bloque, tipo = EXCLUDED.tipo, texto_es = EXCLUDED.texto_es, texto_en = EXCLUDED.texto_en, arbol = EXCLUDED.arbol, arbol_es = EXCLUDED.arbol_es, arbol_en = EXCLUDED.arbol_en, escala_min = EXCLUDED.escala_min, escala_max = EXCLUDED.escala_max, escala_etiquetas_es = EXCLUDED.escala_etiquetas_es, escala_etiquetas_en = EXCLUDED.escala_etiquetas_en, orden = EXCLUDED.orden, activa = EXCLUDED.activa;

UPDATE preguntas SET activa = false WHERE codigo NOT IN ('palma', 'frailejon', 'guayacan', 'mangle', 'ceiba', 'kronos', 'propuesta', 'section', 'map', 'tool', 'expect');

INSERT INTO pistas (codigo, pregunta_codigo, contexto, orden, texto_es, texto_en) VALUES
  ('palma.1', 'palma', 'arbol', 1, '¿Qué práctica de tu movimiento podría ser útil en Colombia?', 'Which practice from your movement could be useful in Colombia?'),
  ('palma.2', 'palma', 'arbol', 2, '¿Qué te gustaría que Colombia se llevara de este ILT?', 'What would you like Colombia to take away from this ILT?'),
  ('frailejon.1', 'frailejon', 'arbol', 1, '¿Qué pasó y quiénes estaban?', 'What happened, and who was there?'),
  ('frailejon.2', 'frailejon', 'arbol', 2, '¿Qué aprendiste de esa experiencia?', 'What did you learn from that experience?'),
  ('guayacan.1', 'guayacan', 'arbol', 1, '¿A quiénes afecta más?', 'Who does it affect the most?'),
  ('guayacan.2', 'guayacan', 'arbol', 2, '¿Qué están haciendo para enfrentarlo?', 'What are you doing to face it?'),
  ('mangle.1', 'mangle', 'arbol', 1, '¿Qué proyecto colombiano te inspiró y por qué?', 'Which Colombian project inspired you, and why?'),
  ('mangle.2', 'mangle', 'arbol', 2, '¿Qué problema similar existe en tu territorio?', 'What similar problem exists where you live?'),
  ('mangle.3', 'mangle', 'arbol', 3, '¿Qué primer paso darías para poner en marcha una iniciativa como esta?', 'What first step would you take to start an initiative like this?'),
  ('ceiba.1', 'ceiba', 'arbol', 1, '¿Qué países imaginas trabajando juntos?', 'Which countries do you picture working together?'),
  ('ceiba.2', 'ceiba', 'arbol', 2, '¿Cuál sería el primer encuentro?', 'What would the first meeting be?'),
  ('proyecto.1', 'mangle', 'proyecto', 11, '¿Qué idea de este proyecto podría adaptarse a tu comunidad?', 'Which idea from this project could be adapted to your community?'),
  ('proyecto.2', 'mangle', 'proyecto', 12, '¿Qué recurso o conocimiento de tu país podría fortalecer esta iniciativa?', 'What resource or knowledge from your country could strengthen this initiative?'),
  ('proyecto.3', 'mangle', 'proyecto', 13, '¿Qué problema similar existe en tu territorio?', 'What similar problem exists where you live?'),
  ('proyecto.4', 'mangle', 'proyecto', 14, '¿Qué primer paso darías para poner en marcha una iniciativa como esta?', 'What first step would you take to start an initiative like this?')
ON CONFLICT (codigo) DO UPDATE SET pregunta_codigo = EXCLUDED.pregunta_codigo, contexto = EXCLUDED.contexto, orden = EXCLUDED.orden, texto_es = EXCLUDED.texto_es, texto_en = EXCLUDED.texto_en;

INSERT INTO opciones (pregunta_codigo, codigo, texto_es, texto_en, orden) VALUES
  ('section', 'memoria', 'Memoria', 'Memory', 1),
  ('section', 'mapa', 'Mapa', 'Map', 2),
  ('section', 'escucha', 'Colombia escucha', 'Colombia listens', 3),
  ('map', 'mucho', 'Sí, mucho', 'Yes, a lot', 1),
  ('map', 'algo', 'Algo', 'Somewhat', 2),
  ('map', 'poco', 'No mucho', 'Not much', 3),
  ('expect', 'guias', 'Guías para formular proyectos', 'Guides to design projects', 1),
  ('expect', 'experiencias', 'Experiencias de otros países', 'Experiences from other countries', 2),
  ('expect', 'lineamientos', 'Lineamientos oficiales', 'Official guidelines', 3),
  ('expect', 'ods', 'Recursos sobre los ODS', 'SDG resources', 4),
  ('expect', 'asistente', 'Un asistente que resuelva dudas', 'An assistant to answer questions', 5),
  ('expect', 'contactos', 'Contacto con scouts de otros países', 'Contact with scouts from other countries', 6)
ON CONFLICT (pregunta_codigo, codigo) DO UPDATE SET texto_es = EXCLUDED.texto_es, texto_en = EXCLUDED.texto_en, orden = EXCLUDED.orden;

INSERT INTO regiones (codigo, nombre_es, nombre_en) VALUES
  ('AMA', 'Amazonas', 'Amazonas'),
  ('ANT', 'Antioquia', 'Antioquia'),
  ('ARA', 'Arauca', 'Arauca'),
  ('ATL', 'Atlántico', 'Atlántico'),
  ('BOL', 'Bolívar', 'Bolívar'),
  ('BOY', 'Boyacá', 'Boyacá'),
  ('CAL', 'Caldas', 'Caldas'),
  ('CAQ', 'Caquetá', 'Caquetá'),
  ('CAS', 'Casanare', 'Casanare'),
  ('CAU', 'Cauca', 'Cauca'),
  ('CES', 'Cesar', 'Cesar'),
  ('CHO', 'Chocó', 'Chocó'),
  ('COR', 'Córdoba', 'Córdoba'),
  ('CUN', 'Cundinamarca', 'Cundinamarca'),
  ('DC', 'Bogotá D.C.', 'Bogotá, Capital District'),
  ('GUA', 'Guainía', 'Guainía'),
  ('GUV', 'Guaviare', 'Guaviare'),
  ('HUI', 'Huila', 'Huila'),
  ('LAG', 'La Guajira', 'La Guajira'),
  ('MAG', 'Magdalena', 'Magdalena'),
  ('MET', 'Meta', 'Meta'),
  ('NAR', 'Nariño', 'Nariño'),
  ('NSA', 'Norte de Santander', 'Norte de Santander'),
  ('PUT', 'Putumayo', 'Putumayo'),
  ('QUI', 'Quindío', 'Quindío'),
  ('RIS', 'Risaralda', 'Risaralda'),
  ('SAP', 'San Andrés y Providencia', 'San Andrés & Providencia'),
  ('SAN', 'Santander', 'Santander'),
  ('SUC', 'Sucre', 'Sucre'),
  ('TOL', 'Tolima', 'Tolima'),
  ('VAC', 'Valle del Cauca', 'Valle del Cauca'),
  ('VAU', 'Vaupés', 'Vaupés'),
  ('VID', 'Vichada', 'Vichada')
ON CONFLICT (codigo) DO UPDATE SET nombre_es = EXCLUDED.nombre_es, nombre_en = EXCLUDED.nombre_en;

INSERT INTO ods (numero, nombre_es, nombre_en) VALUES
  (1, 'Fin de la pobreza', 'No poverty'),
  (2, 'Hambre cero', 'Zero hunger'),
  (3, 'Salud y bienestar', 'Good health'),
  (4, 'Educación de calidad', 'Quality education'),
  (5, 'Igualdad de género', 'Gender equality'),
  (6, 'Agua limpia', 'Clean water'),
  (7, 'Energía limpia', 'Clean energy'),
  (8, 'Trabajo decente', 'Decent work'),
  (9, 'Innovación', 'Innovation'),
  (10, 'Menos desigualdad', 'Reduced inequalities'),
  (11, 'Ciudades sostenibles', 'Sustainable cities'),
  (12, 'Consumo responsable', 'Responsible consumption'),
  (13, 'Acción por el clima', 'Climate action'),
  (14, 'Vida submarina', 'Life below water'),
  (15, 'Vida terrestre', 'Life on land'),
  (16, 'Paz y justicia', 'Peace and justice'),
  (17, 'Alianzas', 'Partnerships')
ON CONFLICT (numero) DO UPDATE SET nombre_es = EXCLUDED.nombre_es, nombre_en = EXCLUDED.nombre_en;

INSERT INTO proyectos (codigo, region_codigo, nombre_es, nombre_en, ciudad, anio) VALUES
  ('MET-1', 'MET', 'Guardianes del morichal', 'Moriche Palm Guardians', 'Villavicencio', 2024),
  ('MET-2', 'MET', 'Ruta del joropo', 'The Joropo Route', 'Puerto López', 2023),
  ('DC-1', 'DC', 'Huertas en la terraza', 'Rooftop Gardens', 'Bogotá', 2024),
  ('DC-2', 'DC', 'Cuidemos el humedal', 'Care for the Wetland', 'Bogotá', 2023),
  ('DC-3', 'DC', 'Lectores de barrio', 'Neighborhood Readers', 'Bogotá', 2025),
  ('DC-4', 'DC', 'Al colegio en bici', 'Biking to School', 'Bogotá', 2022),
  ('ANT-1', 'ANT', 'Comuna en colores', 'Colors of the Comuna', 'Medellín', 2024),
  ('ANT-2', 'ANT', 'Semillas del Suroeste', 'Southwest Seeds', 'Jardín', 2023),
  ('VAC-1', 'VAC', 'Salsa sin barreras', 'Salsa Without Barriers', 'Cali', 2024),
  ('ATL-1', 'ATL', 'Carnaval verde', 'Green Carnival', 'Barranquilla', 2025),
  ('NAR-1', 'NAR', 'Agua para la vereda', 'Water for the Village', 'Pasto', 2023),
  ('AMA-1', 'AMA', 'Voces del río', 'Voices of the River', 'Leticia', 2024),
  ('LAG-1', 'LAG', 'Sol que da agua', 'Sun that Brings Water', 'Uribia', 2025),
  ('SAN-1', 'SAN', 'Senderos del cañón', 'Canyon Trails', 'Bucaramanga', 2022),
  ('SAP-1', 'SAP', 'Arrecife vivo', 'Living Reef', 'San Andrés', 2024)
ON CONFLICT (codigo) DO UPDATE SET region_codigo = EXCLUDED.region_codigo, nombre_es = EXCLUDED.nombre_es, nombre_en = EXCLUDED.nombre_en, ciudad = EXCLUDED.ciudad, anio = EXCLUDED.anio;

DELETE FROM proyectos_ods WHERE proyecto_codigo IN ('MET-1', 'MET-2', 'DC-1', 'DC-2', 'DC-3', 'DC-4', 'ANT-1', 'ANT-2', 'VAC-1', 'ATL-1', 'NAR-1', 'AMA-1', 'LAG-1', 'SAN-1', 'SAP-1');
INSERT INTO proyectos_ods (proyecto_codigo, ods_numero) VALUES
  ('MET-1', 6),
  ('MET-1', 13),
  ('MET-1', 15),
  ('MET-2', 4),
  ('MET-2', 10),
  ('MET-2', 16),
  ('DC-1', 2),
  ('DC-1', 11),
  ('DC-1', 12),
  ('DC-2', 6),
  ('DC-2', 13),
  ('DC-2', 15),
  ('DC-3', 4),
  ('DC-3', 10),
  ('DC-4', 3),
  ('DC-4', 11),
  ('ANT-1', 11),
  ('ANT-1', 16),
  ('ANT-2', 8),
  ('ANT-2', 15),
  ('VAC-1', 3),
  ('VAC-1', 10),
  ('ATL-1', 12),
  ('ATL-1', 13),
  ('NAR-1', 3),
  ('NAR-1', 6),
  ('AMA-1', 4),
  ('AMA-1', 10),
  ('AMA-1', 15),
  ('LAG-1', 6),
  ('LAG-1', 7),
  ('SAN-1', 8),
  ('SAN-1', 15),
  ('SAP-1', 13),
  ('SAP-1', 14)
ON CONFLICT (proyecto_codigo, ods_numero) DO NOTHING;

COMMIT;
