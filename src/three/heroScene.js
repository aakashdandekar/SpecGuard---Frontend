/**
 * SpecGuard Hero 3D Scene — Google DeepMind × GitHub Centerpiece Inside Rings of Dust
 * Keeps the 28,000-particle GPU Rings of Dust and scroll-driven flight, replacing the
 * planet sphere with a sculpted 3D DeepMind star crystal and GitHub PR merge arcs.
 */
import * as THREE from 'three';

const CORE_RADIUS = 1.24;
const RING_INNER = 1.72;
const RING_OUTER = 4.62;
const SUN_DIR = new THREE.Vector3(0.76, 0.36, 0.54).normalize();

function mountFallbackCanvas(container, options = {}) {
  const { variant = 'home', scrollContainer = null } = options;
  const canvas = document.createElement('canvas');
  canvas.className = 'three-canvas-host';
  container.innerHTML = '';
  container.appendChild(canvas);
  const ctx = canvas.getContext('2d');
  let rafId = 0;
  let t = 0;
  let speedMult = 1.0;
  let targetSpeedMult = 1.0;
  let destroyed = false;

  const stars = Array.from({ length: 160 }, () => ({
    x: Math.random(),
    y: Math.random(),
    r: 0.5 + Math.random() * 1.4,
    a: 0.25 + Math.random() * 0.65
  }));

  const dust = Array.from({ length: 900 }, () => {
    const band = Math.random();
    let radius;
    if (band < 0.16) radius = 120 + Math.random() * 28;
    else if (band < 0.58) radius = 152 + Math.random() * 56;
    else radius = 220 + Math.random() * 68;
    return {
      radius,
      angle: Math.random() * Math.PI * 2,
      speed: 0.18 / Math.pow(radius / 120, 1.3),
      size: 0.6 + Math.random() * 1.4,
      color: Math.random() > 0.35 ? '168, 199, 250' : '88, 166, 255',
      alpha: 0.25 + Math.random() * 0.65
    };
  });

  const resize = () => {
    const rect = container.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.max(1, Math.floor(rect.width * dpr));
    canvas.height = Math.max(1, Math.floor(rect.height * dpr));
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  };

  const ro = new ResizeObserver(resize);
  ro.observe(container);
  resize();

  const drawDeepMindStar = (r) => {
    ctx.beginPath();
    const steps = 64;
    for (let i = 0; i <= steps; i++) {
      const a = (i / steps) * Math.PI * 2;
      const ca = Math.cos(a);
      const sa = Math.sin(a);
      const x = r * Math.sign(ca) * Math.pow(Math.abs(ca), 3.3);
      const y = r * Math.sign(sa) * Math.pow(Math.abs(sa), 3.3);
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.closePath();
  };

  const draw = () => {
    if (destroyed) return;
    speedMult += (targetSpeedMult - speedMult) * 0.08;
    t += 0.012 * speedMult;
    const w = container.clientWidth || 1200;
    const h = container.clientHeight || 800;
    const scrollEl = scrollContainer;
    const scrollTop = scrollEl ? scrollEl.scrollTop : window.scrollY;
    const scrollMax = scrollEl
      ? Math.max(1, scrollEl.scrollHeight - scrollEl.clientHeight)
      : Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
    const sp = Math.min(1, Math.max(0, scrollTop / scrollMax));

    const cx = variant === 'chat' ? w * 0.5 : (w >= 960 ? w * (0.72 - sp * 0.22) : w * 0.5);
    const cy = variant === 'chat' ? h * 0.42 : h * (0.46 - sp * 0.06);
    const scale = variant === 'chat' ? 0.92 + sp * 0.16 : 1 + sp * 0.28;

    ctx.clearRect(0, 0, w, h);

    for (const s of stars) {
      ctx.fillStyle = `rgba(211, 228, 255, ${s.a})`;
      ctx.beginPath();
      ctx.arc(s.x * w, s.y * h, s.r, 0, Math.PI * 2);
      ctx.fill();
    }

    const glow = ctx.createRadialGradient(cx, cy, 16, cx, cy, 260 * scale);
    glow.addColorStop(0, 'rgba(88, 166, 255, 0.26)');
    glow.addColorStop(0.55, 'rgba(31, 111, 235, 0.1)');
    glow.addColorStop(1, 'transparent');
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, w, h);

    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(scale, scale);
    ctx.rotate(-0.32);

    const drawDustHalf = (front) => {
      for (const p of dust) {
        const a = p.angle + t * p.speed;
        const sinA = Math.sin(a);
        if ((front && sinA < 0) || (!front && sinA >= 0)) continue;
        const x = Math.cos(a) * p.radius;
        const y = sinA * p.radius * 0.31;
        ctx.fillStyle = `rgba(${p.color}, ${p.alpha})`;
        ctx.beginPath();
        ctx.arc(x, y, p.size, 0, Math.PI * 2);
        ctx.fill();
      }
    };

    drawDustHalf(false);

    // GitHub PR branch arc & emerald merge node
    ctx.strokeStyle = 'rgba(88, 166, 255, 0.72)';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(0, 74);
    ctx.bezierCurveTo(64, 38, 64, -38, 0, -74);
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(0, 74);
    ctx.bezierCurveTo(-54, 30, -54, -30, 0, -74);
    ctx.stroke();

    // DeepMind 4-point star
    const starGrad = ctx.createRadialGradient(14, -14, 4, 0, 0, 78);
    starGrad.addColorStop(0, '#e6edf3');
    starGrad.addColorStop(0.35, '#58a6ff');
    starGrad.addColorStop(0.85, '#1f6feb');
    starGrad.addColorStop(1, '#0d1b36');
    ctx.fillStyle = starGrad;
    drawDeepMindStar(72);
    ctx.fill();

    // Merge node
    ctx.fillStyle = '#3fb950';
    ctx.beginPath();
    ctx.arc(0, -74, 5.5, 0, Math.PI * 2);
    ctx.fill();

    drawDustHalf(true);
    ctx.restore();

    rafId = requestAnimationFrame(draw);
  };
  draw();

  return {
    setState(mode) {
      targetSpeedMult = mode === 'thinking' ? 2.2 : 1.0;
    },
    resize,
    destroy() {
      destroyed = true;
      cancelAnimationFrame(rafId);
      ro.disconnect();
      canvas.remove();
    }
  };
}

function createDeepMindStarGeometry(radius = 1.22, depth = 0.44, angleSegs = 96, radialSegs = 14, power = 3.35) {
  const cols = angleSegs + 1;
  const rows = radialSegs + 1;
  const sideVertCount = cols * rows;
  const positions = new Float32Array(sideVertCount * 2 * 3);
  const uvs = new Float32Array(sideVertCount * 2 * 2);
  const indices = [];

  for (let side = 0; side < 2; side++) {
    const zSign = side === 0 ? 1 : -1;
    const baseVert = side * sideVertCount;

    for (let j = 0; j < rows; j++) {
      const s = j / radialSegs;
      const z = zSign * depth * Math.pow(Math.max(0, 1 - s), 0.88);

      for (let i = 0; i < cols; i++) {
        const theta = (i / angleSegs) * Math.PI * 2;
        const ca = Math.cos(theta);
        const sa = Math.sin(theta);
        const ox = radius * Math.sign(ca) * Math.pow(Math.abs(ca), power);
        const oy = radius * Math.sign(sa) * Math.pow(Math.abs(sa), power);

        const idx = baseVert + j * cols + i;
        positions[idx * 3] = ox * s;
        positions[idx * 3 + 1] = oy * s;
        positions[idx * 3 + 2] = z;

        uvs[idx * 2] = i / angleSegs;
        uvs[idx * 2 + 1] = s;
      }
    }

    for (let j = 0; j < radialSegs; j++) {
      for (let i = 0; i < angleSegs; i++) {
        const a = baseVert + j * cols + i;
        const b = baseVert + j * cols + (i + 1);
        const c = baseVert + (j + 1) * cols + (i + 1);
        const d = baseVert + (j + 1) * cols + i;

        if (side === 0) {
          indices.push(a, d, c, a, c, b);
        } else {
          indices.push(a, b, c, a, c, d);
        }
      }
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

function createDeepMindStarMaterial({ additive = false, opacity = 1.0 } = {}) {
  return new THREE.ShaderMaterial({
    uniforms: {
      uSunDir: { value: SUN_DIR.clone() },
      uTime: { value: 0 },
      uOpacity: { value: opacity }
    },
    transparent: additive || opacity < 1.0,
    depthWrite: !additive,
    blending: additive ? THREE.AdditiveBlending : THREE.NormalBlending,
    vertexShader: /* glsl */ `
      varying vec3 vLocalPos;
      varying vec3 vWorldPos;
      varying vec3 vWorldNormal;
      varying vec2 vUv;

      void main() {
        vUv = uv;
        vLocalPos = position;
        vec4 worldPos = modelMatrix * vec4(position, 1.0);
        vWorldPos = worldPos.xyz;
        vWorldNormal = normalize(mat3(modelMatrix) * normal);
        gl_Position = projectionMatrix * viewMatrix * worldPos;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform vec3 uSunDir;
      uniform float uTime;
      uniform float uOpacity;

      varying vec3 vLocalPos;
      varying vec3 vWorldPos;
      varying vec3 vWorldNormal;
      varying vec2 vUv;

      void main() {
        vec3 N = normalize(vWorldNormal);
        vec3 V = normalize(cameraPosition - vWorldPos);

        float ndotv = abs(dot(N, V));
        float fresnel = pow(1.0 - ndotv, 2.35);
        float diffuse = smoothstep(-0.35, 0.9, dot(N, uSunDir));
        float coreCenter = 1.0 - smoothstep(0.0, 0.72, vUv.y);
        float tipGlow = smoothstep(0.55, 1.0, vUv.y);
        float shimmer = 0.9 + 0.1 * sin(uTime * 1.8 + vUv.y * 6.0);

        vec3 deepCobalt = vec3(0.075, 0.175, 0.38);
        vec3 deepMindBlue = vec3(0.122, 0.435, 0.922);
        vec3 brightAzure = vec3(0.345, 0.651, 1.0);
        vec3 iceWhite = vec3(0.902, 0.929, 0.953);

        vec3 col = mix(deepCobalt, deepMindBlue, 0.35 + 0.65 * diffuse);
        col = mix(col, brightAzure, fresnel * 0.75 + tipGlow * 0.35);
        col += iceWhite * (coreCenter * 0.45 + pow(fresnel, 1.6) * 0.55) * shimmer;

        gl_FragColor = vec4(col, uOpacity);
      }
    `
  });
}

function createDeepMindCenterpiece() {
  const group = new THREE.Group();
  const disposables = [];

  const starGeo = createDeepMindStarGeometry(CORE_RADIUS, 0.44, 96, 14, 3.35);
  const starMat = createDeepMindStarMaterial({ additive: false, opacity: 1.0 });
  const starMesh = new THREE.Mesh(starGeo, starMat);
  group.add(starMesh);
  disposables.push(starGeo, starMat);

  // Subtle wireframe ridge highlight
  const wireMat = new THREE.MeshBasicMaterial({
    color: 0xa8c7fa,
    wireframe: true,
    transparent: true,
    opacity: 0.18,
    blending: THREE.AdditiveBlending,
    depthWrite: false
  });
  const wireMesh = new THREE.Mesh(starGeo, wireMat);
  wireMesh.scale.setScalar(1.012);
  group.add(wireMesh);
  disposables.push(wireMat);

  // Orthogonal inner spark so the star reads luminously from side/edge angles too
  const crossGeo = createDeepMindStarGeometry(CORE_RADIUS * 0.74, 0.28, 72, 10, 3.2);
  const crossMat = createDeepMindStarMaterial({ additive: true, opacity: 0.55 });
  const crossMesh = new THREE.Mesh(crossGeo, crossMat);
  crossMesh.rotation.y = Math.PI / 2;
  group.add(crossMesh);
  disposables.push(crossGeo, crossMat);

  // Soft radiant DeepMind core sphere
  const orbGeo = new THREE.SphereGeometry(0.26, 24, 24);
  const orbMat = new THREE.MeshBasicMaterial({
    color: 0xe6edf3,
    transparent: true,
    opacity: 0.72,
    blending: THREE.AdditiveBlending,
    depthWrite: false
  });
  const orbMesh = new THREE.Mesh(orbGeo, orbMat);
  group.add(orbMesh);
  disposables.push(orbGeo, orbMat);

  return { group, starMat, crossMat, disposables };
}

function createGitHubBranchAssembly() {
  const group = new THREE.Group();
  const disposables = [];
  const pulses = [];

  const basePoint = new THREE.Vector3(0, -1.36, 0);
  const mergePoint = new THREE.Vector3(0, 1.36, 0);

  // Main trunk + two sweeping PR branch curves cradling the DeepMind star
  const trunkCurve = new THREE.CatmullRomCurve3([
    basePoint.clone(),
    new THREE.Vector3(-0.08, -0.45, -1.24),
    new THREE.Vector3(-0.08, 0.45, -1.24),
    mergePoint.clone()
  ]);

  const prCurveRight = new THREE.CatmullRomCurve3([
    basePoint.clone(),
    new THREE.Vector3(0.95, -0.82, 0.92),
    new THREE.Vector3(1.38, 0.0, 0.42),
    new THREE.Vector3(0.95, 0.82, -0.58),
    mergePoint.clone()
  ]);

  const prCurveLeft = new THREE.CatmullRomCurve3([
    basePoint.clone(),
    new THREE.Vector3(-0.95, -0.82, -0.82),
    new THREE.Vector3(-1.38, 0.0, 0.38),
    new THREE.Vector3(-0.95, 0.82, 0.86),
    mergePoint.clone()
  ]);

  const trunkMat = new THREE.MeshBasicMaterial({
    color: 0x58a6ff,
    transparent: true,
    opacity: 0.5,
    blending: THREE.AdditiveBlending,
    depthWrite: false
  });
  const branchMat = new THREE.MeshBasicMaterial({
    color: 0xa8c7fa,
    transparent: true,
    opacity: 0.62,
    blending: THREE.AdditiveBlending,
    depthWrite: false
  });
  disposables.push(trunkMat, branchMat);

  for (const [curve, mat, tubeRadius] of [
    [trunkCurve, trunkMat, 0.018],
    [prCurveRight, branchMat, 0.022],
    [prCurveLeft, branchMat, 0.022]
  ]) {
    const tubeGeo = new THREE.TubeGeometry(curve, 72, tubeRadius, 8, false);
    const tubeMesh = new THREE.Mesh(tubeGeo, mat);
    group.add(tubeMesh);
    disposables.push(tubeGeo);
  }

  // Commit & merge nodes (GitHub-style hollow ring + glowing center)
  const ringNodeGeo = new THREE.TorusGeometry(0.115, 0.022, 12, 32);
  const coreNodeGeo = new THREE.SphereGeometry(0.055, 14, 14);
  const emeraldMat = new THREE.MeshBasicMaterial({ color: 0x3fb950 });
  const emeraldHaloMat = new THREE.MeshBasicMaterial({
    color: 0x3fb950,
    transparent: true,
    opacity: 0.36,
    blending: THREE.AdditiveBlending,
    depthWrite: false
  });
  const blueNodeMat = new THREE.MeshBasicMaterial({ color: 0x58a6ff });
  const iceNodeMat = new THREE.MeshBasicMaterial({ color: 0xe6edf3 });
  const haloSphereGeo = new THREE.SphereGeometry(0.19, 16, 16);
  disposables.push(ringNodeGeo, coreNodeGeo, haloSphereGeo, emeraldMat, emeraldHaloMat, blueNodeMat, iceNodeMat);

  const addNode = (pos, isMerge = false) => {
    const nodeGroup = new THREE.Group();
    nodeGroup.position.copy(pos);

    const ring = new THREE.Mesh(ringNodeGeo, isMerge ? emeraldMat : blueNodeMat);
    const core = new THREE.Mesh(coreNodeGeo, isMerge ? emeraldMat : iceNodeMat);
    nodeGroup.add(ring, core);

    if (isMerge) {
      const halo = new THREE.Mesh(haloSphereGeo, emeraldHaloMat);
      nodeGroup.add(halo);
    }

    group.add(nodeGroup);
    return nodeGroup;
  };

  addNode(mergePoint, true);
  addNode(basePoint, false);
  addNode(prCurveRight.getPointAt(0.5), false);
  addNode(prCurveLeft.getPointAt(0.5), false);

  // Animated PR commit pulses flowing along branches into the merge node
  const pulseGeo = new THREE.SphereGeometry(0.042, 10, 10);
  const pulseGreenMat = new THREE.MeshBasicMaterial({
    color: 0x3fb950,
    transparent: true,
    opacity: 0.92,
    blending: THREE.AdditiveBlending,
    depthWrite: false
  });
  const pulseBlueMat = new THREE.MeshBasicMaterial({
    color: 0xa8c7fa,
    transparent: true,
    opacity: 0.92,
    blending: THREE.AdditiveBlending,
    depthWrite: false
  });
  disposables.push(pulseGeo, pulseGreenMat, pulseBlueMat);

  const pulseConfigs = [
    { curve: prCurveRight, speed: 0.24, offset: 0.0, mat: pulseGreenMat },
    { curve: prCurveRight, speed: 0.24, offset: 0.5, mat: pulseBlueMat },
    { curve: prCurveLeft, speed: 0.22, offset: 0.25, mat: pulseGreenMat },
    { curve: prCurveLeft, speed: 0.22, offset: 0.75, mat: pulseBlueMat },
    { curve: trunkCurve, speed: 0.18, offset: 0.15, mat: pulseBlueMat },
    { curve: trunkCurve, speed: 0.18, offset: 0.65, mat: pulseGreenMat }
  ];

  for (const cfg of pulseConfigs) {
    const mesh = new THREE.Mesh(pulseGeo, cfg.mat);
    group.add(mesh);
    pulses.push({ mesh, curve: cfg.curve, speed: cfg.speed, offset: cfg.offset });
  }

  return { group, pulses, disposables };
}

function createRingVeilMesh() {
  const geo = new THREE.RingGeometry(RING_INNER, RING_OUTER, 144, 1);
  geo.rotateX(-Math.PI / 2);

  const mat = new THREE.ShaderMaterial({
    uniforms: {
      uSunDir: { value: SUN_DIR.clone() },
      uCoreRadius: { value: CORE_RADIUS }
    },
    side: THREE.DoubleSide,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    vertexShader: /* glsl */ `
      varying vec3 vLocalPos;
      varying vec3 vWorldPos;

      void main() {
        vLocalPos = position;
        vec4 worldPos = modelMatrix * vec4(position, 1.0);
        vWorldPos = worldPos.xyz;
        gl_Position = projectionMatrix * viewMatrix * worldPos;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform vec3 uSunDir;
      uniform float uCoreRadius;

      varying vec3 vLocalPos;
      varying vec3 vWorldPos;

      void main() {
        float r = length(vLocalPos.xz);
        float normR = clamp((r - 1.72) / (4.62 - 1.72), 0.0, 1.0);

        float innerFade = smoothstep(1.72, 1.88, r);
        float outerFade = 1.0 - smoothstep(4.35, 4.62, r);
        float cassini = 1.0 - smoothstep(3.02, 3.07, r) * (1.0 - smoothstep(3.19, 3.24, r)) * 0.92;
        float encke = 1.0 - smoothstep(3.92, 3.95, r) * (1.0 - smoothstep(3.98, 4.01, r)) * 0.65;

        float ringlets = 0.55 + 0.28 * sin(r * 26.0) + 0.17 * sin(r * 72.0);
        float bandBoost = smoothstep(2.15, 2.55, r) * (1.0 - smoothstep(2.95, 3.12, r)) * 0.45;

        vec3 V = normalize(cameraPosition - vWorldPos);
        float ansae = 1.0 + 0.35 * smoothstep(0.45, 0.98, abs(dot(normalize(vLocalPos.xz), vec2(1.0, 0.0))));
        float forwardScatter = 1.0 + 0.35 * pow(max(dot(-V, uSunDir), 0.0), 3.0);

        float shadow = 1.0;
        float proj = dot(vLocalPos, uSunDir);
        if (proj < 0.0) {
          float perp = length(vLocalPos - uSunDir * proj);
          shadow = mix(0.62, 1.0, smoothstep(uCoreRadius * 0.85, uCoreRadius * 1.1, perp));
        }

        vec3 innerCol = vec3(0.122, 0.435, 0.922);
        vec3 midCol = vec3(0.345, 0.651, 1.0);
        vec3 outerCol = vec3(0.659, 0.78, 0.98);
        vec3 col = mix(innerCol, midCol, smoothstep(0.0, 0.55, normR));
        col = mix(col, outerCol, smoothstep(0.55, 1.0, normR));

        float alpha = innerFade * outerFade * cassini * encke * (ringlets * 0.11 + bandBoost * 0.1) * ansae * forwardScatter * shadow;
        gl_FragColor = vec4(col, clamp(alpha, 0.0, 0.26));
      }
    `
  });

  const mesh = new THREE.Mesh(geo, mat);
  return { mesh, geo, mat };
}

function createDustRingsSystem(count = 28000) {
  const radii = new Float32Array(count);
  const angles = new Float32Array(count);
  const speeds = new Float32Array(count);
  const offsetsY = new Float32Array(count);
  const sizes = new Float32Array(count);
  const colors = new Float32Array(count * 3);
  const alphas = new Float32Array(count);
  const dummyPos = new Float32Array(count * 3);

  const cIce = new THREE.Color(0xe6edf3);
  const cLightBlue = new THREE.Color(0xa8c7fa);
  const cBlue = new THREE.Color(0x58a6ff);
  const cCobalt = new THREE.Color(0x1f6feb);
  const cEmerald = new THREE.Color(0x3fb950);
  const tmpColor = new THREE.Color();

  for (let i = 0; i < count; i++) {
    const pick = Math.random();
    let r;
    let baseAlpha;

    if (pick < 0.14) {
      r = THREE.MathUtils.lerp(1.72, 2.16, Math.random());
      baseAlpha = 0.26 + Math.random() * 0.28;
    } else if (pick < 0.54) {
      r = THREE.MathUtils.lerp(2.22, 3.04, Math.random());
      baseAlpha = 0.48 + Math.random() * 0.44;
    } else if (pick < 0.56) {
      r = THREE.MathUtils.lerp(3.04, 3.22, Math.random());
      baseAlpha = 0.08 + Math.random() * 0.14;
    } else if (pick < 0.94) {
      r = THREE.MathUtils.lerp(3.22, 4.18, Math.random());
      baseAlpha = 0.32 + Math.random() * 0.42;
    } else {
      r = THREE.MathUtils.lerp(4.30, 4.62, Math.random());
      baseAlpha = 0.2 + Math.random() * 0.3;
    }

    const angle = Math.random() * Math.PI * 2;
    const speed = 0.42 / Math.pow(r, 1.5);
    const ySpread = (Math.random() + Math.random() + Math.random() - 1.5) * 0.042;
    const size = 1.4 + Math.pow(Math.random(), 2.2) * 3.8;

    const normR = (r - RING_INNER) / (RING_OUTER - RING_INNER);
    if (Math.random() < 0.03) {
      tmpColor.copy(cEmerald);
    } else if (normR < 0.25) {
      tmpColor.copy(cCobalt).lerp(cBlue, Math.random());
    } else if (normR < 0.65) {
      tmpColor.copy(cBlue).lerp(cLightBlue, Math.random() * 0.85);
    } else {
      tmpColor.copy(cLightBlue).lerp(cIce, Math.random() * 0.7);
    }

    radii[i] = r;
    angles[i] = angle;
    speeds[i] = speed;
    offsetsY[i] = ySpread;
    sizes[i] = size;
    alphas[i] = baseAlpha;
    colors[i * 3] = tmpColor.r;
    colors[i * 3 + 1] = tmpColor.g;
    colors[i * 3 + 2] = tmpColor.b;

    dummyPos[i * 3] = Math.cos(angle) * r;
    dummyPos[i * 3 + 1] = ySpread;
    dummyPos[i * 3 + 2] = Math.sin(angle) * r;
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(dummyPos, 3));
  geo.setAttribute('aRadius', new THREE.BufferAttribute(radii, 1));
  geo.setAttribute('aAngle', new THREE.BufferAttribute(angles, 1));
  geo.setAttribute('aSpeed', new THREE.BufferAttribute(speeds, 1));
  geo.setAttribute('aOffsetY', new THREE.BufferAttribute(offsetsY, 1));
  geo.setAttribute('aSize', new THREE.BufferAttribute(sizes, 1));
  geo.setAttribute('aColor', new THREE.BufferAttribute(colors, 3));
  geo.setAttribute('aAlpha', new THREE.BufferAttribute(alphas, 1));
  geo.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 0, 0), RING_OUTER + 0.5);

  const mat = new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
      uPixelRatio: { value: Math.min(window.devicePixelRatio || 1, 2) },
      uSunDir: { value: SUN_DIR.clone() },
      uCoreRadius: { value: CORE_RADIUS }
    },
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    vertexShader: /* glsl */ `
      attribute float aRadius;
      attribute float aAngle;
      attribute float aSpeed;
      attribute float aOffsetY;
      attribute float aSize;
      attribute vec3 aColor;
      attribute float aAlpha;

      uniform float uTime;
      uniform float uPixelRatio;
      uniform vec3 uSunDir;
      uniform float uCoreRadius;

      varying vec3 vColor;
      varying float vAlpha;

      void main() {
        float angle = aAngle + uTime * aSpeed;
        float bob = sin(angle * 3.0 + uTime * 0.45) * 0.014;

        vec3 localPos = vec3(
          cos(angle) * aRadius,
          aOffsetY + bob,
          sin(angle) * aRadius
        );

        vec4 worldPos = modelMatrix * vec4(localPos, 1.0);
        vec4 mvPosition = viewMatrix * worldPos;

        float shadow = 1.0;
        float proj = dot(localPos, uSunDir);
        if (proj < 0.0) {
          float perp = length(localPos - uSunDir * proj);
          shadow = mix(0.62, 1.0, smoothstep(uCoreRadius * 0.85, uCoreRadius * 1.1, perp));
        }

        vec3 viewDir = normalize(cameraPosition - worldPos.xyz);
        float limbBoost = 1.0 + 0.28 * (1.0 - abs(dot(normalize(localPos.xz), viewDir.xz)));

        vColor = aColor;
        vAlpha = aAlpha * shadow * clamp(limbBoost, 1.0, 1.28);

        float dist = max(1.2, -mvPosition.z);
        gl_PointSize = clamp(aSize * uPixelRatio * (11.5 / dist), 1.0, 14.0);
        gl_Position = projectionMatrix * mvPosition;
      }
    `,
    fragmentShader: /* glsl */ `
      varying vec3 vColor;
      varying float vAlpha;

      void main() {
        float d = length(gl_PointCoord - vec2(0.5));
        if (d > 0.5) discard;
        float core = smoothstep(0.5, 0.05, d);
        float alpha = pow(core, 1.65) * vAlpha;
        gl_FragColor = vec4(vColor, alpha);
      }
    `
  });

  const points = new THREE.Points(geo, mat);
  return { points, geo, mat };
}

function createStarfield(starCount = 2000, corridorDustCount = 520) {
  const starPos = new Float32Array(starCount * 3);
  const starColors = new Float32Array(starCount * 3);
  const cWhite = new THREE.Color(0xe6edf3);
  const cBlue = new THREE.Color(0xa8c7fa);
  const cDeep = new THREE.Color(0x58a6ff);
  const tmp = new THREE.Color();

  for (let i = 0; i < starCount; i++) {
    const r = 18 + Math.random() * 44;
    const theta = Math.random() * Math.PI * 2;
    const phi = Math.acos(2 * Math.random() - 1);
    starPos[i * 3] = r * Math.sin(phi) * Math.cos(theta);
    starPos[i * 3 + 1] = r * Math.sin(phi) * Math.sin(theta);
    starPos[i * 3 + 2] = r * Math.cos(phi);

    const pick = Math.random();
    if (pick < 0.6) tmp.copy(cWhite);
    else if (pick < 0.88) tmp.copy(cBlue);
    else tmp.copy(cDeep);

    starColors[i * 3] = tmp.r;
    starColors[i * 3 + 1] = tmp.g;
    starColors[i * 3 + 2] = tmp.b;
  }

  const starGeo = new THREE.BufferGeometry();
  starGeo.setAttribute('position', new THREE.BufferAttribute(starPos, 3));
  starGeo.setAttribute('color', new THREE.BufferAttribute(starColors, 3));
  const starMat = new THREE.PointsMaterial({
    size: 0.08,
    vertexColors: true,
    transparent: true,
    opacity: 0.72,
    depthWrite: false
  });
  const stars = new THREE.Points(starGeo, starMat);

  const motePos = new Float32Array(corridorDustCount * 3);
  for (let i = 0; i < corridorDustCount; i++) {
    motePos[i * 3] = (Math.random() - 0.5) * 14;
    motePos[i * 3 + 1] = (Math.random() - 0.5) * 9;
    motePos[i * 3 + 2] = -2 + Math.random() * 14;
  }
  const moteGeo = new THREE.BufferGeometry();
  moteGeo.setAttribute('position', new THREE.BufferAttribute(motePos, 3));
  const moteMat = new THREE.PointsMaterial({
    color: 0xa8c7fa,
    size: 0.032,
    transparent: true,
    opacity: 0.42,
    blending: THREE.AdditiveBlending,
    depthWrite: false
  });
  const motes = new THREE.Points(moteGeo, moteMat);

  return { stars, starGeo, starMat, motes, moteGeo, moteMat };
}

export function mountHeroScene(container, options = {}) {
  const { variant = 'home', scrollContainer = null } = options;
  if (!container) return { setState() {}, destroy() {}, resize() {} };

  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({
      antialias: true,
      alpha: true,
      powerPreference: 'high-performance'
    });
  } catch {
    return mountFallbackCanvas(container, options);
  }

  const pixelRatio = Math.min(window.devicePixelRatio || 1, 2);
  const scene = new THREE.Scene();
  scene.fog = new THREE.FogExp2(0x070b12, 0.022);

  const camera = new THREE.PerspectiveCamera(42, 1, 0.1, 120);

  renderer.setPixelRatio(pixelRatio);
  renderer.setClearColor(0x000000, 0);
  renderer.domElement.className = 'three-canvas-host';
  container.innerHTML = '';
  container.appendChild(renderer.domElement);

  // Tilted DeepMind × GitHub centerpiece + Rings of Dust group
  const centerpieceGroup = new THREE.Group();
  centerpieceGroup.rotation.z = -0.34;
  centerpieceGroup.rotation.x = 0.28;
  scene.add(centerpieceGroup);

  const deepMindCore = createDeepMindCenterpiece();
  centerpieceGroup.add(deepMindCore.group);

  const gitAssembly = createGitHubBranchAssembly();
  centerpieceGroup.add(gitAssembly.group);

  const ringVeil = createRingVeilMesh();
  centerpieceGroup.add(ringVeil.mesh);

  const dustSystem = createDustRingsSystem(28000);
  centerpieceGroup.add(dustSystem.points);

  const spaceField = createStarfield(2000, 520);
  scene.add(spaceField.stars);
  scene.add(spaceField.motes);

  // Scroll-driven flight splines (desktop keeps centerpiece clear on the right at scroll = 0)
  const desktopCamCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-2.55, 1.55, 9.8),
    new THREE.Vector3(-0.95, 0.72, 7.0),
    new THREE.Vector3(1.15, 0.28, 4.85),
    new THREE.Vector3(2.85, 1.12, 6.7)
  ]);
  const desktopLookCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-2.15, 0.1, 0.0),
    new THREE.Vector3(-0.45, 0.05, 0.0),
    new THREE.Vector3(0.35, -0.05, 0.15),
    new THREE.Vector3(0.0, 0.1, 0.0)
  ]);

  const mobileCamCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.3, 1.75, 11.2),
    new THREE.Vector3(0.25, 0.8, 8.2),
    new THREE.Vector3(1.1, 0.35, 5.8),
    new THREE.Vector3(2.0, 1.2, 7.6)
  ]);
  const mobileLookCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.0, -0.25, 0.0),
    new THREE.Vector3(0.0, 0.0, 0.0),
    new THREE.Vector3(0.15, 0.0, 0.0),
    new THREE.Vector3(0.0, 0.05, 0.0)
  ]);

  const chatCamCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.0, 1.85, 9.3),
    new THREE.Vector3(0.85, 1.05, 7.6),
    new THREE.Vector3(-0.65, 0.65, 8.2)
  ]);
  const chatLookCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.0, -0.45, 0.0),
    new THREE.Vector3(0.0, -0.1, 0.0),
    new THREE.Vector3(0.0, 0.0, 0.0)
  ]);

  let targetScroll = 0;
  let currentScroll = 0;
  let pointerX = 0;
  let pointerY = 0;
  let smoothPointerX = 0;
  let smoothPointerY = 0;
  let speedMult = 1.0;
  let targetSpeedMult = 1.0;
  let elapsed = 0;
  let isDesktop = (container.clientWidth || window.innerWidth) >= 960;
  let destroyed = false;
  let rafId = 0;

  const prefersReducedMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches ?? false;
  const clock = new THREE.Clock();
  const camTarget = new THREE.Vector3();
  const lookTarget = new THREE.Vector3();
  const pulsePos = new THREE.Vector3();

  const scrollTargetEl = scrollContainer || window;

  const updateScrollTarget = () => {
    if (scrollContainer) {
      const scrollMax = Math.max(1, scrollContainer.scrollHeight - scrollContainer.clientHeight);
      targetScroll = Math.min(1, Math.max(0, scrollContainer.scrollTop / scrollMax));
    } else {
      const scrollMax = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
      targetScroll = Math.min(1, Math.max(0, window.scrollY / scrollMax));
    }
  };

  const onPointerMove = (e) => {
    const w = window.innerWidth || 1;
    const h = window.innerHeight || 1;
    pointerX = (e.clientX / w) * 2 - 1;
    pointerY = -((e.clientY / h) * 2 - 1);
  };

  scrollTargetEl.addEventListener('scroll', updateScrollTarget, { passive: true });
  window.addEventListener('pointermove', onPointerMove, { passive: true });
  updateScrollTarget();

  const resize = () => {
    const w = container.clientWidth || 1;
    const h = container.clientHeight || 1;
    isDesktop = w >= 960;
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
    const damp = 1 - Math.exp(-dt * 4.5);
    speedMult += (targetSpeedMult - speedMult) * damp;
    elapsed += dt * speedMult * (prefersReducedMotion ? 0.25 : 1.0);
    const t = elapsed;

    currentScroll += (targetScroll - currentScroll) * damp;
    smoothPointerX += (pointerX - smoothPointerX) * damp;
    smoothPointerY += (pointerY - smoothPointerY) * damp;

    deepMindCore.starMat.uniforms.uTime.value = t;
    deepMindCore.crossMat.uniforms.uTime.value = t;
    dustSystem.mat.uniforms.uTime.value = t;

    deepMindCore.group.rotation.y = t * 0.22;
    deepMindCore.group.rotation.z = Math.sin(t * 0.35) * 0.06;

    gitAssembly.group.rotation.y = -t * 0.14;
    for (const p of gitAssembly.pulses) {
      const progress = (t * p.speed + p.offset) % 1;
      p.curve.getPointAt(progress, pulsePos);
      p.mesh.position.copy(pulsePos);
    }

    centerpieceGroup.rotation.y = smoothPointerX * 0.08 + Math.sin(t * 0.18) * 0.04;
    centerpieceGroup.rotation.x = 0.28 + smoothPointerY * 0.05;

    spaceField.stars.rotation.y = -t * 0.008;
    spaceField.motes.rotation.y = t * 0.018;

    const camCurve = variant === 'chat'
      ? chatCamCurve
      : (isDesktop ? desktopCamCurve : mobileCamCurve);
    const lookCurve = variant === 'chat'
      ? chatLookCurve
      : (isDesktop ? desktopLookCurve : mobileLookCurve);

    camCurve.getPointAt(currentScroll, camTarget);
    lookCurve.getPointAt(currentScroll, lookTarget);

    camTarget.x += smoothPointerX * 0.34;
    camTarget.y += smoothPointerY * 0.22;

    camera.position.copy(camTarget);
    camera.lookAt(lookTarget);

    renderer.render(scene, camera);
  };
  animate();

  return {
    setState(mode) {
      targetSpeedMult = mode === 'thinking' ? 2.2 : 1.0;
    },
    resize,
    destroy() {
      destroyed = true;
      cancelAnimationFrame(rafId);
      scrollTargetEl.removeEventListener('scroll', updateScrollTarget);
      window.removeEventListener('pointermove', onPointerMove);
      ro.disconnect();

      for (const item of deepMindCore.disposables) item.dispose();
      for (const item of gitAssembly.disposables) item.dispose();
      ringVeil.geo.dispose();
      ringVeil.mat.dispose();
      dustSystem.geo.dispose();
      dustSystem.mat.dispose();
      spaceField.starGeo.dispose();
      spaceField.starMat.dispose();
      spaceField.moteGeo.dispose();
      spaceField.moteMat.dispose();
      renderer.dispose();
      renderer.domElement.remove();
    }
  };
}
