// La selva del mono: ramas, hojas y plátanos dibujados en SVG al compilar (sin JavaScript en el cliente).
// Son decorativos (aria-hidden). La forma sale de aquí; los colores, de variables CSS (styles/selva.css), así que
// cambian con el tema claro/oscuro. Todo usa un azar con semilla: el dibujo es el mismo en cada compilación.
//
//   Cada parte es un plátano colgando, y su forma dice cuánto se lo ha comido el mono:
//   cáscara abierta = publicada · medio pelado con mordida real = avance o borrador · entero = próximamente.
//   Lo ya recorrido es rama firme con brotes y hojas doradas; lo que falta, la misma rama más tenue.
import type { Estado } from "./serie";

function azar(semilla: number) {
  let a = semilla >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

type P = [number, number];
const f = (n: number) => Math.round(n * 10) / 10;

/** Curva suave (Catmull-Rom → Bézier) que pasa por todos los puntos. */
function curva(pts: P[], mover = true): string {
  let d = mover ? `M${f(pts[0][0])} ${f(pts[0][1])}` : `L${f(pts[0][0])} ${f(pts[0][1])}`;
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[i - 1] ?? pts[i];
    const p1 = pts[i];
    const p2 = pts[i + 1];
    const p3 = pts[i + 2] ?? p2;
    const c1: P = [p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6];
    const c2: P = [p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6];
    d += `C${f(c1[0])} ${f(c1[1])} ${f(c2[0])} ${f(c2[1])} ${f(p2[0])} ${f(p2[1])}`;
  }
  return d;
}

// ─── Hojas, plátanos y corteza ────────────────────────────────────────────────────────────────────

/** Hoja tropical asimétrica en paleta dorada Mokya (base en 0,0 apuntando hacia +x). */
export function hojaEn(escala = 1, rot = 0, tx = 0, ty = 0): string {
  const tr =
    tx || ty || rot || escala !== 1
      ? ` transform="translate(${f(tx)} ${f(ty)}) rotate(${f(rot)}) scale(${f(escala)})"`
      : "";
  return (
    `<g class="hoja-selva"${tr}>` +
    `<path class="hoja-tallo" d="M-1.2 0Q.6-.2 2.2-.2"/>` +
    `<path class="hoja-lamina" d="M1.5-.2C5.2-6.4 13.8-5.8 19.6-.6 14.4 5 6 6 1.5-.2Z"/>` +
    `<path class="hoja-sombra" d="M1.8-.1C7.5-.8 13.8-.9 19.3-.6 14.3 4.6 6.2 5.5 1.8-.1Z"/>` +
    `<path class="hoja-nervio" d="M2-.1Q10.5-.9 17.8-.6M6.8-.5 9.5-2.8M11.4-.6 13.8-2.3M8-.3 10.6 2.1"/>` +
    `</g>`
  );
}

/** SVG autónomo de una hoja dorada (usado en la rama del índice del artículo). */
export const hoja = () =>
  `<svg viewBox="-2 -7 23 14" aria-hidden="true" focusable="false">${hojaEn(1, 0, 0, 0)}</svg>`;

/**
 * Un plátano colgando de su pedicelo leñoso, según cuánto se lo ha comido Monkya. (x, y) es donde se agarra a la rama.
 *   publicado → cáscara vacía de cuatro tiras flexibles asimétricas
 *   avance / borrador → medio pelado con tira trasera al tallo y doble muesca real de mordida en la pulpa
 *   proximamente → plátano Cavendish entero con tres facetas y punta floral
 */
function platano(x: number, y: number, estado: Estado): string {
  const pedicelo =
    `<path class="pedicelo" d="M-1.1-.4C-1.2 2.4-1.6 5-2.4 7.4Q0 8.4 2.1 7.5C1.5 5 1.2 2.4 1.1-.4Z"/>` +
    `<path class="pedicelo-luz" d="M-.3.3V6.8"/>`;

  let cuerpo: string;
  if (estado === "publicado") {
    cuerpo =
      `<g class="cascara">` +
      `<path class="cascara-dentro" d="M-1.8 7.5C-4.8 13.5-5.8 21.8-3.2 29.5-2.6 31-1.2 30.8-1 29-.5 22.8-.2 16 .4 9.5Z"/>` +
      `<path class="cascara-dentro" d="M1.6 7.6C4.8 13.2 6.2 20.5 4.4 27.4 4 28.8 2.6 28.6 2.3 27 1.4 21.5.6 15.5-.2 9.5Z"/>` +
      `<path class="fruto" d="M-2.3 7.2C-9.2 9.4-14.8 15.8-14.2 24.2-14 26.5-11.8 26.8-11.1 24.6-9.4 19.2-6.4 14-1.2 10.6Z"/>` +
      `<path class="cascara-forro" d="M-2.1 8C-6.8 9.8-10.5 13.8-11.8 18.8-9.5 15.4-6.2 12.4-1.5 10.3Z"/>` +
      `<path class="fruto-sombra-borde" d="M1.9 7.3C8.8 9.2 14.6 15 14.8 22.8 14.9 25.2 12.8 25.8 11.8 23.6 9.8 18.5 6.4 13.8 1 10.6Z"/>` +
      `<path class="cascara-forro" d="M1.7 8C6.5 9.6 10.4 13.4 11.9 18 9.5 14.8 6.2 12.2 1.2 10.3Z"/>` +
      `<path class="fruto" d="M-2.6 6.8C-1 8 1 8 2.3 6.9 2.8 8.8 2.1 10.6 0 11-2.1 10.6-2.9 8.8-2.6 6.8Z"/>` +
      `<circle class="fruto-punta" cx="-13.2" cy="25.5" r="1"/>` +
      `<circle class="fruto-punta" cx="13.9" cy="24.2" r="1"/>` +
      `<circle class="fruto-punta" cx="-2.2" cy="30" r=".95"/>` +
      `</g>`;
  } else if (estado === "avance" || estado === "borrador") {
    cuerpo =
      `<g class="medio">` +
      `<path class="fruto-sombra-borde" d="M-2.4 7C-4.8 10-5.2 14.2-4.6 17.5H3.2C2.8 13.5 2.6 9.8 2.1 7Z"/>` +
      `<path class="pulpa" d="M-3.6 17C-3.8 12.6-2.8 8.8-.2 7.8 1.2 7.3 2.4 7.8 2.7 9 1.6 10 2 11.8 3.6 12 3.3 13.5 4.4 14.8 5.6 14.3 5.5 15.8 5.1 16.8 4.6 17.5Z"/>` +
      `<path class="pulpa-sombra" d="M1.5 9.2C1.4 11.4 2.8 13 4.8 14"/>` +
      `<path class="fruto" d="M-4.3 15.6C-9.6 17-13 21.4-12 26.6-11.6 28.2-9.8 27.8-9.2 26-8 22.4-6 19.4-3.2 17.8Z"/>` +
      `<path class="cascara-forro" d="M-4.2 16C-7.8 17.2-10.2 20-10.6 23.2-8.8 20.8-6.4 18.6-3.5 17.5Z"/>` +
      `<path class="fruto-sombra-borde" d="M4.6 15.6C9.8 16.8 13 21 12.2 26 11.8 27.6 10 27.2 9.4 25.6 8.2 22.2 6.2 19.4 3.5 17.8Z"/>` +
      `<path class="cascara-forro" d="M4.4 16C7.8 17.2 10.2 19.8 10.6 22.8 8.8 20.6 6.4 18.6 3.7 17.5Z"/>` +
      `<path class="fruto" d="M-4.5 16C-5.4 23.5-1.6 30.8 4.8 33.6 6.6 34.4 8 33.2 7 31.4 3.8 27 4.3 21.4 4.8 16Z"/>` +
      `<path class="fruto-sombra" d="M.5 17.2C.3 23.4 2.2 28.8 6.4 32.8 7.3 33.3 7.7 32.3 7 31.2 4 26.8 4.3 21.2 4.7 16.2Z"/>` +
      `<path class="cascara-dentro" d="M-3.6 15.8Q.2 17.4 4 15.8C3.4 20 2 23.4.2 23.8-1.6 23.4-3 20-3.6 15.8Z"/>` +
      `<path class="fruto-brillo" d="M-2.2 20.5C-2 25.2.2 29 3.6 31.6"/>` +
      `<ellipse class="fruto-punta" cx="6.4" cy="33.4" rx="1.4" ry="1.1" transform="rotate(25 6.4 33.4)"/>` +
      `</g>`;
  } else {
    cuerpo =
      `<g class="entero">` +
      `<path class="fruto" d="M-2.4 7.1C-4.5 9.2-8.6 14.5-8.2 21.8-7.8 27.5-3.8 32 2.4 34.2 5.2 35.2 8 34.8 9 33.4 9.8 32.2 8.6 30.5 6.8 29 .8 24.2-.2 15.8 1.8 9.2 2.1 8.1 2.2 7.4 2.1 7.2Q0 8.2-2.4 7.1Z"/>` +
      `<path class="fruto-sombra" d="M.1 7.7C-2.6 15.4-1.6 24.6 6.2 32 7.8 33.4 8.9 33.3 8.9 32.6 9.1 31.6 8.1 30.2 6.6 29 .8 24.2-.2 15.8 1.8 9.2Z"/>` +
      `<path class="fruto-luz" d="M-2 8.2C-6.8 14.2-7 24.4 1.6 31.6-2.1 24.4-2.6 15.4 0 8Z"/>` +
      `<path class="fruto-arista" d="M-.1 8.4C-2.8 15.6-1.8 24.6 5.8 31.8"/>` +
      `<path class="fruto-brillo" d="M-4.2 13.8C-5.4 19.8-3.5 25.8 1.6 30.2"/>` +
      `<path class="fruto-punta" d="M7.6 32.5C9.1 32.5 10.1 33.6 9.5 34.6 8.7 35.4 7.1 34.8 6.7 33.6Z"/>` +
      `</g>`;
  }
  return `<g class="nodo-fruto ${estado}" transform="translate(${f(x)} ${f(y)})">${pedicelo}${cuerpo}</g>`;
}

interface OpcionesCorteza {
  clase?: string;
  corteIzq?: boolean;
}

/** Rama orgánica con corteza redondeada en la punta, vetas contenidas y luz natural. */
function corteza(eje: P[], g0: number, g1: number, r: () => number, opciones: OpcionesCorteza = {}): string {
  const { clase = "", corteIzq = false } = opciones;
  const esRamita = clase.includes("ramita");
  const esVertical = clase.includes("vertical");
  const n = eje.length;
  const arriba: P[] = [];
  const abajo: P[] = [];
  const grosor = (i: number) => g0 + (g1 - g0) * (i / (n - 1));

  eje.forEach(([x, y], i) => {
    const a = eje[Math.max(0, i - 1)]!;
    const b = eje[Math.min(n - 1, i + 1)]!;
    const dx = b[0] - a[0];
    const dy = b[1] - a[1];
    const l = Math.hypot(dx, dy) || 1;
    const nx = -dy / l;
    const ny = dx / l;
    const g = grosor(i) / 2;
    arriba.push([x + nx * g, y + ny * g]);
    abajo.push([x - nx * g, y - ny * g]);
  });

  const uB = abajo[n - 1]!;
  const fin = eje[n - 1]!;
  const prev = eje[n - 2]!;
  const dx = fin[0] - prev[0];
  const dy = fin[1] - prev[1];
  const l = Math.hypot(dx, dy) || 1;
  const capX = fin[0] + (dx / l) * (g1 * 0.52);
  const capY = fin[1] + (dy / l) * (g1 * 0.52);

  const pA0 = arriba[0]!;
  const cierreIzq = corteIzq ? `Q${f(eje[0]![0] - g0 * 0.35)} ${f(eje[0]![1])} ${f(pA0[0])} ${f(pA0[1])}` : "Z";
  const punta = esVertical ? `L${f(uB[0])} ${f(uB[1])}` : `Q${f(capX)} ${f(capY)} ${f(uB[0])} ${f(uB[1])}`;
  const colaAbajo = esVertical ? curva(abajo.slice().reverse(), false) : curva(abajo.slice(0, -1).reverse(), false);

  const contorno = `${curva(arriba)}${punta}${colaAbajo}${cierreIzq}`;
  const sombraArriba = eje.map(([x, y], i): P => (esVertical ? [x + grosor(i) * 0.06, y] : [x, y + grosor(i) * 0.08]));
  const sombra = `${curva(sombraArriba)}${punta}${colaAbajo}Z`;

  let vetas = "";
  let luces = "";
  if (esVertical) {
    const ejeLuz = eje.map(([x, y], i): P => [x - grosor(i) * 0.28, y]);
    luces = curva(ejeLuz);
  } else if (!esRamita) {
    const maxX = fin[0] - 8;
    for (let i = 1; i < n - 2; i++) {
      const [x, y] = eje[i]!;
      const g = grosor(i);
      if (r() > 0.32) {
        const off = (r() - 0.42) * g * 0.52;
        const largo = Math.min(6 + r() * 13, Math.max(0, maxX - x));
        if (largo > 3) {
          vetas += `M${f(x)} ${f(y + off)}Q${f(x + largo * 0.5)} ${f(y + off + (r() - 0.5) * 2.2)} ${f(x + largo)} ${f(y + off + (r() - 0.5) * 1.6)}`;
        }
      }
      if (r() > 0.35) {
        const lLuz = Math.min(9 + r() * 16, Math.max(0, maxX - x));
        if (lLuz > 4) {
          const ly = y - g * 0.31;
          luces += `M${f(x)} ${f(ly)}Q${f(x + lLuz * 0.5)} ${f(ly - 0.8)} ${f(x + lLuz)} ${f(ly + 0.3)}`;
        }
      }
    }
  }

  const anilloCorte = corteIzq
    ? `<ellipse class="corteza-corte" cx="${f(eje[0]![0])}" cy="${f(eje[0]![1])}" rx="${f(g0 * 0.28)}" ry="${f(g0 * 0.48)}" transform="rotate(-8 ${f(eje[0]![0])} ${f(eje[0]![1])})"/>` +
      `<circle class="corteza-corazon" cx="${f(eje[0]![0])}" cy="${f(eje[0]![1])}" r="${f(g0 * 0.1)}"/>`
    : "";

  return (
    `<g class="corteza ${clase}">` +
    `<path class="corteza-base" d="${contorno}"/>` +
    `<path class="corteza-sombra" d="${sombra}"/>` +
    (vetas ? `<path class="corteza-veta" d="${vetas}"/>` : "") +
    (luces ? `<path class="corteza-luz" d="${luces}"/>` : "") +
    anilloCorte +
    `</g>`
  );
}

/** Nudo de la madera con anillo concéntrico en (x, y). */
function nudo(x: number, y: number, r: () => number): string {
  const rx = 2.5 + r() * 1.3;
  const ry = 1.4 + r() * 0.85;
  return (
    `<ellipse class="nudo-halo" cx="${f(x)}" cy="${f(y)}" rx="${f(rx + 1.2)}" ry="${f(ry + 0.7)}"/>` +
    `<ellipse class="nudo" cx="${f(x)}" cy="${f(y)}" rx="${f(rx)}" ry="${f(ry)}"/>`
  );
}

// ─── La rama horizontal de la portada ─────────────────────────────────────────────────────────────

export interface RamaHorizontal {
  svg: string;
  /** Posición de cada parte, en fracción del ancho (0–1), para alinear los textos. */
  nodos: number[];
}

/**
 * Una rama viva que cruza toda la fila: gruesa a la izquierda, se afina hacia la punta con brotes y hojas doradas.
 * Lo recorrido es rama firme con follaje; lo que falta se atenúa gradualmente. Cada parte cuelga como un plátano.
 */
export function ramaHorizontal(estados: Estado[], semilla = 84): RamaHorizontal {
  const r = azar(semilla);
  const columnas = estados.length + 1;
  const W = columnas * 100;
  const H = 124;
  const cy = 58;
  const xNodo = (i: number) => i * 100 + 22;
  const fase = r() * 6;
  const yEje = (x: number) => cy + Math.sin(x / 135 + fase) * 8.5 + Math.cos(x / 62 + fase) * 2.4;
  const fin = W - 22;
  const eje: P[] = [];
  for (let x = -6; x <= fin; x += 12) eje.push([x, yEje(x)]);
  eje.push([fin, yEje(fin) - 2]);
  const gros = (x: number) => 22 - 16 * Math.max(0, Math.min(1, x / fin));

  let hechas = 0;
  while (hechas < estados.length && estados[hechas] === "publicado") hechas++;
  const corte = hechas === 0 ? -6 : Math.min(fin, xNodo(hechas - 1) + 70);

  let atras = "";
  let delante = "";

  // Brotes curvos alternados arriba y abajo, evitando chocar con los plátanos colgados
  let idxBrote = 0;
  for (let x = 52; x < fin - 38; x += 58 + r() * 28) {
    if (estados.some((_, i) => Math.abs(x - xNodo(i)) < 22)) continue;
    const y = yEje(x);
    const lado = idxBrote % 2 === 0 ? -1 : 1;
    idxBrote++;
    const hecho = x < corte;
    const largo = (hecho ? 27 : 16) + r() * 12;
    const angBase = lado * (28 + r() * 18);
    const rad1 = (angBase * Math.PI) / 180;
    const rad2 = (angBase * 0.65 * Math.PI) / 180;
    const p1: P = [x - 4, y + lado * gros(x) * 0.12];
    const p2: P = [x + Math.cos(rad1) * largo * 0.5, y + Math.sin(rad1) * largo * 0.5];
    const p3: P = [p2[0] + Math.cos(rad2) * largo * 0.55, p2[1] + Math.sin(rad2) * largo * 0.55];
    atras += corteza([p1, p2, p3], Math.min(5.2, gros(x) * 0.4), 1.6, r, { clase: "ramita" });
    const angFinal = (Math.atan2(p3[1] - p2[1], p3[0] - p2[0]) * 180) / Math.PI;
    if (hecho) {
      atras += hojaEn(0.8, angFinal + lado * 8, p3[0] - 1, p3[1]);
      atras += hojaEn(0.64, angFinal - lado * 42, p2[0] + 1, p2[1]);
    } else if (r() > 0.38) {
      atras += hojaEn(0.4, angFinal, p3[0], p3[1]);
    }
  }
  atras += hojaEn(0.56, -14, fin - 1, yEje(fin) - 2);

  let nudos = "";
  for (let x = 40; x < fin - 55; x += 95 + r() * 85) {
    nudos += nudo(x, yEje(x) + (r() - 0.5) * gros(x) * 0.25, r);
  }

  const nodos = estados.map((e, i) => {
    const x = xNodo(i);
    const y = yEje(x) + gros(x) * 0.34;
    delante += `<ellipse class="cojin-rama" cx="${f(x)}" cy="${f(y)}" rx="3.2" ry="2"/>`;
    delante += platano(x, y, e);
    return x / W;
  });

  const velo =
    hechas < estados.length
      ? `<defs><linearGradient id="rama-velo" gradientUnits="userSpaceOnUse" x1="${f(corte - 30)}" x2="${f(corte + 90)}" y1="0" y2="0"><stop offset="0" style="stop-color:var(--page);stop-opacity:0"/><stop offset="1" style="stop-color:var(--page);stop-opacity:var(--velo, .5)"/></linearGradient></defs><rect x="${f(corte - 30)}" y="0" width="${f(W - corte + 30)}" height="${H}" fill="url(#rama-velo)"/>`
      : "";
  const svg = `<svg class="rama-svg" viewBox="0 0 ${W} ${H}" aria-hidden="true" focusable="false">${atras}${corteza(eje, gros(eje[0]![0]), gros(fin), r)}${nudos}${velo}${delante}</svg>`;
  return { svg, nodos };
}

// ─── Rama del racimo de 5 plátanos (Platanos.astro) ───────────────────────────────────────────────

export const ANCLAS_RACIMO = [
  { x: 34, y: 16.2, rot: -5 },
  { x: 68, y: 13.4, rot: -2.5 },
  { x: 102, y: 12.6, rot: 0 },
  { x: 136, y: 13.8, rot: 2.5 },
  { x: 170, y: 16.6, rot: 5 },
] as const;

/** Rama curva cortada con hojas doradas y cojines leñosos de donde cuelgan los 5 plátanos al final del artículo. */
export function ramaRacimo(semilla = 2026): string {
  const r = azar(semilla);
  const eje: P[] = [
    [10, 17.5],
    [52, 11.5],
    [102, 9.8],
    [154, 12],
    [200, 17],
  ];
  const hojas =
    hojaEn(0.86, -145, 22, 14) +
    hojaEn(0.76, -22, 198, 16.5) +
    hojaEn(0.6, 24, 196, 17.5);
  const cojines = ANCLAS_RACIMO.map(
    ({ x, y }) => `<ellipse class="cojin-rama" cx="${x}" cy="${y}" rx="2.9" ry="1.8"/>`,
  ).join("");
  return `<svg class="rama-racimo" viewBox="0 0 220 28" aria-hidden="true" focusable="false">${hojas}${corteza(eje, 9.8, 5, r, { corteIzq: true })}${cojines}</svg>`;
}

// ─── Tramos verticales y bifurcaciones (mapa de la serie, índice y portada en móvil) ──────────────

/** Un tramo de liana de 30 × 100 que se estira a lo alto (preserveAspectRatio="none" conserva el ancho). */
export function tramoVertical(i: number, hecho: boolean): string {
  const r = azar(1000 + i * 17);
  const eje: P[] = [];
  for (let y = -2; y <= 102; y += 8) eje.push([15 + Math.sin(y / 28 + i * 1.7) * 3, y]);
  return `<svg viewBox="0 0 30 100" preserveAspectRatio="none" aria-hidden="true" focusable="false">${corteza(eje, hecho ? 6.2 : 4.2, hecho ? 5.2 : 3.6, r, { clase: hecho ? "vertical" : "vertical desnuda" })}</svg>`;
}

/** Bifurcación o reencuentro orgánico de una subrama en MapaSerie.astro. */
export function giroRama(tipo: "salida" | "vuelta", hecho: boolean): string {
  const r = azar(tipo === "salida" ? 301 : 307);
  const eje: P[] =
    tipo === "salida"
      ? [
          [1, 0],
          [3.5, 9],
          [16, 15.5],
          [28.2, 21],
          [29.7, 26],
        ]
      : [
          [29.7, 0],
          [28.2, 7],
          [16, 13.5],
          [3.5, 19.5],
          [1, 26],
        ];
  if (!hecho) {
    const d = tipo === "salida" ? "M1 0C1 15 29.7 10 29.7 26" : "M29.7 0C29.7 15 1 10 1 26";
    return `<svg class="giro pendiente" viewBox="0 0 34 26" aria-hidden="true" focusable="false"><path d="${d}"/></svg>`;
  }
  const brote = tipo === "salida" ? hojaEn(0.55, -28, 12, 12.5) : "";
  return `<svg class="giro hecho" viewBox="0 0 34 26" aria-hidden="true" focusable="false">${brote}${corteza(eje, 5.2, 4.4, r, { clase: "vertical" })}</svg>`;
}

/** Nodo de una parte o subartículo en los mapas verticales: su plátano según el estado. */
export const nodo = (estado: Estado) =>
  `<svg viewBox="-16 -2 32 39" aria-hidden="true" focusable="false">${platano(0, 0, estado)}</svg>`;
