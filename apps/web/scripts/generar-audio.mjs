// Genera cápsulas de audio estáticas usando Gemini 3.8 Flash TTS (Interactions API v1beta).
// Si el guion trae `segmentos`, sintetiza cada segmento en PCM (16 kHz, 16-bit mono) con caché por SHA-256,
// recorta silencios extremos, ensambla el WAV final y calcula marcas de tiempo exactas al milisegundo.
// Uso desde la raíz del monorepo:
//   pnpm audio -- --prueba
//   pnpm audio -- --todos
//   pnpm audio -- --slug donde-guarda-git
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { GUIONES } from "./guiones-audio.mjs";

const HERE = dirname(fileURLToPath(import.meta.url));
const WEB_DIR = resolve(HERE, "..");
const ROOT_DIR = resolve(WEB_DIR, "..", "..");
const ENV_PATH = join(ROOT_DIR, ".env");
const AUDIO_DIR = join(WEB_DIR, "public", "audio");
const CACHE_DIR = join(WEB_DIR, "node_modules", ".cache", "tts");
const MANIFEST_PATH = join(WEB_DIR, "src", "data", "audios.json");

const SAMPLE_RATE = 24000;
const PAUSA_MS = 380;
const FADE_MS = 15;
const PAD_SILENCIO_MS = 40;
const UMBRAL_SILENCIO = 60;
const MIN_SEGUNDOS_GUIADO = 185;

if (existsSync(ENV_PATH) && typeof process.loadEnvFile === "function") {
  process.loadEnvFile(ENV_PATH);
}

const API_KEY = process.env.GEMINI_API_KEY?.trim();
if (!API_KEY) {
  console.error("Falta GEMINI_API_KEY en .env o en las variables de entorno.");
  process.exit(1);
}

const args = process.argv.slice(2).filter((a) => a !== "--");
const flagPrueba = args.includes("--prueba");
const flagTodos = args.includes("--todos");
const slugIdx = args.indexOf("--slug");
const slugUnico = slugIdx >= 0 ? args[slugIdx + 1] : undefined;

const objetivos = flagPrueba
  ? [GUIONES["prueba-5s"]]
  : slugUnico
    ? [GUIONES[slugUnico]].filter(Boolean)
    : flagTodos
      ? Object.values(GUIONES).filter((g) => g.slug !== "prueba-5s")
      : [GUIONES["prueba-5s"]];

if (objetivos.length === 0) {
  console.error("No se encontró el guion solicitado.");
  process.exit(1);
}

function leerManifiesto() {
  if (!existsSync(MANIFEST_PATH)) return {};
  try {
    return JSON.parse(readFileSync(MANIFEST_PATH, "utf8"));
  } catch {
    return {};
  }
}

const esperar = (ms) => new Promise((r) => setTimeout(r, ms));

async function pedirTTS(texto, estilo, voz, mimeType, sampleRate) {
  let ultimoError;
  for (let intento = 0; intento < 6; intento++) {
    try {
      const res = await fetch("https://generativelanguage.googleapis.com/v1beta/interactions", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-goog-api-key": API_KEY,
        },
        body: JSON.stringify({
          model: "gemini-3.8-flash-tts",
          store: false,
          input: [
            {
              type: "user_input",
              content: [
                {
                  type: "text",
                  text: texto,
                  annotations: [{ type: "speech_metadata", style: estilo }],
                },
              ],
            },
          ],
          response_format: {
            type: "audio",
            mime_type: mimeType,
            sample_rate: sampleRate,
          },
          generation_config: {
            speech_config: [{ voice: voz || "Sulafat" }],
          },
        }),
      });

      if (res.status === 429 || res.status >= 500) {
        const detalle = await res.text();
        ultimoError = new Error(`HTTP ${res.status}: ${detalle}`);
        const match = detalle.match(/retry in (\d+(?:\.\d+)?)s/i);
        const esperaMs = match ? Math.ceil(Number(match[1]) + 2) * 1000 : res.status === 429 ? 40000 : 2000 * 2 ** intento;
        console.log(`  Límite alcanzado (HTTP ${res.status}), esperando ${Math.round(esperaMs / 1000)} s...`);
        await esperar(esperaMs);
        continue;
      }

      if (!res.ok) {
        const detalle = await res.text();
        throw new Error(`HTTP ${res.status}: ${detalle}`);
      }

      const json = await res.json();
      const audios = (json.steps ?? [])
        .filter((s) => s.type === "model_output")
        .flatMap((s) => s.content ?? [])
        .filter((c) => c.type === "audio" && c.data);

      const ultimo = audios.at(-1);
      if (!ultimo?.data) {
        throw new Error(`Respuesta sin audio: ${JSON.stringify(json).slice(0, 300)}`);
      }
      return Buffer.from(ultimo.data, "base64");
    } catch (err) {
      ultimoError = err;
      if (intento < 5) await esperar(3000 * (intento + 1));
    }
  }
  throw ultimoError;
}

let ultimoLlamado = 0;

async function sintetizarSegmentoPCM(texto, estilo, voz, idx, total) {
  mkdirSync(CACHE_DIR, { recursive: true });
  const clave = createHash("sha256")
    .update(JSON.stringify({ texto, estilo, voz, rate: SAMPLE_RATE, fmt: "wav-pcm" }))
    .digest("hex");
  const cachePath = join(CACHE_DIR, `${clave}.pcm`);
  if (existsSync(cachePath)) {
    console.log(`  [${idx + 1}/${total}] caché`);
    return readFileSync(cachePath);
  }
  const transcurrido = Date.now() - ultimoLlamado;
  if (ultimoLlamado > 0 && transcurrido < 6500) {
    await esperar(6500 - transcurrido);
  }
  ultimoLlamado = Date.now();
  const wav = await pedirTTS(texto, estilo, voz, "audio/wav", SAMPLE_RATE);
  const pcm = wav.subarray(0, 4).toString("ascii") === "RIFF" ? wav.subarray(44) : wav;
  writeFileSync(cachePath, pcm);
  console.log(`  [${idx + 1}/${total}] sintetizado (${pcm.length} bytes)`);
  return pcm;
}

function limpiarYSuavizarPCM(raw) {
  const evenLen = raw.length - (raw.length % 2);
  const total = evenLen / 2;
  if (total === 0) return Buffer.alloc(0);

  let start = 0;
  while (start < total && Math.abs(raw.readInt16LE(start * 2)) < UMBRAL_SILENCIO) start++;
  let end = total - 1;
  while (end > start && Math.abs(raw.readInt16LE(end * 2)) < UMBRAL_SILENCIO) end--;

  const padSamples = Math.round((PAD_SILENCIO_MS * SAMPLE_RATE) / 1000);
  start = Math.max(0, start - padSamples);
  end = Math.min(total - 1, end + padSamples);

  const count = Math.max(0, end - start + 1);
  const out = Buffer.allocUnsafe(count * 2);
  raw.copy(out, 0, start * 2, (end + 1) * 2);

  const fadeSamples = Math.min(Math.floor(count / 2), Math.round((FADE_MS * SAMPLE_RATE) / 1000));
  for (let i = 0; i < fadeSamples; i++) {
    const gain = 0.5 * (1 - Math.cos((Math.PI * i) / fadeSamples));
    const sIn = Math.round(out.readInt16LE(i * 2) * gain);
    out.writeInt16LE(sIn, i * 2);

    const j = count - 1 - i;
    const sOut = Math.round(out.readInt16LE(j * 2) * gain);
    out.writeInt16LE(sOut, j * 2);
  }
  return out;
}

function crearCabeceraWav(dataBytes, sampleRate) {
  const header = Buffer.alloc(44);
  header.write("RIFF", 0);
  header.writeUInt32LE(36 + dataBytes, 4);
  header.write("WAVE", 8);
  header.write("fmt ", 12);
  header.writeUInt32LE(16, 16); // PCM
  header.writeUInt16LE(1, 20); // Mono linear PCM
  header.writeUInt16LE(1, 22); // Channels = 1
  header.writeUInt32LE(sampleRate, 24);
  header.writeUInt32LE(sampleRate * 2, 28); // ByteRate = sampleRate * 1 * 16/8
  header.writeUInt16LE(2, 32); // BlockAlign
  header.writeUInt16LE(16, 34); // BitsPerSample
  header.write("data", 36);
  header.writeUInt32LE(dataBytes, 40);
  return header;
}

async function mapConConcurrencia(items, limite, fn) {
  const resultados = new Array(items.length);
  let cursor = 0;
  async function worker() {
    while (cursor < items.length) {
      const idx = cursor++;
      resultados[idx] = await fn(items[idx], idx);
    }
  }
  await Promise.all(Array.from({ length: Math.min(limite, items.length) }, worker));
  return resultados;
}

async function generarUnico(guion) {
  const wav = await pedirTTS(guion.texto, guion.estilo, guion.voz, "audio/wav", 24000);
  mkdirSync(AUDIO_DIR, { recursive: true });
  const destino = join(AUDIO_DIR, `${guion.slug}.wav`);
  writeFileSync(destino, wav);
  const segundos = Math.max(1, Math.round((wav.length - 44) / (24000 * 2)));
  return { destino, bytes: wav.length, segundos };
}

async function generarGuiado(guion) {
  const segmentos = guion.segmentos;
  const crudos = await mapConConcurrencia(segmentos, 1, (seg, idx) =>
    sintetizarSegmentoPCM(seg.texto, guion.estilo, guion.voz, idx, segmentos.length),
  );

  const limpios = crudos.map(limpiarYSuavizarPCM);
  const pausaBytes = Math.round((PAUSA_MS * SAMPLE_RATE) / 1000) * 2;
  const pausaBuf = Buffer.alloc(pausaBytes);

  const partes = [];
  const hitos = [];
  let sampleOffset = 0;

  for (let i = 0; i < segmentos.length; i++) {
    const pcm = limpios[i];
    const segSamples = pcm.length / 2;
    const t = Number((sampleOffset / SAMPLE_RATE).toFixed(2));
    const fin = Number(((sampleOffset + segSamples) / SAMPLE_RATE).toFixed(2));

    const seg = segmentos[i];
    hitos.push({
      t,
      fin,
      bloque: seg.bloque,
      ...(seg.apuntar ? { apuntar: seg.apuntar } : {}),
      ...(seg.accion ? { accion: seg.accion } : {}),
    });

    partes.push(pcm);
    sampleOffset += segSamples;

    if (i < segmentos.length - 1) {
      partes.push(pausaBuf);
      sampleOffset += pausaBytes / 2;
    }
  }

  const dataBuf = Buffer.concat(partes);
  const wavBuf = Buffer.concat([crearCabeceraWav(dataBuf.length, SAMPLE_RATE), dataBuf]);
  const segundos = Math.round(sampleOffset / SAMPLE_RATE);

  mkdirSync(AUDIO_DIR, { recursive: true });
  const destino = join(AUDIO_DIR, `${guion.slug}.wav`);
  writeFileSync(destino, wavBuf);

  if (segundos < MIN_SEGUNDOS_GUIADO) {
    throw new Error(
      `El audio guiado ${guion.slug} duró ${segundos} s (< ${MIN_SEGUNDOS_GUIADO} s exigidos). Amplía el guion.`,
    );
  }

  return { destino, bytes: wavBuf.length, segundos, hitos };
}

const manifiesto = leerManifiesto();

for (const guion of objetivos) {
  console.log(`Generando ${guion.slug} (${guion.idioma})...`);
  if (Array.isArray(guion.segmentos)) {
    const { destino, bytes, segundos, hitos } = await generarGuiado(guion);
    console.log(`  OK: ${destino} (${bytes} bytes, ${segundos} s, ${hitos.length} hitos)`);
    manifiesto[guion.slug] = {
      src: `/audio/${guion.slug}.wav`,
      segundos,
      hitos,
    };
  } else {
    const { destino, bytes, segundos } = await generarUnico(guion);
    console.log(`  OK: ${destino} (${bytes} bytes, ~${segundos} s)`);
    if (guion.slug !== "prueba-5s") {
      manifiesto[guion.slug] = {
        src: `/audio/${guion.slug}.wav`,
        segundos,
      };
    }
  }
}

mkdirSync(dirname(MANIFEST_PATH), { recursive: true });
writeFileSync(MANIFEST_PATH, JSON.stringify(manifiesto, null, 2) + "\n", "utf8");
console.log(`Manifiesto actualizado en ${MANIFEST_PATH}`);
