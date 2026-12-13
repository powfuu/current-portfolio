// Only file that imports `three`; reached exclusively via dynamic import (lazy chunk).
import * as THREE from 'three';
import type { TechCategory } from '../../models/technologies.model';

export interface TechGalaxyItem { tech: string; color: string; category: TechCategory; }
export interface TechGalaxyOptions { dprCap: number; compact: boolean; onPick?: (tech: string) => void; }
export interface TechGalaxyHandle {
  setActive(active: boolean): void;
  highlight(tech: string | null): void;
  resize(): void;
  dispose(): void;
}

const FONT_PX = 44;
const PILL_H = 128;
const FONT = `600 ${FONT_PX}px Inter, system-ui, sans-serif`;

/** Pill sized to its label (padding + dot), drawn at texture scale `ts` for crispness. */
function pillTexture(label: string, color: string, ts: number): { tex: THREE.CanvasTexture; aspect: number } {
  const m = document.createElement('canvas').getContext('2d')!;
  m.font = FONT;
  const w = Math.ceil(m.measureText(label).width) + 110;
  const c = document.createElement('canvas');
  c.width = w * ts;
  c.height = PILL_H * ts;
  const g = c.getContext('2d')!;
  g.scale(ts, ts);
  g.fillStyle = '#0f172a';
  g.beginPath();
  g.roundRect(3, 3, w - 6, PILL_H - 6, 61);
  g.fill();
  g.lineWidth = 3;
  g.strokeStyle = color;
  g.stroke();
  g.fillStyle = color;
  g.beginPath();
  g.arc(48, PILL_H / 2, 10, 0, Math.PI * 2);
  g.fill();
  g.fillStyle = '#fff';
  g.font = FONT;
  g.textBaseline = 'middle';
  g.fillText(label, 76, PILL_H / 2 + 2);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return { tex, aspect: w / PILL_H };
}

export function createTechGalaxy(
  canvas: HTMLCanvasElement,
  items: TechGalaxyItem[],
  opts: TechGalaxyOptions
): TechGalaxyHandle {
  const { compact } = opts;
  const renderer = new THREE.WebGLRenderer({
    canvas, alpha: true, antialias: devicePixelRatio < 2, powerPreference: 'low-power',
  });
  const pr = Math.min(devicePixelRatio, opts.dprCap);
  renderer.setPixelRatio(pr);
  renderer.setClearColor(0x000000, 0);

  const scene = new THREE.Scene();
  const fov = 45;
  const camera = new THREE.PerspectiveCamera(fov, 1, 0.1, 100);
  let targetZ = 20;
  const introFrom = 8;
  camera.position.z = targetZ + introFrom;

  const group = new THREE.Group();
  scene.add(group);

  // Fibonacci sphere; items sorted by category so categories form latitude bands.
  const sorted = [...items].sort((a, b) => a.category.localeCompare(b.category));
  const radius = compact ? 5.2 : 6.2;
  const pillH = compact ? 0.8 : 0.9;
  const golden = Math.PI * (3 - Math.sqrt(5));
  const sprites: THREE.Sprite[] = [];
  const base = new Map<THREE.Sprite, number>();
  let maxHalfW = 0;
  const texScale = Math.min(3, Math.max(1, Math.ceil(pr)));
  sorted.forEach((it, i) => {
    const y = 1 - (i / Math.max(sorted.length - 1, 1)) * 2;
    const r = Math.sqrt(1 - y * y);
    const th = golden * i;
    const { tex, aspect } = pillTexture(it.tech, it.color, texScale);
    const mat = new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false });
    const s = new THREE.Sprite(mat);
    s.position.set(Math.cos(th) * r * radius, y * radius, Math.sin(th) * r * radius);
    s.scale.set(pillH * aspect, pillH, 1);
    s.userData['tech'] = it.tech;
    s.userData['w'] = pillH * aspect;
    s.userData['h'] = pillH;
    s.userData['depth'] = 1;
    maxHalfW = Math.max(maxHalfW, (pillH * aspect * 1.25) / 2);
    group.add(s);
    sprites.push(s);
    base.set(s, 1);
  });

  const starCount = compact ? 200 : 500;
  const pos = new Float32Array(starCount * 3);
  for (let i = 0; i < starCount; i++) {
    const v = new THREE.Vector3().randomDirection().multiplyScalar(radius * 1.7 + Math.random() * 3);
    pos.set([v.x, v.y, v.z], i * 3);
  }
  const starGeo = new THREE.BufferGeometry();
  starGeo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const starMat = new THREE.PointsMaterial({ size: 0.05, color: '#64ffda', transparent: true, opacity: 0.6 });
  const stars = new THREE.Points(starGeo, starMat);
  scene.add(stars);

  // State
  let active = true;
  let raf = 0;
  let last = performance.now();
  let introT = 0;
  let velocity = 0;
  let dragging = false;
  let lastX = 0;
  let moved = 0;
  let hovered: THREE.Sprite | null = null;
  let highlighted: string | null = null;
  const ray = new THREE.Raycaster();
  const ndc = new THREE.Vector2();
  const wp = new THREE.Vector3();

  const pick = (e: PointerEvent): THREE.Sprite | null => {
    const r = canvas.getBoundingClientRect();
    ndc.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
    ray.setFromCamera(ndc, camera);
    const hit = ray.intersectObjects(sprites, false).find(h => h.object.userData['depth'] > 0.3);
    return (hit?.object as THREE.Sprite) ?? null;
  };

  const down = (e: PointerEvent) => {
    dragging = true;
    moved = 0;
    lastX = e.clientX;
    canvas.setPointerCapture?.(e.pointerId);
    canvas.style.cursor = 'grabbing';
  };
  const move = (e: PointerEvent) => {
    if (dragging) {
      const dx = e.clientX - lastX;
      lastX = e.clientX;
      moved += Math.abs(dx);
      velocity = dx * 0.006;
      group.rotation.y += velocity;
    } else if (e.pointerType === 'mouse') {
      hovered = pick(e);
      canvas.style.cursor = hovered ? 'pointer' : 'grab';
    }
  };
  const up = (e: PointerEvent) => {
    if (dragging && moved < 5) {
      const s = pick(e);
      if (s) opts.onPick?.(s.userData['tech']);
    }
    dragging = false;
    canvas.style.cursor = 'grab';
  };
  const leave = () => { hovered = null; };
  canvas.style.cursor = 'grab';
  canvas.style.touchAction = 'pan-y';
  canvas.addEventListener('pointerdown', down);
  canvas.addEventListener('pointermove', move);
  canvas.addEventListener('pointerup', up);
  canvas.addEventListener('pointercancel', up);
  canvas.addEventListener('pointerleave', leave);

  const frame = (now: number) => {
    raf = 0;
    if (!active || document.visibilityState !== 'visible') return;
    const dt = Math.min((now - last) / 1000, 0.05);
    last = now;
    if (introT < 1) {
      introT = Math.min(1, introT + dt / 1.2);
      const k = 1 - Math.pow(1 - introT, 3);
      camera.position.z = targetZ + introFrom * (1 - k);
    }
    if (!dragging) {
      velocity *= 0.92;
      group.rotation.y += 0.12 * dt + velocity;
    }
    stars.rotation.y -= 0.02 * dt;
    for (const s of sprites) {
      const t = s.userData['tech'];
      s.getWorldPosition(wp);
      // depth 1 = front, 0 = back; back pills recede (smaller, darker) and sit below front ones.
      const d = THREE.MathUtils.smoothstep(wp.z, -radius * 0.9, radius * 0.7);
      s.userData['depth'] = d;
      const hl = highlighted === null ? 1 : t === highlighted ? 1.3 : 1;
      const target = s === hovered ? 1.25 : hl;
      const cur = base.get(s)!;
      const nxt = cur + (target - cur) * 0.15;
      base.set(s, nxt);
      const k = nxt * (0.8 + 0.2 * d);
      s.scale.set(s.userData['w'] * k, s.userData['h'] * k, 1);
      s.material.color.setScalar(0.5 + 0.5 * d);
      const op = highlighted === null || t === highlighted ? 1 : 0.3;
      s.material.opacity += (op - s.material.opacity) * 0.15;
    }
    renderer.render(scene, camera);
    raf = requestAnimationFrame(frame);
  };
  const start = () => {
    if (!raf && active && document.visibilityState === 'visible') {
      last = performance.now();
      raf = requestAnimationFrame(frame);
    }
  };
  const onVis = () => start();
  document.addEventListener('visibilitychange', onVis);

  const resize = () => {
    const p = canvas.parentElement;
    const w = p?.clientWidth || canvas.clientWidth || 1;
    const h = p?.clientHeight || canvas.clientHeight || 1;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    // Fit the sphere plus pill half-width/height inside both axes, with margin for front-pill perspective growth.
    const tanV = Math.tan(THREE.MathUtils.degToRad(fov / 2));
    const fitH = (radius + maxHalfW) / (tanV * camera.aspect);
    const fitV = (radius + pillH) / tanV;
    targetZ = Math.max(fitH, fitV) * 1.02;
    if (introT >= 1) camera.position.z = targetZ;
  };
  resize();
  camera.position.z = targetZ + introFrom;
  start();

  return {
    setActive(a) {
      active = a;
      if (a) start();
      else if (raf) { cancelAnimationFrame(raf); raf = 0; }
    },
    highlight(t) { highlighted = t; },
    resize,
    dispose() {
      if (raf) cancelAnimationFrame(raf);
      raf = 0;
      active = false;
      document.removeEventListener('visibilitychange', onVis);
      canvas.removeEventListener('pointerdown', down);
      canvas.removeEventListener('pointermove', move);
      canvas.removeEventListener('pointerup', up);
      canvas.removeEventListener('pointercancel', up);
      canvas.removeEventListener('pointerleave', leave);
      sprites.forEach(s => { s.material.map?.dispose(); s.material.dispose(); });
      sprites.length = 0;
      starGeo.dispose();
      starMat.dispose();
      renderer.dispose();
      renderer.forceContextLoss();
    },
  };
}
