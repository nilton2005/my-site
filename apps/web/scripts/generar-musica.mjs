// Genera el soundtrack instrumental chino para lectura tranquila usando Lyria 3.5 (Gemini Interactions API).
// Uso desde la raíz del monorepo: pnpm musica
import { existsSync, mkdirSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const HERE = dirname(fileURLToPath(import.meta.url));
const WEB_DIR = resolve(HERE, "..");
const ROOT_DIR = resolve(WEB_DIR, "..", "..");
const ENV_PATH = join(ROOT_DIR, ".env");
const DESTINO = join(WEB_DIR, "public", "audio", "ambiente-chino.mp3");

if (existsSync(ENV_PATH) && typeof process.loadEnvFile === "function") {
  process.loadEnvFile(ENV_PATH);
}

const API_KEY = process.env.GEMINI_API_KEY?.trim();
if (!API_KEY) {
  console.error("Falta GEMINI_API_KEY en .env o en las variables de entorno.");
  process.exit(1);
}

const PROMPT =
  "Create a 90-second peaceful, meditative traditional Chinese instrumental piece for quiet reading in a sunlit mountain tea house. Delicate, unhurried plucked guqin and guzheng zither notes paired with warm, airy bamboo xiao flute phrases in a serene pentatonic scale. Very slow tempo around 56 BPM, natural acoustic resonance, spacious silences between phrases, gentle fade at the end for smooth looping. Instrumental only, no vocals, no singing, no percussion, no drums.";

async function generar(modelo) {
  const res = await fetch("https://generativelanguage.googleapis.com/v1beta/interactions", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "Api-Revision": "2026-05-20",
      "x-goog-api-key": API_KEY,
    },
    body: JSON.stringify({
      model: modelo,
      store: false,
      input: PROMPT,
    }),
  });

  if (!res.ok) {
    const detalle = await res.text();
    const err = new Error(`HTTP ${res.status} (${modelo}): ${detalle}`);
    err.status = res.status;
    throw err;
  }

  const json = await res.json();
  const audios = (json.steps ?? [])
    .filter((s) => s.type === "model_output")
    .flatMap((s) => s.content ?? [])
    .filter((c) => c.type === "audio" && c.data);

  const ultimo = audios.at(-1);
  if (!ultimo?.data) {
    throw new Error(`Respuesta sin audio (${modelo}): ${JSON.stringify(json).slice(0, 300)}`);
  }

  return Buffer.from(ultimo.data, "base64");
}

let buffer;
try {
  console.log("Generando soundtrack instrumental chino con lyria-3.5...");
  buffer = await generar("lyria-3.5");
} catch (err) {
  if (err.status === 404) {
    console.warn("lyria-3.5 no disponible (404); intentando lyria-3-clip-preview...");
    buffer = await generar("lyria-3-clip-preview");
  } else {
    throw err;
  }
}

mkdirSync(dirname(DESTINO), { recursive: true });
writeFileSync(DESTINO, buffer);
console.log(`OK: ${DESTINO} (${buffer.length} bytes)`);
