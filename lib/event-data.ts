// Fuente centralizada de datos del evento para la invitación.
// Placeholders genéricos: editar acá con los datos reales de la boda.
// ponytail: config estática en archivo; un panel de edición es nice-to-have futuro.

import { env } from "@/lib/env";

export type ScheduleItem = {
  time: string; // "16:00"
  title: string;
  description: string;
  icon: string;
};

// Decoración floral de esquinas. Los PNG viven en /public/decor.
export type DecorCorner =
  | "top-left"
  | "top-right"
  | "bottom-left"
  | "bottom-right";

export type Decoration = {
  src: string;
  corner: DecorCorner;
  width: number; // ancho intrínseco del PNG
  height: number; // alto intrínseco del PNG
  // "corner" (default): ancho fijo, el arte abraza la esquina en L.
  // "side": alto completo, el arte se pega al costado (el canvas es
  // transparente, así que el sobrante se recorta sin verse).
  fit?: "corner" | "side";
  mobile?: {
    corner: DecorCorner;
    width?: "small" | "default";
  } | "hidden";
  hidden?: boolean;
};

export type WeddingEvent = {
  slug: string;
  coupleNames: string;
  date: string; // "Sábado 12 de septiembre de 2026"
  time: string; // "18:00"
  weddingTimestamp: string; // ISO 8601 — para el countdown
  venueAddress: string;
  mapsUrl: string;
  dressCode: string;
  contactName: string;
  contactPhone: string;
  heroImage: string;
  ceremonyImage: string;
  faqImage: string;
  story: { heading: string; paragraphs: string[]; image: string };
  schedule: ScheduleItem[];
  faq: { question: string; answer: string }[];
  decor: {
    history: Decoration[];
    schedule: Decoration[];
    faq: Decoration[];
    ceremony: Decoration[];
  };
};

export const weddingEvent: WeddingEvent = {
  slug: env.EVENT_SLUG,
  coupleNames: "Rodolfo",
  date: "Fecha a confirmar",
  time: "19:00",
  // Fecha random placeholder: ajustar con la fecha real de la boda.
  weddingTimestamp: "2027-02-07T16:00:00-03:00",
  venueAddress: "Lugar a confirmar",
  mapsUrl: "",
  dressCode: "Informal",
  contactName: "la organización",
  contactPhone: "número de contacto del evento",
  heroImage: "/photos/hero.webp",
  ceremonyImage: "/photos/ceremonia.webp",
  faqImage: "/photos/preguntas_02.webp",
  story: {
    heading: "Te invitamos a ser parte",
    paragraphs: [
      "Un nuevo año merece un festejo con las personas que queremos.",
      "¡A CELEBRAR!",
      "Te invitamos a compartir el cumpleaños de Rodolfo, con música, comida y buenos momentos."
    ],
    image: "/photos/invitamos.webp",
  },
  schedule: [
    { time: "19:30", title: "Bienvenida", description: "Nos encontramos para empezar el festejo.", icon: "/icons/recepcion.png" },
    { time: "20:00", title: "Baile de Entrada", description: "Aplaudan aunque bailemos mal.", icon: "/icons/baile-de-entrada.webp" },
    { time: "20:30", title: "Recepción", description: "A la caza de canapés.", icon: "/icons/recepcion.png" },
    { time: "20:30", title: "Fotos Familiares", description: "Sonrían, después las borramos.", icon: "/icons/fotos.png" },
    { time: "21:30", title: "Brindis", description: "Un brindis por un nuevo año.", icon: "/icons/mesa-dulce.png" },
    { time: "22:00", title: "Cena", description: "Pintó la gula.", icon: "/icons/cena.png" },
    { time: "23:00", title: "Baile", description: "Entran los prohibidos.", icon: "/icons/baile.png" },
    { time: "00:30", title: "Mesa Dulce y Barra Libre", description: "Azúcar, alcohol y descontrol.", icon: "/icons/mesa-dulce.png" },
    { time: "03:00", title: "Cotillón y Toro Mecánico", description: "A domar o morir.", icon: "/icons/cotillon.png" },
    { time: "04:00", title: "Medianoche", description: "El bajón salvador.", icon: "/icons/medianoche.webp" },
  ],
  get faq() {
    return [
      { question: "Código de vestimenta", answer: "Venite con ropa cómoda para disfrutar del festejo." },
      { question: "Horario", answer: "El horario definitivo se confirmará junto con los detalles del evento." },
      { question: "Estacionamiento", answer: "Consultá con la organización por las opciones de estacionamiento del lugar." }
    ];
  },
  decor: {
    // "Te invitamos a ser parte"
    history: [
      {
        src: "/decor/rose-bottom-right.png",
        corner: "bottom-right",
        width: 2500,
        height: 2500,
        mobile: "hidden",
        hidden: true,
      },
    ],
    // Cronograma — un asset por costado, pegados al borde y a alto completo
    schedule: [
      {
        src: "/decor/cherry-top-right.png",
        corner: "top-right",
        width: 1920,
        height: 1080,
        fit: "side",
        mobile: { corner: "top-right", width: "default" },
      },
    ],
    faq: [],
    // Ceremonia y festejo
    ceremony: [
      {
        src: "/decor/rose-top-left.png",
        corner: "top-left",
        width: 2500,
        height: 2500,
        mobile: "hidden",
        hidden: true,
      },
    ],
  },
};

export function getEvent(slug: string): WeddingEvent | null {
  if (slug !== weddingEvent.slug) return null;
  return weddingEvent;
}
