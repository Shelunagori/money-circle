/** Rendered on the /review page (Phase 7). Keep honest and specific. */
export const KNOWN_LIMITATIONS = [
  {
    area: "Learn · grounded answers",
    title: "Citation checks can't catch paraphrase drift",
    detail:
      "Every sentence must cite a retrieved lesson step, and citations to anything not retrieved are dropped. But a cited sentence can still add wording the lesson doesn't contain (seen live: \"burying their heads\" in an ostrich-effect answer). Catching that would need an entailment/faithfulness check per sentence.",
  },
  {
    area: "Learn · retrieval gate",
    title: "Cloudflare cutoff has a thin margin",
    detail:
      "With bge-m3, the lowest in-scope question scored 0.540 and the highest out-of-scope 0.527, so the 0.53 cutoff sits in a 0.013 gap measured on 18 questions. The second guard is the model's own \"not in lessons\" reply, which is what declines borderline questions that pass the gate.",
  },
] as const;
