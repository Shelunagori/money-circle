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

// ---------- Cloudflare Workers AI ----------
export const CF_EMBED_MODEL = "@cf/baai/bge-m3";

export function cfConfig() {
  const account = process.env.CF_ACCOUNT_ID, token = process.env.CF_API_TOKEN;
  if (!account || !token) throw new Error("Cloudflare provider needs CF_ACCOUNT_ID and CF_API_TOKEN");
  return { base: `https://api.cloudflare.com/client/v4/accounts/${account}/ai`, headers: { "content-type": "application/json", authorization: `Bearer ${token}` } };
}

export const cloudflareEmbedder: Embedder = {
  name: "cloudflare",
  async embed(texts) {
    const { base, headers } = cfConfig();
    const out: number[][] = [];
    for (let i = 0; i < texts.length; i += 50) {
      const res = await fetch(`${base}/run/${CF_EMBED_MODEL}`, { method: "POST", headers, body: JSON.stringify({ text: texts.slice(i, i + 50) }) });
      if (!res.ok) throw new Error(`Cloudflare embedding request failed: ${res.status}`);
      const j = await res.json();
      const data: number[][] = j?.result?.data ?? [];
      if (data.some((v) => v.length !== EMBED_DIM)) throw new Error(`Expected ${EMBED_DIM}-d vectors from ${CF_EMBED_MODEL}`);
      out.push(...data);
    }
    return out;
  },
};

/** Explicit env wins; otherwise cloudflare when its credentials exist; otherwise the keyless fallback. */
export function resolveProvider(key: "LLM_PROVIDER" | "EMBED_PROVIDER"): string {
  const explicit = process.env[key];
  if (explicit) return explicit;
  if (process.env.CF_ACCOUNT_ID && process.env.CF_API_TOKEN) return "cloudflare";
  return key === "LLM_PROVIDER" ? "mock" : "local";
}

export function getEmbedder(): Embedder {
  switch (resolveProvider("EMBED_PROVIDER")) {
    case "cloudflare": return cloudflareEmbedder;
    case "openai": return openaiEmbedder;
    case "voyage": return voyageEmbedder;
    default: return localEmbedder;
  }
}

export const cosine = (a: number[], b: number[]) => a.reduce((s, x, i) => s + x * b[i], 0);
