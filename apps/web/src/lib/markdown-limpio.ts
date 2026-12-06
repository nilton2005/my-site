// Convierte el cuerpo MDX de un artículo en Markdown limpio listo para pegar en notas o en una IA.
// IMPORTANTE: Astro carga `articulo.body` directo desde disco sin pasar por `viteAvance()`.
// Si `avance` es true, debemos cortar estrictamente en `<VistaPrevia />` para no filtrar la parte oculta
// y pasar `guardiaAvance` sin errores.
import type { Articulo } from "./diario";

const MARCA_AVANCE = /^<VistaPrevia\s*\/>[ \t]*\r?$/m;

export function markdownLimpio(articulo: Articulo, url: string): string {
  const { titulo, descripcion, idioma, avance } = articulo.data;
  let cuerpo = articulo.body ?? "";

  if (avance) {
    const corte = MARCA_AVANCE.exec(cuerpo);
    const nota =
      idioma === "en"
        ? "\n\n*[Preview article: the rest will be published soon]*"
        : "\n\n*[Artículo en avance: el resto se publicará pronto]*";
    cuerpo = (corte ? cuerpo.slice(0, corte.index) : cuerpo).trimEnd() + nota;
  }

  // Quitar líneas `import ...` al nivel superior
  cuerpo = cuerpo.replace(/^import\s+[\s\S]*?;\s*\r?\n/gm, "");

  // Convertir <Dato etiqueta="X" ... /> a texto plano `X`
  cuerpo = cuerpo.replace(/<Dato\b[^>]*\betiqueta="([^"]+)"[^>]*\/>/g, "$1");

  // Convertir <Nota titulo="T">...</Nota> a cita Markdown
  cuerpo = cuerpo.replace(/<Nota\b(?:\s+titulo="([^"]*)")?[^>]*>([\s\S]*?)<\/Nota>/g, (_, t, inner) => {
    const label = t ? `**${t}:** ` : "";
    const limpio = String(inner).trim().replace(/\r?\n/g, "\n> ");
    return `> ${label}${limpio}`;
  });

  // Convertir <MonoNota tipo="error">...</MonoNota> (lo personal del autor) a cita Markdown con su rótulo
  const rotulosMono: Record<string, string> =
    idioma === "en"
      ? { error: "I got it wrong", opinion: "My take", experiencia: "From experience", consejo: "My advice", duda: "What I wondered" }
      : { error: "Me equivoqué", opinion: "Mi opinión", experiencia: "Mi experiencia", consejo: "Te recomiendo", duda: "La duda que tuve" };
  cuerpo = cuerpo.replace(/<MonoNota\b([^>]*)>([\s\S]*?)<\/MonoNota>/g, (_, attrs: string, inner) => {
    const titulo = /\btitulo="([^"]*)"/.exec(attrs)?.[1];
    const tipo = /\btipo="([^"]*)"/.exec(attrs)?.[1] ?? "opinion";
    const label = `**${titulo ?? rotulosMono[tipo] ?? rotulosMono.opinion}:** `;
    const limpio = String(inner).trim().replace(/\r?\n/g, "\n> ");
    return `> ${label}${limpio}`;
  });

  // Quitar componentes interactivos autocerrados o de bloque
  cuerpo = cuerpo
    .replace(/<(?:LabHuella|LabTerminal|LabCajones|MonedaEnVivo|Avalancha|CarpetasEnVivo|DondeGuardaGit|Reparto|GraficasGrandesNumeros|VistaPrevia)\b[^>]*\/>/g, "")
    .replace(/<Pausa\b[\s\S]*?\/>/g, "");

  // Limpiar saltos de línea excesivos
  cuerpo = cuerpo.replace(/\n{3,}/g, "\n\n").trim();

  const cabecera =
    idioma === "en"
      ? `# ${titulo}\n\n> Source: ${url}\n> Context: Technical article by Nilton Taco (${descripcion})\n\n`
      : `# ${titulo}\n\n> Fuente: ${url}\n> Contexto: Artículo técnico de Nilton Taco (${descripcion})\n\n`;

  return `${cabecera}${cuerpo}\n`;
}
