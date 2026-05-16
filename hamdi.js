// ─── CURSOR ───────────────────────────────────────────────────
const cursor = document.getElementById('cursor');
const ring = document.getElementById('cursor-ring');
let mx = 0, my = 0, rx = 0, ry = 0;
document.addEventListener('mousemove', e => { mx = e.clientX; my = e.clientY; });
function animCursor() {
  cursor.style.left = mx + 'px'; cursor.style.top = my + 'px';
  rx += (mx - rx) * 0.12; ry += (my - ry) * 0.12;
  ring.style.left = rx + 'px'; ring.style.top = ry + 'px';
  requestAnimationFrame(animCursor);
}
animCursor();
document.querySelectorAll('a, button').forEach(el => {
  el.addEventListener('mouseenter', () => { cursor.style.transform = 'translate(-50%,-50%) scale(2.5)'; });
  el.addEventListener('mouseleave', () => { cursor.style.transform = 'translate(-50%,-50%) scale(1)'; });
});

// ─── SHARED HELPERS ───────────────────────────────────────────
const PI2 = Math.PI * 2;

function makeScene(canvas, w, h) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.setSize(w, h);
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(60, w / h, 0.1, 100);
  return { renderer, scene, camera };
}

function addLights(scene, mainColor, rimColor) {
  const amb = new THREE.AmbientLight(0x111122, 0.6);
  scene.add(amb);
  const main = new THREE.PointLight(mainColor, 3, 20);
  main.position.set(4, 5, 4);
  scene.add(main);
  const rim = new THREE.PointLight(rimColor, 2, 20);
  rim.position.set(-4, -2, -4);
  scene.add(rim);
  const bottom = new THREE.PointLight(0x0022ff, 1, 15);
  bottom.position.set(0, -4, 0);
  scene.add(bottom);
}

function makeDragControl(canvas, obj) {
  let dragging = false, lastX = 0, lastY = 0, velX = 0, velY = 0;
  canvas.addEventListener('mousedown', e => { dragging = true; lastX = e.clientX; lastY = e.clientY; velX = velY = 0; });
  window.addEventListener('mouseup', () => { dragging = false; });
  window.addEventListener('mousemove', e => {
    if (!dragging) return;
    const dx = e.clientX - lastX, dy = e.clientY - lastY;
    obj.rotation.y += dx * 0.012; obj.rotation.x += dy * 0.012;
    velX = dx; velY = dy; lastX = e.clientX; lastY = e.clientY;
  });
  canvas.addEventListener('touchstart', e => { lastX = e.touches[0].clientX; lastY = e.touches[0].clientY; dragging = true; }, { passive: true });
  canvas.addEventListener('touchmove', e => {
    if (!dragging) return;
    const dx = e.touches[0].clientX - lastX, dy = e.touches[0].clientY - lastY;
    obj.rotation.y += dx * 0.012; obj.rotation.x += dy * 0.012;
    velX = dx; velY = dy; lastX = e.touches[0].clientX; lastY = e.touches[0].clientY;
  }, { passive: true });
  canvas.addEventListener('touchend', () => { dragging = false; });
  return {
    update() {
      if (!dragging) { obj.rotation.y += velX * 0.004; velX *= 0.92; obj.rotation.x += velY * 0.004; velY *= 0.92; }
    }
  };
}

// ─── HERO CANVAS ──────────────────────────────────────────────
(function() {
  const canvas = document.getElementById('hero-canvas');
  const W = window.innerWidth, H = window.innerHeight;
  const { renderer, scene, camera } = makeScene(canvas, W, H);
  camera.position.z = 18;
  renderer.setClearColor(0x000000, 0);

  // Particle field
  const count = 2200;
  const positions = new Float32Array(count * 3);
  const colors = new Float32Array(count * 3);
  const sizes = new Float32Array(count);
  for (let i = 0; i < count; i++) {
    positions[i*3]   = (Math.random() - 0.5) * 60;
    positions[i*3+1] = (Math.random() - 0.5) * 60;
    positions[i*3+2] = (Math.random() - 0.5) * 40;
    const t = Math.random();
    colors[i*3]   = t < 0.5 ? 0 : 1;
    colors[i*3+1] = t < 0.5 ? 0.96 : 0;
    colors[i*3+2] = t < 0.5 ? 1 : 0.43;
    sizes[i] = Math.random() * 2.5 + 0.5;
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  geo.setAttribute('size', new THREE.BufferAttribute(sizes, 1));
  const mat = new THREE.PointsMaterial({ size: 0.18, vertexColors: true, transparent: true, opacity: 0.7, sizeAttenuation: true });
  const stars = new THREE.Points(geo, mat);
  scene.add(stars);

  // Floating geometric shape in hero
  const heroGroup = new THREE.Group();
  // Main octahedron
  const oct = new THREE.Mesh(
    new THREE.OctahedronGeometry(2.5, 1),
    new THREE.MeshPhongMaterial({ color: 0x001a2e, emissive: 0x001a2e, wireframe: false, transparent: true, opacity: 0.8 })
  );
  heroGroup.add(oct);
  const octWire = new THREE.Mesh(
    new THREE.OctahedronGeometry(2.52, 1),
    new THREE.MeshBasicMaterial({ color: 0x00f5ff, wireframe: true, transparent: true, opacity: 0.5 })
  );
  heroGroup.add(octWire);
  // Inner glow sphere
  const innerSphere = new THREE.Mesh(
    new THREE.SphereGeometry(1.2, 16, 16),
    new THREE.MeshPhongMaterial({ color: 0x00f5ff, emissive: 0x005566, transparent: true, opacity: 0.3 })
  );
  heroGroup.add(innerSphere);
  // Orbiting rings
  for (let i = 0; i < 3; i++) {
    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(3.5 + i * 0.8, 0.04, 6, 64),
      new THREE.MeshBasicMaterial({ color: i === 0 ? 0x00f5ff : i === 1 ? 0xff006e : 0xffd700, transparent: true, opacity: 0.6 })
    );
    ring.rotation.x = Math.PI * (i * 0.33 + 0.1);
    ring.rotation.y = Math.PI * (i * 0.25);
    heroGroup.add(ring);
  }
  heroGroup.position.set(4, 0, -4);
  scene.add(heroGroup);
  addLights(scene, 0x00f5ff, 0xff006e);

  let t = 0;
  function animate() {
    requestAnimationFrame(animate);
    t += 0.008;
    stars.rotation.y += 0.0003;
    heroGroup.rotation.y += 0.005;
    heroGroup.rotation.x = Math.sin(t * 0.3) * 0.2;
    heroGroup.position.y = Math.sin(t * 0.5) * 0.4;
    innerSphere.rotation.y += 0.012;
    renderer.render(scene, camera);
  }
  animate();

  window.addEventListener('resize', () => {
    renderer.setSize(window.innerWidth, window.innerHeight);
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
  });
})();

// ─── CHARACTER CANVAS FACTORY ─────────────────────────────────
function buildCharCanvas(canvasId, color, accentColor, type) {
  const canvas = document.getElementById(canvasId);
  const wrap = canvas.parentElement;
  const W = wrap.offsetWidth || 400, H = 340;
  const { renderer, scene, camera } = makeScene(canvas, W, H);
  camera.position.z = 6;
  renderer.setClearColor(0x0a0d14, 1);

  addLights(scene, color, accentColor);

  // Floor grid
  const gridHelper = new THREE.GridHelper(10, 20, accentColor, 0x1a2035);
  gridHelper.position.y = -2;
  scene.add(gridHelper);

  const group = new THREE.Group();

  if (type === 'assassin') {
    // Kalix — sleek angular figure
    // Body
    const body = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.45, 1.6, 6), new THREE.MeshPhongMaterial({ color: 0x050a14, emissive: color, emissiveIntensity: 0.1 }));
    body.position.set(0, 0, 0);
    group.add(body);
    // Head
    const head = new THREE.Mesh(new THREE.OctahedronGeometry(0.42, 0), new THREE.MeshPhongMaterial({ color, emissive: color, emissiveIntensity: 0.4 }));
    head.position.y = 1.2;
    group.add(head);
    // Shoulders
    [-0.8, 0.8].forEach(x => {
      const sh = new THREE.Mesh(new THREE.TetrahedronGeometry(0.3), new THREE.MeshPhongMaterial({ color, emissive: color, emissiveIntensity: 0.3 }));
      sh.position.set(x, 0.4, 0);
      group.add(sh);
    });
    // Legs
    [-0.22, 0.22].forEach(x => {
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.1, 1.2, 5), new THREE.MeshPhongMaterial({ color: 0x05101a }));
      leg.position.set(x, -1.4, 0);
      group.add(leg);
    });
    // Energy blade
    const blade = new THREE.Mesh(new THREE.BoxGeometry(0.06, 1.5, 0.01), new THREE.MeshBasicMaterial({ color }));
    blade.position.set(1.1, 0.2, 0); blade.rotation.z = -0.2;
    group.add(blade);
    // Particles
    for (let i = 0; i < 60; i++) {
      const p = new THREE.Mesh(new THREE.SphereGeometry(0.03, 4, 4), new THREE.MeshBasicMaterial({ color, transparent: true, opacity: Math.random() * 0.8 + 0.2 }));
      p.position.set((Math.random()-0.5)*3, (Math.random()-0.5)*3, (Math.random()-0.5)*1.5);
      group.add(p);
    }
  } else if (type === 'tank') {
    // Theron — bulky armored figure
    const mat = new THREE.MeshPhongMaterial({ color: 0x1a1a2e, emissive: color, emissiveIntensity: 0.2, shininess: 120 });
    const matAccent = new THREE.MeshBasicMaterial({ color });
    // Torso
    const torso = new THREE.Mesh(new THREE.BoxGeometry(1.4, 1.6, 0.9), mat);
    group.add(torso);
    // Shoulder pads
    [-0.95, 0.95].forEach(x => {
      const sp = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.5, 0.8), mat);
      sp.position.set(x, 0.5, 0); group.add(sp);
    });
    // Head (helmet)
    const helm = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.65, 0.65), mat);
    helm.position.y = 1.25; group.add(helm);
    const visor = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.15, 0.1), matAccent);
    visor.position.set(0, 1.28, 0.37); group.add(visor);
    // Legs
    [-0.35, 0.35].forEach(x => {
      const leg = new THREE.Mesh(new THREE.BoxGeometry(0.5, 1.1, 0.5), mat);
      leg.position.set(x, -1.35, 0); group.add(leg);
    });
    // Arms
    [-1.05, 1.05].forEach(x => {
      const arm = new THREE.Mesh(new THREE.BoxGeometry(0.4, 1.0, 0.4), mat);
      arm.position.set(x, -0.2, 0); group.add(arm);
    });
    // Shield
    const shield = new THREE.Mesh(new THREE.BoxGeometry(0.1, 1.2, 0.9), new THREE.MeshPhongMaterial({ color: 0x0a0a1a, emissive: color, emissiveIntensity: 0.4 }));
    shield.position.set(-1.5, 0, 0); group.add(shield);
    // Glow lines
    for (let i = 0; i < 4; i++) {
      const line = new THREE.Mesh(new THREE.BoxGeometry(1.42, 0.04, 0.02), matAccent);
      line.position.set(0, -0.5 + i * 0.35, 0.46); group.add(line);
    }
  } else {
    // Lyria — mystical floating mage
    const matCore = new THREE.MeshPhongMaterial({ color: 0x0a0515, emissive: color, emissiveIntensity: 0.3 });
    const matGlow = new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.7 });
    // Flowing robe body
    const robe = new THREE.Mesh(new THREE.ConeGeometry(0.55, 1.8, 8), matCore);
    robe.position.y = -0.4;
    group.add(robe);
    // Upper body
    const upper = new THREE.Mesh(new THREE.SphereGeometry(0.38, 12, 12), matCore);
    upper.position.y = 0.6;
    group.add(upper);
    // Head
    const face = new THREE.Mesh(new THREE.SphereGeometry(0.32, 12, 12), new THREE.MeshPhongMaterial({ color, emissive: color, emissiveIntensity: 0.5 }));
    face.position.y = 1.15; group.add(face);
    // Crown/halo
    const halo = new THREE.Mesh(new THREE.TorusGeometry(0.5, 0.04, 6, 32), matGlow);
    halo.position.y = 1.5; group.add(halo);
    // Orbiting orbs
    for (let i = 0; i < 5; i++) {
      const orb = new THREE.Mesh(new THREE.SphereGeometry(0.1, 8, 8), new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.9 }));
      const angle = (i / 5) * PI2;
      orb.position.set(Math.cos(angle) * 1.1, 0.2 + Math.sin(angle * 2) * 0.3, Math.sin(angle) * 1.1);
      orb.userData.angle = angle;
      group.add(orb);
    }
    // Staff
    const staff = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 2.5, 6), new THREE.MeshPhongMaterial({ color: 0x110022, emissive: color, emissiveIntensity: 0.2 }));
    staff.position.set(1, -0.1, 0); staff.rotation.z = 0.3; group.add(staff);
    const gem = new THREE.Mesh(new THREE.OctahedronGeometry(0.18), matGlow);
    gem.position.set(1.37, 1.04, 0); group.add(gem);
  }

  group.position.y = -0.2;
  group.visible = false;
  scene.add(group);

  const drag = makeDragControl(canvas, group);

  // Pedestal glow ring
  const pedestal = new THREE.Mesh(
    new THREE.TorusGeometry(0.7, 0.04, 6, 32),
    new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.6 })
  );
  pedestal.rotation.x = Math.PI / 2;
  pedestal.position.y = -2;
  scene.add(pedestal);

  // Spawn burst — dormant particle shell that fires on reveal()
  const burst = new THREE.Group();
  burst.position.set(0, -0.2, 0);
  scene.add(burst);
  const burstParticles = [];
  for (let i = 0; i < 90; i++) {
    const p = new THREE.Mesh(
      new THREE.SphereGeometry(0.045, 5, 5),
      new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0 })
    );
    const dir = new THREE.Vector3(Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5).normalize();
    p.userData = { dir, speed: Math.random() * 0.09 + 0.04, life: 0 };
    burstParticles.push(p);
    burst.add(p);
  }

  // Punch-in tween: avoid scale=0 (degenerate matrix). Goes 0.7 → 1.05 → 1.0.
  let revealT = -1;
  function reveal() {
    group.visible = true;
    group.scale.setScalar(0.7);
    revealT = 0;
    burstParticles.forEach(p => {
      p.position.set(0, 0, 0);
      p.material.opacity = 1;
      p.userData.life = 1;
    });
  }

  let t = 0;
  function animate() {
    requestAnimationFrame(animate);
    t += 0.012;
    drag.update();

    // Reveal punch-in (only after reveal() has fired)
    if (revealT >= 0 && revealT < 1) {
      revealT = Math.min(1, revealT + 0.05);
      // ease-out-back: settles at 1.0 with a small overshoot
      const c = 1.7;
      const x = revealT;
      const eased = 1 + (c + 1) * Math.pow(x - 1, 3) + c * Math.pow(x - 1, 2);
      const s = 0.7 + eased * 0.3; // map 0..1 → 0.7..1.0 (with overshoot up to ~1.05)
      group.scale.setScalar(s);

      burstParticles.forEach(p => {
        if (p.userData.life > 0) {
          p.position.addScaledVector(p.userData.dir, p.userData.speed);
          p.userData.life -= 0.025;
          p.material.opacity = Math.max(0, p.userData.life);
        }
      });

      if (revealT >= 1) group.scale.setScalar(1);
    }

    if (group.visible) {
      group.position.y = -0.2 + Math.sin(t) * 0.12;
    }
    // Animate orbiting orbs for mage
    if (type === 'mage') {
      group.children.forEach((c, i) => {
        if (c.userData.angle !== undefined) {
          c.userData.angle += 0.025;
          c.position.set(Math.cos(c.userData.angle) * 1.1, 0.2 + Math.sin(c.userData.angle * 2) * 0.3, Math.sin(c.userData.angle) * 1.1);
        }
      });
    }
    renderer.render(scene, camera);
  }
  animate();

  const ro = new ResizeObserver(() => {
    const nw = wrap.offsetWidth;
    renderer.setSize(nw, H);
    camera.aspect = nw / H;
    camera.updateProjectionMatrix();
  });
  ro.observe(wrap);

  return { reveal };
}

const charBuilders = [
  buildCharCanvas('char-canvas-1', 0x00f5ff, 0xff006e, 'assassin'),
  buildCharCanvas('char-canvas-2', 0xff006e, 0xffd700, 'tank'),
  buildCharCanvas('char-canvas-3', 0xffd700, 0x00f5ff, 'mage'),
];

// ─── GENERATE-ALL BUTTON ──────────────────────────────────────
(function() {
  const btn = document.getElementById('generate-all');
  if (!btn) { console.warn('[NEXUS] generate-all button not found'); return; }
  const label = btn.querySelector('.btn-generate-label');

  const fire = () => {
    console.log('[NEXUS] generate clicked — revealing champions');
    btn.classList.add('is-busy');
    btn.classList.remove('is-done');

    document.querySelectorAll('.char-slot-empty').forEach(el => el.classList.add('is-hidden'));
    document.querySelectorAll('.char-reveal-flash').forEach(el => {
      el.classList.remove('fire');
      void el.offsetWidth; // restart CSS animation
      el.classList.add('fire');
    });

    // Show champion images and hide canvas
    document.querySelectorAll('.char-canvas-wrap').forEach(wrap => {
      wrap.classList.add('char-revealed');
    });
    
    document.querySelectorAll('.char-image').forEach(img => {
      console.log('[NEXUS] showing image:', img.id);
      img.classList.add('show');
    });

    try {
      charBuilders.forEach(b => b.reveal());
    } catch (err) {
      console.error('[NEXUS] reveal failed:', err);
    }

    setTimeout(() => {
      btn.classList.remove('is-busy');
      btn.classList.add('is-done');
      if (label) label.textContent = 'Regenerate Roster';
    }, 1100);
  };

  btn.addEventListener('click', e => {
    e.preventDefault();
    if (btn.classList.contains('is-busy')) return;
    fire();
  });

  // expose for manual testing in the console
  window.__nexusReveal = fire;
})();

// ─── FEATURES CANVAS (rotating crystal fortress) ──────────────
(function() {
  const canvas = document.getElementById('features-canvas');
  const W = canvas.parentElement.offsetWidth || 560, H = 500;
  const { renderer, scene, camera } = makeScene(canvas, W, H);
  camera.position.z = 8;
  renderer.setClearColor(0x0a0d14, 1);
  addLights(scene, 0x00f5ff, 0xff006e);

  const group = new THREE.Group();
  // Central crystal tower
  const towerMat = new THREE.MeshPhongMaterial({ color: 0x001a2e, emissive: 0x00f5ff, emissiveIntensity: 0.15, shininess: 200 });
  const wireMat = new THREE.MeshBasicMaterial({ color: 0x00f5ff, wireframe: true, transparent: true, opacity: 0.35 });

  // Tower segments
  [[0, 0, 1.8], [0, 1.5, 1.4], [0, 2.6, 1.0], [0, 3.4, 0.6]].forEach(([y, py, r]) => {
    const seg = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.7, r, 1.8, 6), towerMat);
    seg.position.y = py - 1.5;
    const segW = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.72, r * 1.02, 1.82, 6), wireMat);
    segW.position.y = py - 1.5;
    group.add(seg, segW);
  });

  // Floating platforms
  for (let i = 0; i < 3; i++) {
    const angle = (i / 3) * PI2;
    const plat = new THREE.Mesh(new THREE.CylinderGeometry(0.8, 0.8, 0.12, 6), new THREE.MeshPhongMaterial({ color: 0x050a14, emissive: 0x00f5ff, emissiveIntensity: 0.3 }));
    plat.position.set(Math.cos(angle) * 3, Math.sin(angle * 1.5) * 0.8, Math.sin(angle) * 3);
    plat.userData = { baseAngle: angle, baseY: plat.position.y };
    group.add(plat);
    // small tower on platform
    const mini = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.25, 0.8, 5), towerMat);
    mini.position.copy(plat.position).y += 0.5;
    mini.userData = { baseAngle: angle };
    group.add(mini);
  }

  // Connecting energy beams (thin cylinders)
  for (let i = 0; i < 3; i++) {
    const beamGeo = new THREE.CylinderGeometry(0.02, 0.02, 3.2, 4);
    const beam = new THREE.Mesh(beamGeo, new THREE.MeshBasicMaterial({ color: 0x00f5ff, transparent: true, opacity: 0.4 }));
    beam.rotation.z = Math.PI / 4 + (i * Math.PI / 3);
    beam.rotation.x = Math.PI / 6;
    beam.position.y = 0.5;
    group.add(beam);
  }

  // Orbiting ring
  const orbit = new THREE.Mesh(new THREE.TorusGeometry(3.8, 0.06, 6, 80), new THREE.MeshBasicMaterial({ color: 0xff006e, transparent: true, opacity: 0.6 }));
  orbit.rotation.x = Math.PI * 0.3;
  group.add(orbit);

  scene.add(group);

  const drag = makeDragControl(canvas, group);
  let t = 0;

  function animate() {
    requestAnimationFrame(animate);
    t += 0.008;
    drag.update();
    group.rotation.y += 0.004;
    orbit.rotation.z += 0.006;
    renderer.render(scene, camera);
  }
  animate();

  const ro = new ResizeObserver(() => {
    const nw = canvas.parentElement.offsetWidth;
    renderer.setSize(nw, H);
    camera.aspect = nw / H;
    camera.updateProjectionMatrix();
  });
  ro.observe(canvas.parentElement);
})();

// ─── WORLD CANVAS (landscape panorama) ────────────────────────
(function() {
  const canvas = document.getElementById('world-canvas');
  const W = canvas.parentElement.offsetWidth || 1200, H = 480;
  const { renderer, scene, camera } = makeScene(canvas, W, H);
  camera.position.set(0, 4, 14);
  camera.lookAt(0, 0, 0);
  renderer.setClearColor(0x030508, 1);

  // Background gradient fog
  scene.fog = new THREE.FogExp2(0x030508, 0.04);

  addLights(scene, 0x00f5ff, 0xff006e);
  const amb2 = new THREE.AmbientLight(0x001122, 1);
  scene.add(amb2);

  const group = new THREE.Group();

  // Ground plane with grid
  const ground = new THREE.Mesh(
    new THREE.PlaneGeometry(60, 60, 40, 40),
    new THREE.MeshPhongMaterial({ color: 0x030508, emissive: 0x001122, wireframe: false })
  );
  ground.rotation.x = -Math.PI / 2;
  ground.position.y = -2;
  group.add(ground);

  const grid = new THREE.GridHelper(60, 40, 0x00f5ff, 0x0a1525);
  grid.position.y = -1.99;
  grid.material.transparent = true;
  grid.material.opacity = 0.5;
  group.add(grid);

  // City silhouette — buildings
  const buildMat = new THREE.MeshPhongMaterial({ color: 0x050a14, emissive: 0x001a2e, emissiveIntensity: 0.5 });

  function addBuilding(x, z, w, h, d) {
    const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), buildMat);
    b.position.set(x, h / 2 - 2, z);
    group.add(b);
    // Window glow
    const winMat = new THREE.MeshBasicMaterial({ color: Math.random() > 0.5 ? 0x00f5ff : 0xff006e, transparent: true, opacity: Math.random() * 0.6 + 0.2 });
    const win = new THREE.Mesh(new THREE.BoxGeometry(w * 0.6, h * 0.05, 0.1), winMat);
    win.position.set(x, h * 0.7 - 2, z + d / 2 + 0.06);
    group.add(win);
  }

  const buildings = [
    [-12, -10, 2.5, 8, 2.5], [-9, -10, 2, 12, 2], [-6, -12, 3, 6, 2.5],
    [-3, -11, 2, 15, 2], [0, -12, 2.5, 10, 2.5], [3, -10, 2, 18, 2],
    [6, -11, 3, 9, 2.5], [9, -12, 2, 14, 2], [12, -10, 2.5, 7, 2.5],
    [-14, -8, 1.5, 5, 1.5], [14, -9, 1.5, 11, 1.5],
    [-5, -15, 2, 5, 2], [5, -16, 1.8, 7, 1.8],
  ];
  buildings.forEach(b => addBuilding(...b));

  // Central spire
  const spire = new THREE.Mesh(
    new THREE.ConeGeometry(1.2, 8, 6),
    new THREE.MeshPhongMaterial({ color: 0x001a2e, emissive: 0x00f5ff, emissiveIntensity: 0.5 })
  );
  spire.position.set(0, 2, -6);
  group.add(spire);
  const spireWire = new THREE.Mesh(new THREE.ConeGeometry(1.22, 8.02, 6), new THREE.MeshBasicMaterial({ wireframe: true, color: 0x00f5ff, transparent: true, opacity: 0.4 }));
  spireWire.position.copy(spire.position);
  group.add(spireWire);

  // Floating debris/asteroids
  for (let i = 0; i < 20; i++) {
    const rock = new THREE.Mesh(
      new THREE.OctahedronGeometry(Math.random() * 0.4 + 0.1, 0),
      new THREE.MeshPhongMaterial({ color: 0x0a1020, emissive: 0x001122 })
    );
    rock.position.set((Math.random() - 0.5) * 25, Math.random() * 6 + 1, (Math.random() - 0.5) * 15 - 5);
    rock.userData.floatSpeed = Math.random() * 0.01 + 0.005;
    rock.userData.floatOffset = Math.random() * PI2;
    group.add(rock);
  }

  // Particles
  const pCount = 800;
  const pPos = new Float32Array(pCount * 3);
  for (let i = 0; i < pCount; i++) {
    pPos[i*3] = (Math.random() - 0.5) * 40;
    pPos[i*3+1] = Math.random() * 10 - 1;
    pPos[i*3+2] = (Math.random() - 0.5) * 30 - 5;
  }
  const pGeo = new THREE.BufferGeometry();
  pGeo.setAttribute('position', new THREE.BufferAttribute(pPos, 3));
  const particles = new THREE.Points(pGeo, new THREE.PointsMaterial({ color: 0x00f5ff, size: 0.08, transparent: true, opacity: 0.6 }));
  group.add(particles);

  scene.add(group);

  // Mouse parallax
  let mouseX = 0;
  canvas.addEventListener('mousemove', e => {
    const rect = canvas.getBoundingClientRect();
    mouseX = ((e.clientX - rect.left) / rect.width - 0.5) * 2;
  });

  let t = 0;
  function animate() {
    requestAnimationFrame(animate);
    t += 0.008;
    group.rotation.y += (mouseX * 0.05 - group.rotation.y) * 0.02;
    // Float debris
    group.children.forEach(c => {
      if (c.userData.floatSpeed) {
        c.position.y += Math.sin(t + c.userData.floatOffset) * c.userData.floatSpeed;
      }
    });
    renderer.render(scene, camera);
  }
  animate();

  const ro = new ResizeObserver(() => {
    const nw = canvas.parentElement.offsetWidth;
    renderer.setSize(nw, H);
    camera.aspect = nw / H;
    camera.updateProjectionMatrix();
  });
  ro.observe(canvas.parentElement);
})();
