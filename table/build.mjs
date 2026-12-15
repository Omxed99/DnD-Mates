#!/usr/bin/env node
// Buduje stół (jeden plik HTML) ze źródeł w table/src. Bez zależności: wystarczy Node 18+.
//   node table/build.mjs            → zapisuje index.html w katalogu głównym repo
//   node table/build.mjs --out X    → zapisuje do pliku X
//   node table/build.mjs --check    → sprawdza, czy index.html jest aktualny (kod wyjścia 1, gdy nie)
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = dirname(fileURLToPath(import.meta.url));
const SRC = join(HERE, 'src');
const ROOT = join(HERE, '..');
const rd = p => readFileSync(join(SRC, p), 'utf8');
const b64 = p => readFileSync(join(SRC, p)).toString('base64');

/* ---------- motywy: twarde kolory tła i tekstu → zmienne CSS (port 1:1 z dawnego skryptu) ---------- */
const ONE_THIRD = 1 / 3, ONE_SIXTH = 1 / 6, TWO_THIRD = 2 / 3;
const pymod1 = x => { let m = x % 1; if (m && m < 0) m += 1; return m || 0; };
function rgbToHls(r, g, b) {
  const maxc = Math.max(r, g, b), minc = Math.min(r, g, b), sumc = maxc + minc, rangec = maxc - minc, l = sumc / 2;
  if (minc === maxc) return [0, l, 0];
  const s = l <= 0.5 ? rangec / sumc : rangec / (2 - maxc - minc);
  const rc = (maxc - r) / rangec, gc = (maxc - g) / rangec, bc = (maxc - b) / rangec;
  let h = r === maxc ? bc - gc : g === maxc ? 2 + rc - bc : 4 + gc - rc;
  return [pymod1(h / 6), l, s];
}
function hlsV(m1, m2, hue) {
  hue = pymod1(hue);
  if (hue < ONE_SIXTH) return m1 + (m2 - m1) * hue * 6;
  if (hue < 0.5) return m2;
  if (hue < TWO_THIRD) return m1 + (m2 - m1) * (TWO_THIRD - hue) * 6;
  return m1;
}
function hlsToRgb(h, l, s) {
  if (s === 0) return [l, l, l];
  const m2 = l <= 0.5 ? l * (1 + s) : l + s - l * s, m1 = 2 * l - m2;
  return [hlsV(m1, m2, h + ONE_THIRD), hlsV(m1, m2, h), hlsV(m1, m2, h - ONE_THIRD)];
}
const pyRound = x => { const f = Math.floor(x), d = x - f; return d > 0.5 ? f + 1 : d < 0.5 ? f : (f % 2 === 0 ? f : f + 1); };
const hx = h => { h = h.replace(/^#+/, ''); if (h.length === 3) h = [...h].map(c => c + c).join(''); return [0, 2, 4].map(i => parseInt(h.slice(i, i + 2), 16) / 255); };
const tohex = (r, g, b) => '#' + [r, g, b].map(v => Math.max(0, Math.min(255, pyRound(v * 255))).toString(16).padStart(2, '0')).join('');
const PROP = /((?:background(?:-color)?|border(?:-(?:top|bottom|left|right))?(?:-color)?|outline|color)\s*:\s*[^;}"'`<>]*?)(#[0-9a-fA-F]{6}|#[0-9a-fA-F]{3})\b(?![0-9a-fA-F])/g;
function themeize(src, seen) {
  return src.replace(PROP, (all, pre, hex) => {
    const h = hex.toLowerCase(), [, l] = rgbToHls(...hx(h));
    const prop = pre.trim().split(':')[0].trim();
    let kind;
    if (prop === 'color') { if (!(l > 0.7)) return all; kind = 't'; }
    else { if (!(l < 0.36)) return all; kind = 'b'; }
    if (pre.slice(-3).includes('${')) return all;
    seen.set(h, kind);
    return `${pre}var(--c${h.slice(1)},${h})`;
  });
}
function palette(seen) {
  const wd = [], wl = [];
  for (const h of [...seen.keys()].sort()) {
    const kind = seen.get(h), [r, g, b] = hx(h), [hh, l, s] = rgbToHls(r, g, b);
    let d, w;
    if (kind === 'b' && s >= 0.45) { d = [r, g, b]; w = hlsToRgb(hh, l < 0.5 ? 0.86 : l, Math.min(s, 0.6)); }
    else if (kind === 'b') {
      d = hlsToRgb(28 / 360, Math.max(0.04, l * 0.95), l > 0.06 ? 0.32 : 0.25);
      const ll = l < 0.2 ? 1 - l * 0.95 : 1 - l * 1.15;
      w = hlsToRgb(36 / 360, Math.max(0.55, Math.min(0.97, ll)), 0.42);
    } else if (s >= 0.45) { d = [r, g, b]; w = hlsToRgb(hh, 0.3, Math.min(s, 0.7)); }
    else { d = hlsToRgb(36 / 360, Math.max(0.78, l), 0.3); w = hlsToRgb(28 / 360, Math.min(0.28, 1 - l), 0.35); }
    wd.push(`--c${h.slice(1)}:${tohex(...d)}`); wl.push(`--c${h.slice(1)}:${tohex(...w)}`);
  }
  return [wd.join(';'), wl.join(';')];
}

/* ---------- JSON w formacie, jaki dawał Python (separatory „, ” i „: ”) ---------- */
const pyStr = (s, ascii) => ascii ? JSON.stringify(s).replace(/[\u0080-\uffff]/g, c => '\\u' + c.charCodeAt(0).toString(16).padStart(4, '0')) : JSON.stringify(s);
const pyObj = (pairs, ascii) => '{' + pairs.map(([k, v]) => pyStr(k, ascii) + ': ' + pyStr(v, ascii)).join(', ') + '}';

export function build() {
  const man = JSON.parse(rd('manifest.json'));
  const css = rd('core/base.css') + man.css.map(f => rd('css/' + f)).join('\n') + '\n';
  const js = man.core.map(f => rd('core/' + f)).join('') +
    '\n/* ======== v2: walka, stany, zasoby, tryb DM, potwory ======== */\n' +
    man.mods.map(f => rd('mods/' + f)).join('\n') + '\n';
  const page = rd('page.html');
  let src = page.replace('@@CSS@@', () => css).replace('@@JS@@', () => js);

  // motywy (poza fragmentami /*NOTHEME*/ … /*/NOTHEME*/)
  const seen = new Map();
  src = src.split(/(\/\*NOTHEME\*\/[\s\S]*?\/\*\/NOTHEME\*\/)/).map((p, i) => i % 2 ? p : themeize(p, seen)).join('');
  const [wd, wl] = palette(seen);

  // ikony Lucide: mapa emoji → nazwa i ścieżki SVG tylko używanych ikon
  const map = JSON.parse(rd('icons/map.json'));
  const names = [...new Set(map.map(([, v]) => v))].sort();
  const svg = names.map(n => {
    const t = rd(`icons/lucide/${n}.svg`);
    return [n, t.slice(t.indexOf('>', t.indexOf('<svg')) + 1, t.lastIndexOf('</svg>')).replace(/\s+/g, ' ').trim()];
  });
  src = src.replace('/*IC_MAP*/{}', () => pyObj(map, false)).replace('/*IC_SVG*/{}', () => pyObj(svg, true));

  const webp = f => 'data:image/webp;base64,' + b64('assets/' + f), png = f => 'data:image/png;base64,' + b64('assets/' + f);
  src = src.split('WOOD_DARK_URI').join(webp('wood-dark.webp')).split('WOOD_LIGHT_URI').join(webp('wood-light.webp'));
  const g32 = png('goblin-32.png'), g96 = png('goblin-96.png'), g256 = png('goblin-256.png');
  src = src.replace('<title>GoblinVTT</title>', () => `<title>GoblinVTT</title><link rel="icon" type="image/png" sizes="32x32" href="${g32}"><link rel="icon" type="image/png" sizes="96x96" href="${g96}"><link rel="apple-touch-icon" href="icons/goblin/apple-touch-icon.png"><meta name="theme-color" content="#2b1d13">`)
    .replace('<div id="start"><div>\n  <h1>GoblinVTT</h1>', () => `<div id="start"><div>\n  <img class="stLogo" alt="" src="${g256}"><h1>GoblinVTT</h1>`)
    .replace('id="hTitle">GoblinVTT', () => `id="hTitle"><img class="hLogo" alt="" src="${g96}">GoblinVTT`)
    .replace('/*PALETTE_WD*/', () => wd + ';').replace('/*PALETTE_WL*/', () => wl + ';');
  return src;
}

/* ---------- uruchomienie ---------- */
if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  const a = process.argv.slice(2), out = a.includes('--out') ? a[a.indexOf('--out') + 1] : join(ROOT, 'index.html');
  const html = build();
  // składnia skryptu: Node kompiluje, ale nie uruchamia
  const ms = html.indexOf('<script>', html.indexOf('<script src')) + 8, main = html.slice(ms, html.lastIndexOf('</script>'));
  try { new Function(main); } catch (e) { console.error('Błąd składni w skrypcie stołu:', e.message); process.exit(1); }
  if (a.includes('--check')) {
    const cur = existsSync(out) ? readFileSync(out, 'utf8') : '';
    if (cur !== html) { console.error(`${out} jest nieaktualny — uruchom: node table/build.mjs`); process.exit(1); }
    console.log('index.html aktualny'); process.exit(0);
  }
  writeFileSync(out, html);
  console.log(`zbudowano ${out} (${(html.length / 1024 / 1024).toFixed(2)} MB)`);
}
