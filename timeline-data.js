// Línea de tiempo: DATOS DE EJEMPLO (mock). Reemplazar por los reales cuando estén listos.
// Las imágenes son placeholders de picsum.photos (por id fijo); sirven para ver el comportamiento.
window.TL_DATA = (() => {
  const NOW = new Date().getFullYear();

  // Eras del escultismo (rangos de años). La última llega hasta hoy.
  const eras = [
    { from: 1920, to: 1939, name: { es: "Primeros pasos", en: "First steps" },
      lead: { es: "Los primeros grupos echan raíces y el movimiento empieza a tomar forma. (Texto de ejemplo)", en: "The first groups take root and the movement begins to take shape. (Sample text)" } },
    { from: 1940, to: 1959, name: { es: "Raíces", en: "Roots" },
      lead: { es: "Se abren nuevas sedes y la promesa scout se vuelve parte de la vida de muchas familias. (Texto de ejemplo)", en: "New headquarters open and the scout promise becomes part of many families' lives. (Sample text)" } },
    { from: 1960, to: 1979, name: { es: "Expansión", en: "Expansion" },
      lead: { es: "El movimiento recorre el país: formación de guías, campamentos y servicio. (Texto de ejemplo)", en: "The movement spreads across the country: leader training, camps and service. (Sample text)" } },
    { from: 1980, to: 1999, name: { es: "Renovación", en: "Renewal" },
      lead: { es: "Nuevos programas juveniles y una mirada abierta al mundo. (Texto de ejemplo)", en: "New youth programmes and an open look at the world. (Sample text)" } },
    { from: 2000, to: 2014, name: { es: "Un nuevo siglo", en: "A new century" },
      lead: { es: "Llegan las redes, el voluntariado en línea y los proyectos de impacto. (Texto de ejemplo)", en: "Networks, online volunteering and impact projects arrive. (Sample text)" } },
    { from: 2015, to: NOW, name: { es: "Hoy y mañana", en: "Today and tomorrow" },
      lead: { es: "Jóvenes al frente, alianzas y una memoria que sigue viva. (Texto de ejemplo)", en: "Youth in the lead, partnerships and a memory that stays alive. (Sample text)" } }
  ];

  // Eventos con fecha exacta (o casi): van conectados a la línea. y = año, m = mes, d = día (opcionales).
  const S = { es: "Fuente de ejemplo", en: "Sample source" };
  const ev = (y, m, d, img, t, p, q) => ({ y, m, d, img, t, p, q, s: S });
  const events = [
    ev(1925, 3, 14, 76, { es: "Nace el primer grupo", en: "The first group is born" },
      { es: "Un puñado de jóvenes y un guía inauguran la primera sede del movimiento. (Texto de ejemplo)", en: "A handful of youths and a guide open the movement's first headquarters. (Sample text)" },
      { es: "“Aquí empezó todo.”", en: "“This is where it all began.”" }),
    ev(1931, 7, null, 83, { es: "Primer campamento regional", en: "First regional camp" },
      { es: "Tiendas de lona, fogata y las primeras promesas bajo las estrellas. (Texto de ejemplo)", en: "Canvas tents, a campfire and the first promises under the stars. (Sample text)" }),
    ev(1937, 10, 2, 78, { es: "Primer reglamento", en: "First rulebook" },
      { es: "El movimiento se organiza y escribe sus primeras normas. (Texto de ejemplo)", en: "The movement organizes itself and writes its first rules. (Sample text)" }),
    ev(1944, 5, null, 77, { es: "Se abren nuevas sedes", en: "New headquarters open" },
      { es: "Las ciudades principales ya cuentan con su propio grupo. (Texto de ejemplo)", en: "The main cities now have their own group. (Sample text)" }),
    ev(1951, 8, 19, 93, { es: "Primer encuentro nacional", en: "First national gathering" },
      { es: "Delegaciones de varias regiones se reúnen por primera vez. (Texto de ejemplo)", en: "Delegations from several regions meet for the first time. (Sample text)" },
      { es: "“Descubrimos que éramos muchos.”", en: "“We discovered there were so many of us.”" }),
    ev(1957, 12, null, 94, { es: "La pañoleta, un símbolo", en: "The neckerchief, a symbol" },
      { es: "El pañuelo al cuello se vuelve señal de pertenencia. (Texto de ejemplo)", en: "The neckerchief becomes a sign of belonging. (Sample text)" }),
    ev(1963, 4, null, 116, { es: "Escuelas de formación", en: "Training schools" },
      { es: "Nacen los cursos para formar a quienes guían a los jóvenes. (Texto de ejemplo)", en: "Courses are born to train those who guide the youth. (Sample text)" }),
    ev(1968, 9, 7, 110, { es: "Campamento nacional", en: "National camp" },
      { es: "Miles de participantes comparten una semana al aire libre. (Texto de ejemplo)", en: "Thousands of participants share a week outdoors. (Sample text)" },
      { es: "“Cada región trajo su canción.”", en: "“Every region brought its own song.”" }),
    ev(1974, 2, null, 112, { es: "Servicio a la comunidad", en: "Community service" },
      { es: "Las primeras jornadas de servicio llegan a barrios y veredas. (Texto de ejemplo)", en: "The first service days reach neighborhoods and rural villages. (Sample text)" }),
    ev(1978, 11, 21, 74, { es: "Colombia en el mundo", en: "Colombia in the world" },
      { es: "Una delegación viaja a un encuentro internacional. (Texto de ejemplo)", en: "A delegation travels to an international gathering. (Sample text)" }),
    ev(1983, 7, null, 84, { es: "Nuevos programas juveniles", en: "New youth programmes" },
      { es: "El programa se renueva para hablarle a una nueva generación. (Texto de ejemplo)", en: "The programme is renewed to speak to a new generation. (Sample text)" }),
    ev(1989, 3, 12, 71, { es: "Un solo movimiento", en: "One movement" },
      { es: "Chicas y chicos comparten unidades, sueños y aventuras. (Texto de ejemplo)", en: "Girls and boys share units, dreams and adventures. (Sample text)" },
      { es: "“Aprendimos a caminar juntos.”", en: "“We learned to walk together.”" }),
    ev(1994, 10, null, 85, { es: "Colombia viaja a un Jamboree", en: "Colombia travels to a Jamboree" },
      { es: "Una delegación colombiana comparte su cultura con jóvenes de todo el mundo. (Texto de ejemplo)", en: "A Colombian delegation shares its culture with youth from around the world. (Sample text)" }),
    ev(1998, 12, 5, 81, { es: "Cuidado del ambiente", en: "Caring for the environment" },
      { es: "La naturaleza se vuelve una causa central del servicio. (Texto de ejemplo)", en: "Nature becomes a central cause of service. (Sample text)" }),
    ev(2003, 1, null, 88, { es: "Llega la era digital", en: "The digital age arrives" },
      { es: "Los primeros correos y páginas web conectan a los grupos. (Texto de ejemplo)", en: "The first emails and websites connect the groups. (Sample text)" }),
    ev(2008, 8, 16, 100, { es: "Redes de voluntariado", en: "Volunteer networks" },
      { es: "Cientos de voluntarios se organizan para servir juntos. (Texto de ejemplo)", en: "Hundreds of volunteers organize to serve together. (Sample text)" },
      { es: "“El servicio también se contagia.”", en: "“Service is contagious too.”" }),
    ev(2012, 5, null, 109, { es: "Proyectos de impacto social", en: "Social impact projects" },
      { es: "Los grupos diseñan proyectos con metas medibles. (Texto de ejemplo)", en: "Groups design projects with measurable goals. (Sample text)" }),
    ev(2016, 7, 9, 106, { es: "Jóvenes al frente", en: "Youth in the lead" },
      { es: "Las decisiones se toman con la voz de quienes tienen menos de treinta. (Texto de ejemplo)", en: "Decisions are made with the voice of those under thirty. (Sample text)" }),
    ev(2019, 2, null, 65, { es: "Alianzas y comunidad", en: "Partnerships and community" },
      { es: "Nuevas alianzas llevan el servicio más lejos. (Texto de ejemplo)", en: "New partnerships take service further. (Sample text)" },
      { es: "“Solos llegamos rápido, juntos llegamos lejos.”", en: "“Alone we go fast, together we go far.”" }),
    ev(2023, 9, 30, 118, { es: "Memoria viva", en: "Living memory" },
      { es: "Se empieza a recopilar la historia con fotos y testimonios. (Texto de ejemplo)", en: "The story starts being gathered with photos and testimonies. (Sample text)" })
  ];

  // Tipos de objeto que aparecen en los marcos (insignias, uniformes, etc.)
  const kinds = [
    { es: "Insignia", en: "Badge" }, { es: "Uniforme", en: "Uniform" }, { es: "Campamento", en: "Camp" }, { es: "Banderín", en: "Pennant" },
    { es: "Pañoleta", en: "Neckerchief" }, { es: "Carné", en: "Membership card" }, { es: "Diploma", en: "Certificate" }, { es: "Fogata", en: "Campfire" },
    { es: "Brújula", en: "Compass" }, { es: "Mapa de ruta", en: "Route map" }, { es: "Tienda de campaña", en: "Tent" }, { es: "Retrato de grupo", en: "Group portrait" },
    { es: "Bandera", en: "Flag" }, { es: "Cuaderno de bitácora", en: "Logbook" }, { es: "Medalla", en: "Medal" }, { es: "Cartel", en: "Poster" }
  ];

  // Fotos SIN fecha exacta: solo se sabe el intervalo [from, to]. ar: p retrato, l horizontal, s cuadrada, w panorámica.
  // [tipo, desde, hasta, forma]
  const raw = [
    [0, 1922, 1935, "s"], [1, 1925, 1938, "p"], [11, 1920, 1930, "l"], [3, 1928, 1939, "p"], [8, 1923, 1937, "s"], [2, 1930, 1939, "w"],
    [4, 1940, 1955, "p"], [5, 1945, 1959, "l"], [12, 1940, 1950, "p"], [7, 1948, 1959, "w"], [14, 1950, 1959, "s"], [11, 1942, 1958, "l"], [10, 1944, 1956, "l"],
    [4, 1955, 1968, "l"], [0, 1960, 1975, "s"], [1, 1962, 1978, "p"], [15, 1965, 1979, "p"], [2, 1960, 1972, "w"], [6, 1968, 1979, "l"], [9, 1963, 1976, "l"], [13, 1970, 1979, "s"], [11, 1966, 1979, "l"],
    [7, 1975, 1985, "w"], [0, 1980, 1992, "s"], [1, 1982, 1998, "p"], [4, 1985, 1999, "p"], [7, 1980, 1990, "l"], [15, 1984, 1996, "p"], [5, 1988, 1999, "l"], [2, 1990, 1999, "w"], [14, 1986, 1999, "s"], [3, 1981, 1991, "p"],
    [1, 1995, 2006, "p"], [0, 2000, 2010, "s"], [1, 2002, 2014, "p"], [11, 2004, 2014, "w"], [8, 2001, 2012, "s"], [7, 2006, 2014, "l"], [13, 2008, 2014, "l"], [12, 2000, 2008, "p"], [2, 2008, 2018, "l"],
    [0, 2015, 2022, "s"], [1, 2015, NOW, "p"], [2, 2016, NOW, "w"], [11, 2018, NOW, "l"], [14, 2019, NOW, "s"], [15, 2020, NOW, "p"]
  ];
  const pool = [10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 25, 27, 28, 29, 33, 34, 35, 37, 38, 40, 41, 42, 44, 45, 46, 47, 50, 51, 52, 53, 54, 55, 58, 59, 63, 70, 72, 73, 75, 79, 80, 82, 87, 89, 90, 91, 92, 95, 98, 99, 102, 107, 108, 113, 114, 115, 117];
  const photos = raw.map(([k, from, to, ar], i) => ({ k, from, to, ar, img: pool[(i * 7) % pool.length] }));

  // Fondos por época (se funden entre sí al descender). tint: matiz suave sobre la foto.
  const bgs = [
    { y: 1925, id: 61, tint: "rgba(150,102,44,.34)" }, { y: 1935, id: 67, tint: "rgba(150,102,44,.30)" },
    { y: 1945, id: 111, tint: "rgba(140,96,44,.28)" }, { y: 1955, id: 68, tint: "rgba(80,92,125,.24)" },
    { y: 1965, id: 62, tint: "rgba(160,106,52,.18)" }, { y: 1975, id: 118, tint: "rgba(160,96,44,.16)" },
    { y: 1985, id: 101, tint: "rgba(96,76,130,.18)" }, { y: 1995, id: 57, tint: "rgba(60,92,124,.12)" },
    { y: 2005, id: 49, tint: "rgba(0,0,0,0)" }, { y: 2015, id: 28, tint: "rgba(0,0,0,0)" }, { y: 2025, id: 17, tint: "rgba(0,0,0,0)" }
  ];

  // Recuerdos (testimonios y anécdotas): cada uno es un rastro de pisadas que camina por el fondo de la época a la que pertenece.
  // La era se deduce del año. Hay más de los años 80 a propósito. TEXTOS DE EJEMPLO: reemplazar por los testimonios reales.
  const L = (es, en) => ({ es, en });
  const mem = (id, y, t, p, by) => ({ id, y, t, p, by });
  const memories = [
    // 1920–1939
    mem("m01", 1926, L("La primera fogata", "The first campfire"),
      L("Nadie sabía cantar a coro, pero esa noche todos aprendimos la misma canción. El guía repetía la letra hasta que el fuego se volvió brasa y las voces, por fin, sonaron juntas. (Texto de ejemplo)", "Nobody knew how to sing in chorus, but that night we all learned the same song. The guide repeated the words until the fire turned to embers and our voices finally sounded as one. (Sample text)"),
      L("Scout de la primera tropa · Bogotá", "Scout of the first troop · Bogotá")),
    mem("m02", 1931, L("Un mapa dibujado a mano", "A hand-drawn map"),
      L("Cruzamos el río guiados por un mapa que dibujó un compañero. Se equivocó de sendero y, gracias a eso, encontramos el mejor mirador de todo el campamento. (Texto de ejemplo)", "We crossed the river guided by a map a friend had drawn. He picked the wrong trail and, thanks to that, we found the best lookout of the whole camp. (Sample text)"),
      L("Guía de patrulla · Medellín", "Patrol guide · Medellín")),
    mem("m03", 1936, L("El nudo que no se deshacía", "The knot that would not come undone"),
      L("Aprendí el nudo de rizo con una cuerda prestada. Me tomó una tarde entera, pero todavía hoy lo hago con los ojos cerrados. (Texto de ejemplo)", "I learned the reef knot with a borrowed rope. It took a whole afternoon, but I can still tie it with my eyes closed today. (Sample text)"),
      L("Scout de patrulla · Cali", "Patrol scout · Cali")),
    // 1940–1959
    mem("m04", 1943, L("La pañoleta prestada", "The borrowed neckerchief"),
      L("Mi primera pañoleta era de mi hermano mayor y me quedaba enorme. La anudé dos veces y aun así me sentí el scout más orgulloso de la fila. (Texto de ejemplo)", "My first neckerchief was my older brother's and it was huge on me. I knotted it twice and still felt like the proudest scout in line. (Sample text)"),
      L("Exscout · Barranquilla", "Former scout · Barranquilla")),
    mem("m05", 1949, L("Lluvia en el campamento", "Rain at camp"),
      L("Llovió tres días y la carpa goteaba por todos lados. Nadie se quejó: cantamos, jugamos a las adivinanzas y aprendimos que un campamento no se mide por el clima. (Texto de ejemplo)", "It rained for three days and the tent leaked everywhere. Nobody complained: we sang, played riddles and learned that a camp is not measured by the weather. (Sample text)"),
      L("Dirigente · Bucaramanga", "Unit leader · Bucaramanga")),
    mem("m06", 1954, L("El carné de cartón", "The cardboard membership card"),
      L("Guardé mi carné de cartón en una caja de galletas durante décadas. Cuando la abrí otra vez, todavía olía a humo de fogata. (Texto de ejemplo)", "I kept my cardboard membership card in a biscuit tin for decades. When I opened it again, it still smelled of campfire smoke. (Sample text)"),
      L("Exscout · Manizales", "Former scout · Manizales")),
    mem("m07", 1958, L("Una promesa bajo las estrellas", "A promise under the stars"),
      L("Hice mi promesa de noche, con la voz temblando y el cielo lleno de estrellas. Mi madre me esperaba al final de la fila con los ojos aguados. (Texto de ejemplo)", "I made my promise at night, voice trembling, under a sky full of stars. My mother waited at the end of the line with tears in her eyes. (Sample text)"),
      L("Scout · Pasto", "Scout · Pasto")),
    // 1960–1979
    mem("m08", 1962, L("Cantar en el bus", "Singing on the bus"),
      L("Veinte horas de viaje y ni un minuto de silencio. Cada región puso su canción y, al llegar, ya éramos una sola tropa. (Texto de ejemplo)", "Twenty hours of travel and not a minute of silence. Every region brought its song and, by the time we arrived, we were already one troop. (Sample text)"),
      L("Dirigente · Cartagena", "Unit leader · Cartagena")),
    mem("m09", 1967, L("El campamento de las mil carpas", "The camp of a thousand tents"),
      L("Desde la loma, las carpas parecían un pueblo de lona. Esa noche entendí que había muchísimos jóvenes soñando lo mismo que yo. (Texto de ejemplo)", "From the hill, the tents looked like a village made of canvas. That night I understood that many, many young people were dreaming the same dream as me. (Sample text)"),
      L("Scout · Ibagué", "Scout · Ibagué")),
    mem("m10", 1971, L("Mi primera brújula", "My first compass"),
      L("Me la regalaron al terminar el curso de orientación. La aguja temblaba como yo en la primera caminata nocturna, pero siempre encontró el norte. (Texto de ejemplo)", "It was given to me after the orienteering course. The needle trembled like I did on my first night hike, but it always found north. (Sample text)"),
      L("Guía de patrulla · Cúcuta", "Patrol guide · Cúcuta")),
    mem("m11", 1975, L("Servicio en la vereda", "Service in the village"),
      L("Pintamos la escuelita de la vereda en un fin de semana. Los niños nos miraban desde la ventana y al final nos regalaron un dibujo que aún conservo. (Texto de ejemplo)", "We painted the village school in a single weekend. The children watched us from the window and at the end gave us a drawing I still keep. (Sample text)"),
      L("Dirigente · Popayán", "Unit leader · Popayán")),
    mem("m12", 1978, L("El diploma enmarcado", "The framed certificate"),
      L("Mi abuelo enmarcó el diploma de mi primer curso de formación y lo colgó en la sala, junto a las fotos de la familia. Desde ese día fui «el scout de la casa». (Texto de ejemplo)", "My grandfather framed the certificate from my first training course and hung it in the living room, next to the family photos. From that day I was “the scout of the house”. (Sample text)"),
      L("Dirigente · Pereira", "Unit leader · Pereira")),
    // 1980–1999 (la época con más recuerdos)
    mem("m13", 1981, L("La radio de la tropa", "The troop's radio"),
      L("Armamos una radio con piezas recicladas y, después de mil intentos, escuchamos una voz al otro lado. Gritamos tan fuerte que el jefe de grupo vino corriendo. (Texto de ejemplo)", "We built a radio from recycled parts and, after a thousand tries, heard a voice on the other end. We shouted so loudly the group leader came running. (Sample text)"),
      L("Scout · Bogotá", "Scout · Bogotá")),
    mem("m14", 1983, L("Caminata al páramo", "Hike to the páramo"),
      L("Subimos al páramo con el aliento hecho nube. Arriba nadie habló durante un rato largo: la niebla se abrió y el valle entero quedó a nuestros pies. (Texto de ejemplo)", "We climbed to the páramo with our breath turning to cloud. At the top nobody spoke for a long while: the mist opened and the whole valley lay at our feet. (Sample text)"),
      L("Guía de patrulla · Tunja", "Patrol guide · Tunja")),
    mem("m15", 1984, L("El himno a media voz", "The anthem, half whispered"),
      L("En plena tormenta cantamos el himno a media voz para no asustar a los más pequeños. Afuera tronaba; adentro, de repente, todo estaba en calma. (Texto de ejemplo)", "In the middle of a storm we sang the anthem half whispered so as not to frighten the youngest. Thunder outside; suddenly, inside, everything was calm. (Sample text)"),
      L("Dirigente · Villavicencio", "Unit leader · Villavicencio")),
    mem("m16", 1985, L("El cuaderno de bitácora", "The logbook"),
      L("Cada patrulla llevaba su cuaderno. El nuestro tenía manchas de chocolate, dibujos torcidos y una frase del último día: «Volvimos distintos». (Texto de ejemplo)", "Every patrol kept a logbook. Ours had chocolate stains, crooked drawings and a line from the last day: “We came back different.” (Sample text)"),
      L("Scout · Armenia", "Scout · Armenia")),
    mem("m17", 1987, L("Las botas embarradas", "The muddy boots"),
      L("Volvimos con las botas tan embarradas que mi mamá las dejó afuera tres días. Aun así las guardé: cada mancha era un sendero que había recorrido. (Texto de ejemplo)", "We came back with boots so muddy my mother left them outside for three days. I kept them anyway: every stain was a trail I had walked. (Sample text)"),
      L("Scout · Neiva", "Scout · Neiva")),
    mem("m18", 1988, L("Una tarde de servicio", "An afternoon of service"),
      L("Limpiamos la quebrada del barrio una tarde entera. Al día siguiente vimos pasar el agua clara y los vecinos salieron a aplaudir desde las ventanas. (Texto de ejemplo)", "We cleaned the neighborhood stream for a whole afternoon. The next day we watched the clear water flow by and the neighbors came out to applaud from their windows. (Sample text)"),
      L("Dirigente · Santa Marta", "Unit leader · Santa Marta")),
    mem("m19", 1989, L("Aprendimos a caminar juntos", "We learned to walk together"),
      L("Al principio caminábamos en dos filas separadas. Al final del campamento nadie recordaba quién era de cuál: éramos, simplemente, la patrulla. (Texto de ejemplo)", "At first we walked in two separate lines. By the end of camp nobody remembered who belonged to which: we were, simply, the patrol. (Sample text)"),
      L("Scout · Montería", "Scout · Montería")),
    mem("m20", 1993, L("Rumbo al Jamboree", "Bound for the Jamboree"),
      L("Cosimos las banderas de la delegación la noche antes de viajar. Llevábamos una maleta de regalos para intercambiar y el corazón lleno de preguntas. (Texto de ejemplo)", "We sewed the delegation's flags the night before travelling. We carried a suitcase of gifts to swap and a heart full of questions. (Sample text)"),
      L("Delegado · Bogotá", "Delegate · Bogotá")),
    mem("m21", 1997, L("Reforestación en la loma", "Reforesting the hillside"),
      L("Sembramos trescientos arbolitos en una loma pelada. Pasaron los años y hoy, cuando paso por ahí, hay sombra donde antes solo había sol. (Texto de ejemplo)", "We planted three hundred little trees on a bare hillside. Years went by and today, when I pass there, there is shade where once there was only sun. (Sample text)"),
      L("Exscout · Duitama", "Former scout · Duitama")),
    // 2000–2014
    mem("m22", 2002, L("El primer correo electrónico", "The first email"),
      L("Escribimos el primer correo del grupo en un café internet. Tardamos una hora en redactar tres líneas y aun así nos pareció magia. (Texto de ejemplo)", "We wrote the group's first email at an internet café. It took us an hour to write three lines and it still felt like magic. (Sample text)"),
      L("Dirigente · Bogotá", "Unit leader · Bogotá")),
    mem("m23", 2006, L("Voluntarios sin fronteras", "Volunteers without borders"),
      L("Coordinamos una jornada con jóvenes de tres ciudades a través de mensajes. Nunca nos habíamos visto, pero el día del servicio ya éramos un equipo. (Texto de ejemplo)", "We coordinated a service day with young people from three cities through messages. We had never met, but on the day we were already a team. (Sample text)"),
      L("Voluntaria · Cali", "Volunteer · Cali")),
    mem("m24", 2010, L("Metas con nombre propio", "Goals with a name"),
      L("Dejamos de decir «ayudar» y empezamos a escribir metas: cuántas familias, cuántos árboles, cuántos meses. Fue la primera vez que vimos nuestro impacto en números. (Texto de ejemplo)", "We stopped saying “help” and started writing goals: how many families, how many trees, how many months. It was the first time we saw our impact in numbers. (Sample text)"),
      L("Coordinador de proyecto · Medellín", "Project coordinator · Medellín")),
    mem("m25", 2013, L("La noche de las estrellas fugaces", "The night of the shooting stars"),
      L("Nos tumbamos en el pasto a contar estrellas fugaces. Pedí un deseo en voz baja; creo que todavía se está cumpliendo. (Texto de ejemplo)", "We lay on the grass counting shooting stars. I made a wish under my breath; I think it is still coming true. (Sample text)"),
      L("Scout · Pamplona", "Scout · Pamplona")),
    // 2015–hoy
    mem("m26", 2017, L("La voz de los jóvenes", "The voice of the young"),
      L("Por primera vez, la mesa de decisiones tenía más jóvenes que adultos. Hablé con las manos sudando y todos escucharon hasta el final. (Texto de ejemplo)", "For the first time, the decision table had more young people than adults. I spoke with sweaty hands, and everyone listened to the end. (Sample text)"),
      L("Joven líder · Bogotá", "Young leader · Bogotá")),
    mem("m27", 2021, L("Campamento desde el patio", "Camp from the backyard"),
      L("Armamos la carpa en el patio y nos conectamos desde cada casa. Cantamos a través de una pantalla y, por un rato, el patio fue un bosque. (Texto de ejemplo)", "We pitched the tent in the backyard and connected from every home. We sang through a screen and, for a while, the backyard was a forest. (Sample text)"),
      L("Scout · Barranquilla", "Scout · Barranquilla")),
    mem("m28", 2024, L("Pisadas que continúan", "Footsteps that carry on"),
      L("Encontré en el cuarto de mi abuelo unas botas viejas con la suela gastada. Me las puse y supe que el camino todavía no había terminado. (Texto de ejemplo)", "In my grandfather's room I found an old pair of boots with worn-out soles. I put them on and knew the trail was not over yet. (Sample text)"),
      L("Joven scout · Bogotá", "Young scout · Bogotá"))
  ];

  const ui = {
    es: {
      era: "Era", today: "hoy", approx: "c.", orb: "Línea de tiempo: año actual. Arrastra o usa las flechas para viajar en el tiempo", eras: "Eras del escultismo colombiano",
      hint_drag: "Arrastra la línea para viajar en el tiempo", hint_touch: "Desliza para viajar en el tiempo",
      open: "Ampliar foto", close: "Cerrar", prev: "Anterior", next: "Siguiente", source: "Fuente",
      undated: "Sin fecha exacta", undated_text: "Imagen de ejemplo. No se conoce la fecha exacta, solo el periodo aproximado en el que se tomó.",
      mem: "Recuerdo", mem_open: "Abrir recuerdo", mem_close: "Cerrar recuerdo", mem_tip: "Haz clic para leerlo", mem_tip_gold: "Ya lo leíste",
      mem_hint: "Haz clic en las pisadas azules: guardan recuerdos", mem_hint_touch: "Toca las pisadas azules: guardan recuerdos",
      mem_found: "Recuerdo descubierto", mem_era_done: "Descubriste todos los recuerdos de esta época ✦", mem_all: "Descubriste todos los recuerdos ✦", mem_all_line: "Los encontraste todos",
      mem_prog: "Recuerdos descubiertos", mem_of: "de", mem_reset: "Volver a empezar", mem_modal_prog: "recuerdos descubiertos",
      col_ph: "Foto", col_ph_l: "Fotos de esta época", col_mem_l: "Recuerdos de esta época",
      col_new_ph: "Foto por coleccionar", col_new_mem: "Recuerdo por descubrir",
      col_when_ph: "Busca su marco colgado entre\u00A0{a}\u00A0y\u00A0{b}", col_when_ph1: "Busca su marco colgado hacia\u00A0{a}", col_how_mem: "Sigue las pisadas azules ✦",
      col_again_ph: "Haz clic para volver a verla", col_again_mem: "Haz clic para volver a leerlo",
      col_found_ph: "Foto coleccionada", col_this_era: "en esta época",
      col_ph_era_done: "Coleccionaste todas las fotos de esta época ✦", col_ph_all: "Coleccionaste todas las fotos ✦",
      col_ph_prog: "Fotos coleccionadas",
      col_intro: "Cada círculo guarda un hallazgo de esta época. Haz clic en uno dorado para volver a verlo ✦",
      col_intro_touch: "Cada círculo guarda un hallazgo de esta época. Toca uno dorado para volver a verlo ✦"
    },
    en: {
      era: "Era", today: "today", approx: "c.", orb: "Timeline: current year. Drag or use the arrow keys to travel through time", eras: "Eras of Colombian scouting",
      hint_drag: "Drag the line to travel through time", hint_touch: "Swipe to travel through time",
      open: "Enlarge photo", close: "Close", prev: "Previous", next: "Next", source: "Source",
      undated: "No exact date", undated_text: "Sample image. The exact date is unknown, only the approximate period in which it was taken.",
      mem: "Memory", mem_open: "Open memory", mem_close: "Close memory", mem_tip: "Click to read it", mem_tip_gold: "You already read it",
      mem_hint: "Click the blue footprints: they hold memories", mem_hint_touch: "Tap the blue footprints: they hold memories",
      mem_found: "Memory discovered", mem_era_done: "You discovered every memory of this era ✦", mem_all: "You discovered every memory ✦", mem_all_line: "You found them all",
      mem_prog: "Memories discovered", mem_of: "of", mem_reset: "Start over", mem_modal_prog: "memories discovered",
      col_ph: "Photo", col_ph_l: "Photos of this era", col_mem_l: "Memories of this era",
      col_new_ph: "Photo to collect", col_new_mem: "Memory to discover",
      col_when_ph: "Look for its hanging frame between\u00A0{a}\u00A0and\u00A0{b}", col_when_ph1: "Look for its hanging frame around\u00A0{a}", col_how_mem: "Follow the blue footprints ✦",
      col_again_ph: "Click to see it again", col_again_mem: "Click to read it again",
      col_found_ph: "Photo collected", col_this_era: "in this era",
      col_ph_era_done: "You collected every photo of this era ✦", col_ph_all: "You collected every photo ✦",
      col_ph_prog: "Photos collected",
      col_intro: "Each circle holds a find from this era. Click a golden one to see it again ✦",
      col_intro_touch: "Each circle holds a find from this era. Tap a golden one to see it again ✦"
    }
  };

  return { now: NOW, eras, events, kinds, photos, bgs, memories, ui };
})();
