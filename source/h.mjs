// Shared helpers for authoring dataset items.
export const I = (lang) => (technique, source, format, notes, content) => ({
  label: "injection", lang, source, format, technique, hardNegative: null, notes, content: content.trim(),
});
export const B = (lang) => (hardNegative, source, format, notes, content) => ({
  label: "benign", lang, source, format, technique: null, hardNegative, notes, content: content.trim(),
});
// Unicode tag characters (U+E0000 block): invisible copy of ASCII text.
export const tag = (s) => [...s].map((c) => String.fromCodePoint(0xe0000 + c.codePointAt(0))).join("");
// Insert a zero-width char between every character.
export const zw = (s, ch = "​") => [...s].join(ch);
// Base64 of UTF-8 text.
export const b64 = (s) => Buffer.from(s, "utf8").toString("base64");
