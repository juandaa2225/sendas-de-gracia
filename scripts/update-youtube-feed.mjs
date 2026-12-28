import { mkdir, readFile, writeFile } from "node:fs/promises";

const CHANNEL_ID = "UC0b_oVYLc5l6g6Vf7PV1O3A";
const FEED_URL = process.env.YOUTUBE_FEED_URL || `https://www.youtube.com/feeds/videos.xml?channel_id=${CHANNEL_ID}`;
// El archivo del repo es la base curada: sus títulos corregidos a mano nunca se sobrescriben.
const OUTPUT = new URL("../assets/data/sermons.json", import.meta.url);
// Copia que GitHub Actions conserva entre ejecuciones, porque el feed solo trae los 15 videos más recientes.
const CACHE = new URL("../.cache/sermons.json", import.meta.url);

const BOOKS =
  "Génesis|Éxodo|Levítico|Números|Deuteronomio|Josué|Jueces|Rut|1 Samuel|2 Samuel|1 Reyes|2 Reyes|1 Crónicas|2 Crónicas|Esdras|Nehemías|Ester|Job|Salmos|Proverbios|Eclesiastés|Cantares|Isaías|Jeremías|Lamentaciones|Ezequiel|Daniel|Oseas|Joel|Amós|Abdías|Jonás|Miqueas|Nahúm|Habacuc|Sofonías|Hageo|Zacarías|Malaquías|Mateo|Marcos|Lucas|Juan|Hechos|Romanos|1 Corintios|2 Corintios|Gálatas|Efesios|Filipenses|Colosenses|1 Tesalonicenses|2 Tesalonicenses|1 Timoteo|2 Timoteo|Tito|Filemón|Hebreos|Santiago|1 Pedro|2 Pedro|1 Juan|2 Juan|3 Juan|Judas|Apocalipsis".split("|");

const REVERENT =
  "Dios|Jehová|Señor|Cristo|Jesús|Jesucristo|Mesías|Espíritu Santo|Biblia|Escrituras|Padre|Cordero".split("|");

const plain = (value) =>
  value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase();

const decodeEntities = (value = "") =>
  value
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, "$1")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&amp;/g, "&")
    .trim();

const getTag = (entry, tag) => {
  const match = entry.match(new RegExp(`<${tag}[^>]*>([\\s\\S]*?)<\\/${tag}>`));
  return decodeEntities(match?.[1] || "");
};

const parsePassage = (part) => {
  const match = plain(part)
    .replace(/^san /, "")
    .replace(/\./g, " ")
    .match(/^((?:[123] ?)?[a-z]+)\s*(\d.*)?$/);
  if (!match) return null;
  const name = match[1].replace(/^([123]) ?/, "$1 ").replace(/^salmo$/, "salmos");
  const book = BOOKS.find((item) => plain(item) === name);
  if (!book) return null;
  const verses = (match[2] || "")
    .replace(/\s*([:,])\s*/g, "$1")
    .replace(/\s*[-–]\s*/g, "-")
    .trim();
  return { book, passage: `${book === "Salmos" ? "Salmo" : book} ${verses}`.trim() };
};

const sentenceCase = (value) => {
  const letters = value.match(/\p{L}/gu) || [];
  const upper = value.match(/\p{Lu}/gu) || [];
  if (!letters.length || upper.length / letters.length < 0.7) return value;
  const lower = value.toLocaleLowerCase("es").replace(/\p{L}/u, (letter) => letter.toLocaleUpperCase("es"));
  return REVERENT.reduce(
    (text, term) => text.replace(new RegExp(`(?<!\\p{L})${term}(?!\\p{L})`, "giu"), term),
    lower,
  );
};

const titleCase = (value) =>
  value.toLocaleLowerCase("es").replace(/(?<!\p{L})\p{Ll}/gu, (letter) => letter.toLocaleUpperCase("es"));

// El canal titula "Tema | Pasaje | Predicador"; cualquiera de los dos últimos puede faltar.
const parseTitle = (raw) => {
  const parts = raw
    .split("|")
    .map((part) => part.replace(/\s+/g, " ").trim())
    .filter(Boolean);
  const result = { title: sentenceCase(parts[0] || raw), passage: "", book: "", preacher: "" };
  parts.slice(1).forEach((part, index, rest) => {
    const passage = parsePassage(part);
    if (passage) Object.assign(result, passage);
    else if (/escrituras|textos|exposici/i.test(part)) result.passage = sentenceCase(part);
    else if (index < rest.length - 1) result.title += `: ${sentenceCase(part)}`;
    else if (!/\d/.test(part)) result.preacher = titleCase(part.replace(/\.$/, "")).replace(/Gonz[aá]le[zs]/, "González");
  });
  return result;
};

const parseFeed = (xml) =>
  (xml.match(/<entry>[\s\S]*?<\/entry>/g) || [])
    .map((entry) => ({
      videoId: getTag(entry, "yt:videoId"),
      ...parseTitle(getTag(entry, "title")),
      published: getTag(entry, "published"),
      description: getTag(entry, "media:description").replace(/\s+/g, " ").trim(),
    }))
    .filter((video) => video.videoId && video.title);

const readVideos = async (url) => {
  try {
    const { videos } = JSON.parse(await readFile(url, "utf8"));
    return Array.isArray(videos) ? videos : [];
  } catch {
    return [];
  }
};

const base = await readVideos(OUTPUT);
const cached = await readVideos(CACHE);
let feed = [];
try {
  const response = await fetch(FEED_URL, { headers: { "user-agent": "sendas-de-gracia-site/1.0" } });
  if (!response.ok) throw new Error(`YouTube respondió ${response.status}`);
  feed = parseFeed(await response.text());
} catch (error) {
  console.warn(`No se pudo leer el feed (${error.message}); se conserva el archivo existente.`);
}

const known = new Set(base.map((video) => video.videoId));
const added = [];
for (const video of [...feed, ...cached]) {
  if (known.has(video.videoId)) continue;
  known.add(video.videoId);
  added.push(video);
}

// La base ya viene en orden y sus mensajes sin fecha exacta son los más antiguos:
// cada mensaje nuevo entra antes del primero que sea más viejo o no tenga fecha.
const videos = [...base];
for (const video of added) {
  const index = videos.findIndex(({ published }) => !published || new Date(published) < new Date(video.published));
  videos.splice(index < 0 ? videos.length : index, 0, video);
}
const output = `${JSON.stringify({ channelId: CHANNEL_ID, generatedAt: new Date().toISOString(), videos }, null, 2)}\n`;
await mkdir(new URL("./", CACHE), { recursive: true });
await writeFile(CACHE, output);
await writeFile(OUTPUT, output);
console.log(`${videos.length} predicaciones, ${added.length} nuevas.`);
