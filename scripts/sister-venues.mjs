#!/usr/bin/env node
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';

const SISTERS = [
  { key: 'honolulu', label: 'Oʻahu' },
  { key: 'maui', label: 'Maui' },
  { key: 'kona', label: 'Hawaiʻi Island — Kona & Kohala' },
  { key: 'hilo', label: 'Hawaiʻi Island — Hilo, Volcano & Hāmākua' },
];
const require = createRequire(import.meta.url);
const cityOf = (key) => { globalThis.window = globalThis; delete globalThis.LQACity; require(`../../../${key}-events/repo/site/city.js`); const c = globalThis.LQACity; delete require.cache[require.resolve(`../../../${key}-events/repo/site/city.js`)]; return c; };
const readStyles = (key) => readFileSync(new URL(`../../../${key}-events/repo/site/styles.css`, import.meta.url), 'utf8');

const q = (s) => (s.includes("'") ? JSON.stringify(s) : `'${s}'`);
const venues = {}, hoods = [], on = [], off = [], hues = { light: {}, dark: {} }, usedVars = new Set();
for (const { key, label } of SISTERS) {
  const C = cityOf(key), css = readStyles(key);
  const light = Object.fromEntries([...css.matchAll(/(--v-[\w-]+):\s*(#[0-9a-f]{6})/gi)].map((m) => [m[1], m[2].toLowerCase()]));
  const fold = { label, venues: [] };
  for (const [name, v] of Object.entries(C.venues)) {
    if (venues[name]) { console.error(`// ${name}: already listed by an earlier sister — skipped for ${key}`); continue; }
    let cssVar = v.cssVar; if (usedVars.has(cssVar)) cssVar = cssVar.replace('--v-', `--v-${key}-`); usedVars.add(cssVar);
    venues[name] = { ...v, cssVar, island: key };
    hues.light[cssVar] = light[v.cssVar]; hues.dark[cssVar] = v.color;
    fold.venues.push(name);
    (C.defaultOff.includes(name) ? off : on).push(name);
  }
  hoods.push(fold);
}

const field = (k, v) => `      ${k}: ${typeof v === 'string' ? q(v) : JSON.stringify(v)},`;
let out = '  var VENUES = {\n';
for (const { label } of hoods.map((h) => ({ label: h.label }))) {
  out += `    // --- ${label} ---\n`;
  for (const name of hoods.find((h) => h.label === label).venues) {
    const v = venues[name];
    out += `    ${q(name)}: {\n`;
    if (v.festival) out += field('festival', true);
    out += field('island', v.island) + '\n';
    out += field('geo', v.geo) + '\n' + field('capacity', v.capacity) + '\n' + field('type', v.type) + '\n' + field('cssVar', v.cssVar) + '\n' + field('color', v.color) + '\n';
    if (v.url) out += field('url', v.url) + '\n';
    if (v.icon) out += field('icon', v.icon) + '\n';
    out += '    },\n';
  }
}
out += '  };\n\n';
out += '  var HOODS = [\n' + hoods.map((h) => `    { label: ${q(h.label)}, venues: [${h.venues.map(q).join(', ')}] },`).join('\n') + '\n  ];\n\n';
out += `  var DEFAULT_ON = [${on.map(q).join(', ')}];\n  var DEFAULT_OFF = [${off.map(q).join(', ')}];\n\n`;
out += `  // registry venue slots (${Object.keys(venues).length})\n    ${Object.keys(venues).map((n) => `['venue', ${q(n)}]`).join(', ')},\n\n`;
out += `/* styles.css light */\n  ${Object.entries(hues.light).map(([k, v]) => `${k}: ${v};`).join(' ')}\n/* styles.css dark */\n    ${Object.entries(hues.dark).map(([k, v]) => `${k}: ${v};`).join(' ')}\n`;
process.stdout.write(out);
