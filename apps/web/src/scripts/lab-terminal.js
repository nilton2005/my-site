// Laboratorio «La huella»: explorador + editor en vivo + terminal simulada. Ver LabTerminal.astro.
// Los hashes son los de verdad: SHA-1 de «blob <bytes>\0» + contenido (lo mismo que `git hash-object`).

const HOLA = 'console.log("hola");\n';
const ARCHIVOS_INICIALES = [
  ["hola.js", HOLA],
  ["package.json", '{\n  "name": "mi-api",\n  "type": "module"\n}\n'],
];

const codificar = (texto) => new TextEncoder().encode(texto);
const rellenar = (texto, datos) => texto.replace(/\{(\w+)\}/g, (_, k) => datos[k] ?? "");

async function hashDeBlob(contenido) {
  const cuerpo = codificar(contenido);
  const cabecera = codificar(`blob ${cuerpo.length}\0`);
  const todo = new Uint8Array(cabecera.length + cuerpo.length);
  todo.set(cabecera);
  todo.set(cuerpo, cabecera.length);
  const resumen = await crypto.subtle.digest("SHA-1", todo);
  return [...new Uint8Array(resumen)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

const distintos = (a, b) => [...a].filter((c, i) => c !== b[i]).length;

/** Parte una línea en palabras, respetando comillas; un «>» fuera de comillas es una palabra aparte. */
function partir(linea) {
  const palabras = [];
  let actual = "";
  let hay = false;
  let comilla = null;
  for (const c of linea) {
    if (comilla) {
      if (c === comilla) comilla = null;
      else actual += c;
    } else if (c === '"' || c === "'") {
      comilla = c;
      hay = true;
    } else if (c === ">") {
      if (hay) palabras.push(actual);
      palabras.push(">");
      actual = "";
      hay = false;
    } else if (/\s/.test(c)) {
      if (hay) palabras.push(actual);
      actual = "";
      hay = false;
    } else {
      actual += c;
      hay = true;
    }
  }
  if (hay) palabras.push(actual);
  return palabras;
}

const normalizar = (linea) => partir(linea.trim()).join(" ");

function montar(raiz) {
  const t = JSON.parse(raiz.dataset.t);
  const en = raiz.dataset.idioma === "en";
  const $ = (s) => raiz.querySelector(s);
  const el = {
    arbol: $("[data-arbol]"),
    editor: $("[data-editor]"),
    editorNombre: $("[data-editor-nombre]"),
    editorLenguaje: $("[data-editor-lenguaje]"),
    numeros: $("[data-numeros]"),
    vivaTitulo: $("[data-viva-titulo]"),
    vivaBytes: $("[data-viva-bytes]"),
    vivaCabecera: $("[data-viva-cabecera]"),
    vivaHash: $("[data-viva-hash]"),
    vivaNota: $("[data-viva-nota]"),
    pantalla: $("[data-pantalla]"),
    salida: $("[data-salida]"),
    form: $("[data-form]"),
    cmd: $("[data-cmd]"),
    escrito: $("[data-escrito]"),
    resto: $("[data-resto]"),
    retoTexto: $("[data-reto-texto]"),
    apuesta: $("[data-apuesta]"),
    apuestaPregunta: $("[data-apuesta-pregunta]"),
    apuestaOpciones: $("[data-apuesta-opciones]"),
    retoResultado: $("[data-reto-resultado]"),
    siguiente: $("[data-siguiente]"),
    otraVez: $("[data-otra-vez]"),
  };

  // ---------------------------------------------------------------- estado
  let archivos, objetos, activo, historial, posHistorial, reto, paso, voto, resuelto, nuevos, hashVivo, hashHola;

  async function reiniciar() {
    archivos = new Map(ARCHIVOS_INICIALES);
    objetos = new Map(); // hash → contenido
    activo = "hola.js";
    historial = [];
    posHistorial = 0;
    reto = 0;
    paso = 0;
    voto = null;
    resuelto = false;
    nuevos = new Set();
    hashVivo = null;
    hashHola = await hashDeBlob(HOLA);
    el.salida.replaceChildren();
    pintarArbol();
    pintarEditor();
    el.editor.value = archivos.get(activo);
    await pintarVivo(false);
    pintarReto();
  }

  // ---------------------------------------------------------------- terminal
  function escribir(texto, clase) {
    const linea = document.createElement("div");
    if (clase) linea.className = clase;
    linea.textContent = texto;
    el.salida.append(linea);
    bajar();
  }
  const bajar = () => (el.pantalla.scrollTop = el.pantalla.scrollHeight);
  function escribirComando(texto) {
    const linea = document.createElement("div");
    linea.className = "cmd";
    const p = document.createElement("span");
    p.className = "p";
    const donde = document.createElement("span");
    donde.className = "donde";
    donde.textContent = "~/mi-api";
    p.append("nilton@monkya ", donde, " $ ");
    linea.append(p, texto);
    el.salida.append(linea);
  }

  const esRutaGit = (ruta) => ruta === ".git" || ruta.startsWith(".git/");
  const limpiarRuta = (ruta) => ruta.replace(/^\.\//, "").replace(/\/+$/, "") || ".";
  const carpetasDeObjetos = () => [...new Set([...objetos.keys()].map((h) => h.slice(0, 2)))].sort();
  const buscarObjeto = (prefijo) => {
    if (!/^[0-9a-f]{4,40}$/.test(prefijo)) return null;
    const hallados = [...objetos.keys()].filter((h) => h.startsWith(prefijo));
    return hallados.length === 1 ? hallados[0] : null;
  };

  /** Ejecuta una línea y devuelve los «eventos» que sirven para los retos. */
  async function ejecutar(linea) {
    const palabras = partir(linea.trim());
    const eventos = [];
    if (!palabras.length) return eventos;
    const [orden, ...args] = palabras;
    const noExiste = (programa, ruta) =>
      escribir(
        programa === "cat"
          ? `cat: ${ruta}: No such file or directory`
          : programa === "ls"
            ? `ls: cannot access '${ruta}': No such file or directory`
            : `${programa}: cannot stat '${ruta}': No such file or directory`,
        "err",
      );
    const protegido = (ruta) => {
      if (esRutaGit(ruta) || ruta.includes("/")) {
        escribir(en ? `${orden}: in this lab you can only touch files in mi-api/` : `${orden}: en este laboratorio solo puedes tocar archivos de mi-api/`, "err");
        return true;
      }
      return false;
    };

    switch (orden) {
      case "ayuda":
      case "help":
        t.ayuda.forEach((l) => escribir(l));
        break;
      case "clear":
        el.salida.replaceChildren();
        break;
      case "pwd":
        escribir("/home/tu/mi-api");
        break;
      case "ls": {
        const banderas = args.filter((a) => a.startsWith("-"));
        const todos = banderas.some((b) => b.includes("a"));
        const rutas = args.filter((a) => !a.startsWith("-"));
        const ruta = limpiarRuta(rutas[0] ?? ".");
        if (ruta === ".") {
          const nombres = [...archivos.keys()].sort();
          escribir((todos ? [".", "..", ".git", ...nombres] : nombres).join("  "));
        } else if (ruta === ".git") {
          escribir(["HEAD", "config", "description", "hooks", ...(objetos.size ? ["index"] : []), "info", "objects", "refs"].join("  "));
        } else if (ruta === ".git/objects") {
          escribir([...carpetasDeObjetos(), "info", "pack"].join("  "));
          eventos.push({ tipo: "ls-objects" });
        } else if (/^\.git\/objects\/[0-9a-f]{2}$/.test(ruta) && carpetasDeObjetos().includes(ruta.slice(-2))) {
          const c = ruta.slice(-2);
          escribir([...objetos.keys()].filter((h) => h.startsWith(c)).map((h) => h.slice(2)).sort().join("  "));
        } else if (archivos.has(ruta)) {
          escribir(ruta);
        } else {
          noExiste("ls", rutas[0]);
        }
        break;
      }
      case "cat": {
        if (!args.length) {
          escribir(en ? "cat: which file? e.g. cat hola.js" : "cat: ¿qué archivo? por ejemplo: cat hola.js", "err");
          break;
        }
        for (const a of args) {
          const ruta = limpiarRuta(a);
          const m = ruta.match(/^\.git\/objects\/([0-9a-f]{2})\/([0-9a-f]{38})$/);
          if (m && objetos.has(m[1] + m[2])) escribir(rellenar(t.binario, { ruta, hash: (m[1] + m[2]).slice(0, 7) }), "err");
          else if (archivos.has(ruta)) escribir(archivos.get(ruta).replace(/\n$/, ""));
          else noExiste("cat", a);
        }
        break;
      }
      case "echo": {
        const i = args.indexOf(">");
        const texto = (i === -1 ? args : args.slice(0, i)).join(" ");
        if (i === -1) {
          escribir(texto);
          break;
        }
        const destino = args[i + 1];
        if (!destino) {
          escribir("bash: syntax error near unexpected token `newline'", "err");
          break;
        }
        if (protegido(destino)) break;
        archivos.set(destino, texto + "\n");
        eventos.push({ tipo: "archivos" });
        break;
      }
      case "cp":
      case "mv": {
        const [origen, destino] = args;
        if (!origen || !destino) {
          escribir(`${orden}: missing file operand`, "err");
          break;
        }
        if (protegido(origen) || protegido(destino)) break;
        if (!archivos.has(origen)) {
          noExiste(orden, origen);
          break;
        }
        archivos.set(destino, archivos.get(origen));
        if (orden === "mv" && origen !== destino) {
          archivos.delete(origen);
          if (activo === origen) activo = destino;
        }
        eventos.push({ tipo: "archivos" });
        break;
      }
      case "rm": {
        for (const a of args.filter((x) => !x.startsWith("-"))) {
          if (protegido(a)) break;
          if (!archivos.has(a)) escribir(`rm: cannot remove '${a}': No such file or directory`, "err");
          else archivos.delete(a);
        }
        eventos.push({ tipo: "archivos" });
        break;
      }
      case "git":
        await git(args, eventos);
        break;
      default:
        escribir(rellenar(t.noDisponible, { cmd: orden }), "err");
    }
    return eventos;
  }

  async function git(args, eventos) {
    const [sub, ...resto] = args;
    if (sub === "hash-object") {
      const guardar = resto.includes("-w");
      const rutas = resto.filter((a) => !a.startsWith("-"));
      if (!rutas.length) escribir("usage: git hash-object [-w] <file>...", "err");
      for (const ruta of rutas) {
        if (!archivos.has(ruta)) {
          escribir(`fatal: could not open '${ruta}' for reading: No such file or directory`, "err");
          continue;
        }
        const contenido = archivos.get(ruta);
        const hash = await hashDeBlob(contenido);
        escribir(hash, "hash");
        eventos.push({ tipo: "hash", ruta, hash, contenido });
        if (guardar) guardarObjeto(hash, contenido, eventos, ruta);
      }
      return;
    }
    if (sub === "add") {
      let rutas = resto.filter((a) => !a.startsWith("-"));
      if (rutas.includes(".") || rutas.includes("-A")) rutas = [...archivos.keys()];
      if (!rutas.length) {
        escribir("Nothing specified, nothing added.", "err");
        return;
      }
      for (const ruta of rutas) {
        if (!archivos.has(ruta)) {
          escribir(`fatal: pathspec '${ruta}' did not match any files`, "err");
          return;
        }
      }
      for (const ruta of rutas) {
        const contenido = archivos.get(ruta);
        const hash = await hashDeBlob(contenido);
        guardarObjeto(hash, contenido, eventos, ruta);
        eventos.push({ tipo: "hash", ruta, hash, contenido });
      }
      return;
    }
    if (sub === "cat-file") {
      const bandera = resto.find((a) => a.startsWith("-"));
      const prefijo = resto.find((a) => !a.startsWith("-"));
      const hash = prefijo && buscarObjeto(prefijo);
      if (!bandera || !prefijo) {
        escribir("usage: git cat-file (-t | -s | -p) <object>", "err");
      } else if (!hash) {
        escribir(`fatal: Not a valid object name ${prefijo}`, "err");
      } else if (bandera === "-p") {
        escribir(objetos.get(hash).replace(/\n$/, ""));
        eventos.push({ tipo: "cat-file" });
      } else if (bandera === "-t") {
        escribir("blob");
      } else if (bandera === "-s") {
        escribir(String(codificar(objetos.get(hash)).length));
      } else {
        escribir("usage: git cat-file (-t | -s | -p) <object>", "err");
      }
      return;
    }
    if (!sub) {
      escribir("usage: git <command> [<args>]", "err");
      return;
    }
    escribir(rellenar(t.noDisponible, { cmd: `git ${sub}` }), "err");
  }

  function guardarObjeto(hash, contenido, eventos, ruta) {
    const datos = { carpeta: hash.slice(0, 2), resto: hash.slice(2) };
    if (objetos.has(hash)) {
      escribir("# " + rellenar(t.yaEstaba, datos), "nota");
      eventos.push({ tipo: "add", ruta, hash, nuevo: false });
    } else {
      objetos.set(hash, contenido);
      nuevos.add(hash);
      escribir("# " + rellenar(t.nuevoObjeto, datos), "nota");
      eventos.push({ tipo: "add", ruta, hash, nuevo: true });
    }
  }

  // ---------------------------------------------------------------- explorador y editor
  function fila(nivel, contenido, clase = "") {
    const li = document.createElement("li");
    li.style.setProperty("--nivel", nivel);
    if (clase) li.className = clase;
    li.append(...contenido);
    return li;
  }
  const texto = (s, clase) => {
    const span = document.createElement("span");
    span.textContent = s;
    if (clase) span.className = clase;
    return span;
  };
  const boton = (s, al, etiqueta) => {
    const b = document.createElement("button");
    b.type = "button";
    b.textContent = s;
    if (etiqueta) b.setAttribute("aria-label", etiqueta);
    b.addEventListener("click", al);
    return b;
  };

  function pintarArbol() {
    const filas = [fila(0, [texto("mi-api/", "carpeta")])];
    filas.push(fila(1, [texto(".git/", "carpeta")]));
    filas.push(fila(2, [texto("objects/", "carpeta")]));
    for (const c of carpetasDeObjetos()) {
      const hashes = [...objetos.keys()].filter((h) => h.startsWith(c)).sort();
      const nueva = hashes.some((h) => nuevos.has(h));
      filas.push(fila(3, [texto(`${c}/`, "carpeta")], nueva ? "nuevo" : ""));
      for (const h of hashes) {
        const b = boton(`${h.slice(2, 14)}…`, () => sugerir(`git cat-file -p ${h.slice(0, 7)}`), `${h}`);
        filas.push(fila(4, [b], `objeto${nuevos.has(h) ? " nuevo" : ""}`));
      }
    }
    for (const nombre of [...archivos.keys()].sort()) {
      const b = boton(nombre, () => abrir(nombre));
      if (nombre === activo) b.classList.add("activo");
      filas.push(fila(1, [b]));
    }
    el.arbol.replaceChildren(...filas);
    nuevos.clear();
  }

  // Sin pestañas: el archivo del editor se elige en el explorador (va en negrita) y su nombre sale sobre la huella.
  function pintarEditor() {
    if (!archivos.has(activo)) activo = [...archivos.keys()].sort()[0] ?? null;
    el.editor.disabled = !activo;
    el.editor.setAttribute("aria-label", activo ?? t.editor);
  }

  async function abrir(nombre) {
    activo = nombre;
    el.editor.value = archivos.get(nombre) ?? "";
    hashVivo = null;
    pintarEditor();
    pintarArbol();
    await pintarVivo(false);
  }

  const LENGUAJES = { js: "JavaScript", json: "JSON", md: "Markdown" };
  // Barra del editor (archivo y lenguaje) y la columna de números: una línea por cada salto de línea.
  function numerar() {
    const lineas = el.editor.value.split("\n").length;
    el.numeros.textContent = Array.from({ length: lineas }, (_, i) => i + 1).join("\n");
    el.numeros.scrollTop = el.editor.scrollTop;
    el.editorNombre.textContent = activo ?? "";
    const ext = (activo ?? "").split(".").pop();
    el.editorLenguaje.textContent = LENGUAJES[ext] ?? (en ? "Plain text" : "Texto");
  }
  el.editor.addEventListener("scroll", () => (el.numeros.scrollTop = el.editor.scrollTop));

  async function pintarVivo(conDiferencia) {
    numerar();
    if (!activo) {
      el.vivaHash.textContent = "";
      el.vivaCabecera.textContent = "";
      el.vivaBytes.textContent = "";
      el.vivaTitulo.textContent = "";
      return;
    }
    const contenido = archivos.get(activo);
    const n = codificar(contenido).length;
    const hash = await hashDeBlob(contenido);
    if (archivos.get(activo) !== contenido) return; // llegó otra tecla mientras tanto
    el.vivaTitulo.textContent = rellenar(t.huellaViva, { archivo: activo });
    el.vivaBytes.textContent = rellenar(t.bytes, { n });
    const parte = (tipo, s) => {
      const span = texto(s, "parte");
      span.dataset.parte = tipo;
      return span;
    };
    el.vivaCabecera.replaceChildren(parte("tipo", "blob"), parte("espacio", "␣"), parte("tamano", String(n)), parte("nulo", "\\0"), " + ", parte("contenido", t.contenido));
    const previo = hashVivo;
    el.vivaHash.replaceChildren(
      ...[...hash].map((c, i) => {
        const cambio = conDiferencia && previo && previo[i] !== c;
        if (!cambio && !(i === 0 && c === "0")) return c;
        const s = texto(c, cambio ? "dif" : "cero");
        return s;
      }),
    );
    el.vivaNota.textContent = conDiferencia && previo ? rellenar(t.cambiaron, { n: distintos(hash, previo) }) : t.sinCambios;
    hashVivo = hash;
    if (conDiferencia) await revisar([{ tipo: "hash", ruta: activo, hash, contenido, vivo: true }]);
  }

  el.editor.addEventListener("input", () => {
    if (!activo) return;
    archivos.set(activo, el.editor.value);
    pintarVivo(true);
  });

  // ---------------------------------------------------------------- retos
  const total = t.retos.length;
  const sugerencia = () => (reto < total ? t.retos[reto].comandos[paso] ?? "" : "");

  function sugerir(linea) {
    el.cmd.value = linea;
    el.cmd.focus();
    fantasma();
  }

  // Sugerencia tenue, como un placeholder que se va completando: con la línea vacía muestra el comando del reto
  // (o «ayuda»); al escribir el comienzo de un comando, muestra el resto. Tab o → la completa; Enter con la línea
  // vacía ejecuta la sugerencia.
  const ORDENES = ["ls", "ls -a", "ls .git/objects", "cat", "echo", "cp", "mv", "rm", "git hash-object", "git hash-object -w", "git add", "git cat-file -p", "clear", "pwd"];
  const CON_ARCHIVO = ["cat", "cp", "mv", "rm", "git hash-object", "git hash-object -w", "git add"];
  function candidatos() {
    const ayuda = en ? "help" : "ayuda";
    const nombres = [...archivos.keys()].sort();
    return [
      sugerencia(),
      ayuda,
      ...ORDENES,
      ...CON_ARCHIVO.flatMap((o) => nombres.map((n) => `${o} ${n}`)),
      ...[...objetos.keys()].map((h) => `git cat-file -p ${h.slice(0, 7)}`),
    ].filter(Boolean);
  }
  function completar() {
    const escrito = el.cmd.value;
    if (!escrito) return sugerencia() || (en ? "help" : "ayuda");
    return candidatos().find((c) => c.length > escrito.length && c.startsWith(escrito)) ?? "";
  }
  function fantasma() {
    const escrito = el.cmd.value;
    const total = completar();
    el.escrito.textContent = escrito;
    el.resto.textContent = total ? total.slice(escrito.length) : "";
  }
  el.cmd.addEventListener("input", fantasma);

  function prellenar() {
    el.cmd.value = "";
    fantasma();
  }

  function pintarReto() {
    const r = t.retos[reto];
    prellenar();
    if (!r) {
      el.retoTexto.textContent = t.fin;
      el.apuesta.hidden = true;
      el.siguiente.hidden = true;
      return;
    }
    el.retoTexto.textContent = r.texto;
    el.apuesta.hidden = !r.apuesta || resuelto;
    if (r.apuesta) {
      el.apuestaPregunta.textContent = r.apuesta.pregunta;
      el.apuestaOpciones.replaceChildren(
        ...r.apuesta.opciones.map((op, i) => {
          const b = boton(op, () => {
            voto = i;
            [...el.apuestaOpciones.children].forEach((x, k) => x.setAttribute("aria-pressed", String(k === i)));
          });
          b.className = "tecla";
          b.setAttribute("aria-pressed", String(voto === i));
          return b;
        }),
      );
    }
    el.retoResultado.hidden = !resuelto;
    el.siguiente.hidden = !resuelto;
  }

  /** ¿El último comando (o la última tecla en el editor) resolvió el reto actual? */
  async function revisar(eventos) {
    if (resuelto || reto >= total) return;
    let datos = null;
    const hashes = eventos.filter((e) => e.tipo === "hash" && !e.vivo);
    const adds = eventos.filter((e) => e.tipo === "add");
    switch (reto) {
      case 0:
        if (hashes.some((e) => e.hash === hashHola)) datos = {};
        break;
      case 1: {
        const e = adds.find((x) => x.hash === hashHola);
        if (e) datos = { carpeta: e.hash.slice(0, 2) };
        break;
      }
      case 2:
        if (adds.some((x) => x.ruta !== "hola.js" && x.hash === hashHola)) datos = {};
        break;
      case 3:
        if (hashes.some((x) => x.ruta !== "hola.js" && x.ruta !== "copia.js" && x.hash === hashHola)) datos = {};
        break;
      case 4: {
        const e = hashes.find((x) => x.ruta === "hola.js" && x.hash !== hashHola);
        if (e) datos = { dif: distintos(e.hash, hashHola) };
        break;
      }
      case 5: {
        const e = eventos.find((x) => x.tipo === "hash" && x.hash.startsWith("0"));
        if (e) datos = { archivo: e.ruta };
        break;
      }
    }
    if (!datos) return;
    resuelto = true;
    const r = t.retos[reto];
    const partes = [];
    if (r.apuesta && voto !== null) {
      partes.push(rellenar(voto === r.apuesta.correcta ? t.acertaste : t.fallaste, { voto: r.apuesta.opciones[voto] }));
    }
    partes.push(rellenar(r.resultado, datos));
    el.retoResultado.textContent = partes.join(" ");
    if (reto === total - 1) el.siguiente.textContent = en ? "Done" : "Terminar";
    pintarReto();
  }

  el.siguiente.addEventListener("click", () => {
    reto += 1;
    paso = 0;
    voto = null;
    resuelto = false;
    el.siguiente.textContent = t.siguiente;
    pintarReto();
    el.cmd.focus({ preventScroll: true });
  });

  // ---------------------------------------------------------------- entrada
  let ocupado = false;
  el.form.addEventListener("submit", async (ev) => {
    ev.preventDefault();
    if (ocupado) return;
    const linea = el.cmd.value.trim() || sugerencia();
    if (!linea) return;
    ocupado = true;
    el.cmd.value = "";
    escribirComando(linea);
    historial.push(linea);
    posHistorial = historial.length;
    const eventos = await ejecutar(linea);
    if (normalizar(linea) === normalizar(sugerencia())) paso += 1;
    if (eventos.some((e) => e.tipo === "archivos" || e.tipo === "add")) {
      pintarEditor();
      if (activo) el.editor.value = archivos.get(activo);
      await pintarVivo(false);
    }
    pintarArbol();
    await revisar(eventos);
    prellenar();
    bajar();
    ocupado = false;
  });

  el.cmd.addEventListener("keydown", (ev) => {
    if (ev.key === "ArrowUp" && historial.length) {
      ev.preventDefault();
      posHistorial = Math.max(0, posHistorial - 1);
      el.cmd.value = historial[posHistorial];
      fantasma();
    } else if (ev.key === "ArrowDown" && historial.length) {
      ev.preventDefault();
      posHistorial = Math.min(historial.length, posHistorial + 1);
      el.cmd.value = historial[posHistorial] ?? "";
      fantasma();
    } else if ((ev.key === "Tab" && !ev.shiftKey) || (ev.key === "ArrowRight" && el.cmd.selectionStart === el.cmd.value.length)) {
      const total = completar();
      if (!total) return;
      ev.preventDefault();
      el.cmd.value = total;
      fantasma();
    }
  });

  // Como en una terminal de verdad: tocar cualquier parte de la pantalla pone el cursor en la línea.
  el.pantalla.addEventListener("click", () => {
    if (!getSelection()?.toString()) el.cmd.focus({ preventScroll: true });
  });

  el.otraVez.addEventListener("click", () => {
    el.siguiente.textContent = t.siguiente;
    reiniciar();
  });

  reiniciar();
}

for (const raiz of document.querySelectorAll("[data-lab-terminal]")) montar(raiz);
