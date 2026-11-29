// Figura isométrica «el cajón en dos pasos»: un mueble con 16 repisas; la elegida sale como una bandeja con
// 16 cajones y en el elegido se levanta una ficha (el objeto guardado). 16 × 16 = 256.
//
// Está dibujada con el motor de Hairline (lib/hairline, MIT) y sigue sus reglas: sin texto ni colores propios
// dentro del dibujo, un solo elemento resaltado, y las zonas de clic no se mueven. Las etiquetas van en HTML.
import HL from "../lib/hairline/kernel.js";

const { Cam, clamp, facing, fit, inject, mk, open, pointer, poly, prism, proj, put, register, rings, solid, tdone, tset, tval, tween, disposer } = HL;

const N = 16;
const ANCHO = 168; // x: de izquierda a derecha caen los 16 cajones de una repisa
const FONDO = 40; // y: profundidad del mueble
const ALTO = 8.6; // z: alto de una repisa
const SALE = 46; // cuánto sale la bandeja elegida
const FICHA = 26; // cuánto se levanta la ficha

/**
 * @param {HTMLElement} escena contenedor con proporción 5:4
 * @param {{ alElegir?: (repisa: number) => void, alSenalar?: (repisa: number | null) => void }} eventos
 */
export function figuraCajones(escena, { alElegir, alSenalar } = {}) {
  inject(document);
  escena.setAttribute("data-hairline", "");
  const svg = mk("svg", { viewBox: "0 0 400 320", "aria-hidden": "true" }, escena);
  const limpiar = disposer();

  const alturaTotal = N * ALTO;
  const C = Cam(45, 0.5, 1.34);
  fit(C, [[-5, -5, -4], [ANCHO + 5, -5, -4], [ANCHO + 5, FONDO + SALE, -4], [-5, FONDO + SALE, -4], [-5, -5, alturaTotal + 14], [ANCHO + 5, -5, alturaTotal + 14]], 200, 162);
  const P = proj(C);
  const frente = facing(C);
  /** Rectángulo sobre un plano y = cte (la cara de una repisa). */
  const cara = (x0, x1, y, z0, z1) => poly([P(x0, y, z0), P(x1, y, z0), P(x1, y, z1), P(x0, y, z1)]);
  /** Rectángulo sobre un plano z = cte (el interior de la bandeja). */
  const piso = (x0, x1, y0, y1, z) => poly([P(x0, y0, z), P(x1, y0, z), P(x1, y1, z), P(x0, y1, z)]);
  /** La repisa 0 va arriba, como se lee. */
  const baseDe = (i) => (N - 1 - i) * ALTO;

  // El mueble: se pinta primero.
  const [anillo, interior] = rings(-5, -5, ANCHO + 5, FONDO, 4, 1.6);
  const mueble = solid(svg);
  put(mueble, prism(P, frente, anillo, interior, -4, alturaTotal + 4));

  // Capa A: las caras cerradas, sobre el plano frontal del mueble.
  const caras = [];
  for (let i = N - 1; i >= 0; i--) {
    const g = mk("g", {}, svg);
    caras[i] = { hueco: mk("path", { class: "nf lo" }, g), cara: mk("path", {}, g), tirador: mk("path", { class: "nf" }, g) };
  }
  // Capa B: lo que sobresale. Todo está delante del mueble, así que se pinta después; de abajo arriba.
  const bandejas = [];
  for (let i = N - 1; i >= 0; i--) {
    const g = mk("g", {}, svg);
    const caja = solid(g);
    bandejas[i] = {
      caja,
      separadores: mk("path", { class: "nf lo" }, g),
      casilla: mk("path", { class: "nf hi" }, g),
      fichaDorso: mk("path", { class: "lo" }, g),
      ficha: mk("path", { class: "hi" }, g),
      renglones: mk("path", { class: "nf" }, g),
      tirador: mk("path", { class: "nf" }, g),
      sale: tween(0),
      sube: tween(0),
    };
  }

  const anchoCasilla = ANCHO / N;
  let repisa = null;
  let cajon = null;

  function dibujar(i, sale, sube) {
    const b = bandejas[i];
    const a = caras[i];
    const z0 = baseDe(i) + 0.9;
    const z1 = baseDe(i) + ALTO - 0.9;
    const activa = i === repisa;
    const fuera = sale > 0.6;
    const cx = ANCHO / 2;
    const tirador = (y) => open([P(cx - 9, y, (z0 + z1) / 2), P(cx + 9, y, (z0 + z1) / 2)]);

    a.cara.setAttribute("d", fuera ? "" : cara(0, ANCHO, FONDO, z0, z1));
    a.tirador.setAttribute("d", fuera ? "" : tirador(FONDO));
    a.hueco.setAttribute("d", fuera ? cara(0, ANCHO, FONDO, z0, z1) : "");
    a.cara.classList.toggle("hi", activa && !fuera);
    a.tirador.classList.toggle("hi", activa && !fuera);

    if (!fuera) {
      for (const el of [b.caja.sil, b.caja.cr, b.separadores, b.casilla, b.fichaDorso, b.ficha, b.renglones, b.tirador]) el.setAttribute("d", "");
      return;
    }
    const y1 = FONDO + sale;
    const [r, dentro] = rings(0, FONDO, ANCHO, y1, Math.min(3, sale / 2), Math.min(1.4, sale / 3));
    put(b.caja, prism(P, frente, r, dentro, z0, z1));
    b.caja.sil.classList.toggle("hi", activa && cajon === null);

    // Los 15 separadores que forman los 16 cajones.
    let sep = "";
    if (sale > 8) for (let k = 1; k < N; k++) sep += open([P(k * anchoCasilla, FONDO + 2.5, z1), P(k * anchoCasilla, y1 - 2.5, z1)]);
    b.separadores.setAttribute("d", sep);
    b.tirador.setAttribute("d", tirador(y1));

    if (activa && cajon !== null && sale > 8) {
      const x0 = cajon * anchoCasilla + 0.9;
      const x1 = (cajon + 1) * anchoCasilla - 0.9;
      b.casilla.setAttribute("d", piso(x0, x1, FONDO + 2.5, y1 - 2.5, z1));
      if (sube > 0.8) {
        // la ficha: una lámina de pie dentro del cajón, con dos renglones y un poco más ancha que él para que se vea
        const f0 = x0 - 3;
        const f1 = x1 + 3;
        const y = FONDO + sale * 0.55;
        const alto = z1 + sube;
        b.fichaDorso.setAttribute("d", cara(f0, f1, y - 1.8, z1, alto));
        b.ficha.setAttribute("d", cara(f0, f1, y, z1, alto));
        b.renglones.setAttribute(
          "d",
          [0.28, 0.5, 0.72].map((t) => (sube * t > 3 ? open([P(f0 + 2.5, y, alto - sube * t), P(f1 - 2.5, y, alto - sube * t)]) : "")).join(""),
        );
        return;
      }
    } else b.casilla.setAttribute("d", "");
    for (const el of [b.fichaDorso, b.ficha, b.renglones]) el.setAttribute("d", "");
  }

  const vida = register(escena, (_dt, ahora) => {
    let moviendo = false;
    for (let i = N - 1; i >= 0; i--) {
      const b = bandejas[i];
      dibujar(i, tval(b.sale, ahora), tval(b.sube, ahora));
      if (!tdone(b.sale, ahora) || !tdone(b.sube, ahora)) moviendo = true;
    }
    return moviendo;
  });
  limpiar.add(vida.unregister);

  /**
   * @param {number | null} r repisa abierta (0 a 15)
   * @param {number | null} c cajón elegido dentro de ella
   */
  function mostrar(r, c) {
    repisa = r;
    cajon = c;
    const ahora = performance.now();
    bandejas.forEach((b, i) => {
      // En reposo, una repisa asoma apenas: el dibujo nunca está plano ni vacío.
      const destino = r === null ? (i === 8 ? 7 : i === 9 ? 3 : 0) : i === r ? SALE : 0;
      tset(b.sale, destino, ahora, 0);
      tset(b.sube, i === r && c !== null ? FICHA : 0, ahora, 220);
    });
    vida.wake();
  }

  // Zonas de clic: las caras en reposo, sobre el plano frontal. No se mueven aunque la bandeja salga.
  const o = P(0, FONDO, 0);
  const ex = P(1, FONDO, 0);
  const ez = P(0, FONDO, 1);
  const u = [ex[0] - o[0], ex[1] - o[1]];
  const v = [ez[0] - o[0], ez[1] - o[1]];
  const det = u[0] * v[1] - u[1] * v[0];
  function repisaEn([sx, sy]) {
    const dx = sx - o[0];
    const dy = sy - o[1];
    const x = (dx * v[1] - dy * v[0]) / det;
    const z = (u[0] * dy - u[1] * dx) / det;
    if (x < -6 || x > ANCHO + 6 || z < 0 || z > alturaTotal) return null;
    return clamp(N - 1 - Math.floor(z / ALTO), 0, N - 1);
  }
  limpiar.add(
    pointer(escena, {
      move: (p) => alSenalar?.(repisaEn(p)),
      down: (p) => {
        const r = repisaEn(p);
        if (r !== null) alElegir?.(r);
      },
      leave: () => alSenalar?.(null),
    }),
  );
  limpiar.add(() => svg.remove());

  mostrar(null, null);
  return { mostrar, destruir: limpiar.dispose };
}
