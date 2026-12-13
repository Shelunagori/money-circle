import { describe, it, expect, vi, afterEach } from "vitest";
import { resolveProvider, getEmbedder, cloudflareEmbedder, CF_EMBED_MODEL } from "@/lib/llm/embed";
import { getChat, cloudflareChat, CF_CHAT_MODEL } from "@/lib/llm/chat";
import { minScoreFor } from "@/lib/rag/answer";

const CF = { CF_ACCOUNT_ID: "acct", CF_API_TOKEN: "tok" };
afterEach(() => { vi.unstubAllEnvs(); vi.unstubAllGlobals(); });
const env = (vars: Record<string, string | undefined>) => {
  for (const k of ["LLM_PROVIDER", "EMBED_PROVIDER", "CF_ACCOUNT_ID", "CF_API_TOKEN", "RAG_MIN_SCORE"]) vi.stubEnv(k, vars[k] ?? "");
};

describe("provider resolution", () => {
  it("defaults to cloudflare when CF credentials exist", () => {
    env(CF);
    expect(resolveProvider("EMBED_PROVIDER")).toBe("cloudflare");
    expect(getEmbedder().name).toBe("cloudflare");
    expect(getChat().name).toBe("cloudflare");
  });
  it("falls back to local/mock without credentials", () => {
    env({});
    expect(getEmbedder().name).toBe("local");
    expect(getChat().name).toBe("mock");
  });
  it("explicit env wins over credentials (tests force mock)", () => {
    env({ ...CF, LLM_PROVIDER: "mock", EMBED_PROVIDER: "local" });
    expect(getEmbedder().name).toBe("local");
    expect(getChat().name).toBe("mock");
  });
});

describe("cloudflare embedder", () => {
  it("calls bge-m3 with a text array and returns 1024-d vectors", async () => {
    env(CF);
    const vec = Array.from({ length: 1024 }, (_, i) => (i === 0 ? 1 : 0));
    const fetchMock = vi.fn(async () => new Response(JSON.stringify({ success: true, result: { shape: [2, 1024], data: [vec, vec] } })));
    vi.stubGlobal("fetch", fetchMock);
    const out = await cloudflareEmbedder.embed(["a", "b"]);
    expect(out).toHaveLength(2);
    const [url, init] = fetchMock.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toBe(`https://api.cloudflare.com/client/v4/accounts/acct/ai/run/${CF_EMBED_MODEL}`);
    expect((init.headers as Record<string, string>).authorization).toBe("Bearer tok");
    expect(JSON.parse(String(init.body))).toEqual({ text: ["a", "b"] });
  });
  it("rejects vectors of the wrong size", async () => {
    env(CF);
    vi.stubGlobal("fetch", vi.fn(async () => new Response(JSON.stringify({ success: true, result: { data: [[0.1, 0.2]] } }))));
    await expect(cloudflareEmbedder.embed(["a"])).rejects.toThrow(/1024/);
  });
  it("throws a clear error without credentials", async () => {
    env({});
    await expect(cloudflareEmbedder.embed(["a"])).rejects.toThrow(/CF_ACCOUNT_ID/);
  });
});

describe("cloudflare chat", () => {
  it("uses the OpenAI-compatible endpoint and returns the message text", async () => {
    env(CF);
    const fetchMock = vi.fn(async () => new Response(JSON.stringify({ choices: [{ message: { content: " Answer [S1]. " } }] })));
    vi.stubGlobal("fetch", fetchMock);
    const out = await cloudflareChat.complete({ system: "sys", question: "q?", sources: [{ n: 1, slug: "x", step: 1, lessonTitle: "L", stepTitle: "S", text: "t" }] });
    expect(out).toBe("Answer [S1].");
    const [url, init] = fetchMock.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toBe("https://api.cloudflare.com/client/v4/accounts/acct/ai/v1/chat/completions");
    const body = JSON.parse(String(init.body));
    expect(body.model).toBe(CF_CHAT_MODEL);
    expect(body.messages[0]).toEqual({ role: "system", content: "sys" });
    expect(body.messages[1].content).toContain('<source id="S1"');
  });
  it("surfaces HTTP errors", async () => {
    env(CF);
    vi.stubGlobal("fetch", vi.fn(async () => new Response("busy", { status: 429 })));
    await expect(cloudflareChat.complete({ system: "", question: "", sources: [] })).rejects.toThrow(/429/);
  });
});

describe("cutoff per embedder", () => {
  it("uses 0.23 for local and allows an env override", () => {
    env({});
    expect(minScoreFor("local")).toBe(0.23);
    vi.stubEnv("RAG_MIN_SCORE", "0.4");
    expect(minScoreFor("local")).toBe(0.4);
  });
  it("has a separate cloudflare cutoff", () => {
    env({});
    expect(minScoreFor("cloudflare")).toBe(0.53);
  });
});
