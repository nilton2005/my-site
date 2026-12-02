// El laboratorio «la huella»: tres rondas guiadas y una libre alrededor de la figura de la prensa.
//   0. guardas hola.js        → el nombre se queda en la mesa, solo entra el contenido
//   1. guardas copia.js       → mismo contenido, misma huella
//   2. cambias h por H        → una letra, casi toda la huella distinta
//   3. tu propia línea        → la comparas con la última guardada
// Antes de cada ronda se puede apostar. El hash es el de verdad: SHA-1 de «blob <bytes>\0» + contenido.
import { figuraHuella } from "./figura-huella.js";

async function hashDeBlob(contenido) {
  const cuerpo = new TextEncoder().encode(contenido);
  const cabecera = new TextEncoder().encode(`blob ${cuerpo.length}\0`);
  const todo = new Uint8Array(cabecera.length + cuerpo.length);
  todo.set(cabecera);
  todo.set(cuerpo, cabecera.length);
  const resumen = await crypto.subtle.digest("SHA-1", todo);
  return [...new Uint8Array(resumen)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

const rellenar = (texto, datos) => texto.replace(/\{(\w+)\}/g, (_, k) => datos[k] ?? "");
const bytes = (texto) => new TextEncoder().encode(texto).length;

// Lo que se guarda en cada ronda guiada; la libre usa lo que escriba el lector.
const RONDAS = [
  { nombre: "hola.js", linea: 'console.log("hola");' },
  { nombre: "copia.js", linea: 'console.log("hola");' },
  { nombre: "hola.js", linea: 'console.log("Hola");' },
];
// Respuesta correcta de cada apuesta guiada (índice de la opción)
const CORRECTA = [0, 0, 1];

function montar(raiz) {
  const t = JSON.parse(raiz.dataset.t);
  const $ = (s) => raiz.querySelector(s);
  const principal = $("[data-principal]");
  const otraVez = $("[data-otra-vez]");
  const pasoIndicador = $("[data-paso-indicador]");
  const relato = $("[data-relato]");
  const comparar = $("[data-comparar]");
  const apuesta = $("[data-apuesta]");
  const votos = [...apuesta.querySelectorAll("button")];
  const libre = $("[data-libre]");
  const entrada = $("[data-entrada]");

  let ronda = 0;
  let estado = "listo"; // listo: esperando guardar · andando: la prensa trabaja · hecho: resultado a la vista
  let eleccion = null; // índice de la opción apostada
  let guardados = []; // [{ nombre, hash }] en orden
  let turno = 0;
  let cueSerial = 0;

  const archivo = () => (ronda < RONDAS.length ? RONDAS[ronda] : { nombre: "hola.js", linea: entrada.value });
  const figura = figuraHuella($("[data-escena]"), { alTocar: () => !principal.disabled && accion() });

  function filaHash(etiqueta, hash, otro) {
    const fila = document.createElement("p");
    fila.className = "fila";
    const nombre = Object.assign(document.createElement("span"), { className: "nombre", textContent: etiqueta });
    const cifras = document.createElement("code");
    for (let i = 0; i < hash.length; i++) {
      const c = Object.assign(document.createElement("span"), { textContent: hash[i] });
      if (otro && otro[i] !== hash[i]) c.className = "dif";
      cifras.append(c);
    }
    fila.append(nombre, cifras);
    return fila;
  }

  function pintarComparacion() {
    const [antes, ahora] = guardados.slice(-2);
    comparar.hidden = !ahora && !antes;
    if (!antes) return comparar.replaceChildren();
    if (!ahora) return comparar.replaceChildren(filaHash(antes.nombre, antes.hash));
    comparar.replaceChildren(filaHash(antes.nombre, antes.hash), filaHash(ahora.nombre, ahora.hash, antes.hash));
  }

  function contar() {
    const textos = t.rondas[Math.min(ronda, RONDAS.length)];
    const { nombre, linea } = archivo();
    const [antes, ahora] = guardados.slice(-2);
    const dif = antes && ahora ? [...ahora.hash].filter((c, i) => c !== antes.hash[i]).length : 0;
    const datos = { nombre, bytes: bytes(linea + "\n"), dif };

    libre.hidden = ronda < RONDAS.length;
    const conApuesta = estado === "listo" && textos.opciones;
    apuesta.hidden = !conApuesta;
    if (conApuesta) votos.forEach((b, i) => (b.textContent = textos.opciones[i]));

    let texto = rellenar(estado === "hecho" ? textos.resultado : textos.pregunta, datos);
    if (estado === "hecho" && eleccion !== null && ronda < RONDAS.length) {
      const voto = textos.opciones[eleccion];
      texto += " " + rellenar(eleccion === CORRECTA[ronda] ? t.acertaste : t.fallaste, { voto });
    }
    relato.textContent = texto;
    principal.textContent = rellenar(estado === "hecho" ? (ronda < RONDAS.length ? t.seguir : t.otra) : textos.boton, datos);
    principal.disabled = estado === "andando" || (ronda >= RONDAS.length && estado === "listo" && !entrada.value);
    if (pasoIndicador) pasoIndicador.textContent = `${Math.min(ronda + 1, 4)} / 4`;
    otraVez.hidden = guardados.length === 0;
    pintarComparacion();
  }

  function marcarVoto(i) {
    eleccion = i;
    votos.forEach((b, k) => b.setAttribute("aria-pressed", String(k === i)));
  }

  async function guardar() {
    const { nombre, linea } = archivo();
    estado = "andando";
    contar();
    const hash = await hashDeBlob(linea + "\n");
    await figura.guardar(hash);
    guardados = [...guardados.slice(-1), { nombre, hash }];
    estado = "hecho";
    contar();
  }

  function seguir() {
    if (ronda < RONDAS.length) ronda += 1;
    estado = "listo";
    marcarVoto(null);
    figura.preparar(archivo());
    contar();
    if (ronda >= RONDAS.length) {
      entrada.focus();
      entrada.select();
    }
  }

  const accion = () => (estado === "listo" ? guardar() : estado === "hecho" ? seguir() : null);

  principal.addEventListener("click", accion);
  votos.forEach((b, i) => b.addEventListener("click", () => marcarVoto(i)));
  otraVez.addEventListener("click", () => {
    ronda = 0;
    estado = "listo";
    guardados = [];
    marcarVoto(null);
    figura.reiniciar(archivo());
    contar();
  });
  entrada.addEventListener("input", () => {
    const mio = ++turno;
    queueMicrotask(() => {
      if (mio !== turno || estado === "andando") return;
      estado = "listo";
      figura.preparar(archivo());
      contar();
    });
  });

  async function ejecutarCue(accion) {
    if (raiz.contains(document.activeElement) && document.activeElement?.matches("input")) return;
    if (estado === "andando") return;
    const mio = ++cueSerial;
    if (accion === "huella:0") {
      ronda = 0;
      estado = "listo";
      guardados = [];
      marcarVoto(null);
      figura.reiniciar(archivo());
      contar();
      return;
    }
    if (accion === "huella:1") {
      ronda = 0;
      estado = "listo";
      guardados = [];
      marcarVoto(null);
      figura.reiniciar(archivo());
      contar();
      await guardar();
      return;
    }
    if (accion === "huella:2") {
      const h0 = await hashDeBlob(RONDAS[0].linea + "\n");
      if (mio !== cueSerial || estado === "andando") return;
      guardados = [{ nombre: RONDAS[0].nombre, hash: h0 }];
      ronda = 1;
      estado = "listo";
      marcarVoto(null);
      figura.preparar(archivo());
      contar();
      await guardar();
      return;
    }
    if (accion === "huella:3") {
      const h1 = await hashDeBlob(RONDAS[1].linea + "\n");
      if (mio !== cueSerial || estado === "andando") return;
      guardados = [{ nombre: RONDAS[1].nombre, hash: h1 }];
      ronda = 2;
      estado = "listo";
      marcarVoto(null);
      figura.preparar(archivo());
      contar();
      await guardar();
    }
  }

  raiz.addEventListener("lab:cue", (e) => {
    void ejecutarCue(e.detail);
  });

  figura.preparar(archivo());
  contar();
}

for (const raiz of document.querySelectorAll("[data-lab-huella]")) montar(raiz);
