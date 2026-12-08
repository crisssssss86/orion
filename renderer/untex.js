const wrap = (s) => (/^[\w.]+$/.test(s.trim()) ? s.trim() : `(${s.trim()})`);

// Se il modello scrive formule in LaTeX, le trasforma in testo leggibile (fuori dai blocchi di codice)
const TEX = [
  [/\\left|\\right/g, ""],
  [/\\boxed\{([^{}]*)\}/g, "**$1**"],
  [/\\(?:d|t)?frac\{([^{}]*)\}\{([^{}]*)\}/g, (_m, a, b) => `${wrap(a)}/${wrap(b)}`],
  [/\\sqrt\{([^{}]*)\}/g, (_m, a) => "√" + wrap(a)],
  [/\\(?:text|mathrm|mathbf)\{([^{}]*)\}/g, "$1"],
  [/\\times/g, "×"], [/\\cdot/g, "·"], [/\\div/g, "÷"], [/\\pm/g, "±"],
  [/\\leq?\b/g, "≤"], [/\\geq?\b/g, "≥"], [/\\neq\b/g, "≠"], [/\\approx/g, "≈"],
  [/\\infty/g, "∞"], [/\\pi\b/g, "π"], [/\\(?:rightarrow|to)\b/g, "→"],
  [/\^\{([^{}]*)\}/g, "^$1"], [/\^2\b/g, "²"], [/\^3\b/g, "³"],
  [/\\(?:quad|qquad|,|;|!)/g, " "],
];

function convert(s) {
  for (const [re, rep] of TEX) s = s.replace(re, rep);
  return s.replace(/[{}]/g, "").replace(/\s{2,}/g, " ").trim();
}

export function untex(text) {
  return text.split(/(```[\s\S]*?(?:```|$)|`[^`\n]*`)/).map((part, i) => {
    if (i % 2 || !/\\[a-z([]|\$/i.test(part)) return part;
    return part.replace(/\$\$([\s\S]+?)\$\$|\\\[([\s\S]+?)\\\]|\\\(([\s\S]+?)\\\)|\$([^$\n]+?)\$/g, (m, a, b, c, d) => {
      // un solo $ è una formula solo se contiene comandi o simboli matematici (così "costa 5$ o 10$" resta com'è)
      if (d !== undefined && !/[\\=^_]/.test(d)) return m;
      return convert(a ?? b ?? c ?? d);
    });
  }).join("");
}
