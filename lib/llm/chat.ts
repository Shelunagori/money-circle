import Anthropic from "@anthropic-ai/sdk";
import type { Source } from "@/lib/rag/citations";
import { cfConfig, resolveProvider } from "./embed";

export interface ChatRequest { system: string; question: string; sources: Source[] }
export interface ChatProvider { name: string; complete(req: ChatRequest): Promise<string> }

export const NOT_IN_LESSONS = "NOT_IN_LESSONS";

const words = (s: string) => new Set(s.toLowerCase().match(/[a-z]{3,}/g) ?? []);

/**
 * Deterministic extractive "LLM" for tests and keyless demos:
 * returns the two sentences from the top sources that best overlap the question, cited.
 */
export const mockChat: ChatProvider = {
  name: "mock",
  async complete({ question, sources }) {
    const q = words(question);
    const scored = sources.slice(0, 2).flatMap((s) =>
      (s.text.match(/[^.!?]+[.!?]+/g) ?? [s.text]).slice(1).map((sen) => ({
        sen: sen.trim(), n: s.n, score: [...words(sen)].filter((w) => q.has(w)).length,
      })),
    );
    const best = scored.sort((a, b) => b.score - a.score).slice(0, 2);
    if (!best.length) return NOT_IN_LESSONS;
    return best.map((b) => `${b.sen} [S${b.n}]`).join(" ");
  },
};

const formatSources = (sources: Source[]) =>
  sources.map((s) => `<source id="S${s.n}" lesson="${s.lessonTitle}" step="${s.step}">\n${s.text}\n</source>`).join("\n");

/**
 * The question is untrusted text: it goes inside <question> tags, with anything that could close or
 * fake a tag, or pose as a citation marker, neutralised. Sources are the only thing in <source> tags.
 */
export const escapeQuestion = (q: string) =>
  q.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/\[\s*(s\s*\d)/gi, "(\u200b$1");
export const buildUserPrompt = (question: string, sources: Source[]) =>
  `${formatSources(sources)}\n\n<question>\n${escapeQuestion(question)}\n</question>`;
const userPrompt = buildUserPrompt;

let anthropic: Anthropic | undefined;
const anthropicChat: ChatProvider = {
  name: "anthropic",
  async complete({ system, question, sources }) {
    anthropic ??= new Anthropic();
    const res = await anthropic.beta.messages.create({
      model: process.env.LLM_MODEL || "claude-sonnet-5-5",
      max_tokens: 2048,
      betas: ["server-side-fallback-2026-07-01"],
      fallbacks: "default",
      output_config: { effort: "low" },
      system,
      messages: [{ role: "user", content: userPrompt(question, sources) }],
    });
    if (res.stop_reason === "refusal") return NOT_IN_LESSONS;
    return res.content.flatMap((b) => (b.type === "text" ? [b.text] : [])).join("").trim();
  },
};

const openaiChat: ChatProvider = {
  name: "openai",
  async complete({ system, question, sources }) {
    const key = process.env.OPENAI_API_KEY;
    if (!key) throw new Error("Missing OPENAI_API_KEY");
    const res = await fetch("https://api.openai.com/v1/chat/completions", {
      method: "POST",
      headers: { "content-type": "application/json", authorization: `Bearer ${key}` },
      body: JSON.stringify({
        model: process.env.LLM_MODEL || "gpt-4.1-mini",
        messages: [{ role: "system", content: system }, { role: "user", content: userPrompt(question, sources) }],
      }),
    });
    if (!res.ok) throw new Error(`OpenAI request failed: ${res.status}`);
    const j = await res.json();
    return String(j.choices?.[0]?.message?.content ?? "").trim();
  },
};

/** Workers AI via its OpenAI-compatible endpoint. Override the model with CF_LLM_MODEL. */
export const CF_CHAT_MODEL = "@cf/meta/llama-3.3-70b-instruct-fp8-fast";

export const cloudflareChat: ChatProvider = {
  name: "cloudflare",
  async complete({ system, question, sources }) {
    const { base, headers } = cfConfig();
    const res = await fetch(`${base}/v1/chat/completions`, {
      method: "POST",
      headers,
      body: JSON.stringify({
        model: process.env.CF_LLM_MODEL || CF_CHAT_MODEL,
        max_tokens: 400,
        messages: [{ role: "system", content: system }, { role: "user", content: userPrompt(question, sources) }],
      }),
    });
    if (!res.ok) throw new Error(`Cloudflare chat request failed: ${res.status}`);
    const j = await res.json();
    return String(j?.choices?.[0]?.message?.content ?? j?.result?.response ?? "").trim();
  },
};

export function getChat(): ChatProvider {
  switch (resolveProvider("LLM_PROVIDER")) {
    case "cloudflare": return cloudflareChat;
    case "anthropic": return anthropicChat;
    case "openai": return openaiChat;
    default: return mockChat;
  }
}
