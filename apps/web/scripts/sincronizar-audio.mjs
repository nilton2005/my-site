// Extrae los tiempos exactos (en segundos) de cada momento narrativo en los WAV generados
// usando Gemini 4 Hydrogen sobre el audio real y los guarda en src/data/audios.json.
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const HERE = dirname(fileURLToPath(import.meta.url));
const WEB_DIR = resolve(HERE, "..");
const ROOT_DIR = resolve(WEB_DIR, "..", "..");
const ENV_PATH = join(ROOT_DIR, ".env");
const AUDIO_DIR = join(WEB_DIR, "public", "audio");
const MANIFEST_PATH = join(WEB_DIR, "src", "data", "audios.json");

if (existsSync(ENV_PATH) && typeof process.loadEnvFile === "function") {
  process.loadEnvFile(ENV_PATH);
}

const API_KEY = process.env.GEMINI_API_KEY?.trim();
if (!API_KEY) {
  console.error("Falta GEMINI_API_KEY en .env o en las variables de entorno.");
  process.exit(1);
}

const DEFINICIONES = {
  "donde-guarda-git": {
    archivo: "donde-guarda-git.wav",
    prompt:
      "Listen carefully to this Spanish audio narration and return the exact start time in seconds (number with 1 decimal) when the speaker begins each of these phrases:\n" +
      '- huella1: when the speaker says "Primero toma solo el contenido..."\n' +
      '- huella2: when the speaker says "Si copias el archivo con otro nombre..."\n' +
      '- huella3: when the speaker says "Pero si cambias una sola letra..."\n' +
      '- cajones2: when the speaker says "Por último, Git toma los dos primeros caracteres..."\n' +
      '- cajones3: when the speaker says "...y usa los treinta y ocho caracteres restantes..."',
  },
  "where-git-stores-your-code": {
    archivo: "where-git-stores-your-code.wav",
    prompt:
      "Listen carefully to this English audio narration and return the exact start time in seconds (number with 1 decimal) when the speaker begins each of these phrases:\n" +
      '- huella1: when the speaker says "First, it takes only the content..."\n' +
      '- huella2: when the speaker says "If you copy the file under a different name..."\n' +
      '- huella3: when the speaker says "Change a single letter, though..."\n' +
      '- cajones2: when the speaker says "Finally, Git uses the first two characters..."\n' +
      '- cajones3: when the speaker says "...and uses the remaining thirty-eight characters..."',
  },
};

const SCHEMA = {
  type: "object",
  properties: {
    huella1: { type: "number" },
    huella2: { type: "number" },
    huella3: { type: "number" },
    cajones2: { type: "number" },
    cajones3: { type: "number" },
  },
  required: ["huella1", "huella2", "huella3", "cajones2", "cajones3"],
  additionalProperties: false,
};

async function analizarTiempos(slug, def) {
  const ruta = join(AUDIO_DIR, def.archivo);
  const wavB64 = readFileSync(ruta).toString("base64");
  const res = await fetch("https://generativelanguage.googleapis.com/v1/interactions", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "Api-Revision": "2026-05-20",
      "x-goog-api-key": API_KEY,
    },
    body: JSON.stringify({
      model: "gemini-4-hydrogen",
      store: false,
      input: [
        {
          type: "user_input",
          content: [
            { type: "audio", data: wavB64, mime_type: "audio/wav" },
            { type: "text", text: def.prompt },
          ],
        },
      ],
      response_format: {
        type: "text",
        mime_type: "application/json",
        schema: SCHEMA,
      },
    }),
  });

  if (!res.ok) {
    const detalle = await res.text();
    throw new Error(`HTTP ${res.status} analizando ${slug}: ${detalle}`);
  }

  const json = await res.json();
  const textos = (json.steps ?? [])
    .filter((s) => s.type === "model_output")
    .flatMap((s) => s.content ?? [])
    .filter((c) => c.type === "text" && c.text)
    .map((c) => c.text);

  const crudo = textos.join("").trim();
  const datos = JSON.parse(crudo);
  return datos;
}

const manifiesto = JSON.parse(readFileSync(MANIFEST_PATH, "utf8"));

for (const [slug, def] of Object.entries(DEFINICIONES)) {
  if (!manifiesto[slug]) continue;
  console.log(`Sincronizando hitos de ${slug}...`);
  const t = await analizarTiempos(slug, def);
  const dur = manifiesto[slug].segundos;
  const hitos = [
    { t: 0, foco: "intro", accion: "huella:0" },
    { t: Number(t.huella1.toFixed(1)), foco: "lab-huella", accion: "huella:1" },
    { t: Number(t.huella2.toFixed(1)), foco: "lab-huella", accion: "huella:2" },
    { t: Number(t.huella3.toFixed(1)), foco: "lab-huella", accion: "huella:3" },
    { t: Number(t.cajones2.toFixed(1)), foco: "seccion-3", accion: "cajones:2" },
    { t: Number(t.cajones3.toFixed(1)), foco: "lab-cajones", accion: "cajones:3" },
  ];

  // Verificar orden monótono y dentro de la duración del audio
  for (let i = 0; i < hitos.length; i++) {
    if (hitos[i].t < 0 || hitos[i].t >= dur || (i > 0 && hitos[i].t <= hitos[i - 1].t)) {
      throw new Error(`Hitos fuera de orden en ${slug}: ${JSON.stringify(hitos)}`);
    }
  }

  manifiesto[slug].hitos = hitos;
  console.log(`  OK ${slug}:`, hitos.map((h) => `${h.t}s(${h.accion})`).join(", "));
}

writeFileSync(MANIFEST_PATH, JSON.stringify(manifiesto, null, 2) + "\n", "utf8");
console.log(`Manifiesto actualizado en ${MANIFEST_PATH}`);
