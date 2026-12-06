// Transformador de Shiki: envuelve cada bloque de código en un marco con cabecera (título o lenguaje)
// y un botón «Copiar». Se genera al compilar, así que la página no salta al cargar.
//
// En Markdown/MDX:
//   ```js title="hola.js"      → la cabecera muestra «hola.js»
//   ```bash lineas             → numera las líneas
//   // [!code highlight]       → resalta esa línea (y [!code ++] / [!code --] para diffs)
//   ```js title="x.mjs" plegable    → muestra solo las 7 primeras líneas y un botón para desplegar el resto
//   ```js plegable=10             → igual, con 10 líneas visibles (la copia siempre lleva el código entero)

const ETIQUETAS = {
  bash: "terminal",
  sh: "terminal",
  shell: "terminal",
  zsh: "terminal",
  powershell: "PowerShell",
  js: "JavaScript",
  javascript: "JavaScript",
  ts: "TypeScript",
  typescript: "TypeScript",
  json: "JSON",
  yaml: "YAML",
  html: "HTML",
  css: "CSS",
  astro: "Astro",
  mdx: "MDX",
  md: "Markdown",
  text: "texto",
  plaintext: "texto",
  txt: "texto",
};

const el = (tagName, properties, children) => ({ type: "element", tagName, properties, children });
const text = (value) => ({ type: "text", value });

/** @returns {import("shiki").ShikiTransformer} */
export function transformerMarco() {
  return {
    name: "niltontaco:marco",
    pre(pre) {
      const meta = this.options.meta?.__raw ?? "";
      if (/(^|\s)lineas(\s|$)/.test(meta)) pre.properties["data-lineas"] = "";
    },
    root(root) {
      const index = root.children.findIndex((node) => node.type === "element" && node.tagName === "pre");
      if (index < 0) return;
      const pre = root.children[index];
      const meta = this.options.meta?.__raw ?? "";
      const titulo = /title="([^"]+)"/.exec(meta)?.[1];
      const lang = this.options.lang ?? "text";
      const etiqueta = titulo ?? ETIQUETAS[lang] ?? lang;
      const terminal = ["bash", "sh", "shell", "zsh", "powershell"].includes(lang);
      const cabecera = el("div", { class: "codigo-cabecera", "data-pagefind-ignore": "" }, [
        el("span", { class: titulo ? "codigo-titulo es-archivo" : "codigo-titulo" }, [text(etiqueta)]),
        el("button", { type: "button", class: "codigo-copiar", "data-copiar": "", "aria-label": "Copiar el código" }, [text("Copiar")]),
      ]);
      // Código largo plegado: se ve el comienzo y un botón despliega el resto (el texto completo siempre está en el HTML).
      const plegable = /(^|\s)plegable(=(\d+))?(\s|$)/.exec(meta);
      const visibles = plegable ? Number(plegable[3] ?? 7) : 0;
      const codigo = pre.children.find((n) => n.type === "element" && n.tagName === "code");
      const total = codigo ? codigo.children.filter((n) => n.type === "element" && n.tagName === "span").length : 0;
      const plegar = visibles > 0 && total > visibles + 1;
      const hijos = [cabecera, pre];
      if (plegar) {
        hijos.push(
          el("div", { class: "codigo-pie", "data-pagefind-ignore": "" }, [
            el("button", { type: "button", class: "codigo-plegar", "data-plegar": "", "data-resto": String(total - visibles), "aria-expanded": "false" }, [
              text(`Mostrar el resto del código (${total - visibles} líneas)`),
            ]),
          ]),
        );
      }
      root.children[index] = el(
        "figure",
        { class: "codigo", "data-terminal": terminal ? "" : undefined, "data-plegable": plegar ? "" : undefined, style: plegar ? `--visibles: ${visibles}` : undefined },
        hijos,
      );
    },
  };
}
