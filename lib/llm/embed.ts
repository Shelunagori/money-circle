import { EMBED_DIM } from "@/lib/db/schema";

export interface Embedder { name: string; embed(texts: string[]): Promise<number[][]> }

const STOP = new Set("a an the and or but of to in on for is are was were be been it its this that with as at by from your you we our can do does how what why when which who than then there their they them so if not no".split(" "));

const stem = (w: string) => w.replace(/(ings|ing|ies|es|ed|s)$/, (m) => (m === "ies" ? "y" : "")).slice(0, 10);

function fnv1a(s: string) {
  let h = 0x811c9dc5;
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 0x01000193); }
  return h >>> 0;
}

const normalize = (v: number[]) => {
  const n = Math.hypot(...v);
  return n > 0 ? v.map((x) => x / n) : v;
};

/** Zero-dependency hashed bag-of-words (unigrams + bigrams). Good enough for a 25-step corpus; no API key needed. */
export const localEmbedder: Embedder = {
  name: "local",
  async embed(texts) {
    return texts.map((t) => {
      const v = new Array<number>(EMBED_DIM).fill(0);
      const toks = (t.toLowerCase().match(/[a-z0-9]+/g) ?? []).filter((w) => !STOP.has(w)).map(stem);
      const add = (f: string, w: number) => { const h = fnv1a(f); v[h % EMBED_DIM] += (h & 0x80000000 ? -1 : 1) * w; };
      toks.forEach((w, i) => { add(w, 1); if (i > 0) add(`${toks[i - 1]}_${w}`, 0.7); });
      return normalize(v);
    });
  },
};

async function postJson(url: string, key: string | undefined, body: unknown) {
  if (!key) throw new Error(`Missing API key for ${url}`);
  const res = await fetch(url, { method: "POST", headers: { "content-type": "application/json", authorization: `Bearer ${key}` }, body: JSON.stringify(body) });
  if (!res.ok) throw new Error(`Embedding request failed: ${res.status}`);
  return res.json();
}

const openaiEmbedder: Embedder = {
  name: "openai",
  async embed(texts) {
    const j = await postJson("https://api.openai.com/v1/embeddings", process.env.OPENAI_API_KEY, { model: "text-embedding-3-small", input: texts, dimensions: EMBED_DIM });
    return j.data.map((d: { embedding: number[] }) => d.embedding);
  },
};

const voyageEmbedder: Embedder = {
  name: "voyage",
  async embed(texts) {
    const j = await postJson("https://api.voyageai.com/v1/embeddings", process.env.VOYAGE_API_KEY, { model: "voyage-3.5", input: texts, output_dimension: EMBED_DIM });
    return j.data.map((d: { embedding: number[] }) => d.embedding);
  },
};

export function getEmbedder(): Embedder {
  switch (process.env.EMBED_PROVIDER) {
    case "openai": return openaiEmbedder;
    case "voyage": return voyageEmbedder;
    default: return localEmbedder;
  }
}

export const cosine = (a: number[], b: number[]) => a.reduce((s, x, i) => s + x * b[i], 0);
