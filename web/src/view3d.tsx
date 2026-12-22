import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import type { Row } from './api.ts';
import { footprint, type Place, type Rack } from './pages/plan.tsx';

const M = 0.01; // centimetres to metres

function sign(text: string) {
  const c = document.createElement('canvas');
  c.width = 256; c.height = 96;
  const g = c.getContext('2d')!;
  g.fillStyle = '#17242b'; g.beginPath(); g.roundRect(0, 0, 256, 96, 14); g.fill();
  g.fillStyle = '#fff'; g.font = '700 60px "Archivo Variable", sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(text, 128, 52, 236);
  const map = new THREE.CanvasTexture(c);
  map.colorSpace = THREE.SRGBColorSpace;
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map, depthTest: false }));
  s.scale.set(0.8, 0.3, 1);
  return s;
}

export default function View3d({ site, racks, places, filled, hits, selected, onSelect }: { site: Row; racks: Rack[]; places: Place[]; filled: Set<number>; hits: Set<number>; selected?: number; onSelect: (rackId: number) => void }) {
  const host = useRef<HTMLDivElement>(null);
  const select = useRef(onSelect);
  select.current = onSelect;
  const view = useRef<{ site: number; position: THREE.Vector3; target: THREE.Vector3 } | null>(null);
  const [failed, setFailed] = useState(false);
  const key = JSON.stringify([site, racks, [...hits], selected, places.map(p => filled.has(p.id))]);

  useEffect(() => {
    const el = host.current!;
    let renderer: THREE.WebGLRenderer;
    try { renderer = new THREE.WebGLRenderer({ antialias: true }); } catch { setFailed(true); return; }
    renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
    el.append(renderer.domElement);
    const scene = new THREE.Scene();
    scene.background = new THREE.Color('#eaeef0');
    scene.add(new THREE.HemisphereLight('#ffffff', '#b9c5ca', 2.4));
    const sun = new THREE.DirectionalLight('#ffffff', 1.6);
    sun.position.set(4, 10, 6);
    scene.add(sun);
    const W = site.width * M, D = site.depth * M;
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(W, D), new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 1 }));
    floor.rotation.x = -Math.PI / 2;
    scene.add(floor);
    const wall = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(W, 0.02, D)), new THREE.LineBasicMaterial({ color: '#17242b' }));
    scene.add(wall);

    const unit = new THREE.BoxGeometry(1, 1, 1);
    const steel = new THREE.MeshStandardMaterial({ color: '#55656d', roughness: 0.6 }), active = new THREE.MeshStandardMaterial({ color: '#0a5c7a', roughness: 0.6 });
    const goods = new THREE.MeshStandardMaterial({ color: '#8fb4c3', roughness: 0.9 }), wanted = new THREE.MeshStandardMaterial({ color: '#f7c948', emissive: '#f7b500', emissiveIntensity: 0.35 });
    const pickable: THREE.Object3D[] = [];
    for (const r of racks) {
      const f = footprint(r);
      const g = new THREE.Group();
      g.position.set((r.x + f.w / 2) * M - W / 2, 0, (r.y + f.d / 2) * M - D / 2);
      g.rotation.y = r.rotation === 90 ? Math.PI / 2 : 0;
      const w = r.width * M, d = r.depth * M, h = r.height * M, step = h / r.levels, bay = w / r.bays;
      const box = (mat: THREE.Material, sx: number, sy: number, sz: number, x: number, y: number, z: number) => { const m = new THREE.Mesh(unit, mat); m.scale.set(sx, sy, sz); m.position.set(x, y, z); m.userData.rack = r.id; g.add(m); pickable.push(m); };
      const frame = r.id === selected ? active : steel;
      for (let b = 0; b <= r.bays; b++) for (const z of [-1, 1]) box(frame, 0.04, h, 0.04, -w / 2 + b * bay, h / 2, z * (d / 2 - 0.02));
      for (let n = 0; n < r.levels; n++) box(frame, w, 0.025, d, 0, n * step + 0.05, 0);
      for (const p of places) if (p.rackId === r.id && p.bay && p.level) {
        const hit = hits.has(p.id);
        if (hit || filled.has(p.id)) box(hit ? wanted : goods, bay * 0.78, step * 0.62, d * 0.8, -w / 2 + (p.bay - 0.5) * bay, (p.level - 1) * step + 0.07 + step * 0.31, 0);
      }
      const label = sign(r.code);
      label.position.set(0, h + 0.3, 0);
      g.add(label);
      scene.add(g);
    }

    const camera = new THREE.PerspectiveCamera(45, 1, 0.1, 400);
    const controls = new OrbitControls(camera, renderer.domElement);
    controls.maxPolarAngle = Math.PI / 2 - 0.05;
    const far = Math.max(W, D);
    const last = view.current;
    if (last && last.site === site.id) { camera.position.copy(last.position); controls.target.copy(last.target); } else camera.position.set(far * 0.35, far * 0.65, far * 0.95);
    // Draws only when something changes, so an old shop PC stays quiet.
    const draw = () => renderer.render(scene, camera);
    controls.addEventListener('change', draw);
    controls.update();
    const resize = () => { const w = el.clientWidth, h = Math.max(340, Math.min(w * 0.62, innerHeight * 0.7)); renderer.setSize(w, h); camera.aspect = w / h; camera.updateProjectionMatrix(); draw(); };
    const watcher = new ResizeObserver(resize);
    watcher.observe(el);
    let down = { x: 0, y: 0 };
    const press = (e: PointerEvent) => { down = { x: e.clientX, y: e.clientY }; };
    const click = (e: MouseEvent) => {
      if (Math.hypot(e.clientX - down.x, e.clientY - down.y) > 5) return;
      const b = renderer.domElement.getBoundingClientRect();
      const ray = new THREE.Raycaster();
      ray.setFromCamera(new THREE.Vector2(((e.clientX - b.left) / b.width) * 2 - 1, -((e.clientY - b.top) / b.height) * 2 + 1), camera);
      const hit = ray.intersectObjects(pickable)[0];
      if (hit) select.current(hit.object.userData.rack);
    };
    renderer.domElement.addEventListener('pointerdown', press);
    renderer.domElement.addEventListener('click', click);
    return () => {
      view.current = { site: site.id, position: camera.position.clone(), target: controls.target.clone() };
      watcher.disconnect();
      controls.dispose();
      scene.traverse(o => { if (o instanceof THREE.Sprite) { o.material.map?.dispose(); o.material.dispose(); } });
      for (const m of [steel, active, goods, wanted]) m.dispose();
      unit.dispose();
      renderer.dispose();
      renderer.domElement.remove();
    };
  }, [key]);
  return failed ? <div className="empty"><strong>La 3D n'est pas disponible sur cet appareil</strong><p>Utilisez la vue 2D, elle montre les mêmes emplacements.</p></div> : <div ref={host} />;
}
