// Datos de ejemplo (mock). Reemplazar por los reales cuando estén listos.
const I18N = {
  es: {
    nav_memory:"Memoria", nav_map:"Mapa", nav_listen:"Colombia escucha", nav_listen_s:"Escucha",
    hero_eyebrow:"ILT · Interamérica",
    hero_lead:"Un recorrido por la memoria y el servicio del escultismo colombiano. Mira de dónde venimos, descubre lo que hacemos y cuéntanos tu historia.",
    hero_cta:"Comenzar el recorrido", hero_cta2:"Dejar mi voz",
    a_eyebrow:"Sala I", a_title:"Memoria del escultismo colombiano",
    a_lead:"Un rincón de nuestra memoria, para que América conozca de dónde venimos.",
    b_eyebrow:"Sala II", b_title:"Mapa de proyectos destacados",
    b_lead:"Nuestro servicio como país: ideas que pueden inspirar y potenciar a otros.",
    c_eyebrow:"Sala III", c_title:"Colombia escucha",
    c_lead:"Cada voz es un canto: escucha a América y deja el tuyo en el bosque.",
    foot:"Colombia lleva su historia, escucha a América y la transforma en liderazgo.",
    all:"Todos", year:"Año", source:"Fuente", where:"Lugar", problem:"Problemática", actions:"Actividades", impact:"Impacto", people:"Responsables",
    pick:"Toca un punto del mapa para conocer el proyecto."
  },
  en: {
    nav_memory:"Memory", nav_map:"Map", nav_listen:"Colombia listens", nav_listen_s:"Listen",
    hero_eyebrow:"ILT · Interamerica",
    hero_lead:"A journey through the memory and service of Colombian scouting. See where we come from, discover what we do and share your story.",
    hero_cta:"Start the tour", hero_cta2:"Leave my voice",
    a_eyebrow:"Hall I", a_title:"Memory of Colombian Scouting",
    a_lead:"A corner of our memory, so the Americas know where we come from.",
    b_eyebrow:"Hall II", b_title:"Featured projects map",
    b_lead:"Our service as a country: ideas that can inspire and empower others.",
    c_eyebrow:"Hall III", c_title:"Colombia listens",
    c_lead:"Every voice is a song: listen to the Americas and leave yours in the forest.",
    foot:"Colombia brings its story, listens to the Americas and turns it into leadership.",
    all:"All", year:"Year", source:"Source", where:"Place", problem:"Challenge", actions:"Activities", impact:"Impact", people:"Leads",
    pick:"Tap a point on the map to explore the project."
  }
};

const MEM_PROMPTS = {
  es:["¿Qué parte de la historia del escultismo colombiano te gustó conocer mejor?","¿Qué tradición de tu país merece conservarse para las próximas generaciones?","¿Qué valor scout permanece vigente aunque cambien los uniformes y las generaciones?","¿Qué historia de tu movimiento te gustaría que otros países conocieran?"],
  en:["Which part of Colombian scouting history did you enjoy learning about most?","Which tradition of your country deserves to be preserved for future generations?","Which scout value remains relevant even as uniforms and generations change?","Which story from your movement would you like other countries to know?"]
};

// Los proyectos del mapa viven en map-data.js; las preguntas y voces de
// «Colombia escucha», en listen-data.js.

// Fotos y fechas PLACEHOLDER (picsum.photos por semilla). Reemplazar por las reales.
const IMG = (seed, w, h) => `https://picsum.photos/seed/${seed}/${w}/${h}`;

// ---- Textos adicionales (rediseño por páginas) ----
Object.assign(I18N.es, {
  nav_home:"Inicio", nav_listen:"Colombia escucha", nav_listen_s:"Escucha",
  hero_lead:"Un recorrido digital por la memoria y el servicio del escultismo colombiano: de dónde venimos, qué hacemos hoy y qué podemos aprender juntos.",
  route_title:"Tres paradas para conocernos", more:"Entrar →",
  stop1:"Una línea de tiempo con los momentos que marcaron al escultismo colombiano.",
  stop2:"Proyectos de servicio de todo el país, filtrables por Objetivo de Desarrollo Sostenible.",
  stop3:"Un espacio para que cuentes tu experiencia y compartas ideas con otros países.",
  a_eyebrow:"Parada 1", b_eyebrow:"Parada 2", c_eyebrow:"Parada 3",
  reflect:"Para reflexionar", next:"Siguiente", prev:"Anterior", home:"Inicio"
});
Object.assign(I18N.en, {
  nav_home:"Home", nav_listen:"Colombia listens", nav_listen_s:"Listen",
  hero_lead:"A digital journey through the memory and service of Colombian scouting: where we come from, what we do today and what we can learn together.",
  route_title:"Three stops to get to know us", more:"Enter →",
  stop1:"A timeline of the moments that shaped Colombian scouting.",
  stop2:"Service projects from across the country, filterable by Sustainable Development Goal.",
  stop3:"A space to share your experience and exchange ideas with other countries.",
  a_eyebrow:"Stop 1", b_eyebrow:"Stop 2", c_eyebrow:"Stop 3",
  reflect:"To reflect on", next:"Next", prev:"Previous", home:"Home"
});
const WORDS = {
  es:["Memoria","Servicio","Liderazgo","Aventura","Hermandad","Naturaleza","Juventud","Paz","Comunidad","Colombia"],
  en:["Memory","Service","Leadership","Adventure","Brotherhood","Nature","Youth","Peace","Community","Colombia"]
};
