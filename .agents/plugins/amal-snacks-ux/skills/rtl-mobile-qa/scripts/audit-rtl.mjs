#!/usr/bin/env node
/**
 * Amal Snacks Static RTL, Mobile Safari & Design-Guard Auditor
 * Zero-dependency scanner for app/ and components/.
 *
 * Usage:
 *   node .agents/plugins/amal-snacks-ux/skills/rtl-mobile-qa/scripts/audit-rtl.mjs [paths...] [--strict]
 */

import fs from "node:fs";
import path from "node:path";

const args = process.argv.slice(2);
const strict = args.includes("--strict");
const rawTargets = args.filter((a) => a !== "--strict");
const targets = rawTargets.length > 0 ? rawTargets : ["app", "components"];

const EXTENSIONS = new Set([".tsx", ".ts", ".jsx", ".js", ".css"]);
const IGNORE_DIRS = new Set(["node_modules", ".next", ".git", "ui"]);

const PHYSICAL_RTL_RULES = [
  { pattern: /\b(?:[a-z0-9-]+:)*ml-(?!auto\b)[a-z0-9[\]./%-]+/g, suggest: "ms-*" },
  { pattern: /\b(?:[a-z0-9-]+:)*mr-(?!auto\b)[a-z0-9[\]./%-]+/g, suggest: "me-*" },
  { pattern: /\b(?:[a-z0-9-]+:)*pl-[a-z0-9[\]./%-]+/g, suggest: "ps-*" },
  { pattern: /\b(?:[a-z0-9-]+:)*pr-[a-z0-9[\]./%-]+/g, suggest: "pe-*" },
  { pattern: /\b(?:[a-z0-9-]+:)*left-[a-z0-9[\]./%-]+/g, suggest: "start-*" },
  { pattern: /\b(?:[a-z0-9-]+:)*right-[a-z0-9[\]./%-]+/g, suggest: "end-*" },
  { pattern: /\b(?:[a-z0-9-]+:)*text-left\b/g, suggest: "text-end (or keep only on dir=\"ltr\")" },
  { pattern: /\b(?:[a-z0-9-]+:)*text-right\b/g, suggest: "text-start" },
  { pattern: /\b(?:[a-z0-9-]+:)*border-l(?:-[a-z0-9[\]./%-]+)?\b/g, suggest: "border-s-*" },
  { pattern: /\b(?:[a-z0-9-]+:)*border-r(?:-[a-z0-9[\]./%-]+)?\b/g, suggest: "border-e-*" },
  { pattern: /\b(?:[a-z0-9-]+:)*rounded-l(?:-[a-z0-9[\]./%-]+)?\b/g, suggest: "rounded-s-*" },
  { pattern: /\b(?:[a-z0-9-]+:)*rounded-r(?:-[a-z0-9[\]./%-]+)?\b/g, suggest: "rounded-e-*" },
];

const SUB_16PX_INPUT_RE = /<(?:input|select|textarea)\b[^>]*className=[^>]*\b(?:text-xs|text-sm|text-\[1[0-5]px\])\b/gi;
const STALE_STYLESHEET_RE = /styles\/globals\.css/g;
const LEGACY_PINK_RE = /#(?:f0526a|fb7185)\b/gi;

function collectFiles(entryPath, out = []) {
  if (!fs.existsSync(entryPath)) return out;
  const stat = fs.statSync(entryPath);
  if (stat.isFile()) {
    if (EXTENSIONS.has(path.extname(entryPath)) && !entryPath.endsWith(".test.ts") && !entryPath.endsWith(".test.tsx")) {
      out.push(entryPath);
    }
    return out;
  }
  for (const entry of fs.readdirSync(entryPath, { withFileTypes: true })) {
    if (IGNORE_DIRS.has(entry.name)) continue;
    collectFiles(path.join(entryPath, entry.name), out);
  }
  return out;
}

function scanFile(filePath) {
  const content = fs.readFileSync(filePath, "utf8");
  const lines = content.split(/\r?\n/);
  const findings = [];

  lines.forEach((line, idx) => {
    const lineNo = idx + 1;

    if (STALE_STYLESHEET_RE.test(line)) {
      findings.push({
        severity: "P0",
        rule: "stale-stylesheet",
        file: filePath,
        line: lineNo,
        message: "References stale styles/globals.css (edit app/globals.css instead).",
      });
    }
    STALE_STYLESHEET_RE.lastIndex = 0;

    // Only inspect lines that look like class strings for Tailwind utilities
    if (line.includes("className") || line.includes("cn(") || line.includes("@apply")) {
      for (const { pattern, suggest } of PHYSICAL_RTL_RULES) {
        const matches = line.match(pattern);
        if (matches) {
          findings.push({
            severity: "P1",
            rule: "rtl-physical-class",
            file: filePath,
            line: lineNo,
            message: `Physical RTL class (${[...new Set(matches)].join(", ")}) -> prefer logical ${suggest}.`,
          });
        }
      }
    }

    if (LEGACY_PINK_RE.test(line) && !filePath.includes("admin")) {
      findings.push({
        severity: "P2",
        rule: "legacy-pink-token",
        file: filePath,
        line: lineNo,
        message: "Legacy bright pink literal found; redesigned storefront CTAs use locked Berry #C23862 (hover #9E294C).",
      });
    }
    LEGACY_PINK_RE.lastIndex = 0;
  });

  // Multi-line check for form inputs smaller than 16px (iOS Safari zoom)
  let match;
  while ((match = SUB_16PX_INPUT_RE.exec(content)) !== null) {
    const upToMatch = content.slice(0, match.index);
    const lineNo = upToMatch.split(/\r?\n/).length;
    findings.push({
      severity: "P1",
      rule: "ios-safari-input-zoom",
      file: filePath,
      line: lineNo,
      message: "Form input uses sub-16px text class (text-xs/text-sm); use text-base (16px) to prevent iOS Safari auto-zoom.",
    });
  }

  return findings;
}

const files = targets.flatMap((t) => collectFiles(t));
if (files.length === 0) {
  console.log("No matching source files found for:", targets.join(", "));
  process.exit(0);
}

const allFindings = files.flatMap(scanFile);
const counts = { P0: 0, P1: 0, P2: 0 };
for (const f of allFindings) counts[f.severity]++;

console.log(`Amal Snacks UX/RTL Audit — scanned ${files.length} file(s)`);
console.log(`Summary: P0=${counts.P0}  P1=${counts.P1}  P2=${counts.P2}`);

const byFile = new Map();
for (const f of allFindings) {
  if (!byFile.has(f.file)) byFile.set(f.file, []);
  byFile.get(f.file).push(f);
}

for (const [file, list] of byFile.entries()) {
  console.log(`\n${file.replace(/\\/g, "/")} (${list.length})`);
  for (const item of list.slice(0, 25)) {
    console.log(`  [${item.severity}] L${item.line} (${item.rule}): ${item.message}`);
  }
  if (list.length > 25) {
    console.log(`  ... and ${list.length - 25} more finding(s) in this file.`);
  }
}

if (strict && allFindings.length > 0) {
  process.exit(1);
}
