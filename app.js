import * as THREE from 'three';
import { BRAND, PROJECTS, NEWS, SERVICES } from './data.js';
import { drawTile, rng, KIND_POOL, WIDE_OK, shuffle } from './textures.js';

// ── utils ─────────────────────────────────────────────
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const lerp = (a, b, t) => a + (b - a) * t;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const mod = (a, n) => ((a % n) + n) % n;
const easeOutExpo = (t) => (t >= 1 ? 1 : 1 - Math.pow(2, -10 * t));
const easeInOutCubic = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const easeOutCubic = (t) => 1 - Math.pow(1 - t, 3);
const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
const mobileMQ = matchMedia('(max-width: 860px)');
const isMobile = () => mobileMQ.matches;
const finePointer = matchMedia('(pointer: fine)').matches;
const catLabel = (c) => (c === 'Digital' ? 'Web' : c);

// ── layout constants ──────────────────────────────────
const CW = 1.4, CH = 1.0, GAP = 0.08;          // cell size (world units)
const COLS = 6, ROWS = 8, PITCH_X = 5, PITCH_Z = 4;
const W = COLS * PITCH_X * CW, H = ROWS * PITCH_Z * CH;
const PXU = 256;                                 // texture px per world unit
const BASE_BEND = 0.02;
// Bend mostly front-to-back (a floor rolling away over the horizon) and only
// a little side-to-side. 1.0 here would make it a dome again.
const BEND_X = 0.3;
const CAM_BASE = new THREE.Vector3(0, 14.2, 10.2);
const LOOK = new THREE.Vector3(0, 0, -0.2);
const CAM_INTRO = new THREE.Vector3(0, 40, 3);
const BG = [24 / 255, 22 / 255, 22 / 255];

// ── brand bits from config ────────────────────────────
const FULL = [BRAND.name, BRAND.suffix].filter(Boolean).join(' ');
document.title = FULL;
$('.hdr-logo .w').textContent = BRAND.name;
$('.hdr-logo').setAttribute('aria-label', `${FULL} home`);
$$('.hdr-logo .l, .ld-logo .l').forEach((el) => { el.textContent = BRAND.suffix; el.hidden = !BRAND.suffix; });
$$('.logo-mark text, .mascot .legend').forEach((el) => (el.textContent = BRAND.name[0]));
$('#tagr').textContent = BRAND.taglineRight;
$('.ph.st').textContent = `We Are ${BRAND.name}`;
['#soc1', '#soc2'].forEach((id, i) => {
  const s = BRAND.socials[i]; if (!s) return;
  const a = $(id); a.href = s.href; $$('b', a).forEach((b) => (b.textContent = s.label));
});

// ── renderer / scene ──────────────────────────────────
const canvas = $('#gl');
let renderer;
try {
  renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: false, powerPreference: 'high-performance' });
} catch (e) {
  $('#ld-pct').textContent = 'WebGL unavailable';
  throw e;
}
renderer.setPixelRatio(Math.min(2, devicePixelRatio));
renderer.outputColorSpace = THREE.LinearSRGBColorSpace;
renderer.setClearColor(new THREE.Color().setRGB(...BG), 1);
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(32, innerWidth / innerHeight, 0.1, 200);
camera.position.copy(CAM_INTRO);
camera.lookAt(LOOK);

const shared = {
  uBend: { value: BASE_BEND },
  uBg: { value: new THREE.Vector3(...BG) },
  uTime: { value: 0 },
};

// grid floor
const gridMat = new THREE.ShaderMaterial({
  uniforms: { ...shared, uOffset: { value: new THREE.Vector2() }, uCell: { value: new THREE.Vector2(CW, CH) }, uGridA: { value: 0 } },
  vertexShader: /* glsl */`
    uniform float uBend; varying vec2 vXZ; varying float vDist;
    void main(){
      vec4 wp = modelMatrix * vec4(position,1.0);
      vXZ = wp.xz; vDist = length(wp.xz);
      wp.y -= (wp.x * wp.x * ${BEND_X.toFixed(3)} + wp.z * wp.z) * uBend;
      gl_Position = projectionMatrix * viewMatrix * wp;
    }`,
  fragmentShader: /* glsl */`
    uniform vec2 uOffset, uCell; uniform float uGridA; varying vec2 vXZ; varying float vDist;
    void main(){
      vec2 g = (vXZ + uOffset) / uCell;
      vec2 fw = fwidth(g);
      vec2 d = abs(fract(g - 0.5) - 0.5) / max(fw, vec2(1e-4));
      float l = 1.0 - min(min(d.x, d.y), 1.0);
      float fade = 1.0 - smoothstep(9.0, 18.0, vDist);
      gl_FragColor = vec4(1.0, 0.992, 0.86, l * uGridA * fade);
    }`,
  transparent: true, depthWrite: false,
});
const gridGeo = new THREE.PlaneGeometry(80, 60, 220, 165); gridGeo.rotateX(-Math.PI / 2);
const grid = new THREE.Mesh(gridGeo, gridMat); grid.frustumCulled = false; grid.renderOrder = 0; scene.add(grid);

const TILE_VS = /* glsl */`
  uniform float uBend, uLift, uReveal;
  varying vec2 vUv; varying float vDist;
  void main(){
    vUv = uv;
    vec4 wp = modelMatrix * vec4(position,1.0);
    float r = 1.0 - uReveal;
    wp.y += uLift + r * r * 2.6;
    wp.y -= (wp.x * wp.x * ${BEND_X.toFixed(3)} + wp.z * wp.z) * uBend;
    vDist = length(wp.xz);
    gl_Position = projectionMatrix * viewMatrix * wp;
  }`;
const TILE_FS = /* glsl */`
  uniform sampler2D map; uniform vec2 uSize; uniform float uHi, uDim, uReveal; uniform vec3 uBg;
  varying vec2 vUv; varying float vDist;
  float sdRound(vec2 p, vec2 b, float r){ vec2 q = abs(p) - b + r; return length(max(q,0.0)) + min(max(q.x,q.y),0.0) - r; }
  void main(){
    vec3 col = texture2D(map, vUv).rgb;
    vec2 p = (vUv - 0.5) * uSize;
    float d = sdRound(p, uSize * 0.5, 0.05);
    float aa = fwidth(d) * 1.25;
    float mask = 1.0 - smoothstep(-aa, 0.0, d);
    float lum = dot(col, vec3(0.299, 0.587, 0.114));
    col = mix(col, vec3(lum), uDim * 0.85);
    col = mix(col, uBg, uDim * 0.84);
    col *= 0.9 + 0.14 * uHi;
    float edge = 1.0 - smoothstep(0.0, aa * 2.5 + 0.004, abs(d + 0.008));
    col = mix(col, vec3(1.0, 0.992, 0.86), edge * uHi * 0.95);
    float fog = smoothstep(9.0, 16.5, vDist);
    col = mix(col, uBg, fog);
    float a = mask * smoothstep(0.0, 0.55, uReveal) * (1.0 - smoothstep(15.0, 18.0, vDist));
    gl_FragColor = vec4(col, a);
  }`;

// ── layout ────────────────────────────────────────────
function buildLayout() {
  const clusters = []; let i = 0;
  for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) {
    const R = rng(9001 + i * 131);
    const project = PROJECTS[i % PROJECTS.length];
    // Every cluster is a tidy 3-wide × 2-tall block sitting on a regular
    // lattice, so rows and columns of clusters line up across the whole table.
    const startCol = c * PITCH_X;
    const startRow = r * PITCH_Z;
    const nRows = 2;
    const kinds = ['wordmark', ...shuffle([...KIND_POOL], R)];
    const tiles = []; let k = 0;
    for (let rr = 0; rr < nRows; rr++) {
      const target = 3;
      let col = startCol, used = 0;
      while (used < target) {
        const kind = kinds[k % kinds.length]; k++;
        const span = WIDE_OK.includes(kind) && used + 2 <= target && R() < 0.32 ? 2 : 1;
        tiles.push({ col, row: startRow + rr, span, kind, seed: i * 977 + k * 31 + 7 });
        col += span; used += span;
      }
    }
    const minC = Math.min(...tiles.map((t) => t.col)), maxC = Math.max(...tiles.map((t) => t.col + t.span));
    const minR = Math.min(...tiles.map((t) => t.row)), maxR = Math.max(...tiles.map((t) => t.row + 1));
    const cx = ((minC + maxC) / 2) * CW, cz = ((minR + maxR) / 2) * CH;
    const cl = { i, project, cx, cz, tiles, px: 0, pz: 0 };
    tiles.forEach((t) => {
      t.w = t.span * CW - GAP; t.h = CH - GAP;
      t.lx = (t.col + t.span / 2) * CW - cx; t.lz = (t.row + 0.5) * CH - cz;
      t.cluster = cl; t.lift = 0; t.hi = 0; t.dim = 0; t.reveal = 0;
    });
    clusters.push(cl); i++;
  }
  return clusters;
}
const clusters = buildLayout();
const tiles = clusters.flatMap((c) => c.tiles);

const geoCache = new Map();
function tileGeo(w, h) {
  const key = w.toFixed(3);
  if (!geoCache.has(key)) { const g = new THREE.PlaneGeometry(w, h, Math.ceil(w * 12), 10); g.rotateX(-Math.PI / 2); geoCache.set(key, g); }
  return geoCache.get(key);
}
const maxAniso = Math.min(8, renderer.capabilities.getMaxAnisotropy());

// ── real project images ───────────────────────────────
// A project's photos (data.js → IMAGES) replace the generated artwork.
// Each image is loaded once and cropped to fill whatever card it lands on.
const imgCache = new Map();
function loadImg(src) {
  if (!imgCache.has(src)) {
    imgCache.set(src, new Promise((res) => {
      const im = new Image(); im.crossOrigin = 'anonymous'; im.decoding = 'async';
      im.onload = () => res(im);
      im.onerror = () => { console.warn(`Could not load project image: ${src}`); res(null); };
      im.src = src;
    }));
  }
  return imgCache.get(src);
}
function imageFor(t) {
  const imgs = t.cluster.project.images;
  return imgs.length ? imgs[t.cluster.tiles.indexOf(t) % imgs.length] : null;
}
function drawCover(cv, im) {
  const ctx = cv.getContext('2d');
  const s = Math.max(cv.width / im.naturalWidth, cv.height / im.naturalHeight);
  const w = im.naturalWidth * s, h = im.naturalHeight * s;
  ctx.drawImage(im, (cv.width - w) / 2, (cv.height - h) / 2, w, h);
}

function makeMesh(t) {
  const cv = drawTile(t.kind, t.cluster.project, Math.round(t.w * PXU), Math.round(t.h * PXU), t.seed);
  const tex = new THREE.CanvasTexture(cv);
  const src = imageFor(t);
  if (src) loadImg(src).then((im) => { if (im) { drawCover(cv, im); tex.needsUpdate = true; } });
  tex.colorSpace = THREE.NoColorSpace; tex.anisotropy = maxAniso;
  tex.minFilter = THREE.LinearMipmapLinearFilter; tex.generateMipmaps = true;
  const mat = new THREE.ShaderMaterial({
    uniforms: { ...shared, map: { value: tex }, uLift: { value: 0 }, uHi: { value: 0 }, uDim: { value: 0 }, uReveal: { value: 0 }, uSize: { value: new THREE.Vector2(t.w, t.h) } },
    vertexShader: TILE_VS, fragmentShader: TILE_FS, transparent: true, depthWrite: false,
  });
  const m = new THREE.Mesh(tileGeo(t.w, t.h), mat);
  m.frustumCulled = false; m.renderOrder = 2; scene.add(m);
  t.mesh = m; t.u = mat.uniforms;
}

// ── state ─────────────────────────────────────────────
const baseZoom = () => (innerWidth < 600 ? 1.2 : 0.86);
const S = {
  off: new THREE.Vector2(0, 0), vel: new THREE.Vector2(), dragging: false,
  zoom: baseZoom(), zoomT: baseZoom(), dz: 0, speed: 0,
  introStart: -1, ready: false, fly: null,
  mouse: { x: -999, y: -999, inside: false }, hover: null,
  filter: null, service: null, highlight: null, active: null,
  lastInteract: 0,
};
// start on a nice spot
S.off.set(clusters[14].cx, clusters[14].cz - 0.5);

// ── resize ────────────────────────────────────────────
function hdrH() { return parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--hdr')) || $('.hdr').offsetHeight; }
function resize() {
  const w = innerWidth, h = innerHeight;
  renderer.setSize(w, h, false);
  camera.aspect = w / h;
  camera.setViewOffset(w, h, 0, -hdrH() * 0.42, w, h);
  camera.updateProjectionMatrix();
}
addEventListener('resize', resize); resize();

function worldPerPx() {
  const dist = camera.position.distanceTo(LOOK);
  return (2 * dist * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2))) / innerHeight;
}

// ── picking (CPU replica of the bend shader) ──────────
const pv = new THREE.Vector3();
function toScreen(x, y, z) { pv.set(x, y, z).project(camera); return [((pv.x + 1) / 2) * innerWidth, ((1 - pv.y) / 2) * innerHeight]; }
function inQuad(px, py, q) {
  let sign = 0;
  for (let i = 0; i < 4; i++) {
    const [ax, ay] = q[i], [bx, by] = q[(i + 1) % 4];
    const cr = (bx - ax) * (py - ay) - (by - ay) * (px - ax);
    if (cr !== 0) { const s = Math.sign(cr); if (sign === 0) sign = s; else if (s !== sign) return false; }
  }
  return true;
}
function pick(mx, my) {
  const b = shared.uBend.value;
  for (const t of tiles) {
    const p = t.mesh.position;
    if (!t.mesh.visible || t.reveal < 0.5) continue;
    const hw = t.w / 2, hh = t.h / 2;
    const q = [[-hw, -hh], [hw, -hh], [hw, hh], [-hw, hh]].map(([dx, dz]) => {
      const x = p.x + dx, z = p.z + dz;
      return toScreen(x, t.lift - (x * x * BEND_X + z * z) * b, z);
    });
    if (inQuad(mx, my, q)) return t;
  }
  return null;
}

// ── interaction ───────────────────────────────────────
const cursor = $('#cursor'), cName = $('.c-name'), cCat = $('.c-cat');
let cx = innerWidth / 2, cy = innerHeight / 2;
let down = null, last = null;

function interacted() { S.lastInteract = performance.now(); }

canvas.addEventListener('pointerdown', (e) => {
  if (!S.ready) return;
  canvas.setPointerCapture(e.pointerId);
  S.dragging = true; S.fly = null;
  down = { x: e.clientX, y: e.clientY, t: performance.now() };
  last = { x: e.clientX, y: e.clientY, t: performance.now() };
  S.vel.set(0, 0);
  document.body.classList.add('is-dragging');
  cursor.classList.add('drag');
});
canvas.addEventListener('pointermove', (e) => {
  S.mouse.x = e.clientX; S.mouse.y = e.clientY; S.mouse.inside = true;
  if (!S.dragging) return;
  const now = performance.now();
  const dx = e.clientX - last.x, dy = e.clientY - last.y, dt = Math.max(1, now - last.t);
  const wpp = worldPerPx();
  const mx = -dx * wpp, mz = -dy * wpp * 1.28;
  S.off.x += mx; S.off.y += mz;
  S.vel.x = lerp(S.vel.x, (mx / dt) * 16.67, 0.55);
  S.vel.y = lerp(S.vel.y, (mz / dt) * 16.67, 0.55);
  last = { x: e.clientX, y: e.clientY, t: now };
  if (Math.hypot(e.clientX - down.x, e.clientY - down.y) > 6) interacted();
});
function endDrag(e) {
  if (!S.dragging) return;
  S.dragging = false;
  document.body.classList.remove('is-dragging'); cursor.classList.remove('drag');
  if (performance.now() - last.t > 90) S.vel.set(0, 0);
  const moved = down ? Math.hypot(e.clientX - down.x, e.clientY - down.y) : 99;
  if (moved < 6 && performance.now() - down.t < 500) {
    const t = pick(e.clientX, e.clientY);
    if (t) { S.vel.set(0, 0); S.pendingCluster = t.cluster; location.hash = `#/project/${t.cluster.project.slug}`; }
    else if (S.active) location.hash = '#/';
  }
}
canvas.addEventListener('pointerup', endDrag);
canvas.addEventListener('pointercancel', endDrag);
canvas.addEventListener('pointerleave', () => { S.mouse.inside = false; });

addEventListener('wheel', (e) => {
  if (!S.ready) return;
  if (e.target.closest('.panel, .mgal, .m-list, .m-card')) return;
  e.preventDefault();
  if (e.ctrlKey) { S.zoomT = clamp(S.zoomT * Math.exp(e.deltaY * 0.01), 0.55, 1.7); return; }
  const wpp = worldPerPx() * 0.9;
  const k = e.deltaMode === 1 ? 16 : 1;
  S.fly = null;
  S.vel.x += e.deltaX * k * wpp * 0.08;
  S.vel.y += e.deltaY * k * wpp * 0.08;
  interacted();
}, { passive: false });

addEventListener('keydown', (e) => {
  if (e.target.closest('input, textarea')) return;
  const step = 0.14;
  if (e.key === 'Escape') {
    if (M.list) { setList(false); return; }
    if (M.info) { setInfo(false); return; }
    location.hash = '#/'; return;
  }
  if (M.open) return;
  if (e.key === 'ArrowLeft') S.vel.x -= step;
  else if (e.key === 'ArrowRight') S.vel.x += step;
  else if (e.key === 'ArrowUp') S.vel.y -= step;
  else if (e.key === 'ArrowDown') S.vel.y += step;
  else if (e.key === '+' || e.key === '=') S.zoomT = clamp(S.zoomT * 0.85, 0.55, 1.7);
  else if (e.key === '-') S.zoomT = clamp(S.zoomT / 0.85, 0.55, 1.7);
  else return;
  S.fly = null; interacted(); e.preventDefault();
});

// touch pinch zoom
const touches = new Map(); let pinch0 = 0, zoom0 = 1;
canvas.addEventListener('pointerdown', (e) => { if (e.pointerType === 'touch') { touches.set(e.pointerId, e); if (touches.size === 2) { const [a, b] = [...touches.values()]; pinch0 = Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY); zoom0 = S.zoomT; } } });
canvas.addEventListener('pointermove', (e) => { if (touches.has(e.pointerId)) { touches.set(e.pointerId, e); if (touches.size === 2 && pinch0) { const [a, b] = [...touches.values()]; S.zoomT = clamp(zoom0 * pinch0 / Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY), 0.55, 1.7); } } });
['pointerup', 'pointercancel'].forEach((ev) => canvas.addEventListener(ev, (e) => { touches.delete(e.pointerId); if (touches.size < 2) pinch0 = 0; }));

// ── fly-to ────────────────────────────────────────────
function panelShiftWorld() {
  if (innerWidth < 860) return { x: 0, z: 1.6 };
  const pw = $('#p-project').getBoundingClientRect().width || innerWidth * 0.44;
  return { x: -(pw / 2) * worldPerPx() * 0.82, z: 0 };
}
function nearestCluster(p) {
  let best = null, bd = Infinity;
  for (const c of clusters) if (c.project === p) {
    const d = Math.hypot(c.px, c.pz); if (d < bd) { bd = d; best = c; }
  }
  return best;
}
function flyTo(cl, shift = { x: 0, z: 0 }, dur = 1300) {
  const tx = cl.cx - shift.x, tz = cl.cz - shift.z;
  const dx = mod(tx - S.off.x + W / 2, W) - W / 2;
  const dz = mod(tz - S.off.y + H / 2, H) - H / 2;
  S.vel.set(0, 0);
  S.fly = { from: S.off.clone(), d: new THREE.Vector2(dx, dz), t0: performance.now(), dur: reduceMotion ? 1 : dur };
}

// ── matching (filters / services / highlight) ─────────
function dimFor(p) {
  if (S.highlight) return S.highlight === p ? 0 : 0.85;
  if (S.service) return p.services.includes(S.service) ? 0 : 0.85;
  if (S.filter) return p.cats.includes(S.filter) ? 0 : 0.85;
  if (S.active) return S.active.project === p ? 0 : 0.5;
  return 0;
}

// ── loop ──────────────────────────────────────────────
const clock = new THREE.Clock();
const coordX = $('#cx'), coordZ = $('#cz');
let frame = 0;
function tick() {
  requestAnimationFrame(tick);
  const dt = Math.min(clock.getDelta(), 0.05);
  const f = dt * 60;
  const now = performance.now();
  shared.uTime.value += dt;

  // motion
  if (S.fly) {
    const t = clamp((now - S.fly.t0) / S.fly.dur, 0, 1);
    const e = easeInOutCubic(t);
    S.off.set(S.fly.from.x + S.fly.d.x * e, S.fly.from.y + S.fly.d.y * e);
    S.speed = lerp(S.speed, Math.sin(Math.PI * t) * S.fly.d.length() * 0.03, 0.2);
    if (t >= 1) S.fly = null;
  } else if (!S.dragging) {
    S.off.x += S.vel.x * f; S.off.y += S.vel.y * f;
    const damp = Math.pow(0.925, f);
    S.vel.multiplyScalar(damp);
    if (S.vel.lengthSq() < 1e-8) S.vel.set(0, 0);
    // gentle idle drift after a while: sideways on desktop; on phones the table
    // creeps forward (cards slide up the screen) a few seconds after you stop
    if (S.ready && !reduceMotion && !S.active) {
      if (isMobile()) { if (now - S.lastInteract > 3000) S.off.y += 0.0026 * f; }
      else if (now - S.lastInteract > 9000) S.off.x += 0.0016 * f;
    }
    S.speed = lerp(S.speed, S.vel.length(), 0.15);
  } else {
    S.speed = lerp(S.speed, S.vel.length(), 0.3);
  }

  // warp: bend + zoom-out with speed
  const warp = reduceMotion ? 0 : clamp(S.speed * 0.9, 0, 0.22);
  shared.uBend.value = lerp(shared.uBend.value, BASE_BEND + warp * 0.035, 0.12);
  S.dz = lerp(S.dz, warp * 0.55 + (S.dragging ? 0.04 : 0), 0.08);
  S.zoom = lerp(S.zoom, S.zoomT, 0.08);

  // camera (intro swoop)
  const it = S.introStart < 0 ? 0 : clamp((now - S.introStart) / 2600, 0, 1);
  const ie = easeOutExpo(it);
  const target = CAM_BASE.clone().multiplyScalar(S.zoom * (1 + S.dz));
  camera.position.lerpVectors(CAM_INTRO, target, ie);
  camera.lookAt(LOOK);
  gridMat.uniforms.uGridA.value = 0.13 * clamp(it * 2, 0, 1);

  // grid offset
  gridMat.uniforms.uOffset.value.set(mod(S.off.x, W), mod(S.off.y, H));

  // tiles
  const introT = S.introStart < 0 ? -1 : (now - S.introStart) / 1000;
  for (const c of clusters) {
    c.px = mod(c.cx - S.off.x + W / 2, W) - W / 2;
    c.pz = mod(c.cz - S.off.y + H / 2, H) - H / 2;
  }
  const hov = S.hover, hovC = hov && hov.cluster;
  for (const t of tiles) {
    if (!t.mesh) continue;
    const c = t.cluster;
    const x = c.px + t.lx, z = c.pz + t.lz;
    t.mesh.position.set(x, 0, z);
    // t.inGallery: this tile is currently "lifted off" as a card in the phone gallery
    t.mesh.visible = !t.inGallery && Math.abs(x) < 20 && Math.abs(z) < 15.5;
    if (t.revealAt === undefined && introT >= 0) t.revealAt = 0.35 + Math.hypot(x, z * 1.3) * 0.06 + Math.random() * 0.12;
    if (introT >= 0) t.reveal = reduceMotion ? 1 : clamp((introT - t.revealAt) / 0.9, 0, 1);
    const isA = S.active && S.active === c;
    const liftT = t === hov ? 0.16 : (c === hovC ? 0.05 : (isA ? 0.06 : 0));
    t.lift = lerp(t.lift, liftT, 0.14);
    t.hi = lerp(t.hi, t === hov ? 1 : (isA ? 0.35 : 0), 0.15);
    t.dim = lerp(t.dim, dimFor(c.project), 0.1);
    t.u.uLift.value = t.lift; t.u.uHi.value = t.hi; t.u.uDim.value = t.dim;
    t.u.uReveal.value = easeOutCubic(t.reveal);
  }

  // hover pick
  if (S.ready && finePointer && S.mouse.inside && !S.dragging && frame % 2 === 0) {
    const t = pick(S.mouse.x, S.mouse.y);
    if (t !== S.hover) {
      S.hover = t;
      cursor.classList.toggle('tile', !!t);
      if (t) { cName.textContent = t.cluster.project.name; cCat.textContent = t.cluster.project.cats.map(catLabel).join(' · ') + ' — View'; }
    }
  } else if (!S.mouse.inside && S.hover) { S.hover = null; cursor.classList.remove('tile'); }

  // cursor follow
  cx = lerp(cx, S.mouse.x, 0.3); cy = lerp(cy, S.mouse.y, 0.3);
  cursor.style.transform = `translate3d(${cx}px, ${cy}px, 0)`;
  cursor.classList.toggle('off', !S.mouse.inside);

  // coords
  if (frame % 3 === 0) { coordX.textContent = S.off.x.toFixed(6); coordZ.textContent = (-S.off.y).toFixed(6); }

  renderer.render(scene, camera);
  frame++;
}

// ── mascot eyes ───────────────────────────────────────
const eyes = $('.mascot .eyes');
addEventListener('pointermove', (e) => {
  if (!eyes) return;
  const r = eyes.ownerSVGElement.getBoundingClientRect();
  const dx = e.clientX - (r.left + r.width / 2), dy = e.clientY - (r.top + r.height / 2);
  const a = Math.atan2(dy, dx), m = Math.min(1, Math.hypot(dx, dy) / 300);
  eyes.setAttribute('transform', `translate(${Math.cos(a) * 2 * m} ${Math.sin(a) * 1.6 * m})`);
}, { passive: true });

// ── UI content ────────────────────────────────────────
// ticker (studio news on the table; a project's disciplines and services inside a project on phones)
function setTicker(words) {
  const loop = words.length < 6 ? [...words, ...words, ...words] : words;
  $('#ticker').innerHTML = [...loop, ...loop].map((n) => `<span>${n}</span>`).join('');
}
setTicker(NEWS);

// filter counts + toggles
$$('.filters button').forEach((b) => {
  const cat = b.dataset.filter;
  b.querySelector('sup').textContent = PROJECTS.filter((p) => p.cats.includes(cat)).length;
  b.addEventListener('click', () => {
    S.filter = S.filter === cat ? null : cat;
    $$('.filters button').forEach((x) => x.setAttribute('aria-pressed', String(x.dataset.filter === S.filter)));
    interacted();
  });
});

// services (about)
$('#svc').innerHTML = Object.entries(SERVICES).map(([cat, list], gi) => `
  <div class="svc-group st" style="--i:${4 + gi}">
    <h3>${cat === 'Digital' ? 'Digital' : cat}</h3>
    <ul>${list.map((s) => `<li data-service="${s}">${s}<span>${PROJECTS.filter((p) => p.services.includes(s)).length}</span></li>`).join('')}</ul>
  </div>`).join('');
$$('#svc li').forEach((li) => {
  li.addEventListener('mouseenter', () => (S.service = li.dataset.service));
  li.addEventListener('mouseleave', () => (S.service = null));
});
$$('#p-about .st').forEach((el, i) => el.style.setProperty('--i', i));

// index
$('#ix-count').textContent = `${PROJECTS.length} projects`;
$('#ix-list').innerHTML = PROJECTS.map((p, i) => `
  <li><a class="ix-row" href="#/project/${p.slug}" data-slug="${p.slug}" style="--i:${i}">
    <span class="n">${String(p.n).padStart(2, '0')}</span><span class="t">${p.name}</span>
    <span class="c">${p.cats.map(catLabel).join(', ')}</span><span class="y">${p.year}</span>
  </a></li>`).join('');
$$('#p-index .st').forEach((el, i) => el.style.setProperty('--i', i));
const peek = $('#ix-peek'); const peekCache = new Map();
$$('.ix-row').forEach((a) => {
  const p = PROJECTS.find((x) => x.slug === a.dataset.slug);
  a.addEventListener('mouseenter', () => {
    S.highlight = p;
    const cl = nearestCluster(p); if (cl) flyTo(cl, { x: innerWidth < 860 ? 0 : innerWidth * 0.17 * worldPerPx(), z: 0 }, 900);
    if (!peekCache.has(p)) peekCache.set(p, p.images[0] || drawTile('wordmark', p, 440, 300, p.n * 13).toDataURL('image/jpeg', 0.85));
    peek.src = peekCache.get(p); peek.classList.add('on');
  });
  a.addEventListener('mousemove', (e) => { peek.style.left = e.clientX + 24 + 'px'; peek.style.top = e.clientY - 70 + 'px'; });
  a.addEventListener('mouseleave', () => { S.highlight = null; peek.classList.remove('on'); });
});

// contact
$('#ct-lines').innerHTML = `
  ${BRAND.phones.map((n) => `<a href="tel:${n.replace(/[^+\d]/g, '')}">${n}</a>`).join('')}
  <a href="mailto:${BRAND.email}">${BRAND.email}</a>
  <div class="soc">${BRAND.socials.map((s) => `<a href="${s.href}">${s.label}</a>`).join('')}</div>`;
$$('#p-contact .st').forEach((el, i) => el.style.setProperty('--i', i));
$('#ct-form').addEventListener('submit', (e) => {
  e.preventDefault();
  const f = e.target; let ok = true;
  $$('input[required]:not([type=radio])', f).forEach((i) => { const bad = !i.value.trim() || (i.type === 'email' && !/^\S+@\S+\.\S+$/.test(i.value)); i.classList.toggle('invalid', bad); if (bad) ok = false; });
  const budget = f.querySelector('input[name=budget]:checked');
  $('.budget', f).classList.toggle('invalid', !budget); if (!budget) ok = false;
  const msg = $('#form-msg');
  if (!ok) { msg.className = 'form-msg mono err'; msg.textContent = 'Please fill in the highlighted fields.'; return; }
  msg.className = 'form-msg mono ok'; msg.textContent = 'Thanks — we’ll be in touch within one business day.';
  f.reset();
});

// project panel
function renderProject(p, cl) {
  const idx = PROJECTS.indexOf(p);
  const prev = PROJECTS[mod(idx - 1, PROJECTS.length)], next = PROJECTS[mod(idx + 1, PROJECTS.length)];
  const pp = $('#pp');
  pp.innerHTML = `
    <div class="pp-top st"><span class="mono muted">Nº ${String(p.n).padStart(2, '0')} / ${PROJECTS.length} — ${p.sector}</span>
      <button class="pp-close" type="button" aria-label="Close project"><svg viewBox="0 0 14 14"><path d="M1 1l12 12M13 1L1 13"/></svg></button></div>
    <h2 class="pp-title st">${p.name}</h2>
    <p class="pp-head st">${p.headline}</p>
    <div class="chips st">${p.cats.map((c) => `<span class="chip on">${catLabel(c)}</span>`).join('')}${p.services.map((s) => `<span class="chip">${s}</span>`).join('')}</div>
    <p class="st">${p.blurb}</p>
    <dl class="pp-meta st"><dt>Year</dt><dd>${p.year}</dd><dt>Sector</dt><dd>${p.sector}</dd><dt>Result</dt><dd>${p.stat} ${p.statLabel.toLowerCase()}</dd></dl>
    <div class="pp-gallery st"></div>
    <nav class="pp-nav st"><a href="#/project/${prev.slug}"><span>← Previous</span><b>${prev.name}</b></a><a class="next" href="#/project/${next.slug}"><span>Next →</span><b>${next.name}</b></a></nav>`;
  $$('.st', pp).forEach((el, i) => el.style.setProperty('--i', i));
  $('.pp-close', pp).onclick = () => (location.hash = '#/');
  pp.scrollTop = 0;
  const gal = $('.pp-gallery', pp);
  const items = [...cl.tiles].sort((a, b) => (b.span - a.span));
  items.forEach((t, i) => {
    const fig = document.createElement('figure');
    fig.className = t.span > 1 ? 'w' : '';
    fig.style.setProperty('--ar', `${t.w} / ${t.h}`);
    const img = new Image(); img.alt = `${p.name} — ${t.kind}`; img.decoding = 'async';
    fig.appendChild(img); gal.appendChild(fig);
    setTimeout(() => {
      const s = 3;
      img.onload = () => requestAnimationFrame(() => { fig.classList.add('in'); img.classList.add('in'); });
      const real = imageFor(t);
      img.src = real || drawTile(t.kind, p, Math.round(t.w * PXU * s / 1.4), Math.round(t.h * PXU * s / 1.4), t.seed).toDataURL('image/jpeg', 0.9);
    }, 380 + i * 110);
  });
}

// ── phone project view ────────────────────────────────
// On phones a project opens as a full-screen gallery. Its cards lift off the
// floor one after another and fly up into a full / two-up / full column while
// the table fades out; closing flies each card back down onto its spot.
const M = { open: false, cl: null, items: [], timers: [], info: false, list: false };
const mgal = $('#mgal'), mgrid = $('#mgal-grid'), mscroll = $('#mgal-scroll');
const mInfo = $('#m-info'), mCard = $('#m-card'), mList = $('#m-list'), tkProj = $('#tk-proj');
const TILT = 34 * Math.PI / 180; // how far a card leans back while it still lies on the floor

// screen-space box of a tile on the bent floor (null when it isn't on screen)
function tileRect(t) {
  if (!t.mesh || t.reveal < 0.5) return null;
  const p = t.mesh.position, b = shared.uBend.value, hw = t.w / 2, hh = t.h / 2;
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  for (const [dx, dz] of [[-hw, -hh], [hw, -hh], [hw, hh], [-hw, hh]]) {
    const x = p.x + dx, z = p.z + dz;
    pv.set(x, t.lift - (x * x * BEND_X + z * z) * b, z).project(camera);
    if (pv.z > 1) return null;
    const sx = ((pv.x + 1) / 2) * innerWidth, sy = ((1 - pv.y) / 2) * innerHeight;
    x0 = Math.min(x0, sx); x1 = Math.max(x1, sx); y0 = Math.min(y0, sy); y1 = Math.max(y1, sy);
  }
  if (x1 < -innerWidth * 0.5 || x0 > innerWidth * 1.5 || y1 < 0 || y0 > innerHeight * 1.2) return null;
  return { x: x0, y: y0, w: x1 - x0, h: y1 - y0 };
}
// transform that puts a laid-out card (box `to`) over the floor tile (box `from`), leaning back like the floor
function onFloor(from, to) {
  const sx = from.w / to.width, sy = from.h / to.height / Math.cos(TILT);
  return `translate(${from.x - to.left}px, ${from.y - to.top}px) scale(${sx}, ${sy}) ` +
    `translateY(${to.height}px) perspective(${to.height * 2.4}px) rotateX(${TILT}rad) translateY(${-to.height}px)`;
}
function later(fn, ms) { M.timers.push(setTimeout(fn, ms)); }
function clearTimers() { M.timers.forEach(clearTimeout); M.timers = []; }

function paintCard(fig, t, p, r) {
  const src = imageFor(t);
  if (src) { const img = new Image(); img.alt = `${p.name}: ${t.kind}`; img.decoding = 'async'; img.src = src; fig.appendChild(img); return; }
  const dpr = Math.min(2, devicePixelRatio), w = Math.round(Math.min(900, r.width * dpr)), h = Math.round(Math.min(900, r.height * dpr));
  const cv = drawTile(t.kind, p, w, h, t.seed); cv.setAttribute('role', 'img'); cv.setAttribute('aria-label', `${p.name}: ${t.kind}`);
  fig.appendChild(cv);
}

function setInfo(on) {
  M.info = on; mCard.classList.toggle('on', on); mInfo.setAttribute('aria-expanded', String(on));
  if (on) { mCard.removeAttribute('inert'); setList(false); } else mCard.setAttribute('inert', '');
}
function setList(on) {
  M.list = on; mList.classList.toggle('on', on); tkProj.setAttribute('aria-expanded', String(on));
  if (on) { mList.removeAttribute('inert'); setInfo(false); } else mList.setAttribute('inert', '');
}
mInfo.addEventListener('click', () => setInfo(!M.info));
tkProj.addEventListener('click', () => setList(!M.list));
$('#hdr-toggle').addEventListener('click', () => { location.hash = document.body.dataset.view === 'home' ? '#/about' : '#/'; });

// ▾ switcher: every project, grouped by sector
(() => {
  const groups = new Map();
  PROJECTS.forEach((p) => { if (!groups.has(p.sector)) groups.set(p.sector, []); groups.get(p.sector).push(p); });
  let i = 0;
  $('#m-list-in').innerHTML = [...groups].map(([sector, list]) =>
    `<h3>${sector}</h3>${list.map((p) => `<a href="#/project/${p.slug}" data-slug="${p.slug}" style="--i:${i++}">${p.name}</a>`).join('')}`).join('');
  mList.addEventListener('click', (e) => { if (e.target.closest('a')) setList(false); });
})();

function openMobile(p, cl) {
  if (M.open && M.cl === cl) return;
  clearTimers();
  const switching = M.open;
  if (M.cl) M.cl.tiles.forEach((t) => (t.inGallery = false));
  M.open = true; M.cl = cl;
  S.vel.set(0, 0); S.fly = null;
  document.body.classList.remove('m-leaving');
  document.body.classList.add('m-project');
  mgal.removeAttribute('inert');
  setInfo(false); setList(false);

  // strip, switcher and info card
  $('#tk-name').textContent = p.name;
  setTicker([...p.cats.map(catLabel), ...p.services]);
  $$('a', mList).forEach((a) => (a.dataset.slug === p.slug ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current')));
  mCard.innerHTML = `<h2>${p.name}</h2><p>${p.blurb}</p><p class="mc-meta">${p.year} · ${p.sector} · ${p.stat} ${p.statLabel.toLowerCase()}</p>`;

  // lay the cards out in their final full / two-up / full rhythm first, then measure
  mgrid.innerHTML = ''; mscroll.scrollTop = 0;
  const n = cl.tiles.length;
  M.items = cl.tiles.map((t, i) => {
    let full = i % 3 === 0;
    if (!full && i % 3 === 1 && i === n - 1) full = true; // a lone half card at the end becomes full width
    const fig = document.createElement('figure');
    fig.className = 'mg-item' + (full ? ' f' : '');
    mgrid.appendChild(fig);
    return { t, fig };
  });
  const rects = M.items.map((it) => it.fig.getBoundingClientRect());
  M.items.forEach((it, i) => {
    paintCard(it.fig, it.t, p, rects[i]);
    const from = switching || reduceMotion ? null : tileRect(it.t);
    it.fig.style.transition = 'none';
    it.fig.style.transform = from ? onFloor(from, rects[i]) : `translateY(${Math.round(innerHeight * 0.55)}px) scale(0.94)`;
    it.fig.style.opacity = from ? '1' : '0';
  });
  cl.tiles.forEach((t) => (t.inGallery = true));
  requestAnimationFrame(() => requestAnimationFrame(() => {
    M.items.forEach((it, i) => {
      const d = i * 75;
      it.fig.style.transition = `transform 1s var(--ease) ${d}ms, opacity 0.45s ${d}ms`;
      it.fig.style.transform = 'none'; it.fig.style.opacity = '1';
    });
  }));
}

function closeMobile(instant = false) {
  if (!M.open) return;
  clearTimers();
  M.open = false;
  setInfo(false); setList(false);
  mgal.setAttribute('inert', '');
  setTicker(NEWS);
  const cl = M.cl, items = M.items;
  const finish = () => {
    document.body.classList.remove('m-project', 'm-leaving');
    mgrid.innerHTML = ''; M.items = []; M.cl = null;
    cl.tiles.forEach((t) => (t.inGallery = false));
  };
  if (instant || reduceMotion) { finish(); return; }
  document.body.classList.add('m-leaving');
  // each card flies from wherever it sits in the column back down onto its floor tile (last card first)
  items.forEach((it, i) => {
    const box = it.fig.getBoundingClientRect();
    const to = tileRect(it.t);
    const d = (items.length - 1 - i) * 55;
    it.fig.style.transition = `transform 0.95s var(--ease) ${d}ms, opacity 0.25s ${d + (to ? 820 : 450)}ms`;
    it.fig.style.transform = to ? onFloor(to, box) : `translateY(${Math.round(innerHeight * 0.6)}px) scale(0.9)`;
    it.fig.style.opacity = '0';
  });
  const land = 900 + (items.length - 1) * 55;
  later(() => cl.tiles.forEach((t) => (t.inGallery = false)), land);
  later(finish, land + 320);
}

// ── router ────────────────────────────────────────────
const panels = { about: $('#p-about'), index: $('#p-index'), contact: $('#p-contact'), project: $('#p-project') };
function setPanel(name, open) {
  const el = panels[name];
  el.classList.toggle('is-open', open);
  if (open) el.removeAttribute('inert'); else el.setAttribute('inert', '');
}
function route() {
  const [a, b] = location.hash.replace(/^#\/?/, '').split('/');
  const view = a || 'home';
  const phoneProject = view === 'project' && !!b && isMobile();
  document.body.dataset.view = view;
  Object.keys(panels).forEach((k) => setPanel(k, k === view && !(k === 'project' && phoneProject)));
  $$('[data-nav]').forEach((n) => (n.dataset.nav === view ? n.setAttribute('aria-current', 'page') : n.removeAttribute('aria-current')));
  $('#hdr-toggle').setAttribute('aria-label', view === 'home' ? 'About' : 'Close');
  S.highlight = null; S.service = null; peek.classList.remove('on');
  if (view === 'project' && b) {
    const p = PROJECTS.find((x) => x.slug === b);
    if (!p) { location.hash = '#/'; return; }
    const cl = S.pendingCluster && S.pendingCluster.project === p ? S.pendingCluster : nearestCluster(p);
    S.pendingCluster = null; S.active = cl;
    document.title = `${p.name} – ${FULL}`;
    if (phoneProject) { openMobile(p, cl); return; }
    closeMobile(true);
    renderProject(p, cl);
    requestAnimationFrame(() => { S.zoomT = baseZoom() * 0.8; flyTo(cl, panelShiftWorld()); });
  } else {
    closeMobile();
    if (S.active && !isMobile()) S.zoomT = baseZoom();
    S.active = null;
    document.title = view === 'home' ? FULL : `${view[0].toUpperCase() + view.slice(1)} – ${FULL}`;
  }
}
addEventListener('hashchange', route);
// switching between phone and desktop widths with a project open swaps gallery ⇄ side panel
mobileMQ.addEventListener('change', () => { if (S.ready || document.body.classList.contains('ready')) route(); });

// ── loader ────────────────────────────────────────────
function startGlobe() {
  const cv = $('#globe'); const ctx = cv.getContext('2d');
  const dpr = Math.min(2, devicePixelRatio), S0 = 240, R0 = 92;
  cv.width = S0 * dpr; cv.height = S0 * dpr; ctx.scale(dpr, dpr);
  const cols = ['#7B6DFF', '#C6FF3D', '#FF6FB5', '#FFFDDB'];
  let raf, run = true;
  const proj = (lat, lon, rot) => {
    const cl = Math.cos(lat);
    const x = cl * Math.sin(lon + rot), y = Math.sin(lat), z = cl * Math.cos(lon + rot);
    const tl = 0.42, y2 = y * Math.cos(tl) - z * Math.sin(tl), z2 = y * Math.sin(tl) + z * Math.cos(tl);
    return [S0 / 2 + x * R0, S0 / 2 - y2 * R0, z2];
  };
  function draw(t) {
    if (!run) return;
    const time = t / 1000, rot = time * 0.6;
    ctx.clearRect(0, 0, S0, S0);
    const g = ctx.createRadialGradient(S0 / 2, S0 / 2, R0 * 0.6, S0 / 2, S0 / 2, R0 * 1.25);
    g.addColorStop(0, 'rgba(255,253,219,0.04)'); g.addColorStop(1, 'rgba(255,253,219,0)');
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(S0 / 2, S0 / 2, R0 * 1.25, 0, 7); ctx.fill();
    const paths = {};
    const seg = (a, b, lat) => {
      const front = a[2] + b[2] > 0;
      const band = mod(Math.floor((lat * 57.3 + 90 + time * 40) / 34), 4);
      const key = (front ? 'f' : 'b') + band;
      (paths[key] ||= new Path2D());
      paths[key].moveTo(a[0], a[1]); paths[key].lineTo(b[0], b[1]);
    };
    for (let i = 0; i < 24; i++) {
      const lon = (i / 24) * Math.PI * 2; let prev = null;
      for (let j = 0; j <= 36; j++) { const lat = -Math.PI / 2 + (j / 36) * Math.PI; const p = proj(lat, lon, rot); if (prev) seg(prev, p, lat); prev = p; }
    }
    for (let k = -5; k <= 5; k++) {
      const lat = (k / 6) * (Math.PI / 2); let prev = null;
      for (let j = 0; j <= 48; j++) { const lon = (j / 48) * Math.PI * 2; const p = proj(lat, lon, rot); if (prev) seg(prev, p, lat); prev = p; }
    }
    ctx.lineWidth = 0.8;
    for (const [k, p] of Object.entries(paths)) {
      ctx.strokeStyle = cols[+k[1]];
      ctx.globalAlpha = k[0] === 'f' ? 0.9 : 0.12;
      ctx.stroke(p);
    }
    ctx.globalAlpha = 1;
    raf = requestAnimationFrame(draw);
  }
  raf = requestAnimationFrame(draw);
  return () => { run = false; cancelAnimationFrame(raf); };
}

function typeLoaderName() {
  const el = $('.ld-logo .w'); const name = BRAND.name; let i = 0;
  if (reduceMotion) { el.textContent = name; return; }
  const t = setInterval(() => { el.textContent = name.slice(0, ++i); if (i >= name.length) clearInterval(t); }, 120);
}

async function boot() {
  typeLoaderName();
  const stopGlobe = startGlobe();
  const pctEl = $('#ld-pct');
  let shown = 0, real = 0;
  const counter = setInterval(() => { shown = Math.min(real, shown + 2); pctEl.textContent = String(Math.floor(shown)).padStart(3, '0'); }, 16);

  const fontLoads = ['700 40px "Bricolage Grotesque"', '400 40px "Instrument Serif"', 'italic 400 40px "Instrument Serif"', '500 40px Inter', '600 40px Inter', '500 40px "Roboto Mono"', '800 40px Syne']
    .map((f) => document.fonts.load(f));
  await Promise.race([Promise.all(fontLoads), new Promise((r) => setTimeout(r, 3500))]);
  real = 12;

  for (let i = 0; i < tiles.length; i++) {
    makeMesh(tiles[i]);
    if (i % 6 === 5) { real = 12 + (i / tiles.length) * 80; await new Promise((r) => setTimeout(r, 0)); }
  }
  // warm GPU uploads
  renderer.compile(scene, camera);
  renderer.render(scene, camera);
  real = 100;
  await new Promise((r) => { const w = () => (shown >= 100 ? r() : setTimeout(w, 30)); w(); });
  clearInterval(counter);
  await new Promise((r) => setTimeout(r, 250));

  $('#loader').classList.add('done');
  setTimeout(stopGlobe, 1300);
  document.body.classList.add('ready');
  S.introStart = performance.now();
  S.lastInteract = performance.now();
  setTimeout(() => { S.ready = true; }, 600);
  route();
}

requestAnimationFrame(tick);
boot();
