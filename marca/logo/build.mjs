// Generador del logo de Selva Digital.
//
//   cd marca/logo && npm install && node build.mjs
//
// Dibuja el símbolo "</>" (dos chevrones y una hoja en lugar de la barra) y el wordmark
// "selva.digital" (JetBrains Mono Bold convertida a curvas con opentype.js) y escribe:
//   svg/    12 archivos: layout (horizontal, apilado, simbolo) x variante (oscuro, claro, blanco, negro)
//   png/    los mismos, transparentes, a 1024 y 2048 px de ancho
//   web/    favicon.svg, favicon.ico (16, 32, 48), apple-touch-icon.png, icon-192.png, icon-512.png
//   redes/  avatar-1080.png y og-1200x630.png
//
// Todo sale de los números de CONFIG: la forma no se retoca a mano en ningún archivo.
// Para rasterizar usa Playwright: lo busca en la skill playwright-skill (o en PLAYWRIGHT_DIR,
// o en node_modules si lo instalás acá).

import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import opentype from 'opentype.js';

const AQUI = path.dirname(fileURLToPath(import.meta.url));
const FUENTE = path.join(AQUI, 'fuentes', 'JetBrainsMono-Bold.ttf');

// ---------------------------------------------------------------- configuración
const COLORES = {
  petroleo: '#102D35',
  hielo: '#E8F7F5',
  lima: '#D9FA57',
  oliva: '#6E8F00', // contraste sobre blanco: ver contrasteOliva() al final
  blanco: '#FFFFFF',
  negro: '#000000',
};

// Unidades: 1000 = cuerpo de la fuente (em). El asta de la JetBrains Mono Bold mide 125.
const ASTA = 125;
const CONFIG = {
  trazo: ASTA, // grosor de los chevrones = asta de la tipografía
  altoChevron: 900, // alto total (con terminaciones redondas) de cada chevrón
  hojaLargo: 1200, // largo de la hoja sobre su eje
  hojaAncho: 270, // ancho máximo de la hoja
  inclinacion: 20, // grados respecto de la vertical, como una barra "/"
  aire: 100, // distancia mínima entre la hoja y cada chevrón (igual a ambos lados)
  nervaduraAncho: 26,
  nervaduraLargo: 0.7, // fracción del largo de la hoja
  centroOptico: 330, // altura (sobre la línea base) a la que se centra el símbolo junto al texto
  separacion: 0.5, // separación símbolo-wordmark = 0,5 x alto del símbolo (horizontal)
  escalaApilado: 1.7, // el símbolo del apilado se agranda para que tenga presencia sobre el texto
  separacionApilado: 0.36, // alto del aire símbolo-texto en el apilado (x alto del símbolo)
  favicon: { trazo: ASTA * 1.5, aire: 70, hojaAncho: 310, ocupa: 0.84, radio: 0.22 },
};

const VARIANTES = {
  oscuro: { chevron: COLORES.hielo, hoja: COLORES.lima, texto: COLORES.hielo, punto: COLORES.lima },
  claro: { chevron: COLORES.petroleo, hoja: COLORES.oliva, texto: COLORES.petroleo, punto: COLORES.oliva },
  blanco: { chevron: '#FFFFFF', hoja: '#FFFFFF', texto: '#FFFFFF', punto: '#FFFFFF' },
  negro: { chevron: '#000000', hoja: '#000000', texto: '#000000', punto: '#000000' },
};
const LAYOUTS = ['horizontal', 'apilado', 'simbolo'];

// ---------------------------------------------------------------- utilidades
const r = (n) => Math.round(n * 100) / 100;
const rad = (g) => (g * Math.PI) / 180;
const vec = (x, y) => ({ x, y });
const sum = (a, b) => vec(a.x + b.x, a.y + b.y);
const mul = (a, k) => vec(a.x * k, a.y * k);
const pt = (p) => `${r(p.x)} ${r(p.y)}`;

function bboxDePuntos(puntos) {
  const xs = puntos.map((p) => p.x), ys = puntos.map((p) => p.y);
  return { x1: Math.min(...xs), y1: Math.min(...ys), x2: Math.max(...xs), y2: Math.max(...ys) };
}
const unir = (a, b) => ({ x1: Math.min(a.x1, b.x1), y1: Math.min(a.y1, b.y1), x2: Math.max(a.x2, b.x2), y2: Math.max(a.y2, b.y2) });
const mover = (b, dx, dy) => ({ x1: b.x1 + dx, y1: b.y1 + dy, x2: b.x2 + dx, y2: b.y2 + dy });
const escalar = (b, k) => ({ x1: b.x1 * k, y1: b.y1 * k, x2: b.x2 * k, y2: b.y2 * k });

function distPuntoSegmento(p, a, b) {
  const abx = b.x - a.x, aby = b.y - a.y;
  const t = Math.max(0, Math.min(1, ((p.x - a.x) * abx + (p.y - a.y) * aby) / (abx * abx + aby * aby)));
  return Math.hypot(p.x - (a.x + t * abx), p.y - (a.y + t * aby));
}

// ---------------------------------------------------------------- chevrón
// Contorno exacto de una poligonal con trazo redondo (terminaciones y vértice redondeados).
// "<": vértice a la izquierda, patas hacia la derecha a 45°, o sea un ángulo de 90°.
// lado = -1 dibuja "<", lado = +1 su espejo ">". El vértice queda en (x, 0).
function chevron({ x, trazo, alto, lado }) {
  const h = trazo / 2;
  const D = (alto - trazo) / 2; // semialtura de la línea central; la corrida horizontal es igual (90°)
  const s = -lado; // s = 1 para "<" (patas hacia +x)
  const Q = vec(x, 0);
  const T = vec(x + s * D, -D);
  const B = vec(x + s * D, D);
  const k = Math.SQRT1_2;
  const n1o = vec(-s * k, -k), n2o = vec(-s * k, k), n1i = vec(s * k, k), n2i = vec(s * k, -k);
  const sw = s === 1 ? 0 : 1; // el espejo invierte el sentido de los arcos
  const I = vec(x + s * h * Math.SQRT2, 0); // esquina interior (inglete de los dos bordes internos)
  const d = [
    `M${pt(sum(T, mul(n1o, h)))}`,
    `L${pt(sum(Q, mul(n1o, h)))}`,
    `A${r(h)} ${r(h)} 0 0 ${sw} ${pt(sum(Q, mul(n2o, h)))}`,
    `L${pt(sum(B, mul(n2o, h)))}`,
    `A${r(h)} ${r(h)} 0 0 ${sw} ${pt(sum(B, mul(n2i, h)))}`,
    `L${pt(I)}`,
    `L${pt(sum(T, mul(n1i, h)))}`,
    `A${r(h)} ${r(h)} 0 0 ${sw} ${pt(sum(T, mul(n1o, h)))}`,
    'Z',
  ].join('');
  // bbox: extremos del contorno redondeado
  const bb = {
    x1: Math.min(x - (s === 1 ? h : -(s * D + h)), x + s * D + (s === 1 ? 0 : 0)),
    y1: -D - h,
    y2: D + h,
  };
  const xs = s === 1 ? [x - h, x + D + h] : [x - D - h, x + h];
  return { d, bbox: { x1: xs[0], x2: xs[1], y1: bb.y1, y2: bb.y2 }, linea: [T, Q, B], h };
}

// ---------------------------------------------------------------- hoja (lente)
function hoja({ largo, ancho, grados, nervaduraAncho, nervaduraLargo, nervadura }) {
  const th = rad(grados);
  const t = vec(Math.sin(th), -Math.cos(th)); // eje de la hoja, hacia arriba y a la derecha
  const n = vec(Math.cos(th), Math.sin(th));
  const s = ancho / 2; // flecha de cada arco
  const R = (largo * largo / 4 + s * s) / (2 * s);
  const base = mul(t, -largo / 2), punta = mul(t, largo / 2);
  let d = `M${pt(base)}A${r(R)} ${r(R)} 0 0 1 ${pt(punta)}A${r(R)} ${r(R)} 0 0 1 ${pt(base)}Z`;
  if (nervadura) {
    const hh = nervaduraAncho / 2;
    const p1 = mul(t, -(largo * nervaduraLargo) / 2), p2 = mul(t, (largo * nervaduraLargo) / 2);
    d +=
      `M${pt(sum(p1, mul(n, hh)))}L${pt(sum(p2, mul(n, hh)))}` +
      `A${r(hh)} ${r(hh)} 0 0 0 ${pt(sum(p2, mul(n, -hh)))}L${pt(sum(p1, mul(n, -hh)))}` +
      `A${r(hh)} ${r(hh)} 0 0 0 ${pt(sum(p1, mul(n, hh)))}Z`;
  }
  // contorno muestreado: sirve para el bbox exacto y para medir distancias
  const contorno = [];
  const cen = (sgn) => sum(mul(n, sgn * (R - s)), vec(0, 0)); // centro del arco que abulta hacia -sgn
  const aStart = Math.atan2(base.y - cen(1).y, base.x - cen(1).x);
  const aEnd = Math.atan2(punta.y - cen(1).y, punta.x - cen(1).x);
  for (const sgn of [1, -1]) {
    const c = cen(sgn);
    const a0 = Math.atan2(base.y - c.y, base.x - c.x), a1 = Math.atan2(punta.y - c.y, punta.x - c.x);
    let da = a1 - a0;
    while (da > Math.PI) da -= 2 * Math.PI;
    while (da < -Math.PI) da += 2 * Math.PI;
    for (let i = 0; i <= 300; i++) {
      const a = a0 + (da * i) / 300;
      contorno.push(vec(c.x + R * Math.cos(a), c.y + R * Math.sin(a)));
    }
  }
  void aStart; void aEnd;
  return { d, bbox: bboxDePuntos(contorno), contorno };
}

// ---------------------------------------------------------------- símbolo completo
// Centrado en (0, 0). La hoja va en el centro; los dos chevrones se alejan hasta dejar "aire" a cada lado.
// Como "<" girado 180° es ">" y la hoja es simétrica por punto, el aire resulta igual a los dos lados.
function simbolo(over = {}) {
  const c = { ...CONFIG, ...over };
  const hj = hoja({
    largo: c.hojaLargo, ancho: c.hojaAncho, grados: c.inclinacion,
    nervaduraAncho: c.nervaduraAncho, nervaduraLargo: c.nervaduraLargo, nervadura: c.nervadura !== false,
  });
  const distanciaMinima = (xVertice) => {
    const ch = chevron({ x: xVertice, trazo: c.trazo, alto: c.altoChevron, lado: -1 });
    let m = Infinity;
    for (const p of hj.contorno) {
      for (let i = 0; i < 2; i++) m = Math.min(m, distPuntoSegmento(p, ch.linea[i], ch.linea[i + 1]) - ch.h);
    }
    return m;
  };
  // el vértice de "<" se corre a la izquierda hasta que la distancia mínima a la hoja sea "aire"
  let lejos = -3000, cerca = 0; // lejos cumple, cerca no
  for (let i = 0; i < 60; i++) {
    const mid = (lejos + cerca) / 2;
    if (distanciaMinima(mid) >= c.aire) lejos = mid; else cerca = mid;
  }
  const xv = lejos;
  const izq = chevron({ x: xv, trazo: c.trazo, alto: c.altoChevron, lado: -1 });
  const der = chevron({ x: -xv, trazo: c.trazo, alto: c.altoChevron, lado: 1 });
  const bbox = unir(unir(izq.bbox, der.bbox), hj.bbox);
  return { izq: izq.d, der: der.d, hoja: hj.d, bbox, aireReal: distanciaMinima(xv), xVertice: xv };
}

// ---------------------------------------------------------------- wordmark
let fuente;
function wordmark(texto = 'selva.digital') {
  fuente ??= opentype.loadSync(FUENTE);
  const partes = [];
  let x = 0;
  const paso = fuente.getAdvanceWidth('s', 1000);
  for (const ch of texto) {
    const p = fuente.getPath(ch, x, 0, 1000);
    partes.push({ ch, d: p.toPathData(2), bbox: p.getBoundingBox() });
    x += paso;
  }
  const bbs = partes.filter((p) => p.d && p.bbox.x2 > p.bbox.x1).map((p) => p.bbox);
  const bbox = {
    x1: Math.min(...bbs.map((b) => b.x1)), x2: Math.max(...bbs.map((b) => b.x2)),
    y1: Math.min(...bbs.map((b) => b.y1)), y2: Math.max(...bbs.map((b) => b.y2)),
  };
  return { partes, bbox };
}

// ---------------------------------------------------------------- composición
const grupo = (children, transform) => `<g${transform ? ` transform="${transform}"` : ''}>${children}</g>`;

function pintarSimbolo(sim, v) {
  return (
    `<path fill="${v.chevron}" d="${sim.izq}"/>` +
    `<path fill="${v.chevron}" d="${sim.der}"/>` +
    `<path fill="${v.hoja}" fill-rule="evenodd" d="${sim.hoja}"/>`
  );
}
function pintarTexto(wm, v, dx, dy) {
  return wm.partes
    .filter((p) => p.d)
    .map((p) => `<path fill="${p.ch === '.' ? v.punto : v.texto}" d="${p.d}" transform="translate(${r(dx)} ${r(dy)})"/>`)
    .join('');
}

function componer(layout, variante) {
  const v = VARIANTES[variante];
  const sim = simbolo();
  const wm = wordmark();
  const hSim = sim.bbox.y2 - sim.bbox.y1;
  const wSim = sim.bbox.x2 - sim.bbox.x1;
  let cuerpo, bbox;

  if (layout === 'simbolo') {
    cuerpo = pintarSimbolo(sim, v);
    bbox = sim.bbox;
  } else if (layout === 'horizontal') {
    // símbolo a la izquierda; el wordmark empieza a 0,5 x alto del símbolo de su borde derecho
    const xTexto = sim.bbox.x2 + CONFIG.separacion * hSim - wm.bbox.x1;
    const yBase = CONFIG.centroOptico; // línea base: el símbolo (centrado en y=0) queda a esa altura del texto
    cuerpo = pintarSimbolo(sim, v) + pintarTexto(wm, v, xTexto, yBase);
    const bt = mover(wm.bbox, xTexto, yBase);
    bbox = unir(sim.bbox, bt);
  } else {
    const k = CONFIG.escalaApilado;
    const hs = hSim * k;
    const anchoTexto = wm.bbox.x2 - wm.bbox.x1;
    const xTexto = -(wm.bbox.x1 + wm.bbox.x2) / 2; // texto centrado en x=0 por su tinta
    const yTexto = hs / 2 + CONFIG.separacionApilado * hs - wm.bbox.y1 * 0 - (wm.bbox.y1); // borde superior de la tinta a "separacion" del símbolo
    const bs = escalar(sim.bbox, k);
    cuerpo = grupo(pintarSimbolo(sim, v), `scale(${k})`) + pintarTexto(wm, v, xTexto, yTexto);
    bbox = unir(bs, mover(wm.bbox, xTexto, yTexto));
    void anchoTexto;
  }
  return envolver(cuerpo, bbox, `Selva Digital`);
}

function envolver(cuerpo, bbox, titulo) {
  const w = bbox.x2 - bbox.x1, h = bbox.y2 - bbox.y1;
  return {
    svg:
      `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${r(bbox.x1)} ${r(bbox.y1)} ${r(w)} ${r(h)}" role="img" aria-label="${titulo}">` +
      `<title>${titulo}</title>${cuerpo}</svg>\n`,
    ancho: w,
    alto: h,
  };
}

// ---------------------------------------------------------------- favicon
function faviconSvg() {
  const f = CONFIG.favicon;
  const sim = simbolo({ trazo: f.trazo, aire: f.aire, hojaAncho: f.hojaAncho, nervadura: false });
  const bw = sim.bbox.x2 - sim.bbox.x1;
  const k = (512 * f.ocupa) / bw;
  const cx = (sim.bbox.x1 + sim.bbox.x2) / 2, cy = (sim.bbox.y1 + sim.bbox.y2) / 2;
  const v = VARIANTES.oscuro;
  const svg =
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512" role="img" aria-label="Selva Digital"><title>Selva Digital</title>` +
    `<rect width="512" height="512" rx="${r(512 * f.radio)}" fill="${COLORES.petroleo}"/>` +
    grupo(pintarSimbolo(sim, v), `translate(${r(256 - cx * k)} ${r(256 - cy * k)}) scale(${r(k * 1000) / 1000})`) +
    `</svg>\n`;
  return svg;
}
// Versión sin redondeo (apple-touch-icon): el cuadrado petróleo llega a los bordes, iOS aplica su máscara.
function faviconCuadrado() {
  return faviconSvg().replace(/ rx="[^"]+"/, '');
}

// ---------------------------------------------------------------- redes
function avatarSvg() {
  const sim = simbolo();
  const bw = sim.bbox.x2 - sim.bbox.x1;
  const k = (1080 * 0.56) / bw;
  const cx = (sim.bbox.x1 + sim.bbox.x2) / 2, cy = (sim.bbox.y1 + sim.bbox.y2) / 2;
  return (
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1080 1080"><rect width="1080" height="1080" fill="${COLORES.petroleo}"/>` +
    grupo(pintarSimbolo(sim, VARIANTES.oscuro), `translate(${r(540 - cx * k)} ${r(540 - cy * k)}) scale(${k})`) +
    `</svg>\n`
  );
}
function ogSvg() {
  const h = componer('horizontal', 'oscuro');
  const inner = h.svg.replace(/^<svg[^>]*>/, '').replace(/<\/svg>\n?$/, '').replace(/<title>[^<]*<\/title>/, '');
  const vb = h.svg.match(/viewBox="([^"]+)"/)[1].split(' ').map(Number);
  const k = (1200 * 0.6) / vb[2];
  const tx = 600 - (vb[0] + vb[2] / 2) * k, ty = 315 - (vb[1] + vb[3] / 2) * k;
  return (
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 630"><rect width="1200" height="630" fill="${COLORES.petroleo}"/>` +
    grupo(inner, `translate(${r(tx)} ${r(ty)}) scale(${k})`) + `</svg>\n`
  );
}

// ---------------------------------------------------------------- ICO (PNG embebidos)
function armarIco(pngs) {
  // pngs: [{ tam, buf }]
  const n = pngs.length;
  const head = Buffer.alloc(6 + 16 * n);
  head.writeUInt16LE(0, 0); head.writeUInt16LE(1, 2); head.writeUInt16LE(n, 4);
  let off = head.length;
  pngs.forEach(({ tam, buf }, i) => {
    const e = 6 + 16 * i;
    head.writeUInt8(tam >= 256 ? 0 : tam, e);
    head.writeUInt8(tam >= 256 ? 0 : tam, e + 1);
    head.writeUInt8(0, e + 2); head.writeUInt8(0, e + 3);
    head.writeUInt16LE(1, e + 4); head.writeUInt16LE(32, e + 6);
    head.writeUInt32LE(buf.length, e + 8); head.writeUInt32LE(off, e + 12);
    off += buf.length;
  });
  return Buffer.concat([head, ...pngs.map((p) => p.buf)]);
}

// ---------------------------------------------------------------- rasterizado (Playwright)
function cargarPlaywright() {
  const candidatos = [process.env.PLAYWRIGHT_DIR, path.join(process.env.USERPROFILE ?? process.env.HOME ?? '', '.claude', 'skills', 'playwright-skill'), AQUI].filter(Boolean);
  for (const dir of candidatos) {
    try {
      return createRequire(path.join(dir, 'x.js'))('playwright');
    } catch { /* probar el siguiente */ }
  }
  throw new Error('No encuentro Playwright: definí PLAYWRIGHT_DIR o hacé npm i playwright acá.');
}

async function rasterizar(browser, svg, ancho, alto, { transparente = true } = {}) {
  const page = await browser.newPage({ viewport: { width: ancho, height: alto } });
  const sized = svg.replace(/^<svg /, `<svg width="${ancho}" height="${alto}" `);
  await page.setContent(`<!doctype html><html><body style="margin:0;background:transparent">${sized}</body></html>`);
  const buf = await page.screenshot({ omitBackground: transparente, clip: { x: 0, y: 0, width: ancho, height: alto } });
  await page.close();
  return buf;
}

// ---------------------------------------------------------------- main
const dirs = { svg: path.join(AQUI, 'svg'), png: path.join(AQUI, 'png'), web: path.join(AQUI, 'web'), redes: path.join(AQUI, 'redes') };
for (const d of Object.values(dirs)) fs.mkdirSync(d, { recursive: true });
const escribir = (dir, nombre, data) => fs.writeFileSync(path.join(dir, nombre), data);

const medidas = {};
const piezas = [];
for (const layout of LAYOUTS) {
  for (const variante of Object.keys(VARIANTES)) {
    const { svg, ancho, alto } = componer(layout, variante);
    const nombre = `logo-${layout}-${variante}`;
    escribir(dirs.svg, `${nombre}.svg`, svg);
    piezas.push({ nombre, svg, ancho, alto });
    medidas[layout] = { ancho: r(ancho), alto: r(alto), proporcion: r(ancho / alto) };
  }
}
escribir(dirs.web, 'favicon.svg', faviconSvg());

const { chromium } = cargarPlaywright();
const browser = await chromium.launch({ headless: true });
try {
  for (const p of piezas) {
    for (const px of [1024, 2048]) {
      const alto = Math.round((px * p.alto) / p.ancho);
      escribir(dirs.png, `${p.nombre}-${px}.png`, await rasterizar(browser, p.svg, px, alto));
    }
  }
  const fav = faviconSvg();
  const ico = [];
  for (const tam of [16, 32, 48]) ico.push({ tam, buf: await rasterizar(browser, fav, tam, tam) });
  escribir(dirs.web, 'favicon.ico', armarIco(ico));
  escribir(dirs.web, 'icon-192.png', await rasterizar(browser, fav, 192, 192));
  escribir(dirs.web, 'icon-512.png', await rasterizar(browser, fav, 512, 512));
  escribir(dirs.web, 'apple-touch-icon.png', await rasterizar(browser, faviconCuadrado(), 180, 180, { transparente: false }));
  escribir(dirs.redes, 'avatar-1080.png', await rasterizar(browser, avatarSvg(), 1080, 1080, { transparente: false }));
  escribir(dirs.redes, 'og-1200x630.png', await rasterizar(browser, ogSvg(), 1200, 630, { transparente: false }));
} finally {
  await browser.close();
}

// ---------------------------------------------------------------- informe
const lin = (c) => { c /= 255; return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; };
const lum = (hex) => { const n = parseInt(hex.slice(1), 16); return 0.2126 * lin(n >> 16) + 0.7152 * lin((n >> 8) & 255) + 0.0722 * lin(n & 255); };
const contraste = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((m, n) => n - m); return (x + 0.05) / (y + 0.05); };
const sim = simbolo();
console.log(JSON.stringify({
  medidas,
  aireHojaChevron: r(sim.aireReal),
  contrasteOlivaSobreBlanco: r(contraste(COLORES.oliva, '#FFFFFF')),
  contrasteLimaSobrePetroleo: r(contraste(COLORES.lima, COLORES.petroleo)),
  contrasteHieloSobrePetroleo: r(contraste(COLORES.hielo, COLORES.petroleo)),
}, null, 2));
