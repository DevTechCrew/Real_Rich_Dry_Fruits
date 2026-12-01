// The interactive packs in Our Range (Dec 2026 change request): every product as its real 3D pack, the client's zip
// pouch or the carton box (public/models/pouch.glb, box.glb, made by blender/export_models.py from the same models as
// every Blender render on the site), wearing its own front and back art (public/models/pack/<slug>-<face>.webp).
//
// One WebGL renderer serves every pack on the page (one GPU context however many packs there are): each pack has its
// own 2D canvas, and the shared renderer draws that pack and copies the frame into it. A pack is drawn once when it
// appears, and again only while it turns or when its canvas is resized, so a still page costs nothing.
// Light and tone: the site's studio (as src/lib/stage3d.ts and blender/rr.py): warm key top left, cool fill right, a rim.
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';

export type PackShape = 'pouch' | 'box';
const D = Math.PI / 180;
/** The view of every pack: lens, a slight look down, the resting turn (a little of the side shows, for depth), the share
 *  of the frame's height the pack fills and where its base stands, and the time a half turn takes. */
export const VIEW = { fov: 22, elev: 5, rest: -14, fill: 0.78, base: 0.9, turn: 0.95 };
const CREAM = 0xf6e3c4;

type Hooks = { onReady: () => void; onTurned: (back: boolean) => void; onLost: () => void };
type View = {
  canvas: HTMLCanvasElement; ctx: CanvasRenderingContext2D; pivot: THREE.Group; shadow: THREE.Mesh; height: number;
  yaw: number; from: number; to: number; t0: number; dur: number; turning: boolean; back: boolean; hooks: Hooks;
  textures: THREE.Texture[]; ready: boolean;
};
export type PackHandle = { turn: (back: boolean, instant?: boolean) => void; dispose: () => void };

let shared: {
  renderer: THREE.WebGLRenderer; scene: THREE.Scene; camera: THREE.PerspectiveCamera; views: Set<View>; raf: number;
  bw: number; bh: number; aniso: number;
} | null = null;
const loader = new GLTFLoader();
const models = new Map<PackShape, Promise<THREE.Object3D>>();
const texLoader = new THREE.TextureLoader();
let mask: Promise<THREE.Texture> | null = null;

/** Samples the art a little finer than WebGL picks by itself, so the small print on the packs stays crisp. */
const crisp = (sh: { fragmentShader: string }) => {
  sh.fragmentShader = sh.fragmentShader.replace('#include <map_fragment>', THREE.ShaderChunk.map_fragment.replace('texture2D( map, vMapUv )', 'texture2D( map, vMapUv, -0.7 )'));
};

function blobShadow(w: number, d: number, opacity: number) {
  const c = document.createElement('canvas'); c.width = c.height = 128;
  const g = c.getContext('2d')!; const grad = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  grad.addColorStop(0, 'rgba(60,38,22,1)'); grad.addColorStop(0.45, 'rgba(60,38,22,.5)'); grad.addColorStop(1, 'rgba(60,38,22,0)');
  g.fillStyle = grad; g.fillRect(0, 0, 128, 128);
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), transparent: true, opacity, depthWrite: false }));
  m.rotation.x = -Math.PI / 2; m.position.y = 0.02; m.renderOrder = -1;
  return m;
}

function getShared() {
  if (shared) return shared;
  const renderer = new THREE.WebGLRenderer({ canvas: document.createElement('canvas'), antialias: true, alpha: true, powerPreference: 'high-performance' });
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.NeutralToneMapping; renderer.toneMappingExposure = 1.15;
  renderer.setClearColor(0x000000, 0); renderer.setPixelRatio(1);
  const scene = new THREE.Scene();
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture; scene.environmentIntensity = 0.55;
  const light = (color: number, intensity: number, from: [number, number, number]) => { const l = new THREE.DirectionalLight(color, intensity); l.position.set(...from); scene.add(l); };
  light(0xfff1e2, 2.6, [-34, 42, 26]); light(0xe8efff, 0.55, [40, 14, 18]); light(0xfff6ea, 0.9, [10, 26, -36]);
  const camera = new THREE.PerspectiveCamera(VIEW.fov, 1.5, 1, 1000);
  renderer.domElement.addEventListener('webglcontextlost', () => { for (const v of shared?.views ?? []) v.hooks.onLost(); });
  shared = { renderer, scene, camera, views: new Set(), raf: 0, bw: 0, bh: 0, aniso: Math.min(8, renderer.capabilities.getMaxAnisotropy()) };
  return shared;
}

const loadModel = (shape: PackShape) => {
  if (!models.has(shape)) models.set(shape, loader.loadAsync(`/models/${shape}.glb`).then(g => g.scene));
  return models.get(shape)!;
};
const loadTex = (url: string, color = true) => texLoader.loadAsync(url).then(t => {
  t.flipY = false; t.anisotropy = getShared().aniso;                       // glTF UVs, so no flip
  if (color) t.colorSpace = THREE.SRGBColorSpace;
  return t;
});
const loadMask = () => (mask ??= loadTex('/models/pouch-mask.png', false));

const ease = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

/** Draws one pack into its own canvas, at the canvas's size and the screen's density. */
function draw(v: View) {
  const s = getShared(); const { renderer, scene, camera } = s;
  const dpr = Math.min(window.devicePixelRatio || 1, 2.5);
  const w = Math.round(v.canvas.clientWidth * dpr), h = Math.round(v.canvas.clientHeight * dpr);
  if (!w || !h) return;
  if (v.canvas.width !== w || v.canvas.height !== h) { v.canvas.width = w; v.canvas.height = h; }
  if (s.bw < w || s.bh < h) { s.bw = Math.max(s.bw, w); s.bh = Math.max(s.bh, h); renderer.setSize(s.bw, s.bh, false); }
  // framing: the pack fills VIEW.fill of the height, its base VIEW.base of the way down
  const F = v.height / VIEW.fill, ty = (VIEW.base - 0.5) * F;
  const fov = VIEW.fov * D, dist = F / 2 / Math.tan(fov / 2);
  camera.fov = VIEW.fov; camera.aspect = w / h; camera.updateProjectionMatrix();
  camera.position.set(0, ty + Math.sin(VIEW.elev * D) * dist, Math.cos(VIEW.elev * D) * dist); camera.lookAt(0, ty, 0);
  v.pivot.rotation.y = v.yaw * D;
  scene.add(v.pivot, v.shadow);
  renderer.setViewport(0, 0, w, h); renderer.setScissor(0, 0, w, h); renderer.setScissorTest(true);
  renderer.render(scene, camera);
  scene.remove(v.pivot, v.shadow);
  v.ctx.clearRect(0, 0, w, h);
  v.ctx.drawImage(renderer.domElement, 0, s.bh - h, w, h, 0, 0, w, h);    // the GL viewport sits at the bottom left
}

function tick(now: number) {
  const s = getShared(); let more = false;
  for (const v of s.views) {
    if (!v.turning) continue;
    const t = Math.min(1, (now - v.t0) / (v.dur * 1000));
    v.yaw = v.from + (v.to - v.from) * ease(t);
    draw(v);
    if (t >= 1) { v.turning = false; v.hooks.onTurned(v.back); } else more = true;
  }
  s.raf = more ? requestAnimationFrame(tick) : 0;
}

/** Mounts one pack on `canvas`. Its side is turned with handle.turn(back): a half turn about its upright axis. */
export function mountPack(canvas: HTMLCanvasElement, slug: string, shape: PackShape, hooks: Hooks): PackHandle {
  let s: ReturnType<typeof getShared>;
  try { s = getShared(); } catch { hooks.onLost(); return { turn: () => {}, dispose: () => {} }; }
  const ctx = canvas.getContext('2d', { alpha: true })!;
  // development only: ?packrest=<degrees> poses every pack at that turn (to check depth and art mid-turn in screenshots)
  const dev = process.env.NODE_ENV !== 'production' ? Number(new URLSearchParams(location.search).get('packrest') ?? NaN) : NaN;
  const v: View = { canvas, ctx, pivot: new THREE.Group(), shadow: blobShadow(shape === 'box' ? 25 : 23, shape === 'box' ? 12 : 9, 0.36),
    height: 23, yaw: VIEW.rest, from: VIEW.rest, to: VIEW.rest, t0: 0, dur: VIEW.turn, turning: false, back: false, hooks, textures: [], ready: false };
  let disposed = false;
  const ro = new ResizeObserver(() => { if (v.ready && !v.turning) draw(v); });
  const faces = shape === 'box' ? ['front', 'back', 'side'] : ['front', 'back'];
  Promise.all([loadModel(shape), ...faces.map(f => loadTex(`/models/pack/${slug}-${f}.webp`)), shape === 'pouch' ? loadMask() : Promise.resolve(null)])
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
      ro.observe(canvas); draw(v); hooks.onReady();
    })
    .catch(() => { if (!disposed) hooks.onLost(); });
  return {
    turn(back, instant = false) {
      if (!v.ready || back === v.back && !v.turning) return;
      v.back = back; v.from = v.yaw; v.to = VIEW.rest + (back ? 180 : 0);
      if (instant) { v.yaw = v.to; v.turning = false; draw(v); hooks.onTurned(back); return; }
      v.t0 = performance.now(); v.dur = VIEW.turn * Math.abs(v.to - v.from) / 180; v.turning = true;
      if (!s.raf) s.raf = requestAnimationFrame(tick);
    },
    dispose() {
      disposed = true; ro.disconnect(); s.views.delete(v);
      v.textures.forEach(t => t.dispose());
      v.pivot.traverse(o => { const m = o as THREE.Mesh; if (m.isMesh) (Array.isArray(m.material) ? m.material : [m.material]).forEach(x => x.dispose()); });
    },
  };
}
