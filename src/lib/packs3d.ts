// The interactive packs in Our Range: every product as its real 3D pack, the client's zip pouch or the carton box
// (public/models/pouch.glb, box.glb, made by blender/export_models.py from the same models as every Blender render on
// the site), wearing its own front and back art (public/models/pack/<slug>-<face>.webp), standing in its own studio
// mockup scene (the Mockup ZIP photo with its pack removed) exactly where the photographed pack stood.
//
// One WebGL renderer serves every pack on the page (one GPU context however many packs there are): each pack has its
// own 2D canvas at the screen's own pixel density, and the shared renderer draws that pack supersampled (2x2 the
// canvas's pixels) and scales the frame down into it with high-quality filtering, so the fine print on the backs keeps
// clean, sharp edges. Textures match the screen: the source's full resolution (up to 2465 px tall) from 880 px wide up,
// 1536 px on phones; they are decoded off the main thread (ImageBitmap) as soon as the page has loaded. A pack is first
// drawn (its art sent to the GPU) in idle time when it comes within 1.5 screens of the viewport, and again only while
// it turns or when its canvas is resized, so a still page costs nothing; packs far off screen give their textures back
// to the GPU (their picture stays in the canvas; the art uploads again by itself the next time the pack is drawn).
// Light and tone: the site's studio (as src/lib/stage3d.ts and blender/rr.py): warm key top left, cool fill right, a rim.
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { bestOf } from './formats';

export type PackShape = 'pouch' | 'box';
/** Where a pack stands in its frame, as shares of the frame: its centre across, its base down, its height. */
export type Place = { cx: number; base: number; fill: number };
const D = Math.PI / 180;
/** The view of every pack: lens, a slight look down, the resting turn (a little of the side shows, for depth: the boxes
 *  turned like the photographed ones, their left side panel showing) and the time a half turn takes; the default place
 *  when a pack has none of its own. */
export const VIEW = { fov: 22, elev: 4, rest: { pouch: -14, box: 20 } as Record<PackShape, number>, turn: 0.95, place: { cx: 0.5, base: 0.9, fill: 0.78 } as Place };
const CREAM = 0xf6e3c4;

type Hooks = { onReady: () => void; onTurned: (back: boolean) => void; onLost: () => void };
type View = {
  canvas: HTMLCanvasElement; ctx: CanvasRenderingContext2D; pivot: THREE.Group; shadow: THREE.Mesh; height: number; place: Place;
  rest: number; yaw: number; from: number; to: number; t0: number; dur: number; turning: boolean; back: boolean; hooks: Hooks;
  textures: THREE.Texture[]; ready: boolean; near: boolean; drawn: boolean;
};
export type PackHandle = { turn: (back: boolean, instant?: boolean) => void; dispose: () => void };

let shared: {
  renderer: THREE.WebGLRenderer; scene: THREE.Scene; camera: THREE.PerspectiveCamera; views: Set<View>; raf: number;
  bw: number; bh: number; aniso: number;
} | null = null;
const loader = new GLTFLoader();
const models = new Map<PackShape, Promise<THREE.Object3D>>();
const texLoader = new THREE.TextureLoader();
const bitmaps = typeof createImageBitmap === 'function'
  ? new THREE.ImageBitmapLoader().setOptions({ imageOrientation: 'none', premultiplyAlpha: 'none' }) : null;
/** Which texture set suits this screen: the full-resolution one from 880 px wide, the 1536 px one on phones. */
const SET = () => (window.innerWidth >= 880 ? '' : '-m');
const SS = 2;                                              // supersampling: 2x2 render pixels per canvas pixel
const MAX_RENDER = 7.5e6;                                  // render pixels at most (big screens fall back towards 1.5x)
let mask: Promise<THREE.Texture> | null = null;

/** Samples the art a mip level finer than WebGL picks by itself: with the 2x2 supersampling that averages it back, the
 *  small print stays crisp without shimmering as the pack turns. */
const crisp = (sh: { fragmentShader: string }) => {
  sh.fragmentShader = sh.fragmentShader.replace('#include <map_fragment>', THREE.ShaderChunk.map_fragment.replace('texture2D( map, vMapUv )', 'texture2D( map, vMapUv, -1.0 )'));
};

/** A soft contact shadow, a touch to the right (the scenes are lit from the left). */
function blobShadow(w: number, d: number, opacity: number) {
  const c = document.createElement('canvas'); c.width = c.height = 128;
  const g = c.getContext('2d')!; const grad = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  grad.addColorStop(0, 'rgba(70,44,24,1)'); grad.addColorStop(0.45, 'rgba(70,44,24,.5)'); grad.addColorStop(1, 'rgba(70,44,24,0)');
  g.fillStyle = grad; g.fillRect(0, 0, 128, 128);
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), transparent: true, opacity, depthWrite: false }));
  m.rotation.x = -Math.PI / 2; m.position.set(1.2, 0.02, -0.8); m.renderOrder = -1;
  return m;
}

function getShared() {
  if (shared) return shared;
  const renderer = new THREE.WebGLRenderer({ canvas: document.createElement('canvas'), antialias: true, alpha: true, powerPreference: 'high-performance' });
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.NeutralToneMapping; renderer.toneMappingExposure = 1.12;
  renderer.setClearColor(0x000000, 0); renderer.setPixelRatio(1);
  const scene = new THREE.Scene();
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture; scene.environmentIntensity = 0.55;
  const light = (color: number, intensity: number, from: [number, number, number]) => { const l = new THREE.DirectionalLight(color, intensity); l.position.set(...from); scene.add(l); };
  light(0xfff0dc, 2.6, [-34, 42, 26]); light(0xe8efff, 0.5, [40, 14, 18]); light(0xfff6ea, 0.9, [10, 26, -36]);
  const camera = new THREE.PerspectiveCamera(VIEW.fov, 1.5, 1, 1000);
  renderer.domElement.addEventListener('webglcontextlost', () => { for (const v of shared?.views ?? []) v.hooks.onLost(); });
  shared = { renderer, scene, camera, views: new Set(), raf: 0, bw: 0, bh: 0, aniso: Math.min(16, renderer.capabilities.getMaxAnisotropy()) };
  return shared;
}

const loadModel = (shape: PackShape) => {
  if (!models.has(shape)) models.set(shape, loader.loadAsync(`/models/${shape}.glb`).then(g => g.scene));
  return models.get(shape)!;
};
/** Texture downloads go through one queue, a few at a time, in the order the packs ask (their order on the page), so
 *  the packs near the top are ready first instead of all ten sharing the bandwidth. */
const QUEUE: (() => void)[] = []; let active = 0; const LIMIT = 3;
const queued = <T,>(job: () => Promise<T>) => new Promise<T>((resolve, reject) => {
  const run = () => { active++; job().then(resolve, reject).finally(() => { active--; QUEUE.shift()?.(); }); };
  if (active < LIMIT) run(); else QUEUE.push(run);
});
const loadTex = (url: string, color = true): Promise<THREE.Texture> => queued(() => bestOf(url).then(u => loadTexNow(u, color)));
const loadTexNow = (url: string, color: boolean): Promise<THREE.Texture> => {
  const done = (t: THREE.Texture) => {
    t.flipY = false; t.anisotropy = getShared().aniso;                      // glTF UVs, so no flip
    if (color) t.colorSpace = THREE.SRGBColorSpace;
    t.needsUpdate = true; return t;
  };
  if (bitmaps) return bitmaps.loadAsync(url).then(b => done(new THREE.Texture(b as unknown as HTMLImageElement)))
    .catch(() => texLoader.loadAsync(url).then(done));                     // decoded off the main thread, else as usual
  return texLoader.loadAsync(url).then(done);
};
const loadMask = () => (mask ??= loadTex('/models/pouch-mask.png', false));

const ease = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

/** Draws one pack into its own canvas: rendered at SS x the canvas's pixels (the screen's own density), then scaled
 *  down into it with high-quality filtering. */
function draw(v: View) {
  const s = getShared(); const { renderer, scene, camera } = s;
  const dpr = Math.min(3, Math.max(1, window.devicePixelRatio || 1));
  const cw = Math.round(v.canvas.clientWidth * dpr), ch = Math.round(v.canvas.clientHeight * dpr);
  if (!cw || !ch) return;
  const ss = Math.max(1.5, Math.min(SS, Math.sqrt(MAX_RENDER / (cw * ch))));
  const w = Math.round(cw * ss), h = Math.round(ch * ss);
  if (v.canvas.width !== cw || v.canvas.height !== ch) { v.canvas.width = cw; v.canvas.height = ch; }
  if (s.bw < w || s.bh < h) { s.bw = Math.max(s.bw, w); s.bh = Math.max(s.bh, h); renderer.setSize(s.bw, s.bh, false); }
  // framing: the pack fills place.fill of the frame's height, its base place.base of the way down, its centre at place.cx
  const { cx, base, fill } = v.place, aspect = w / h;
  const F = v.height / fill, ty = (base - 0.5) * F, tx = -(cx - 0.5) * F * aspect;
  const dist = F / 2 / Math.tan(VIEW.fov * D / 2);
  camera.fov = VIEW.fov; camera.aspect = aspect; camera.updateProjectionMatrix();
  camera.position.set(tx, ty + Math.sin(VIEW.elev * D) * dist, Math.cos(VIEW.elev * D) * dist); camera.lookAt(tx, ty, 0);
  v.pivot.rotation.y = v.yaw * D;
  scene.add(v.pivot, v.shadow);
  renderer.setViewport(0, 0, w, h); renderer.setScissor(0, 0, w, h); renderer.setScissorTest(true);
  renderer.render(scene, camera);
  scene.remove(v.pivot, v.shadow);
  v.ctx.clearRect(0, 0, cw, ch);
  v.ctx.imageSmoothingEnabled = true; v.ctx.imageSmoothingQuality = 'high';
  v.ctx.drawImage(renderer.domElement, 0, s.bh - h, w, h, 0, 0, cw, ch);  // the GL viewport sits at the bottom left
  v.drawn = true;
  if (!v.near && !v.turning) v.textures.forEach(t => t.dispose());       // far off screen: give the GPU memory back
}

function tick(now: number) {
  const s = getShared(); let more = false;
  for (const v of s.views) {
    if (!v.turning) continue;
    const t = Math.min(1, (now - v.t0) / (v.dur * 1000));
    v.yaw = v.from + (v.to - v.from) * ease(t);
    if (t >= 1) v.turning = false;
    draw(v);
    if (!v.turning) v.hooks.onTurned(v.back); else more = true;
  }
  s.raf = more ? requestAnimationFrame(tick) : 0;
}

/** Mounts one pack on `canvas`. Its side is turned with handle.turn(back): a half turn about its upright axis. */
export function mountPack(canvas: HTMLCanvasElement, slug: string, shape: PackShape, hooks: Hooks, place: Place = VIEW.place): PackHandle {
  let s: ReturnType<typeof getShared>;
  try { s = getShared(); } catch { hooks.onLost(); return { turn: () => {}, dispose: () => {} }; }
  const ctx = canvas.getContext('2d', { alpha: true })!;
  // development only: ?packrest=<degrees> poses every pack at that turn (to check depth and art mid-turn in screenshots)
  const dev = process.env.NODE_ENV !== 'production' ? Number(new URLSearchParams(location.search).get('packrest') ?? NaN) : NaN;
  const v: View = { canvas, ctx, pivot: new THREE.Group(), shadow: blobShadow(shape === 'box' ? 25 : 22, shape === 'box' ? 11 : 8.5, 0.42), place,
    height: 23, rest: VIEW.rest[shape], yaw: VIEW.rest[shape], from: VIEW.rest[shape], to: VIEW.rest[shape], t0: 0, dur: VIEW.turn, turning: false, back: false, hooks, textures: [], ready: false, near: false, drawn: false };
  let disposed = false;
  const ro = new ResizeObserver(() => { if (v.ready && v.drawn && !v.turning) draw(v); });
  const first = () => {                                                  // the first draw, in idle time: then it shows
    if (disposed || v.drawn || !v.ready) return;
    draw(v); if (v.drawn) hooks.onReady();
  };
  const io = new IntersectionObserver(([e]) => {                         // near the screen: keep the art on the GPU
    v.near = e.isIntersecting;
    if (v.near && !v.drawn) ('requestIdleCallback' in window ? requestIdleCallback(first, { timeout: 250 }) : setTimeout(first, 50));
    else if (!v.near && v.ready && !v.turning) v.textures.forEach(t => t.dispose());
  }, { rootMargin: '150% 0px' });
  const faces = shape === 'box' ? ['front', 'back', 'side'] : ['front', 'back'];
  const set = SET();
  Promise.all([loadModel(shape), ...faces.map(f => loadTex(`/models/pack/${slug}-${f}${set}.webp`)), shape === 'pouch' ? loadMask() : Promise.resolve(null)])
    .then(([src, ...rest]) => {
      if (disposed) { rest.forEach(t => (t as THREE.Texture | null)?.dispose()); return; }
      const maps = Object.fromEntries(faces.map((f, i) => [f, rest[i] as THREE.Texture]));
      const cut = rest[faces.length] as THREE.Texture | null;
      v.textures = faces.map(f => maps[f]);
      const model = (src as THREE.Object3D).clone(true);
      model.traverse(o => {
        const m = o as THREE.Mesh; if (!m.isMesh) return;
        const mats = (Array.isArray(m.material) ? m.material : [m.material]).map(mt => {
          const x = (mt as THREE.MeshStandardMaterial).clone();
          x.name = x.name.replace(/\.\d+$/, '');                   // Blender's .001 suffixes, should any slip through
          if (maps[x.name]) { x.map = maps[x.name]; x.color.set(0xffffff); x.onBeforeCompile = crisp; }
          else if (x.name === 'edge') x.color.set(CREAM);
          if (cut) { x.alphaMap = cut; x.alphaTest = 0.5; x.alphaToCoverage = true; }   // the pouch's die-cut
          x.roughness = 0.55; x.envMapIntensity = 1; return x;
        });
        m.material = Array.isArray(m.material) ? mats : mats[0];
      });
      v.height = new THREE.Box3().setFromObject(model).max.y;
      v.pivot.add(model); s.views.add(v); v.ready = true;
      if (!Number.isNaN(dev)) v.yaw = dev;
      ro.observe(canvas); io.observe(canvas);
      // drawn (and shown) as soon as its art is in, in idle time, near the screen or not: no pack ever shows its scene
      // empty while scrolling; a pack far off screen releases its textures right after (draw does that)
      ('requestIdleCallback' in window ? requestIdleCallback(first, { timeout: 400 }) : setTimeout(first, 50));
    })
    .catch(() => { if (!disposed) hooks.onLost(); });
  return {
    turn(back, instant = false) {
      if (!v.ready || back === v.back && !v.turning) return;
      v.back = back; v.from = v.yaw; v.to = v.rest + (back ? 180 : 0);
      if (instant) { v.yaw = v.to; v.turning = false; if (v.drawn) draw(v); hooks.onTurned(back); return; }
      v.t0 = performance.now(); v.dur = VIEW.turn * Math.abs(v.to - v.from) / 180; v.turning = true;
      if (!s.raf) s.raf = requestAnimationFrame(tick);
    },
    dispose() {
      disposed = true; ro.disconnect(); io.disconnect(); s.views.delete(v);
      v.textures.forEach(t => t.dispose());
      v.pivot.traverse(o => { const m = o as THREE.Mesh; if (m.isMesh) (Array.isArray(m.material) ? m.material : [m.material]).forEach(x => x.dispose()); });
    },
  };
}
