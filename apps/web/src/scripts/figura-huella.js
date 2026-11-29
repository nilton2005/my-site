// Figura isométrica «la huella»: en una mesa hay una hoja (el contenido) y una etiqueta de pie (el nombre).
// Al guardar, solo la hoja pasa por la prensa, que le estampa una marca; la etiqueta se queda en la mesa.
// La marca son 10 barras cuyo largo sale de los 10 primeros caracteres del hash real: mismo contenido, misma
// marca; una letra distinta, otra marca. Así se ve el efecto avalancha sin escribir el hash dentro del dibujo.
//
// Está dibujada con el motor de Hairline (lib/hairline, MIT) y sigue sus reglas: sin texto ni colores propios
// dentro del dibujo, un solo elemento resaltado y una zona de clic fija. Las cifras van en HTML.
import HL from "../lib/hairline/kernel.js";

const { Cam, EASE_LIFT, clamp, disposer, facing, fit, inject, lerp, mk, open, pointer, prism, proj, put, reducedMotion, register, rings, solid, tset, tval, tdone, tween } = HL;

// Medidas (x hacia la derecha y adelante, y hacia la izquierda y adelante, z hacia arriba)
const HOJA = { ancho: 34, fondo: 30, z0: 0.3, z1: 1.3 };
const ORIGEN = [2, 0];
const PRENSA = [52, 0];
const EJE = PRENSA[0] + 17; // centro de la prensa en x
const SALIDA = [104, 0];
const ATRAS = [104, -36]; // la hoja anterior se corre hacia el fondo para comparar las dos marcas
const CABEZA = { arriba: 30, abajo: HOJA.z1 + 0.15, alto: 8 };
const TECHO = 54;
const ETIQUETA = { x: 6, y: 34, alto: 12, porLetra: 3 };

// Tiempos del recorrido (ms)
const T = { llega: 750, baja: 950, sube: 1350, sale: 1400, fin: 2150 };

/**
 * @param {HTMLElement} escena contenedor con proporción 5:4
 * @param {{ alTocar?: () => void }} eventos
 */
export function figuraHuella(escena, { alTocar } = {}) {
  inject(document);
  escena.setAttribute("data-hairline", "");
  const svg = mk("svg", { viewBox: "0 0 400 320", "aria-hidden": "true" }, escena);
  const limpiar = disposer();

  const C = Cam(45, 0.5, 2.28);
  fit(C, [[-6, -42, -5], [144, -42, -5], [144, 44, -5], [-6, 44, -5], [EJE, -12, TECHO + 6], [EJE, 40, TECHO + 6]], 200, 166);
  const P = proj(C);
  const frente = facing(C);
  const caja = (padre, x0, y0, x1, y1, z0, z1, r = 1.2) => {
    const s = solid(padre);
    const [anillo, dentro] = rings(x0, y0, x1, y1, r, Math.min(r * 0.6, 0.8));
    put(s, prism(P, frente, anillo, dentro, z0, z1));
    return s;
  };
  const vaciar = (...els) => els.forEach((e) => e.setAttribute("d", ""));

  // 1. La mesa y el poste de atrás de la prensa: lo más lejano.
  caja(svg, -6, -42, 144, 44, -5, 0, 4);
  caja(svg, EJE - 5, -10, EJE + 5, -4, 0, TECHO, 1);

  // 2. Las hojas: se reordenan en cada cuadro de la más lejana a la más cercana.
  const capaHojas = mk("g", {}, svg);
  const crearHoja = () => {
    const g = mk("g", {}, capaHojas);
    return { g, s: solid(g), renglon: mk("path", { class: "nf" }, g), marca: mk("path", { class: "nf" }, g), x: 0, y: 0, hash: null, visible: false };
  };
  const hojas = [crearHoja(), crearHoja(), crearHoja()];

  // 3. La etiqueta con el nombre: de pie, delante de la hoja de origen.
  const etiqueta = { s: solid(svg), renglon: mk("path", { class: "nf" }, svg), letras: tween(7, 500) };

  // 4. La cabeza de la prensa con su eje, el poste de delante y el travesaño: lo más cercano y alto.
  const cabeza = solid(svg);
  const eje = solid(svg);
  caja(svg, EJE - 5, 32, EJE + 5, 38, 0, TECHO, 1);
  caja(svg, EJE - 7, -12, EJE + 7, 40, TECHO, TECHO + 6, 1.5);

  // Estado
  let viaje = null; // la hoja que espera en el origen o va de camino
  let actual = null; // la última hoja marcada, en la salida
  let previa = null; // la anterior, corrida hacia el fondo
  let renglonLargo = 24;
  let t0 = null; // inicio del recorrido en curso
  let alTerminar = null;
  const desliz = tween(0, 600); // cuánto se corrió la hoja actual hacia el fondo (0 a 1)

  function dibujarHoja(h, resaltar) {
    if (!h.visible) return vaciar(h.s.sil, h.s.cr, h.renglon, h.marca);
    const { ancho, fondo, z0, z1 } = HOJA;
    const [anillo, dentro] = rings(h.x, h.y, h.x + ancho, h.y + fondo, 1.2, 0.6);
    put(h.s, prism(P, frente, anillo, dentro, z0, z1));
    h.s.sil.classList.toggle("hi", resaltar === "hoja");
    h.renglon.setAttribute("d", open([P(h.x + 4, h.y + 7, z1), P(h.x + 4 + renglonLargo, h.y + 7, z1)]));
    if (h.hash) {
      let d = "";
      for (let k = 0; k < 10; k++) {
        const x = h.x + 4 + k * 3;
        const largo = 2 + parseInt(h.hash[k], 16) * 0.9;
        d += open([P(x, h.y + 13, z1), P(x, h.y + 13 + largo, z1)]);
      }
      h.marca.setAttribute("d", d);
    } else h.marca.setAttribute("d", "");
    h.marca.classList.toggle("hi", resaltar === "marca");
  }

  const fase = (e, a, b) => (reducedMotion() ? (e >= a ? 1 : 0) : EASE_LIFT(clamp((e - a) / (b - a), 0, 1)));

  const vida = register(escena, (_dt, ahora) => {
    let moviendo = !tdone(etiqueta.letras, ahora) || !tdone(desliz, ahora);
    let alturaCabeza = CABEZA.arriba;

    if (t0 !== null && viaje) {
      const e = reducedMotion() ? T.fin : ahora - t0;
      const ida = fase(e, 0, T.llega);
      const vuelta = fase(e, T.sale, T.fin);
      viaje.x = lerp(lerp(ORIGEN[0], PRENSA[0], ida), SALIDA[0], vuelta);
      const golpe = e < T.baja ? fase(e, T.llega, T.baja) : 1 - fase(e, T.baja + 150, T.sube);
      alturaCabeza = lerp(CABEZA.arriba, CABEZA.abajo, golpe);
      if (e >= T.baja && !viaje.hash) viaje.hash = viaje.pendiente;
      if (e >= T.fin) {
        // la hoja llegó: pasa a ser la actual
        previa && (previa.visible = false);
        previa = actual;
        actual = viaje;
        viaje = null;
        t0 = null;
        alTerminar?.();
        alTerminar = null;
      } else moviendo = true;
    }

    // la actual se corre hacia el fondo mientras viene la siguiente
    const d = tval(desliz, ahora);
    if (actual) [actual.x, actual.y] = [lerp(SALIDA[0], ATRAS[0], d), lerp(SALIDA[1], ATRAS[1], d)];

    // un solo resalte: la hoja que espera ser marcada o, si no hay, la marca más reciente
    const enCurso = viaje && !viaje.hash;
    for (const h of hojas) {
      const resaltar = h === viaje && enCurso ? "hoja" : h === viaje || (!viaje && h === actual) ? "marca" : null;
      dibujarHoja(h, resaltar);
    }
    // de la más lejana a la más cercana: la suma x + y crece hacia quien mira
    for (const h of [...hojas].sort((a, b) => a.x + a.y - (b.x + b.y))) capaHojas.appendChild(h.g);

    const letras = tval(etiqueta.letras, ahora);
    const x1 = ETIQUETA.x + letras * ETIQUETA.porLetra;
    const [anillo, dentro] = rings(ETIQUETA.x, ETIQUETA.y, x1, ETIQUETA.y + 2, 0.5, 0.3);
    put(etiqueta.s, prism(P, frente, anillo, dentro, 0, ETIQUETA.alto));
    etiqueta.renglon.setAttribute("d", open([P(ETIQUETA.x + 3, ETIQUETA.y + 2, 7), P(x1 - 3, ETIQUETA.y + 2, 7)]));

    const [ca, cd] = rings(PRENSA[0], 2, PRENSA[0] + HOJA.ancho, HOJA.fondo - 2, 2, 1);
    put(cabeza, prism(P, frente, ca, cd, alturaCabeza, alturaCabeza + CABEZA.alto));
    const [ea, ed] = rings(EJE - 3, 12, EJE + 3, 18, 1, 0.5);
    put(eje, prism(P, frente, ea, ed, alturaCabeza + CABEZA.alto, TECHO));
    return moviendo;
  });
  limpiar.add(vida.unregister);

  /**
   * Pone una hoja nueva en el origen.
   * @param {{ nombre: string, linea: string }} archivo
   */
  function preparar({ nombre, linea }) {
    const ahora = performance.now();
    if (!viaje) {
      viaje = hojas.find((h) => h !== actual && h !== previa);
      viaje.hash = null;
    }
    Object.assign(viaje, { x: ORIGEN[0], y: ORIGEN[1], visible: true });
    renglonLargo = clamp(linea.length * 1.15, 6, HOJA.ancho - 8);
    tset(etiqueta.letras, nombre.length, ahora, 0);
    vida.wake();
  }

  /**
   * Lleva la hoja del origen por la prensa hasta la salida.
   * @param {string} hash el hash real del contenido
   * @returns {Promise<void>} se cumple cuando la hoja llega a la salida
   */
  function guardar(hash) {
    return new Promise((resolver) => {
      if (!viaje || t0 !== null) return resolver();
      const ahora = performance.now();
      viaje.pendiente = hash;
      t0 = ahora;
      alTerminar = () => {
        // la nueva actual vuelve a la salida; la anterior queda al fondo
        desliz.from = desliz.to = 0;
        resolver();
      };
      if (actual) {
        if (previa) previa.visible = false;
        tset(desliz, 1, ahora, 0);
      }
      vida.wake();
    });
  }

  /** Vacía la salida y deja solo la hoja del origen. */
  function reiniciar(archivo) {
    for (const h of hojas) Object.assign(h, { visible: false, hash: null });
    viaje = actual = previa = null;
    t0 = null;
    desliz.from = desliz.to = 0;
    preparar(archivo);
  }

  limpiar.add(pointer(escena, { move: () => {}, down: () => alTocar?.(), leave: () => {} }));
  limpiar.add(() => svg.remove());
  return { preparar, guardar, reiniciar, destruir: limpiar.dispose };
}
