import { useEffect, useRef } from 'react';
import * as THREE from 'three';

// Photoreal-inspired 3D Retail Showcase for Velora POS:
// Centerpiece smart POS terminal surrounded by orbiting real-world retail objects
// (boutique shopping bag, glass perfume/cosmetics flacon, gift box with ribbon,
// contactless payment card, and barcode hang tag) — representing ALL retail stores.

function makeScreenTexture() {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 340;
  const ctx = c.getContext('2d');
  const g = ctx.createLinearGradient(0, 0, 512, 340);
  g.addColorStop(0, '#1B1822');
  g.addColorStop(1, '#100E14');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 512, 340);

  // Header bar
  ctx.fillStyle = 'rgba(228,168,83,0.12)';
  ctx.fillRect(20, 18, 472, 42);
  ctx.fillStyle = '#E4A853';
  ctx.beginPath();
  ctx.arc(42, 39, 9, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#F5EDE0';
  ctx.font = 'bold 18px system-ui, sans-serif';
  ctx.fillText('Velora POS', 62, 45);
  ctx.fillStyle = '#34D399';
  ctx.font = 'bold 13px system-ui, sans-serif';
  ctx.fillText('● LIVE', 428, 44);

  // KPI cards
  const cards = [
    ['SALES TODAY', '₹1,48,920', '#E4A853'],
    ['ORDERS', '184', '#34D399'],
    ['LOYALTY', '42 NEW', '#8B7CF6'],
  ];
  cards.forEach(([label, val, col], i) => {
    const x = 20 + i * 161;
    ctx.fillStyle = 'rgba(255,255,255,0.05)';
    ctx.fillRect(x, 78, 150, 74);
    ctx.fillStyle = col;
    ctx.fillRect(x, 78, 150, 3);
    ctx.fillStyle = '#9E9487';
    ctx.font = 'bold 10px system-ui, sans-serif';
    ctx.fillText(label, x + 12, 102);
    ctx.fillStyle = '#FFFFFF';
    ctx.font = 'bold 21px system-ui, sans-serif';
    ctx.fillText(val, x + 12, 134);
  });

  // Mini chart area
  ctx.fillStyle = 'rgba(255,255,255,0.04)';
  ctx.fillRect(20, 168, 300, 148);
  const bars = [48, 72, 60, 92, 82, 114, 98, 128];
  bars.forEach((h, i) => {
    const bx = 42 + i * 33;
    const bg = ctx.createLinearGradient(0, 295 - h, 0, 295);
    bg.addColorStop(0, '#FCE2A6');
    bg.addColorStop(1, '#B87A2E');
    ctx.fillStyle = bg;
    ctx.fillRect(bx, 295 - h, 18, h);
  });

  // Checkout receipt side card
  ctx.fillStyle = 'rgba(228,168,83,0.08)';
  ctx.fillRect(336, 168, 156, 148);
  ctx.fillStyle = '#E4A853';
  ctx.font = 'bold 12px system-ui, sans-serif';
  ctx.fillText('QUICK CHECKOUT', 352, 194);
  ctx.fillStyle = '#D8CFC2';
  ctx.font = '12px system-ui, sans-serif';
  ctx.fillText('Silk Kurta      ₹2,699', 352, 224);
  ctx.fillText('Serum 50ml      ₹1,250', 352, 248);
  ctx.fillText('Linen Shirt     ₹1,499', 352, 272);
  ctx.fillStyle = '#34D399';
  ctx.font = 'bold 15px system-ui, sans-serif';
  ctx.fillText('Total  ₹5,448', 352, 302);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeCardTexture() {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 320;
  const ctx = c.getContext('2d');
  const g = ctx.createLinearGradient(0, 0, 512, 320);
  g.addColorStop(0, '#27232E');
  g.addColorStop(1, '#121016');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 512, 320);
  ctx.strokeStyle = 'rgba(228,168,83,0.55)';
  ctx.lineWidth = 6;
  ctx.strokeRect(14, 14, 484, 292);
  ctx.fillStyle = '#E4A853';
  ctx.fillRect(46, 98, 72, 54);
  ctx.fillStyle = '#F5EDE0';
  ctx.font = 'bold 34px system-ui, sans-serif';
  ctx.fillText('VELORA', 46, 250);
  ctx.fillStyle = '#E4A853';
  ctx.font = 'bold 18px system-ui, sans-serif';
  ctx.fillText('PRIVILEGE PAY', 310, 250);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeBarcodeTexture() {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 360;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#F8F4EC';
  ctx.fillRect(0, 0, 256, 360);
  ctx.fillStyle = '#18151A';
  ctx.beginPath();
  ctx.arc(128, 36, 11, 0, Math.PI * 2);
  ctx.fill();
  ctx.font = 'bold 26px system-ui, sans-serif';
  ctx.fillText('VELORA', 72, 108);
  ctx.fillStyle = '#B07124';
  ctx.font = 'bold 30px system-ui, sans-serif';
  ctx.fillText('₹1,999', 76, 165);
  ctx.fillStyle = '#18151A';
  for (let i = 0; i < 28; i++) {
    const w = (i % 3 === 0 ? 5 : 2);
    ctx.fillRect(36 + i * 6.5, 220, w, 78);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export default function Showroom({ className = '' }) {
  const host = useRef(null);

  useEffect(() => {
    const element = host.current;
    if (!element) return undefined;
    let renderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
    } catch {
      return undefined;
    }
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.15;
    element.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(35, 1, 0.1, 100);

    // Studio Lighting (champagne key + electric teal rim + soft fill)
    scene.add(new THREE.HemisphereLight('#ecfeff', '#071114', 1.45));
    const keyLight = new THREE.DirectionalLight('#ffebc8', 2.6);
    keyLight.position.set(5, 7, 6);
    scene.add(keyLight);
    const rimLight = new THREE.PointLight('#2dd4bf', 34, 18);
    rimLight.position.set(-5, 3, -3);
    scene.add(rimLight);
    const warmAccent = new THREE.PointLight('#f5c77e', 24, 16);
    warmAccent.position.set(4, -1, 3);
    scene.add(warmAccent);

    const brass = new THREE.MeshStandardMaterial({ color: '#e4a853', metalness: 0.9, roughness: 0.22 });
    const matteDark = new THREE.MeshStandardMaterial({ color: '#1b1820', metalness: 0.45, roughness: 0.35 });
    const cream = new THREE.MeshStandardMaterial({ color: '#f3ece0', roughness: 0.58, metalness: 0.04 });
    const roseGold = new THREE.MeshStandardMaterial({ color: '#dfa796', metalness: 0.85, roughness: 0.25 });
    const emerald = new THREE.MeshStandardMaterial({ color: '#1e6e54', roughness: 0.38, metalness: 0.15 });
    const glass = new THREE.MeshPhysicalMaterial({
      color: '#fff9f0',
      roughness: 0.08,
      metalness: 0.05,
      transmission: 0.82,
      thickness: 0.6,
      ior: 1.5,
      clearcoat: 1,
    });
    const perfumeLiquid = new THREE.MeshStandardMaterial({
      color: '#d9933c',
      roughness: 0.2,
      metalness: 0.1,
      transparent: true,
      opacity: 0.86,
    });

    const stage = new THREE.Group();
    scene.add(stage);

    // Centerpiece: Sleek Velora Smart POS Terminal
    const terminal = new THREE.Group();
    const standBase = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 1.08, 0.12, 48), matteDark);
    standBase.position.y = -1.2;
    terminal.add(standBase);
    const standTrim = new THREE.Mesh(new THREE.TorusGeometry(1.01, 0.025, 12, 64), brass);
    standTrim.rotation.x = Math.PI / 2;
    standTrim.position.y = -1.14;
    terminal.add(standTrim);
    const arm = new THREE.Mesh(new THREE.BoxGeometry(0.18, 1.25, 0.22), brass);
    arm.position.set(0, -0.58, -0.25);
    arm.rotation.x = 0.22;
    terminal.add(arm);

    const screenBody = new THREE.Group();
    screenBody.position.set(0, 0.12, 0.05);
    screenBody.rotation.x = -0.14;
    const frame = new THREE.Mesh(new THREE.BoxGeometry(2.72, 1.82, 0.12), matteDark);
    screenBody.add(frame);
    const bezel = new THREE.Mesh(new THREE.BoxGeometry(2.78, 1.88, 0.05), brass);
    bezel.position.z = -0.04;
    screenBody.add(bezel);
    const screenTex = makeScreenTexture();
    const display = new THREE.Mesh(
      new THREE.PlaneGeometry(2.54, 1.66),
      new THREE.MeshBasicMaterial({ map: screenTex }),
    );
    display.position.z = 0.065;
    screenBody.add(display);
    terminal.add(screenBody);
    stage.add(terminal);

    // Orbiting Universal Retail Objects
    const orbit = new THREE.Group();
    stage.add(orbit);

    // 1. Luxury Boutique Shopping Bag (Fashion / Apparel)
    const bag = new THREE.Group();
    const bagBody = new THREE.Mesh(new THREE.BoxGeometry(0.78, 0.92, 0.36), cream);
    bag.add(bagBody);
    const bagStripe = new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.14, 0.38), brass);
    bagStripe.position.y = -0.28;
    bag.add(bagStripe);
    for (const s of [-0.14, 0.14]) {
      const handle = new THREE.Mesh(new THREE.TorusGeometry(0.17, 0.022, 10, 24, Math.PI), brass);
      handle.position.set(0, 0.46, s);
      bag.add(handle);
    }

    // 2. Glass Cosmetics / Perfume Bottle (Beauty & Cosmetics)
    const perfume = new THREE.Group();
    const bottle = new THREE.Mesh(new THREE.BoxGeometry(0.64, 0.78, 0.4), glass);
    perfume.add(bottle);
    const juice = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.56, 0.28), perfumeLiquid);
    juice.position.y = -0.06;
    perfume.add(juice);
    const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.12, 0.14, 24), brass);
    neck.position.y = 0.45;
    perfume.add(neck);
    const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.17, 0.28, 32), matteDark);
    cap.position.y = 0.64;
    perfume.add(cap);

    // 3. Premium Gift / Apparel Box with Ribbon (Gifts / Multi-Category)
    const giftBox = new THREE.Group();
    const box = new THREE.Mesh(new THREE.BoxGeometry(0.82, 0.58, 0.82), emerald);
    giftBox.add(box);
    const lid = new THREE.Mesh(new THREE.BoxGeometry(0.88, 0.16, 0.88), matteDark);
    lid.position.y = 0.28;
    giftBox.add(lid);
    const ribA = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.66, 0.12), roseGold);
    ribA.position.y = 0.03;
    giftBox.add(ribA);
    const ribB = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.66, 0.9), roseGold);
    ribB.position.y = 0.03;
    giftBox.add(ribB);
    const bow = new THREE.Mesh(new THREE.TorusKnotGeometry(0.12, 0.035, 48, 8, 2, 3), roseGold);
    bow.position.y = 0.44;
    bow.rotation.x = Math.PI / 2;
    giftBox.add(bow);

    // 4. Contactless Payment / Privilege Card
    const cardTex = makeCardTexture();
    const payCard = new THREE.Mesh(
      new THREE.BoxGeometry(1.06, 0.66, 0.04),
      [
        brass,
        brass,
        brass,
        brass,
        new THREE.MeshStandardMaterial({ map: cardTex, roughness: 0.25, metalness: 0.6 }),
        matteDark,
      ],
    );
    payCard.rotation.set(0.15, -0.3, 0.12);

    // 5. Smart Retail Hang Tag (Barcodes & Pricing)
    const tagTex = makeBarcodeTexture();
    const hangTag = new THREE.Mesh(
      new THREE.BoxGeometry(0.56, 0.82, 0.04),
      [
        brass,
        brass,
        brass,
        brass,
        new THREE.MeshStandardMaterial({ map: tagTex, roughness: 0.4 }),
        cream,
      ],
    );
    hangTag.rotation.z = -0.18;

    const orbitItems = [bag, perfume, giftBox, payCard, hangTag];
    const radius = 2.95;
    orbitItems.forEach((obj, i) => {
      const a = (i / orbitItems.length) * Math.PI * 2;
      obj.position.set(Math.sin(a) * radius, (i % 2 === 0 ? 0.25 : -0.2), Math.cos(a) * radius);
      obj.userData.angle = a;
      obj.userData.baseY = obj.position.y;
      orbit.add(obj);
    });

    // Subtle concentric orbital halo rings
    const ring1 = new THREE.Mesh(new THREE.TorusGeometry(radius, 0.015, 10, 140), brass);
    ring1.rotation.x = Math.PI / 2;
    ring1.position.y = -0.85;
    stage.add(ring1);
    const ring2 = new THREE.Mesh(
      new THREE.TorusGeometry(radius + 0.55, 0.009, 8, 140),
      new THREE.MeshBasicMaterial({ color: '#2dd4bf', transparent: true, opacity: 0.42 }),
    );
    ring2.rotation.x = Math.PI / 2 - 0.18;
    ring2.position.y = 0.05;
    stage.add(ring2);

    // Soft ambient light dust
    const count = 110;
    const pos = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const r = 1.8 + Math.random() * 4.0;
      pos[i * 3] = Math.cos(a) * r;
      pos[i * 3 + 1] = -1.8 + Math.random() * 4.2;
      pos[i * 3 + 2] = Math.sin(a) * r;
    }
    const pGeo = new THREE.BufferGeometry();
    pGeo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    const pMat = new THREE.PointsMaterial({
      color: '#fce2a6',
      size: 0.045,
      transparent: true,
      opacity: 0.55,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const particles = new THREE.Points(pGeo, pMat);
    scene.add(particles);

    // Declare camera state BEFORE resize() to avoid TDZ errors!
    let baseCamY = 1.35;
    let pointerX = 0;
    let pointerY = 0;
    let dragX = null;
    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const cruise = still ? 0 : 0.003;
    let speed = cruise;

    const resize = () => {
      const { clientWidth: width, clientHeight: height } = element;
      if (!width || !height) return;
      renderer.setSize(width, height);
      camera.aspect = width / height;
      const distance = Math.max(9.2, 8.2 / Math.min(camera.aspect, 1.4));
      baseCamY = distance * 0.16;
      camera.position.set(0, baseCamY, distance);
      camera.lookAt(0, -0.05, 0);
      camera.updateProjectionMatrix();
    };
    const observer = new ResizeObserver(resize);
    observer.observe(element);
    resize();

    const down = (e) => {
      dragX = e.clientX;
      element.setPointerCapture(e.pointerId);
    };
    const move = (e) => {
      const rect = element.getBoundingClientRect();
      if (rect.width && rect.height) {
        pointerX = ((e.clientX - rect.left) / rect.width - 0.5) * 0.9;
        pointerY = ((e.clientY - rect.top) / rect.height - 0.5) * 0.85;
      }
      if (dragX === null) return;
      const delta = (e.clientX - dragX) * 0.0065;
      orbit.rotation.y += delta;
      speed = delta;
      dragX = e.clientX;
    };
    const up = () => {
      dragX = null;
    };
    element.addEventListener('pointerdown', down);
    element.addEventListener('pointermove', move);
    element.addEventListener('pointerup', up);
    element.addEventListener('pointercancel', up);

    renderer.setAnimationLoop((ms) => {
      if (dragX === null) {
        orbit.rotation.y += speed;
        speed += (cruise - speed) * 0.04;
      }
      const time = still ? 0 : ms / 1000;
      if (!still) {
        terminal.position.y = Math.sin(time * 0.85) * 0.07;
        terminal.rotation.y += (pointerX * 0.35 - terminal.rotation.y) * 0.05;
        particles.rotation.y = -time * 0.05;
        ring2.rotation.z = time * 0.12;
        camera.position.y += (baseCamY - pointerY - camera.position.y) * 0.05;
        camera.lookAt(0, -0.05, 0);
      }
      orbitItems.forEach((obj, i) => {
        obj.rotation.y = -orbit.rotation.y + Math.sin(time * 0.8 + i) * 0.45;
        obj.position.y = obj.userData.baseY + Math.sin(time * 1.2 + i * 1.3) * 0.16;
      });
      renderer.render(scene, camera);
    });

    return () => {
      renderer.setAnimationLoop(null);
      observer.disconnect();
      element.removeEventListener('pointerdown', down);
      element.removeEventListener('pointermove', move);
      element.removeEventListener('pointerup', up);
      element.removeEventListener('pointercancel', up);
      screenTex.dispose();
      cardTex.dispose();
      tagTex.dispose();
      scene.traverse((object) => {
        object.geometry?.dispose();
        if (Array.isArray(object.material)) object.material.forEach((m) => m.dispose());
        else object.material?.dispose();
      });
      renderer.dispose();
      renderer.domElement.remove();
    };
  }, []);

  return <div className={`showroom ${className}`} ref={host} aria-hidden="true" />;
}
