// El laboratorio «¿en qué cajón caerá?»: un solo botón principal que avanza por tres pasos
// (calcular el hash → abrir la repisa → ir al cajón) alrededor de la figura isométrica.
// El hash es el de verdad: SHA-1 de «blob <bytes>\0» + contenido, el mismo que calcula `git hash-object`.
import { figuraCajones } from "./figura-cajones.js";

const HEX = "0123456789abcdef";

async function hashDeBlob(contenido) {
  const cuerpo = new TextEncoder().encode(contenido);
  const cabecera = new TextEncoder().encode(`blob ${cuerpo.length}\0`);
  const todo = new Uint8Array(cabecera.length + cuerpo.length);
  todo.set(cabecera);
  todo.set(cuerpo, cabecera.length);
  const resumen = await crypto.subtle.digest("SHA-1", todo);
  return { hash: [...new Uint8Array(resumen)].map((b) => b.toString(16).padStart(2, "0")).join(""), bytes: cuerpo.length };
}

const rellenar = (texto, datos) => texto.replace(/\{(\w+)\}/g, (_, k) => datos[k] ?? "");

function montar(raiz) {
  const t = JSON.parse(raiz.dataset.t);
  const $ = (s) => raiz.querySelector(s);
  const entrada = $("[data-entrada]");
  const principal = $("[data-principal]");
  const pasoIndicador = $("[data-paso-indicador]");
  const explorarBox = $("[data-explorar]");
  const relato = $("[data-relato]");
  const huella = $("[data-huella]");
  const apuesta = $("[data-apuesta]");
  const chips = { repisa: [...raiz.querySelectorAll("[data-repisa]")], cajon: [...raiz.querySelectorAll("[data-cajon]")] };

  let paso = 0; // 0 sin calcular · 1 hash a la vista · 2 repisa abierta · 3 en el cajón
  let objeto = { hash: "", bytes: 0 };
  let anterior = null; // último recorrido completo { hash, carpeta }, para poder apostar
  let eleccion = null; // "si" | "no"
  let apostadaContra = null; // carpeta contra la que se apuesta tras cambiar la línea
  let mirando = null; // exploración libre: { repisa, cajon }
  let sobre = null; // repisa bajo el puntero
  let turno = 0;
  let cueSerial = 0;

  const figura = figuraCajones($("[data-escena]"), {
    alSenalar: (r) => {
      sobre = r;
      pintar();
    },
    alElegir: (r) => explorar(r, mirando?.cajon ?? null),
  });

  const indices = () => ({ a: HEX.indexOf(objeto.hash[0]), b: HEX.indexOf(objeto.hash[1]) });

  /** Qué repisa y cajón se ven: lo que señala el puntero manda sobre lo explorado, y eso sobre el paso. */
  function vista() {
    if (sobre !== null) return { repisa: sobre, cajon: null };
    if (mirando) return mirando;
    if (paso < 2) return { repisa: null, cajon: null };
    const { a, b } = indices();
    return { repisa: a, cajon: paso === 3 ? b : null };
  }

  function pintar() {
    const v = vista();
    figura.mostrar(v.repisa, v.cajon);
    chips.repisa.forEach((c, i) => c.setAttribute("aria-pressed", String(i === v.repisa)));
    chips.cajon.forEach((c, i) => c.setAttribute("aria-pressed", String(i === v.cajon)));
  }

  function contar() {
    const [a = "", b = ""] = objeto.hash;
    const datos = { a, b, ab: a + b, bytes: objeto.bytes, previa: apostadaContra };
    huella.hidden = paso === 0;
    if (paso > 0) {
      huella.replaceChildren(
        ...[
          ["uno", a],
          ["dos", b],
          ["resto", objeto.hash.slice(2)],
        ].map(([clase, texto]) => Object.assign(document.createElement("span"), { className: clase, textContent: texto })),
      );
      huella.dataset.paso = String(paso);
    }
    let texto = rellenar(t.relato[paso], datos);
    const preguntar = paso === 0 && apostadaContra !== null;
    apuesta.hidden = !preguntar;
    if (preguntar) texto = rellenar(t.apuesta, datos);
    if (paso === 3 && eleccion && apostadaContra) {
      const igual = apostadaContra === a + b;
      texto += " " + rellenar((eleccion === "si") === igual ? t.acertaste : t.fallaste, { voto: t[eleccion], previa: apostadaContra });
    }
    relato.textContent = texto;
    principal.textContent = rellenar(t.boton[paso], datos);
    if (pasoIndicador) pasoIndicador.textContent = paso > 0 ? `${paso} / 3` : t.listo;
  }

  function avanzar() {
    mirando = null;
    if (paso === 3) {
      // vuelve a empezar con otra línea
      paso = 0;
      apostadaContra = null;
      entrada.focus();
      entrada.select();
    } else {
      paso += 1;
      if (paso === 3) {
        anterior = { hash: objeto.hash, carpeta: objeto.hash.slice(0, 2) };
        if (explorarBox) explorarBox.open = true;
      }
    }
    contar();
    pintar();
  }

  function explorar(repisa, cajon) {
    mirando = { repisa, cajon };
    sobre = null;
    relato.textContent =
      cajon === null ? rellenar(t.mirandoRepisa, { a: HEX[repisa] }) : rellenar(t.mirando, { ab: HEX[repisa] + HEX[cajon] });
    pintar();
  }

  async function cambiarContenido() {
    const mio = ++turno;
    const nuevo = await hashDeBlob(entrada.value + "\n");
    if (mio !== turno) return; // llegó tarde: ya hay otra línea
    objeto = nuevo;
    paso = 0;
    mirando = null;
    eleccion = null;
    // solo hay apuesta si ya se hizo un recorrido y la línea es otra
    apostadaContra = anterior && anterior.hash !== objeto.hash ? anterior.carpeta : null;
    for (const boton of apuesta.querySelectorAll("button")) boton.setAttribute("aria-pressed", "false");
    contar();
    pintar();
  }

  principal.addEventListener("click", avanzar);
  entrada.addEventListener("input", cambiarContenido);
  for (const preset of raiz.querySelectorAll("[data-preset]")) {
    preset.addEventListener("click", () => {
      entrada.value = preset.dataset.preset;
      cambiarContenido();
    });
  }
  for (const boton of apuesta.querySelectorAll("button")) {
    boton.addEventListener("click", () => {
      eleccion = boton.dataset.voto;
      for (const otro of apuesta.querySelectorAll("button")) otro.setAttribute("aria-pressed", String(otro === boton));
    });
  }
  chips.repisa.forEach((c, i) => c.addEventListener("click", () => explorar(i, mirando?.cajon ?? null)));
  chips.cajon.forEach((c, i) => c.addEventListener("click", () => explorar(vista().repisa ?? 0, i)));

  async function ejecutarCue(accion) {
    if (document.activeElement === entrada) return;
    const mio = ++cueSerial;
    const base = 'console.log("hola");';
    if (entrada.value !== base || !objeto.hash) {
      entrada.value = base;
      objeto = await hashDeBlob(base + "\n");
      if (mio !== cueSerial) return;
    }
    mirando = null;
    sobre = null;
    apostadaContra = null;
    if (accion === "cajones:2") {
      paso = 1;
      contar();
      pintar();
      setTimeout(() => {
        if (mio !== cueSerial) return;
        paso = 2;
        contar();
        pintar();
      }, 350);
      return;
    }
    if (accion === "cajones:3") {
      paso = 3;
      anterior = { hash: objeto.hash, carpeta: objeto.hash.slice(0, 2) };
      contar();
      pintar();
    }
  }

  raiz.addEventListener("lab:cue", (e) => {
    void ejecutarCue(e.detail);
  });

  principal.disabled = false;
  cambiarContenido();
}

for (const raiz of document.querySelectorAll("[data-lab-cajones]")) montar(raiz);
