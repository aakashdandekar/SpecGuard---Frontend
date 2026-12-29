/**
 * SpecGuard Chat Orb 3D Scene — Google DeepMind Cobalt Blue × GitHub Dark
 * Supports setState('idle' | 'thinking') for the chatbot welcome/processing states.
 */
import * as THREE from 'three';

function mountFallbackOrb(container) {
  const canvas = document.createElement('canvas');
  canvas.className = 'three-canvas-host';
  container.innerHTML = '';
  container.appendChild(canvas);
  const ctx = canvas.getContext('2d');
  let rafId = 0;
  let t = 0;
  let thinking = false;
  let destroyed = false;

  const resize = () => {
    const w = container.clientWidth || 160;
    const h = container.clientHeight || 160;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = w * dpr;
    canvas.height = h * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  };
  resize();

  const draw = () => {
    if (destroyed) return;
    t += thinking ? 0.05 : 0.016;
    const w = container.clientWidth || 160;
    const h = container.clientHeight || 160;
    const cx = w / 2;
    const cy = h / 2;
    ctx.clearRect(0, 0, w, h);

    const g = ctx.createRadialGradient(cx, cy, 4, cx, cy, 68);
    g.addColorStop(0, 'rgba(88, 166, 255, 0.25)');
    g.addColorStop(0.65, 'rgba(168, 199, 250, 0.08)');
    g.addColorStop(1, 'transparent');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);

    ctx.strokeStyle = '#58a6ff';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.arc(cx, cy, 40 + Math.sin(t * 2) * 2, 0, Math.PI * 2);
    ctx.stroke();

    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(t);
    ctx.strokeStyle = '#a8c7fa';
    ctx.beginPath();
    ctx.ellipse(0, 0, 54, 20, 0.3, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();

    rafId = requestAnimationFrame(draw);
  };
  draw();

  return {
    setState(state) {
      thinking = state === 'thinking';
    },
    resize,
    destroy() {
      destroyed = true;
      cancelAnimationFrame(rafId);
      canvas.remove();
    }
  };
}

export function mountChatOrbScene(container) {
  if (!container) return { setState() {}, destroy() {}, resize() {} };

  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  } catch {
    return mountFallbackOrb(container);
  }

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(40, 1, 0.1, 50);
  camera.position.set(0, 0, 4.1);

  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.setClearColor(0x000000, 0);
  renderer.domElement.className = 'three-canvas-host';
  container.innerHTML = '';
  container.appendChild(renderer.domElement);

  const orbGroup = new THREE.Group();
  scene.add(orbGroup);

  const sphere = new THREE.Mesh(
    new THREE.IcosahedronGeometry(0.82, 2),
    new THREE.MeshBasicMaterial({ color: 0x58a6ff, wireframe: true, transparent: true, opacity: 0.45 })
  );
  orbGroup.add(sphere);

  const inner = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.44, 0),
    new THREE.MeshBasicMaterial({ color: 0xa8c7fa, wireframe: true, transparent: true, opacity: 0.85 })
  );
  orbGroup.add(inner);

  const ring = new THREE.Mesh(
    new THREE.TorusGeometry(1.18, 0.013, 10, 80),
    new THREE.MeshBasicMaterial({ color: 0x1f6feb, transparent: true, opacity: 0.65 })
  );
  ring.rotation.x = Math.PI * 0.35;
  orbGroup.add(ring);

  let mode = 'idle';
  let destroyed = false;
  let rafId = 0;
  const clock = new THREE.Clock();

  const resize = () => {
    const w = container.clientWidth || 160;
    const h = container.clientHeight || 160;
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    renderer.setSize(w, h, false);
  };
  const ro = new ResizeObserver(resize);
  ro.observe(container);
  resize();

  const animate = () => {
    if (destroyed) return;
    rafId = requestAnimationFrame(animate);
    const dt = Math.min(clock.getDelta(), 0.05);
    const speed = mode === 'thinking' ? 2.6 : 1.0;

    sphere.rotation.y += dt * 0.38 * speed;
    sphere.rotation.x += dt * 0.16 * speed;
    inner.rotation.y -= dt * 0.65 * speed;
    ring.rotation.z += dt * 0.32 * speed;

    renderer.render(scene, camera);
  };
  animate();

  return {
    setState(state) {
      mode = state === 'thinking' ? 'thinking' : 'idle';
    },
    resize,
    destroy() {
      destroyed = true;
      cancelAnimationFrame(rafId);
      ro.disconnect();
      renderer.dispose();
      renderer.domElement.remove();
    }
  };
}
