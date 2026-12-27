// Finds solids that are built inside out, in every prop at every setting the worlds use and in every model in the
// Model Database.
//
//   node tools/check-winding.mjs [--shard 1/4] [--src <folder>] [--where] [name,name]
//
// An inside-out solid does not vanish. Its near wall is culled and what shows is the far inner wall, lit by
// normals that point the wrong way, so it reads as DARK: a stem gone black on its sunny side, a limb that looks
// like a string of beads. No count of triangles or of open edges sees it. This takes each connected piece of each
// mesh and asks for its signed volume. Flat and open pieces have no inside and are skipped.
const canvasContext = new Proxy({}, {
  get(target, key) {
    if (key === 'measureText') return (text) => ({ width: String(text).length * 9 });
    if (key === 'createLinearGradient' || key === 'createRadialGradient' || key === 'createConicGradient') return () => ({ addColorStop() {} });
    if (key === 'createPattern') return () => ({});
    if (key === 'createImageData') return (w, h) => ({ width: w, height: h, data: new Uint8ClampedArray(w * h * 4) });
    if (key === 'getImageData') return (x, y, w, h) => ({ width: w, height: h, data: new Uint8ClampedArray(w * h * 4) });
    if (key in target) return target[key];
    return () => {};
  },
  set(target, key, value) { target[key] = value; return true; },
});
globalThis.document = {
  createElement: () => ({ width: 0, height: 0, style: {}, getContext: () => canvasContext, addEventListener() {}, setAttribute() {}, appendChild() {} }),
  createElementNS: () => ({ style: {}, addEventListener() {}, removeEventListener() {}, setAttribute() {} }),
  body: { appendChild() {} },
};
globalThis.HTMLCanvasElement = class {};
globalThis.window = globalThis;
globalThis.Image = class { addEventListener() {} set src(value) {} };
try { globalThis.localStorage = { getItem: () => null, setItem() {} }; } catch { /* node 22 has its own */ }

import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const args = process.argv.slice(2);
const take = (flag) => { const i = args.indexOf(flag); return i < 0 ? null : args.splice(i, 2)[1]; };
const where = args.includes('--where') && args.splice(args.indexOf('--where'), 1); // print each inside-out piece: how many triangles, how big, and where
const [part, parts] = (take('--shard') || '1/1').split('/').map(Number);
const SRC = resolve(take('--src') || resolve(fileURLToPath(import.meta.url), '../../src'));
const only = args.flatMap((a) => a.split(',')).filter(Boolean);

const THREE = await import(new URL('../node_modules/three/build/three.module.js', import.meta.url));
const { buildProp } = await import(`${SRC}/props/index.js`);
const { PRESET_WORLDS, buildPresetWorldRecords } = await import(`${SRC}/WorldPresets.js`);
const { MODELS } = await import(`${SRC}/models/catalog.js`);
const { buildCatalogModel } = await import(`${SRC}/models/index.js`);

const jobs = new Map();
for (const world of Object.keys(PRESET_WORLDS)) {
  for (const r of buildPresetWorldRecords(world, { groundHeightAt: () => 0 }).records) {
    if (r.kind === 'preset-prop' && !/^(trail-|welcome-|activity-|tutorial-|code-|block-|info-)/.test(r.prop)) {
      const shape = JSON.stringify(Object.entries(r.options || {}).filter(([k]) => !/seed|color|tint|text|title|name/i.test(k)));
      const key = `${r.prop} ${shape}`; if (!jobs.has(key)) jobs.set(key, { name: r.prop, world, make: () => buildProp(r.prop, r.options) });
    }
  }
}
for (const m of MODELS) if (!m.prop) jobs.set(`model ${m.id}`, { name: `model:${m.id}`, model: m });

function pieces(mesh) {
  const g = mesh.geometry; const p = g.attributes.position; if (!p || p.count > 400000) return [];
  const idx = g.index; const n = (idx ? idx.count : p.count) / 3; const at = (i) => (idx ? idx.getX(i) : i);
  const weld = new Map(); const id = new Int32Array(p.count); const parent = [];
  for (let i = 0; i < p.count; i++) { const k = `${Math.round(p.getX(i) * 2000)},${Math.round(p.getY(i) * 2000)},${Math.round(p.getZ(i) * 2000)}`; let w = weld.get(k); if (w === undefined) { w = weld.size; weld.set(k, w); parent.push(w); } id[i] = w; }
  const find = (a) => { while (parent[a] !== a) { parent[a] = parent[parent[a]]; a = parent[a]; } return a; };
  for (let t = 0; t < n; t++) { const a = find(id[at(t * 3)]), b = find(id[at(t * 3 + 1)]), c = find(id[at(t * 3 + 2)]); parent[b] = a; parent[find(c)] = a; }
  const out = new Map(); const A = new THREE.Vector3(), B = new THREE.Vector3(), C = new THREE.Vector3(), N = new THREE.Vector3();
  for (let t = 0; t < n; t++) {
    const ia = at(t * 3), ib = at(t * 3 + 1), ic = at(t * 3 + 2); const root = find(id[ia]);
    let o = out.get(root); if (!o) { o = { v: 0, area: 0, n: 0, sum: new THREE.Vector3(), flux: new THREE.Vector3(), edges: new Map(), box: new THREE.Box3() }; out.set(root, o); }
    A.fromBufferAttribute(p, ia); B.fromBufferAttribute(p, ib); C.fromBufferAttribute(p, ic);
    N.crossVectors(B.clone().sub(A), C.clone().sub(A)); const area = N.length() / 2; if (!(area > 0)) continue;
    o.v += A.dot(N) / 6; o.flux.add(N.multiplyScalar(1 / 6)); o.area += area; o.n += 1; o.box.expandByPoint(A).expandByPoint(B).expandByPoint(C); o.sum.add(A).add(B).add(C);
    for (const [x, y] of [[id[ia], id[ib]], [id[ib], id[ic]], [id[ic], id[ia]]]) { const k = x < y ? `${x}_${y}` : `${y}_${x}`; o.edges.set(k, (o.edges.get(k) || 0) + 1); }
  }
  return [...out.values()].map((o) => { const c = o.sum.multiplyScalar(1 / Math.max(1, o.n * 3)); let open = 0; for (const e of o.edges.values()) if (e === 1) open++; return { q: (o.v - c.dot(o.flux)) / o.area ** 1.5, area: o.area, n: o.n, box: o.box, open: open / Math.max(1, o.edges.size) }; });
}

const list = [...jobs.values()].filter((j) => !only.length || only.includes(j.name) || only.includes(j.name.replace('model:', ''))).filter((_, i) => i % parts === part - 1);
const bad = new Map(); let built = 0;
for (const job of list) {
  let root;
  try { root = job.model ? await buildCatalogModel(job.model.id) : job.make(); } catch (error) { console.log(`could not build ${job.name}: ${error.message.slice(0, 90)}`); continue; }
  if (!root) continue; built += 1; root.updateMatrixWorld(true);
  let wrong = 0, all = 0, count = 0;
  root.traverse((o) => {
    if (!o.isMesh || Array.isArray(o.material) || o.material.side !== THREE.FrontSide) return;
    const flip = o.matrixWorld.determinant() < 0 ? -1 : 1;
    for (const c of pieces(o)) { all += c.area; if (c.n >= 8 && c.open < 0.25 && c.q * flip < -0.0004) { wrong += c.area; count += 1; if (where) { const z = c.box.getSize(new THREE.Vector3()), m = c.box.getCenter(new THREE.Vector3()); console.log(`  ${job.name} ${o.name || ''} ${c.n} tris, ${z.toArray().map((v) => v.toFixed(2)).join(' x ')} at ${m.toArray().map((v) => v.toFixed(1)).join(', ')}  q ${c.q.toFixed(4)} open ${c.open.toFixed(2)}`); } } }
  });
  const old = bad.get(job.name); if (count && (!old || old.wrong < wrong)) bad.set(job.name, { wrong, share: wrong / all, count, world: job.world });
}
for (const [name, b] of [...bad].sort((x, y) => y[1].share - x[1].share)) console.log(`${String(Math.round(b.share * 100)).padStart(3)}%  ${String(b.count).padStart(4)} pieces  ${name}${b.world ? `  (${b.world})` : ''}`);
console.log(`${built} built, ${bad.size} with something inside out`);
