import { IMPASTO_URL, SERVICE_PAGES } from './service-pages';

export interface IndustryExample {
  id: string;
  title: string;
  preview: string;
  /** El problema del negocio. */
  problem: string;
  /** Qué implemento. */
  build: string;
  /** Cómo cambia la interacción con el cliente. */
  change: string;
  demoTitle: string;
  rows: [string, string][];
  action: string;
  visual: { alt: string; height: number; position: string; generated?: true };
  /** Caso real (Impasto) en lugar de ejemplo conceptual. */
  realCase?: { text: string; linkText: string; href: string };
  link: { href: string; text: string };
}

export const INDUSTRY_EXAMPLES: IndustryExample[] = [
  {
    id: 'turismo',
    title: 'Turismo y traslados',
    preview: 'Taxis, remises, aeropuerto y excursiones',
    problem: 'Te escriben «¿cuánto sale del aeropuerto al hotel?» y no sabés la fecha, el horario ni cuántas personas viajan. Terminás pidiendo los datos de a uno, en varios mensajes.',
    build: 'Armo una web con tus servicios separados (traslados, excursiones, zonas que cubrís) y una consulta que pide fecha, origen, destino y cantidad de pasajeros antes de enviarse por WhatsApp.',
    change: 'La primera consulta ya llega completa. Cotizás directo, sin repreguntar, y quien escribe sabe desde el principio qué datos necesitás.',
    demoTitle: 'Traslado desde el aeropuerto',
    rows: [['Fecha y horario', 'Llegada del vuelo'], ['Origen → destino', 'Aeropuerto → alojamiento'], ['Pasajeros', 'Cantidad de personas y equipaje']],
    action: 'Pedir cotización',
    visual: { alt: 'Mercedes-Benz Sprinter blanca de pasajeros con una patente argentina ficticia de demostración', height: 1600, position: 'center 62%' },
    link: { href: '/#portfolio', text: 'Ver trabajos' },
  },
  {
    id: 'gastronomia',
    title: 'Gastronomía',
    preview: 'Menú, pedido, retiro o delivery',
    problem: 'Atendés el local y te entran pedidos por mensaje a medias: sin el tamaño de la pizza, sin la dirección o sin decir si retiran o piden delivery.',
    build: 'Armo un menú pensado para el celular, con variantes por producto, un carrito y un paso para elegir retiro o delivery y cargar la dirección.',
    change: 'El cliente mira el menú, arma su pedido y te lo manda completo. Vos revisás y confirmás en lugar de ir anotando y preguntando.',
    demoTitle: 'Pedido para retiro o delivery',
    rows: [['Producto', 'Elegido del menú'], ['Variante', 'Tamaño y extras'], ['Entrega', 'Retiro o delivery con dirección']],
    action: 'Enviar pedido',
    visual: { alt: 'Captura de la carta de Impasto Pizzería con sus variedades de pizza', height: 575, position: 'center' },
    realCase: {
      text: 'Esto lo hice en el sitio de',
      linkText: 'Impasto Pizzería',
      href: IMPASTO_URL,
    },
    link: { href: SERVICE_PAGES.chatbot.path, text: 'Cómo sumo un asistente a la web' },
  },
  {
    id: 'gimnasios',
    title: 'Gimnasios',
    preview: 'Horarios y clase de prueba',
    problem: 'Todos los días te preguntan qué clases das, a qué hora y si se puede probar antes de anotarse. Respondés lo mismo una y otra vez.',
    build: 'Ordeno las clases por actividad y horario en una grilla clara, y agrego un botón para pedir una clase de prueba eligiendo actividad y franja.',
    change: 'Las dudas de horarios se resuelven mirando la web. Lo que te llega es una persona que ya eligió qué quiere probar y cuándo puede ir.',
    demoTitle: 'Pedir una clase de prueba',
    rows: [['Actividad', 'Elegida de la grilla'], ['Franja', 'Mañana, tarde o noche'], ['Modalidad', 'Clase de prueba']],
    action: 'Solicitar clase de prueba',
    visual: { alt: 'Espacio de entrenamiento con mancuernas y bancos junto a ventanas', height: 853, position: 'center 59%' },
    link: { href: '/#planes', text: 'Comparar planes web' },
  },
  {
    id: 'ferreterias',
    title: 'Ferreterías',
    preview: 'Precio y disponibilidad por producto',
    problem: 'Te preguntan «¿cuánto salen los tornillos?» y antes de contestar tenés que averiguar de qué medida y cuántas unidades necesitan.',
    build: 'Ordeno el catálogo por rubro y medida. Cada producto tiene un pedido de precio y disponibilidad donde se indica producto, medida y cantidad.',
    change: 'Llega la consulta con todo lo necesario para mirar stock y pasar precio. Menos idas y vueltas, y respuestas más rápidas.',
    demoTitle: 'Consultar precio y disponibilidad',
    rows: [['Producto', 'Rubro y artículo'], ['Medida', 'Según el catálogo'], ['Cantidad', 'Unidades o metros']],
    action: 'Pedir precio y disponibilidad',
    visual: { alt: 'Ferretería de barrio ficticia con mostrador vidriado, pasillos y estantes llenos de fijaciones, herramientas, cables y accesorios de plomería', height: 720, position: 'center', generated: true },
    link: { href: '/#planes', text: 'Ver el plan de tienda online' },
  },
  {
    id: 'estudios-juridicos',
    title: 'Estudios jurídicos',
    preview: 'Áreas de práctica y primera consulta',
    problem: 'Te piden un turno por mensaje, pero no sabés de qué tema se trata ni en qué horario pueden hablar, y la persona no tiene claro qué áreas atendés.',
    build: 'Separo las áreas de práctica con una explicación breve de cada una y agrego un formulario corto: tema general, medio de contacto y franja horaria. Sin pedir documentos ni datos sensibles.',
    change: 'Quien escribe entiende si lo que necesita entra en tu estudio, y vos recibís un primer contacto ordenado para responder con criterio.',
    demoTitle: 'Solicitar una primera consulta',
    rows: [['Área', 'Elegida de la lista'], ['Contacto', 'Teléfono o email'], ['Franja horaria', 'Mañana o tarde']],
    action: 'Solicitar primera consulta',
    visual: { alt: 'Documentos y una lapicera sobre un escritorio de madera con luz natural', height: 847, position: 'center 56%' },
    link: { href: '/#planes', text: 'Comparar planes web' },
  },
];
