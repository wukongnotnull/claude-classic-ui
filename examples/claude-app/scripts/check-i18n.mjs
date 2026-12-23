#!/usr/bin/env node
import {
  extractCatalogKeys,
  scanRawCopy,
  validateCatalogs,
} from "./i18n-lib.mjs";

const strictRawCopy = process.argv.includes("--strict-raw-copy");
const keys = extractCatalogKeys();
const validation = validateCatalogs(keys);
const errors = [...validation.errors];

if (strictRawCopy) {
  const findings = scanRawCopy();
  for (const finding of findings) {
    errors.push(`${finding.file}:${finding.line}: ${finding.kind} bypasses t(): ${JSON.stringify(finding.text)}`);
  }
}

if (errors.length) {
  console.error(`[i18n] ${errors.length} problem${errors.length === 1 ? "" : "s"}`);
  for (const error of errors) console.error(`  - ${error}`);
  process.exit(1);
}

console.log(`[i18n] catalogs complete (${keys.length} keys across 13 locales)`);
if (!strictRawCopy) console.log("[i18n] raw-copy scan not enforced; pass --strict-raw-copy for the final gate");
