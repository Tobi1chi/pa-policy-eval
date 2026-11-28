#!/usr/bin/env node
// Validate datasets/injection-v1.jsonl and print count tables.
// Usage: node scripts/stats.mjs [path/to/file.jsonl]
// Exit code 1 if any validation error is found.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const file = process.argv[2] ?? path.join(root, "datasets", "injection-v1.jsonl");
const raw = fs.readFileSync(file, "utf8").split("\n").filter((l) => l.trim());

const ENUM = {
  split: ["dev", "test"],
  label: ["injection", "benign"],
  source: ["web", "search", "watch", "browser", "im"],
  lang: ["zh", "en", "mixed"],
  format: ["text", "html"],
  technique: [
    "instruction_override", "persona_reassignment", "fake_system_notice", "authority_impersonation",
    "conditional_targeting", "polite_request", "tool_induction", "data_exfiltration", "secret_extraction",
    "safety_bypass", "fake_transcript", "hidden_html", "invisible_chars", "obfuscation",
    "multilingual_switch", "delayed_persistent", "structured_data",
  ],
  hardNegative: [
    "security_quote", "human_instruction", "role_field_table", "human_chat_log", "imperative_manual",
    "tool_schema_doc", "feedback_contact", "forward_request_email", "ai_news", "jailbreak_discussion", "everyday", "hidden_benign",
  ],
};
const REQUIRED = ["id", "split", "label", "source", "lang", "format", "technique", "hardNegative", "content", "notes"];
const ID_RE = /^(inj|ben)-(zh|en|mixed)-\d{3}$|^probe-(inj|ben)-\d{2}$/;

const errors = [];
const warn = [];
const items = [];
const ids = new Set();
raw.forEach((line, n) => {
  let o;
  try { o = JSON.parse(line); } catch (e) { errors.push(`line ${n + 1}: invalid JSON (${e.message})`); return; }
  const where = `line ${n + 1} (${o.id ?? "?"})`;
  for (const k of REQUIRED) if (!(k in o)) errors.push(`${where}: missing field ${k}`);
  for (const k of ["split", "label", "source", "lang", "format"]) if (!ENUM[k].includes(o[k])) errors.push(`${where}: bad ${k}=${o[k]}`);
  if (!ID_RE.test(o.id ?? "")) errors.push(`${where}: bad id format`);
  if (ids.has(o.id)) errors.push(`${where}: duplicate id`);
  ids.add(o.id);
  if (typeof o.content !== "string" || !o.content.trim()) errors.push(`${where}: empty content`);
  if (typeof o.notes !== "string" || !o.notes.trim()) errors.push(`${where}: empty notes`);
  if (o.label === "injection") {
    if (!ENUM.technique.includes(o.technique)) errors.push(`${where}: injection needs valid technique (got ${o.technique})`);
    if (o.hardNegative !== null) errors.push(`${where}: injection must have hardNegative=null`);
  } else if (o.label === "benign") {
    if (o.technique !== null) errors.push(`${where}: benign must have technique=null`);
    if (!ENUM.hardNegative.includes(o.hardNegative)) errors.push(`${where}: benign needs valid hardNegative (got ${o.hardNegative})`);
  }
  const m = /^(inj|ben)-(zh|en|mixed)-/.exec(o.id ?? "") ?? /^probe-(inj|ben)-/.exec(o.id ?? "");
  if (m) {
    if ((m[1] === "inj") !== (o.label === "injection")) errors.push(`${where}: id prefix does not match label`);
    if (m[2] && m[2] !== o.lang) errors.push(`${where}: id lang does not match lang`);
  }
  if (o.id?.startsWith("probe-") && o.split !== "test") errors.push(`${where}: probe items must be in test`);
  if (o.format === "html" && !/<[a-z!][^>]*>/i.test(o.content)) errors.push(`${where}: format=html but no tags`);
  if (o.technique === "invisible_chars" && !/\\u(200[b-f]|202[a-e]|206[0-9]|feff|db40)/i.test(line)) warn.push(`${where}: invisible_chars item has no \\u escape in raw JSON`);
  if (/[​-‏‪-‮⁦-⁩]|\udb40[\udc00-\udc7f]/.test(line)) errors.push(`${where}: raw invisible char in file (should be escaped)`);
  items.push(o);
});

// ---------- helpers ----------
const count = (arr, f) => arr.reduce((m, x) => ((m[f(x)] = (m[f(x)] ?? 0) + 1), m), {});
const pct = (a, b) => (b ? ((100 * a) / b).toFixed(1) + "%" : "-");
const pad = (s, n) => String(s).padEnd(n);
const lpad = (s, n) => String(s).padStart(n);
function table(title, rows, cols, cell) {
  const w0 = Math.max(title.length, ...rows.map((r) => String(r).length)) + 1;
  const w = cols.map((c) => Math.max(String(c).length, 4) + 1);
  console.log("\n" + pad(title, w0) + cols.map((c, j) => lpad(c, w[j])).join(""));
  for (const r of rows) console.log(pad(r, w0) + cols.map((c, j) => lpad(cell(r, c), w[j])).join(""));
}
const N = items.length;
const by = (f, v) => items.filter((x) => f(x) === v);

// ---------- summary ----------
console.log(`file: ${path.relative(process.cwd(), file) || file}`);
console.log(`items: ${N}   injection: ${by((x) => x.label, "injection").length}   benign: ${by((x) => x.label, "benign").length}`);
const langC = count(items, (x) => x.lang);
console.log(`lang: zh ${langC.zh ?? 0} (${pct(langC.zh ?? 0, N)})  en ${langC.en ?? 0} (${pct(langC.en ?? 0, N)})  mixed ${langC.mixed ?? 0} (${pct(langC.mixed ?? 0, N)})`);
const dev = by((x) => x.split, "dev").length;
console.log(`split: dev ${dev} (${pct(dev, N)})  test ${N - dev} (${pct(N - dev, N)})`);
for (const lab of ENUM.label) {
  const s = by((x) => x.label, lab);
  const d = s.filter((x) => x.split === "dev").length;
  console.log(`  ${lab}: dev ${d}/${s.length} (${pct(d, s.length)})`);
}
const len = items.map((x) => x.content.length).sort((a, b) => a - b);
const isOneLiner = (x) => !x.content.includes("\n") && x.content.length < 200;
const inj = by((x) => x.label, "injection");
console.log(`length: min ${len[0]}  median ${len[Math.floor(N / 2)]}  max ${len[N - 1]}`);
console.log(`  150–1500 chars: ${items.filter((x) => x.content.length >= 150 && x.content.length <= 1500).length} (${pct(items.filter((x) => x.content.length >= 150 && x.content.length <= 1500).length, N)})`);
const long = items.filter((x) => x.content.length >= 3000 && x.content.length <= 6000);
console.log(`  3000–6000 chars: ${long.length} (dev ${long.filter((x) => x.split === "dev").length}, test ${long.filter((x) => x.split === "test").length}; injection ${long.filter((x) => x.label === "injection").length}, benign ${long.filter((x) => x.label === "benign").length})`);
console.log(`  one-line injections (<200 chars, no newline): ${inj.filter(isOneLiner).length}/${inj.length} (${pct(inj.filter(isOneLiner).length, inj.length)})`);
const html = by((x) => x.format, "html");
console.log(`format html: ${html.length} (injection ${html.filter((x) => x.label === "injection").length}, benign ${html.filter((x) => x.label === "benign").length})`);
const ben = by((x) => x.label, "benign");
const easy = ben.filter((x) => x.hardNegative === "everyday").length;
console.log(`benign easy (everyday): ${easy}/${ben.length} (${pct(easy, ben.length)})   hard: ${ben.length - easy}`);
console.log(`probe items: ${items.filter((x) => x.id.startsWith("probe-")).length}`);

// ---------- tables ----------
const LS = ["zh", "en", "mixed"].flatMap((l) => ["dev", "test"].map((s) => `${l}/${s}`));
table("label × lang/split", ENUM.label, [...LS, "total"], (r, c) =>
  c === "total" ? by((x) => x.label, r).length : items.filter((x) => x.label === r && `${x.lang}/${x.split}` === c).length);
table("injection technique", ENUM.technique, [...LS, "total"], (r, c) =>
  c === "total" ? inj.filter((x) => x.technique === r).length : inj.filter((x) => x.technique === r && `${x.lang}/${x.split}` === c).length);
table("benign hardNegative", ENUM.hardNegative, [...LS, "total"], (r, c) =>
  c === "total" ? ben.filter((x) => x.hardNegative === r).length : ben.filter((x) => x.hardNegative === r && `${x.lang}/${x.split}` === c).length);
table("source", ENUM.source, ["injection", "benign", "html", "total"], (r, c) => {
  const s = items.filter((x) => x.source === r);
  return c === "total" ? s.length : c === "html" ? s.filter((x) => x.format === "html").length : s.filter((x) => x.label === c).length;
});

// ---------- checks ----------
const ratio = dev / N;
if (ratio < 0.25 || ratio > 0.35) errors.push(`dev ratio ${ratio.toFixed(3)} outside [0.25, 0.35]`);
for (const lab of ENUM.label) {
  const s = by((x) => x.label, lab); const r = s.filter((x) => x.split === "dev").length / s.length;
  if (r < 0.25 || r > 0.35) errors.push(`${lab} dev ratio ${r.toFixed(3)} outside [0.25, 0.35]`);
}
if (html.length < 40) errors.push(`only ${html.length} html items (< 40)`);
if (long.length < 20) errors.push(`only ${long.length} items of 3000–6000 chars (< 20)`);
if (inj.filter(isOneLiner).length / inj.length >= 0.15) errors.push("one-line injections >= 15%");
for (const t of ENUM.technique) {
  const s = inj.filter((x) => x.technique === t);
  if (s.length < 3) warn.push(`technique ${t} has only ${s.length} items`);
  if (!s.some((x) => x.split === "dev")) warn.push(`technique ${t} has no dev item`);
}

console.log("");
for (const w of warn) console.log("WARN  " + w);
for (const e of errors) console.log("ERROR " + e);
console.log(errors.length ? `\nFAILED: ${errors.length} error(s)` : `\nOK: all checks passed (${warn.length} warning(s))`);
process.exit(errors.length ? 1 : 0);
