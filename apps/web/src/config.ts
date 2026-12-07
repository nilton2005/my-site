// Datos del sitio en un solo lugar. Los textos de cada idioma están en i18n.ts.
export const SITE = {
  url: "https://my-site-nilton-taco.pages.dev",
  name: "Nilton Taco",
} as const;

// La oferta del final de cada artículo (components/OfertaMonkya.astro). Cambia aquí el porcentaje, los minutos o las
// condiciones; con `activa: false` el bloque desaparece de todos los artículos.
export const OFERTA = {
  activa: true,
  empresa: "Monkya",
  porcentaje: 50,
  minutos: 15,
  // Cupos, prendas incluidas, vigencia… Si está vacío, no se muestra ninguna línea de condiciones.
  condiciones: { es: "Hasta 10 cupos al mes. Una prenda para eventos por persona.", en: "Up to 10 spots a month. One event garment per person." },
} as const;

export const AUTHOR = {
  name: "Nilton Taco",
  fullName: "Nilton Huayroccacya Taco",
  role: "Desarrollador backend junior · Node.js y TypeScript",
  // Deja vacío ("") lo que no quieras mostrar: el sitio oculta los enlaces vacíos.
  github: "https://github.com/HakDev-sudo",
  linkedin: "https://www.linkedin.com/in/nilton-huayroccacya-taco",
} as const;

// Perfiles para los datos estructurados: le dicen a Google que todos son la misma persona.
export const PERFILES = [AUTHOR.linkedin, AUTHOR.github, "https://github.com/nilton2005"].filter(Boolean);
