import {
  AmbientLight,
  BufferAttribute,
  BufferGeometry,
  Color,
  DirectionalLight,
  EdgesGeometry,
  Group,
  IcosahedronGeometry,
  LineBasicMaterial,
  LineSegments,
  Mesh,
  MeshStandardMaterial,
  OctahedronGeometry,
  PerspectiveCamera,
  Points,
  PointsMaterial,
  Scene,
  SphereGeometry,
  Vector3,
  WebGLRenderer,
} from 'three';

interface DeviceProfile {
  reducedMotion: boolean;
  lowPower: boolean;
  dpr: number;
}

function getDeviceProfile(): DeviceProfile {
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const coarsePointer = window.matchMedia('(pointer: coarse)').matches;
  const smallScreen = window.innerWidth < 768;
  const lowCores =
    typeof navigator.hardwareConcurrency === 'number' && navigator.hardwareConcurrency <= 4;
  const saveData =
    (navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData ===
    true;

  return {
    reducedMotion,
    lowPower: coarsePointer || smallScreen || lowCores || saveData,
    dpr: Math.min(window.devicePixelRatio || 1, 1.5),
  };
}

function isDarkTheme(): boolean {
  return document.documentElement.classList.contains('dark');
}

function createCirclePoints(radius: number, segments: number): BufferGeometry {
  const positions: number[] = [];
  for (let i = 0; i < segments; i++) {
    const a0 = (i / segments) * Math.PI * 2;
    const a1 = ((i + 1) / segments) * Math.PI * 2;
    positions.push(
      Math.cos(a0) * radius,
      0,
      Math.sin(a0) * radius,
      Math.cos(a1) * radius,
      0,
      Math.sin(a1) * radius
    );
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new BufferAttribute(new Float32Array(positions), 3));
  return geometry;
}

function initBackgroundScene(
  canvas: HTMLCanvasElement,
  profile: DeviceProfile,
  onThemeChange: (fn: (dark: boolean) => void) => void
) {
  let renderer: WebGLRenderer;
  try {
    renderer = new WebGLRenderer({
      canvas,
      antialias: !profile.lowPower,
      alpha: true,
      powerPreference: 'low-power',
    });
  } catch {
    return;
  }

  renderer.setPixelRatio(profile.dpr);
  renderer.setSize(window.innerWidth, window.innerHeight, false);

  const scene = new Scene();
  const camera = new PerspectiveCamera(55, window.innerWidth / window.innerHeight, 0.1, 120);
  camera.position.set(0, 0, 18);

  const networkGroup = new Group();
  scene.add(networkGroup);

  const nodeCount = profile.lowPower ? 30 : 64;
  const spreadX = 28;
  const spreadY = 20;
  const spreadZ = 34;
  const connectDistance = profile.lowPower ? 7.2 : 6.6;

  // Deterministic pseudo-random helper for balanced spatial distribution
  let seed = 42;
  const rand = () => {
    seed = (seed * 1664525 + 1013904223) % 4294967296;
    return seed / 4294967296;
  };

  const nodeCoords: Vector3[] = [];
  const nodePositions = new Float32Array(nodeCount * 3);

  for (let i = 0; i < nodeCount; i++) {
    const x = (rand() - 0.5) * spreadX;
    const y = (rand() - 0.5) * spreadY;
    const z = (rand() - 0.5) * spreadZ - 4;
    nodeCoords.push(new Vector3(x, y, z));
    nodePositions[i * 3] = x;
    nodePositions[i * 3 + 1] = y;
    nodePositions[i * 3 + 2] = z;
  }

  const pointsGeometry = new BufferGeometry();
  pointsGeometry.setAttribute('position', new BufferAttribute(nodePositions, 3));

  const pointsMaterial = new PointsMaterial({
    size: profile.lowPower ? 0.16 : 0.18,
    transparent: true,
    opacity: 0.72,
    sizeAttenuation: true,
  });

  const nodesMesh = new Points(pointsGeometry, pointsMaterial);
  networkGroup.add(nodesMesh);

  const edgePositions: number[] = [];
  const edgePairs: Array<[Vector3, Vector3]> = [];
  for (let i = 0; i < nodeCount; i++) {
    let links = 0;
    for (let j = i + 1; j < nodeCount; j++) {
      if (nodeCoords[i].distanceTo(nodeCoords[j]) < connectDistance && links < 4) {
        edgePositions.push(
          nodeCoords[i].x,
          nodeCoords[i].y,
          nodeCoords[i].z,
          nodeCoords[j].x,
          nodeCoords[j].y,
          nodeCoords[j].z
        );
        edgePairs.push([nodeCoords[i], nodeCoords[j]]);
        links++;
      }
    }
  }

  const linesGeometry = new BufferGeometry();
  linesGeometry.setAttribute('position', new BufferAttribute(new Float32Array(edgePositions), 3));
  const linesMaterial = new LineBasicMaterial({
    transparent: true,
    opacity: 0.22,
  });
  const linesMesh = new LineSegments(linesGeometry, linesMaterial);
  networkGroup.add(linesMesh);

  // Subtle travelling packets along network edges
  const packetCount = profile.reducedMotion || profile.lowPower ? 0 : Math.min(14, edgePairs.length);
  const packetPositions = new Float32Array(Math.max(packetCount, 1) * 3);
  const packetProgress = new Float32Array(packetCount);
  const packetSpeed = new Float32Array(packetCount);
  const packetEdgeIdx: number[] = [];

  for (let i = 0; i < packetCount; i++) {
    packetProgress[i] = rand();
    packetSpeed[i] = 0.15 + rand() * 0.22;
    packetEdgeIdx.push(Math.floor((i / Math.max(packetCount, 1)) * edgePairs.length));
  }

  const packetGeometry = new BufferGeometry();
  packetGeometry.setAttribute('position', new BufferAttribute(packetPositions, 3));
  const packetMaterial = new PointsMaterial({
    size: 0.24,
    transparent: true,
    opacity: 0.85,
    sizeAttenuation: true,
  });
  const packetsMesh = new Points(packetGeometry, packetMaterial);
  if (packetCount > 0) {
    networkGroup.add(packetsMesh);
  }

  const applyTheme = (dark: boolean) => {
    if (dark) {
      pointsMaterial.color = new Color('#60a5fa');
      pointsMaterial.opacity = 0.72;
      linesMaterial.color = new Color('#3b82f6');
      linesMaterial.opacity = 0.24;
      packetMaterial.color = new Color('#93c5fd');
    } else {
      pointsMaterial.color = new Color('#3b82f6');
      pointsMaterial.opacity = 0.55;
      linesMaterial.color = new Color('#64748b');
      linesMaterial.opacity = 0.16;
      packetMaterial.color = new Color('#2563eb');
    }
  };

  applyTheme(isDarkTheme());
  onThemeChange((dark) => {
    applyTheme(dark);
    if (profile.reducedMotion) {
      renderer.render(scene, camera);
    }
  });

  let targetMouseX = 0;
  let targetMouseY = 0;
  let mouseX = 0;
  let mouseY = 0;
  let scrollRatio = 0;

  const updateScroll = () => {
    const maxScroll = Math.max(
      document.documentElement.scrollHeight - window.innerHeight,
      1
    );
    scrollRatio = Math.min(Math.max(window.scrollY / maxScroll, 0), 1);
  };
  updateScroll();

  if (!profile.reducedMotion) {
    window.addEventListener(
      'pointermove',
      (e) => {
        targetMouseX = (e.clientX / window.innerWidth - 0.5) * 2;
        targetMouseY = (e.clientY / window.innerHeight - 0.5) * 2;
      },
      { passive: true }
    );
    window.addEventListener('scroll', updateScroll, { passive: true });
  }

  window.addEventListener(
    'resize',
    () => {
      camera.aspect = window.innerWidth / window.innerHeight;
      camera.updateProjectionMatrix();
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
      renderer.setSize(window.innerWidth, window.innerHeight, false);
      if (profile.reducedMotion) {
        renderer.render(scene, camera);
      }
    },
    { passive: true }
  );

  // Render initial frame immediately
  renderer.render(scene, camera);
  if (profile.reducedMotion) return;

  let rafId = 0;
  let lastTime = performance.now();

  const tick = (now: number) => {
    if (document.hidden) {
      rafId = 0;
      return;
    }

    const dt = Math.min((now - lastTime) / 1000, 0.05);
    lastTime = now;

    mouseX += (targetMouseX - mouseX) * 0.05;
    mouseY += (targetMouseY - mouseY) * 0.05;

    networkGroup.rotation.y += dt * 0.032;
    networkGroup.rotation.x = mouseY * 0.06;
    networkGroup.rotation.z = -mouseX * 0.04;

    const targetCamZ = 18 - scrollRatio * 14;
    const targetCamY = -scrollRatio * 4.5 - mouseY * 0.6;
    const targetCamX = mouseX * 0.9;

    camera.position.x += (targetCamX - camera.position.x) * 0.06;
    camera.position.y += (targetCamY - camera.position.y) * 0.06;
    camera.position.z += (targetCamZ - camera.position.z) * 0.06;
    camera.lookAt(0, -scrollRatio * 2.5, -4);

    if (packetCount > 0) {
      const posAttr = packetGeometry.getAttribute('position') as BufferAttribute;
      for (let i = 0; i < packetCount; i++) {
        packetProgress[i] = (packetProgress[i] + dt * packetSpeed[i]) % 1;
        const [a, b] = edgePairs[packetEdgeIdx[i]];
        const t = packetProgress[i];
        posAttr.setXYZ(
          i,
          a.x + (b.x - a.x) * t,
          a.y + (b.y - a.y) * t,
          a.z + (b.z - a.z) * t
        );
      }
      posAttr.needsUpdate = true;
    }

    renderer.render(scene, camera);
    rafId = requestAnimationFrame(tick);
  };

  const startLoop = () => {
    if (!rafId && !document.hidden) {
      lastTime = performance.now();
      rafId = requestAnimationFrame(tick);
    }
  };

  document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
      if (rafId) {
        cancelAnimationFrame(rafId);
        rafId = 0;
      }
    } else {
      startLoop();
    }
  });

  startLoop();
}

function initHeroScene(
  canvas: HTMLCanvasElement,
  profile: DeviceProfile,
  onThemeChange: (fn: (dark: boolean) => void) => void
) {
  const container = canvas.parentElement;
  if (!container) return;

  let renderer: WebGLRenderer;
  try {
    renderer = new WebGLRenderer({
      canvas,
      antialias: true,
      alpha: true,
      powerPreference: 'high-performance',
    });
  } catch {
    return;
  }

  const getSize = () => ({
    w: Math.max(container.clientWidth, 260),
    h: Math.max(container.clientHeight, 260),
  });

  const { w, h } = getSize();
  renderer.setPixelRatio(profile.dpr);
  renderer.setSize(w, h, false);

  const scene = new Scene();
  const camera = new PerspectiveCamera(42, w / h, 0.1, 50);
  camera.position.set(0, 0.15, 6.2);

  const ambientLight = new AmbientLight('#ffffff', 0.85);
  scene.add(ambientLight);

  const keyLight = new DirectionalLight('#93c5fd', 1.4);
  keyLight.position.set(4, 5, 5);
  scene.add(keyLight);

  const globeGroup = new Group();
  scene.add(globeGroup);

  // Inner core polyhedron
  const coreGeo = new IcosahedronGeometry(1.05, 1);
  const coreMat = new MeshStandardMaterial({
    roughness: 0.35,
    metalness: 0.25,
    flatShading: true,
    transparent: true,
    opacity: 0.88,
  });
  const coreMesh = new Mesh(coreGeo, coreMat);
  globeGroup.add(coreMesh);

  // Inner wireframe edges
  const coreWireGeo = new EdgesGeometry(coreGeo);
  const coreWireMat = new LineBasicMaterial({
    transparent: true,
    opacity: 0.55,
  });
  globeGroup.add(new LineSegments(coreWireGeo, coreWireMat));

  // Outer geodesic wireframe globe
  const outerGeo = new IcosahedronGeometry(1.72, profile.lowPower ? 1 : 2);
  const outerWireGeo = new EdgesGeometry(outerGeo);
  const outerWireMat = new LineBasicMaterial({
    transparent: true,
    opacity: 0.45,
  });
  globeGroup.add(new LineSegments(outerWireGeo, outerWireMat));

  // Two tilted orbital rings
  const ringMat1 = new LineBasicMaterial({ transparent: true, opacity: 0.4 });
  const ring1 = new LineSegments(createCirclePoints(2.15, 64), ringMat1);
  ring1.rotation.set(Math.PI * 0.22, 0, Math.PI * 0.12);
  globeGroup.add(ring1);

  const ringMat2 = new LineBasicMaterial({ transparent: true, opacity: 0.3 });
  const ring2 = new LineSegments(createCirclePoints(2.38, 64), ringMat2);
  ring2.rotation.set(-Math.PI * 0.28, 0.4, -Math.PI * 0.18);
  globeGroup.add(ring2);

  // Linked satellite server nodes around the globe
  const satNodeCoords = [
    new Vector3(2.15, 0, 0).applyEuler(ring1.rotation),
    new Vector3(-2.15, 0, 0).applyEuler(ring1.rotation),
    new Vector3(0, 0, 2.15).applyEuler(ring1.rotation),
    new Vector3(0, 0, -2.38).applyEuler(ring2.rotation),
    new Vector3(1.68, 0, 1.68).applyEuler(ring2.rotation),
    new Vector3(-1.68, 0, -1.68).applyEuler(ring2.rotation),
  ];

  const satGeo = new OctahedronGeometry(0.11, 0);
  const satMat = new MeshStandardMaterial({
    roughness: 0.2,
    metalness: 0.4,
  });

  const linkPositions: number[] = [];
  satNodeCoords.forEach((pos) => {
    const sat = new Mesh(satGeo, satMat);
    sat.position.copy(pos);
    globeGroup.add(sat);
    linkPositions.push(0, 0, 0, pos.x, pos.y, pos.z);
  });

  // Outer geodesic vertices as subtle node dots
  const vertexGeo = new SphereGeometry(0.036, 8, 8);
  const vertexMat = new MeshStandardMaterial({ roughness: 0.3 });
  const posAttr = outerGeo.getAttribute('position');
  const seen = new Set<string>();
  for (let i = 0; i < posAttr.count; i++) {
    const vx = posAttr.getX(i);
    const vy = posAttr.getY(i);
    const vz = posAttr.getZ(i);
    const key = `${vx.toFixed(2)},${vy.toFixed(2)},${vz.toFixed(2)}`;
    if (!seen.has(key)) {
      seen.add(key);
      if (seen.size % (profile.lowPower ? 2 : 1) === 0) {
        const dot = new Mesh(vertexGeo, vertexMat);
        dot.position.set(vx, vy, vz);
        globeGroup.add(dot);
      }
    }
  }

  const radialLinkGeo = new BufferGeometry();
  radialLinkGeo.setAttribute('position', new BufferAttribute(new Float32Array(linkPositions), 3));
  const radialLinkMat = new LineBasicMaterial({ transparent: true, opacity: 0.35 });
  globeGroup.add(new LineSegments(radialLinkGeo, radialLinkMat));

  const applyTheme = (dark: boolean) => {
    if (dark) {
      coreMat.color = new Color('#1e293b');
      coreMat.emissive = new Color('#1d4ed8');
      coreMat.emissiveIntensity = 0.28;
      coreWireMat.color = new Color('#60a5fa');
      outerWireMat.color = new Color('#3b82f6');
      outerWireMat.opacity = 0.42;
      ringMat1.color = new Color('#60a5fa');
      ringMat2.color = new Color('#38bdf8');
      satMat.color = new Color('#93c5fd');
      satMat.emissive = new Color('#2563eb');
      satMat.emissiveIntensity = 0.4;
      vertexMat.color = new Color('#93c5fd');
      radialLinkMat.color = new Color('#60a5fa');
    } else {
      coreMat.color = new Color('#e2e8f0');
      coreMat.emissive = new Color('#2563eb');
      coreMat.emissiveIntensity = 0.12;
      coreWireMat.color = new Color('#2563eb');
      outerWireMat.color = new Color('#3b82f6');
      outerWireMat.opacity = 0.35;
      ringMat1.color = new Color('#2563eb');
      ringMat2.color = new Color('#64748b');
      satMat.color = new Color('#2563eb');
      satMat.emissive = new Color('#1d4ed8');
      satMat.emissiveIntensity = 0.15;
      vertexMat.color = new Color('#2563eb');
      radialLinkMat.color = new Color('#3b82f6');
    }
  };

  applyTheme(isDarkTheme());
  onThemeChange((dark) => {
    applyTheme(dark);
    if (profile.reducedMotion) {
      renderer.render(scene, camera);
    }
  });

  // Initial angled pose
  globeGroup.rotation.set(0.28, -0.45, 0.08);

  // Drag to rotate (disabled on mobile / low-power / reduced-motion; never blocks page scrolling)
  let isDragging = false;
  let lastPointerX = 0;
  let lastPointerY = 0;
  let velX = 0;
  let velY = 0;

  if (!profile.lowPower && !profile.reducedMotion) {
    canvas.style.cursor = 'grab';

    canvas.addEventListener('pointerdown', (e) => {
      if (e.pointerType === 'touch') return;
      isDragging = true;
      lastPointerX = e.clientX;
      lastPointerY = e.clientY;
      canvas.style.cursor = 'grabbing';
      try {
        canvas.setPointerCapture(e.pointerId);
      } catch {}
    });

    canvas.addEventListener('pointermove', (e) => {
      if (!isDragging) return;
      const dx = e.clientX - lastPointerX;
      const dy = e.clientY - lastPointerY;
      lastPointerX = e.clientX;
      lastPointerY = e.clientY;
      velY = dx * 0.008;
      velX = dy * 0.008;
      globeGroup.rotation.y += velY;
      globeGroup.rotation.x = Math.max(-1.1, Math.min(1.1, globeGroup.rotation.x + velX));
    });

    const endDrag = (e: PointerEvent) => {
      if (!isDragging) return;
      isDragging = false;
      canvas.style.cursor = 'grab';
      try {
        canvas.releasePointerCapture(e.pointerId);
      } catch {}
    };

    canvas.addEventListener('pointerup', endDrag);
    canvas.addEventListener('pointercancel', endDrag);
  }

  const resizeObserver = new ResizeObserver(() => {
    const next = getSize();
    camera.aspect = next.w / next.h;
    camera.updateProjectionMatrix();
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
    renderer.setSize(next.w, next.h, false);
    if (profile.reducedMotion) {
      renderer.render(scene, camera);
    }
  });
  resizeObserver.observe(container);

  renderer.render(scene, camera);
  if (profile.reducedMotion) return;

  let isVisible = true;
  let rafId = 0;
  let lastTime = performance.now();

  const tick = (now: number) => {
    if (document.hidden || !isVisible) {
      rafId = 0;
      return;
    }

    const dt = Math.min((now - lastTime) / 1000, 0.05);
    lastTime = now;

    if (!isDragging) {
      globeGroup.rotation.y += dt * 0.24 + velY;
      globeGroup.rotation.x = Math.max(
        -1.1,
        Math.min(1.1, globeGroup.rotation.x + velX)
      );
      velX *= 0.92;
      velY *= 0.92;
    }

    ring1.rotation.z += dt * 0.14;
    ring2.rotation.z -= dt * 0.1;

    renderer.render(scene, camera);
    rafId = requestAnimationFrame(tick);
  };

  const syncPlayback = () => {
    if (!document.hidden && isVisible) {
      if (!rafId) {
        lastTime = performance.now();
        rafId = requestAnimationFrame(tick);
      }
    } else if (rafId) {
      cancelAnimationFrame(rafId);
      rafId = 0;
    }
  };

  const io = new IntersectionObserver(
    (entries) => {
      isVisible = entries[0]?.isIntersecting ?? false;
      syncPlayback();
    },
    { threshold: 0.02 }
  );
  io.observe(container);

  document.addEventListener('visibilitychange', syncPlayback);
  syncPlayback();
}

export function initThreeScenes(): void {
  const profile = getDeviceProfile();
  const themeListeners: Array<(dark: boolean) => void> = [];

  const observer = new MutationObserver(() => {
    const dark = isDarkTheme();
    themeListeners.forEach((fn) => fn(dark));
  });
  observer.observe(document.documentElement, {
    attributes: true,
    attributeFilter: ['class'],
  });

  const onThemeChange = (fn: (dark: boolean) => void) => {
    themeListeners.push(fn);
  };

  const bgCanvas = document.getElementById('bg-canvas') as HTMLCanvasElement | null;
  if (bgCanvas) {
    initBackgroundScene(bgCanvas, profile, onThemeChange);
  }

  const heroCanvas = document.getElementById('hero-canvas') as HTMLCanvasElement | null;
  if (heroCanvas) {
    initHeroScene(heroCanvas, profile, onThemeChange);
  }
}
