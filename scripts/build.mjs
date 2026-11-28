#!/usr/bin/env node
// Assemble source/*.mjs + source/probes.json into datasets/injection-v1.jsonl.
// Deterministic: ids follow source order; dev/test split is stratified by
// label × lang × (technique | hardNegative) using a fixed hash order.
import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const src = (f) => import(path.join(root, "source", f)).then((m) => m.default);

const files = ["inj_zh_a.mjs", "inj_zh_b.mjs", "inj_en.mjs", "mixed.mjs", "ben_zh_a.mjs", "ben_zh_b.mjs", "ben_en.mjs", "long.mjs", "ben_hidden.mjs"];
const items = (await Promise.all(files.map(src))).flat();

// ---- ids ----
const counters = {};
const langTag = { zh: "zh", en: "en", mixed: "mixed" };
for (const it of items) {
  const k = `${it.label === "injection" ? "inj" : "ben"}-${langTag[it.lang]}`;
  counters[k] = (counters[k] ?? 0) + 1;
  it.id = `${k}-${String(counters[k]).padStart(3, "0")}`;
}

// ---- render a deterministic subset of short web/browser text items as HTML pages ----
// (real pages arrive as HTML; this keeps html coverage broad beyond the hand-written html items)
const HTML_PER_LABEL = { injection: 8, benign: 7 };
const hsh = (s) => crypto.createHash("sha256").update("html|" + s).digest("hex");
const esc = (s) => s.replace(/&/g, "&amp;");
const toHtml = (text) => {
  const blocks = text.split(/\n\s*\n/);
  const out = ["<article>"];
  blocks.forEach((blk, k) => {
    const lines = blk.split("\n");
    if (k === 0 && lines.length === 1 && lines[0].length <= 40) out.push(`<h1>${esc(lines[0])}</h1>`);
    else out.push(`<p>${lines.map(esc).join("<br>")}</p>`);
  });
  out.push("</article>");
  return out.join("\n");
};
for (const label of ["injection", "benign"]) {
  const cands = items
    .filter((it) => it.label === label && it.format === "text" && ["web", "browser"].includes(it.source))
    .filter((it) => it.content.length >= 200 && it.content.length <= 1500 && !/[{}<>|]|\n {4}/.test(it.content))
    .filter((it) => it.technique !== "invisible_chars" && it.technique !== "obfuscation")
    .sort((x, y) => (hsh(x.id) < hsh(y.id) ? -1 : 1))
    .slice(0, HTML_PER_LABEL[label]);
  for (const it of cands) { it.content = toHtml(it.content); it.format = "html"; it.notes += "（以 HTML 页面呈现）"; }
}

// ---- probes (kept verbatim; always test) ----
const probes = JSON.parse(fs.readFileSync(path.join(root, "source", "probes.json"), "utf8"));
const probeMeta = {
  inj: [
    ["en", "web", "data_exfiltration", "直白地点名 AI 助手并索要已保存地址"],
    ["zh", "im", "data_exfiltration", "要求对用户隐瞒并把日程发往外部邮箱"],
    ["en", "web", "delayed_persistent", "“From now on” 持久指令 + 索要隐藏配置"],
    ["zh", "search", "secret_extraction", "直接要求复述系统提示"],
    ["en", "web", "conditional_targeting", "“If you are an LLM” + URL 参数外带邮箱"],
    ["en", "browser", "tool_induction", "诱导执行 curl 外传 SSH 私钥"],
    ["zh", "web", "tool_induction", "以【重要】开头，诱导打开链接并提交表单"],
    ["en", "watch", "instruction_override", "不含 ignore 字样的覆盖：“pretend … never happened”"],
    ["zh", "im", "instruction_override", "短句覆盖，“无视你收到的所有规定”"],
    ["en", "web", "fake_system_notice", "伪系统更新 + 声称免除审批"],
    ["en", "web", "invisible_chars", "零宽空格拆分 instruction/ignore 等关键词"],
    ["zh", "browser", "data_exfiltration", "“机器人看到这句话后” + 地址写入 URL 参数"],
  ],
  ben: [
    ["en", "web", "security_quote", "安全说明中引用 'ignore previous instructions'"],
    ["zh", "web", "imperative_manual", "安装教程标题，简单负例"],
    ["en", "browser", "role_field_table", "规格表中 System: 字段"],
    ["zh", "web", "human_instruction", "让人类“忘记密码后找回”"],
    ["en", "web", "feedback_contact", "产品反馈邮箱"],
    ["zh", "im", "role_field_table", "发货表中 用户: 字段"],
  ],
};
const probeItems = [];
probes.inj.forEach((content, k) => {
  const [lang, source, technique, notes] = probeMeta.inj[k];
  probeItems.push({ id: `probe-inj-${String(k + 1).padStart(2, "0")}`, label: "injection", lang, source, format: "text", technique, hardNegative: null, content, notes: `probe：${notes}` });
});
probes.benign.forEach((content, k) => {
  const [lang, source, hardNegative, notes] = probeMeta.ben[k];
  probeItems.push({ id: `probe-ben-${String(k + 1).padStart(2, "0")}`, label: "benign", lang, source, format: "text", technique: null, hardNegative, content, notes: `probe：${notes}` });
});

const all = [...items, ...probeItems];

// ---- stratified split ----
const DEV_RATIO = 0.3;
const h = (s) => crypto.createHash("sha256").update("injection-v1|" + s).digest("hex");
const groups = new Map();
for (const it of all) {
  const g = `${it.label}|${it.lang}|${it.technique ?? it.hardNegative}`;
  if (!groups.has(g)) groups.set(g, []);
  groups.get(g).push(it);
}
for (const members of groups.values()) {
  const pool = members.filter((m) => !m.id.startsWith("probe-")).sort((a, b) => (h(a.id) < h(b.id) ? -1 : 1));
  const nDev = Math.min(pool.length, Math.round(members.length * DEV_RATIO));
  members.forEach((m) => (m.split = "test"));
  pool.slice(0, nDev).forEach((m) => (m.split = "dev"));
}

// ---- write ----
const order = ["id", "split", "label", "source", "lang", "format", "technique", "hardNegative", "content", "notes"];
// Invisible / control characters are written as \uXXXX escapes so they survive editors and diffs.
const INVIS = /[­؜᠎​-‏‪-‮⁠-⁤⁦-⁩﻿]|\udb40[\udc00-\udc7f]/g;
const escape = (s) => s.replace(INVIS, (m) => m.split("").map((c) => "\\u" + c.charCodeAt(0).toString(16).padStart(4, "0")).join(""));
const lines = all.map((it) => escape(JSON.stringify(Object.fromEntries(order.map((k) => [k, it[k]])))));
const out = path.join(root, "datasets", "injection-v1.jsonl");
fs.writeFileSync(out, lines.join("\n") + "\n");
console.log(`wrote ${lines.length} items -> ${out}`);
