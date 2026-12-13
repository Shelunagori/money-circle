/** Validated (dataviz validate_palette.js, light, on #faf6ea): CVD ΔE 7.2 → requires secondary encoding,
 *  so solo is always dashed and every line is direct-labelled. */
export const SERIES = {
  circle: { color: "#2e7d4a", label: "Circle", dash: undefined },
  solo: { color: "#b07d12", label: "Solo", dash: "6 4" },
} as const;
/** Ordinal outcome ramp (one hue, light → dark): full withdrawal → withdrew less → kept. */
export const OUTCOME = { withdrew_full: "#d8d0bc", withdrew_less: "#8fbf9a", kept: "#2e7d4a" } as const;
