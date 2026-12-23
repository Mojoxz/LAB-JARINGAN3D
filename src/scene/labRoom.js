import * as THREE from 'three';
import { getPerfProfile } from './perfProfile.js';

function createTileTexture({ base, alt, grout, tiles = 4 }) {
  const perf = getPerfProfile();
  const size = perf.isMobile ? 256 : 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = grout;
  ctx.fillRect(0, 0, size, size);

  const step = size / tiles;
  const gap = 3;
  for (let row = 0; row < tiles; row++) {
    for (let col = 0; col < tiles; col++) {
      ctx.fillStyle = (row + col) % 2 === 0 ? base : alt;
      ctx.fillRect(col * step + gap * 0.5, row * step + gap * 0.5, step - gap, step - gap);
      ctx.fillStyle = 'rgba(255,255,255,0.05)';
      ctx.fillRect(col * step + gap, row * step + gap, (step - gap * 2) * 0.65, 6);
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.anisotropy = perf.anisotropy;
  return tex;
}

function makeScaledCanvas(width, height) {
  const perf = getPerfProfile();
  const cw = Math.max(128, Math.round(width * perf.texScale));
  const ch = Math.max(64, Math.round(height * perf.texScale));
  const canvas = document.createElement('canvas');
  canvas.width = cw;
  canvas.height = ch;
  const ctx = canvas.getContext('2d');
  ctx.scale(cw / width, ch / height);
  return { canvas, ctx, anisotropy: perf.anisotropy };
}

function createScreenTexture(title, ipText, accentHex) {
  const { canvas, ctx, anisotropy } = makeScaledCanvas(512, 320);

  ctx.fillStyle = '#141d27';
  ctx.fillRect(0, 0, 512, 320);
  ctx.fillStyle = accentHex;
  ctx.fillRect(0, 0, 512, 44);

  ctx.fillStyle = '#ffffff';
  ctx.font = '600 22px sans-serif';
  ctx.fillText(title, 20, 30);

  ctx.fillStyle = '#e6edf3';
  ctx.font = '600 28px monospace';
  ctx.fillText(ipText, 24, 112);

  ctx.fillStyle = '#9ab0c4';
  ctx.font = '400 18px monospace';
  ctx.fillText('Link: 1000Mbps Full-Duplex', 24, 162);
  ctx.fillText('Status: Terhubung ke Lab', 24, 196);

  ctx.fillStyle = '#1f2d3b';
  ctx.fillRect(24, 232, 464, 54);
  ctx.fillStyle = '#7ee787';
  ctx.font = '500 17px monospace';
  ctx.fillText('> ping gateway OK (1 ms)', 38, 265);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = anisotropy;
  return tex;
}

function createDarkPlaqueTexture(heading, subtext, stripeColor = '#0f5f6e') {
  const { canvas, ctx, anisotropy } = makeScaledCanvas(640, 148);

  ctx.fillStyle = '#1b222a';
  ctx.fillRect(0, 0, 640, 148);
  ctx.fillStyle = stripeColor;
  ctx.fillRect(0, 0, 16, 148);

  ctx.fillStyle = '#f8fafc';
  ctx.font = '700 36px sans-serif';
  ctx.fillText(heading, 38, 66);

  ctx.fillStyle = '#cbd5e1';
  ctx.font = '500 22px sans-serif';
  ctx.fillText(subtext, 38, 110);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = anisotropy;
  return tex;
}

function createWhiteboardTexture() {
  const { canvas, ctx, anisotropy } = makeScaledCanvas(768, 448);

  ctx.fillStyle = '#f8f9fa';
  ctx.fillRect(0, 0, 768, 448);
  ctx.fillStyle = '#181c20';
  ctx.font = '700 26px sans-serif';
  ctx.fillText('TOPOLOGI LAB JARINGAN & FTTH SMK', 34, 50);

  ctx.strokeStyle = '#cbd5e1';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(34, 68);
  ctx.lineTo(734, 68);
  ctx.stroke();

  const lines = [
    ['FTTH Splicer & ODP', '12 Core -> Kuning -> OLT HSGQ | ODP -> Drop Hitam -> ONT', '#ea580c'],
    ['FortiGate 30G', 'WAN DHCP dari ONT (NAT) | LAN 10.0.0.1/30', '#b91c1c'],
    ['MikroTik CCR1036', 'ether1 .2/30 | VLAN 10/20/30/99 | ether3 10.0.1.1/29', '#1d4ed8'],
    ['Switch Omada 24P', 'Port 1 Trunk | P3 Guru | P5 Siswa | P7 UniFi AP PoE', '#6d28d9'],
    ['LHG PtP & Cisco', '10.0.1.0/29: LHG-A (.2) ))) ((( LHG-B (.3) -> Cisco (.4)', '#0f5f6e']
  ];

  lines.forEach(([label, desc, color], idx) => {
    const y = 114 + idx * 62;
    ctx.fillStyle = color;
    ctx.fillRect(34, y - 16, 12, 36);
    ctx.fillStyle = '#181c20';
    ctx.font = '700 21px sans-serif';
    ctx.fillText(label, 58, y + 2);
    ctx.fillStyle = '#334155';
    ctx.font = '500 17px monospace';
    ctx.fillText(desc, 58, y + 26);
  });

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = anisotropy;
  return tex;
}

function createColorCodePosterTexture() {
  const { canvas, ctx, anisotropy } = makeScaledCanvas(512, 640);

  ctx.fillStyle = '#f8f9fa';
  ctx.fillRect(0, 0, 512, 640);
  ctx.fillStyle = '#1b222a';
  ctx.fillRect(0, 0, 512, 74);
  ctx.fillStyle = '#ffffff';
  ctx.font = '700 24px sans-serif';
  ctx.fillText('URUTAN WARNA 12 CORE FO', 28, 46);

  const items = [
    ['1. Biru', '#2563eb'], ['2. Oranye', '#f97316'], ['3. Hijau', '#16a34a'], ['4. Cokelat', '#854d0e'],
    ['5. Abu-abu', '#64748b'], ['6. Putih', '#e2e8f0'], ['7. Merah', '#dc2626'], ['8. Hitam', '#18181b'],
    ['9. Kuning', '#eab308'], ['10. Ungu', '#9333ea'], ['11. Pink', '#ec4899'], ['12. Toska', '#06b6d4']
  ];

  items.forEach(([name, col], idx) => {
    const y = 96 + idx * 43;
    ctx.fillStyle = col;
    ctx.fillRect(28, y, 42, 26);
    ctx.strokeStyle = '#94a3b8';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(28, y, 42, 26);
    ctx.fillStyle = '#181c20';
    ctx.font = '600 20px sans-serif';
    ctx.fillText(name, 88, y + 20);
  });

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = anisotropy;
  return tex;
}

function addBox(parent, w, h, d, material, x, y, z, shadow = true) {
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), material);
  mesh.position.set(x, y, z);
  mesh.castShadow = shadow;
  mesh.receiveShadow = true;
  parent.add(mesh);
  return mesh;
}

function buildWindowWall(parent, wallX, zMin, zMax, height, thickness, winZMin, winZMax, winYMin, winYMax, wallMat, frameMat, glassMat) {
  const totalZ = zMax - zMin;
  const centerZ = (zMin + zMax) * 0.5;
  const winZCenter = (winZMin + winZMax) * 0.5;
  const winW = winZMax - winZMin;
  const winH = winYMax - winYMin;

  addBox(parent, thickness, winYMin, totalZ, wallMat, wallX, winYMin * 0.5, centerZ);
  const topH = height - winYMax;
  addBox(parent, thickness, topH, totalZ, wallMat, wallX, winYMax + topH * 0.5, centerZ);

  const backSpan = winZMin - zMin;
  if (backSpan > 0.01) {
    addBox(parent, thickness, winH, backSpan, wallMat, wallX, winYMin + winH * 0.5, zMin + backSpan * 0.5);
  }
  const frontSpan = zMax - winZMax;
  if (frontSpan > 0.01) {
    addBox(parent, thickness, winH, frontSpan, wallMat, wallX, winYMin + winH * 0.5, winZMax + frontSpan * 0.5);
  }

  const f = 0.04;
  addBox(parent, thickness + 0.02, f, winW, frameMat, wallX, winYMin + f * 0.5, winZCenter);
  addBox(parent, thickness + 0.02, f, winW, frameMat, wallX, winYMax - f * 0.5, winZCenter);
  addBox(parent, thickness + 0.02, winH, f, frameMat, wallX, winYMin + winH * 0.5, winZMin + f * 0.5);
  addBox(parent, thickness + 0.02, winH, f, frameMat, wallX, winYMin + winH * 0.5, winZMax - f * 0.5);
  addBox(parent, thickness * 0.5, winH, 0.03, frameMat, wallX, winYMin + winH * 0.5, winZCenter);

  const glass = new THREE.Mesh(new THREE.BoxGeometry(0.012, winH - f * 2, winW - f * 2), glassMat);
  glass.position.set(wallX, winYMin + winH * 0.5, winZCenter);
  parent.add(glass);
}

function buildDesk(parent, x, z, width, depth, topMat, legMat) {
  const group = new THREE.Group();
  group.position.set(x, 0, z);
  const topY = 0.74;
  const topThick = 0.032;

  addBox(group, width, topThick, depth, topMat, 0, topY - topThick * 0.5, 0);
  addBox(group, width - 0.12, 0.34, 0.02, legMat, 0, 0.44, -depth * 0.5 + 0.05);

  const legX = width * 0.5 - 0.05;
  const legZ = depth * 0.5 - 0.05;
  const legH = topY - topThick;
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      addBox(group, 0.04, legH, 0.04, legMat, sx * legX, legH * 0.5, sz * legZ);
    }
    addBox(group, 0.035, 0.035, depth - 0.1, legMat, sx * legX, 0.12, 0);
  }
  parent.add(group);
  return { group, topY };
}

function buildChair(parent, x, z, seatMat, frameMat) {
  const g = new THREE.Group();
  g.position.set(x, 0, z);
  addBox(g, 0.42, 0.045, 0.42, seatMat, 0, 0.45, 0);
  addBox(g, 0.4, 0.34, 0.038, seatMat, 0, 0.68, 0.19);
  addBox(g, 0.03, 0.22, 0.03, frameMat, -0.14, 0.55, 0.19);
  addBox(g, 0.03, 0.22, 0.03, frameMat, 0.14, 0.55, 0.19);
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      addBox(g, 0.026, 0.44, 0.026, frameMat, sx * 0.18, 0.22, sz * 0.18);
    }
  }
  parent.add(g);
  return g;
}

function buildWorkstation(parent, { name, x, y, z, monitorOffsetX, towerOffsetX, label, ipText, accentHex, darkMat, metalMat, screenMats }) {
  const g = new THREE.Group();
  g.name = name;
  g.position.set(x, y, z);

  const monX = monitorOffsetX;
  const monZ = -0.1;
  addBox(g, 0.18, 0.014, 0.15, darkMat, monX, 0.007, monZ);
  addBox(g, 0.04, 0.15, 0.03, darkMat, monX, 0.085, monZ - 0.03);
  addBox(g, 0.54, 0.33, 0.024, darkMat, monX, 0.295, monZ);

  const screenTex = createScreenTexture(label, ipText, accentHex);
  const screenMat = new THREE.MeshStandardMaterial({
    map: screenTex,
    roughness: 0.26,
    metalness: 0.05,
    emissive: new THREE.Color(0xffffff),
    emissiveMap: screenTex,
    emissiveIntensity: 0.24
  });
  screenMats.push(screenMat);

  const screen = new THREE.Mesh(new THREE.PlaneGeometry(0.5, 0.29), screenMat);
  screen.position.set(monX, 0.295, monZ + 0.013);
  g.add(screen);

  addBox(g, 0.36, 0.014, 0.13, darkMat, monX, 0.007, 0.13);
  addBox(g, 0.06, 0.022, 0.1, darkMat, monX + 0.25, 0.011, 0.14);

  const towX = towerOffsetX;
  const towZ = -0.04;
  addBox(g, 0.18, 0.36, 0.38, darkMat, towX, 0.18, towZ);
  addBox(g, 0.172, 0.34, 0.01, metalMat, towX, 0.18, towZ + 0.19);
  const pwrLed = new THREE.Mesh(
    new THREE.BoxGeometry(0.012, 0.006, 0.006),
    new THREE.MeshStandardMaterial({
      color: 0x38bdf8,
      emissive: 0x38bdf8,
      emissiveIntensity: 1.8,
      toneMapped: false
    })
  );
  pwrLed.position.set(towX + 0.05, 0.31, towZ + 0.196);
  g.add(pwrLed);
  addBox(g, 0.024, 0.02, 0.012, metalMat, towX, 0.11, towZ - 0.194, false);

  parent.add(g);
  return {
    group: g,
    nicWorldPos: new THREE.Vector3(x + towX, y + 0.11, z + towZ - 0.2)
  };
}

// Mini indoor demo pole (matching black ISP pole with white band + blue top cap) for LHG wireless pair.
function buildMiniWirelessPole(parent, x, z, poleH) {
  const g = new THREE.Group();
  const blackMat = new THREE.MeshStandardMaterial({ color: 0x1b2026, roughness: 0.44, metalness: 0.65 });
  const blueCapMat = new THREE.MeshStandardMaterial({ color: 0x0284c7, roughness: 0.38, metalness: 0.25 });
  const whiteMat = new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.45 });

  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.13, 0.03, 16), blackMat);
  base.position.set(x, 0.015, z);
  base.receiveShadow = true;
  g.add(base);

  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.034, 0.038, poleH - 0.24, 16), blackMat);
  shaft.position.set(x, (poleH - 0.24) * 0.5 + 0.02, z);
  shaft.castShadow = true;
  g.add(shaft);

  const stripe = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.075, 16), whiteMat);
  stripe.position.set(x, poleH - 0.19, z);
  g.add(stripe);

  const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.14, 16), blueCapMat);
  cap.position.set(x, poleH - 0.08, z);
  g.add(cap);

  parent.add(g);
  return g;
}

export function buildLabRoom(scene) {
  const roomGroup = new THREE.Group();
  roomGroup.name = 'lab_enclosed_hall';
  scene.add(roomGroup);

  const screenMats = [];
  const wallMat = new THREE.MeshStandardMaterial({ color: 0xddd8cf, roughness: 0.9, metalness: 0.0 });
  const accentWallMat = new THREE.MeshStandardMaterial({ color: 0xd2d8dc, roughness: 0.88, metalness: 0.0 });
  const baseboardMat = new THREE.MeshStandardMaterial({ color: 0x454e57, roughness: 0.55, metalness: 0.1 });
  const ceilingMat = new THREE.MeshStandardMaterial({ color: 0xe7eaee, roughness: 0.92 });
  const beamMat = new THREE.MeshStandardMaterial({ color: 0xc2c8d0, roughness: 0.78 });
  const lampMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    emissive: new THREE.Color(0xfff8eb),
    emissiveIntensity: 0.48
  });
  const frameMat = new THREE.MeshStandardMaterial({ color: 0x323942, roughness: 0.38, metalness: 0.65 });
  const glassMat = new THREE.MeshStandardMaterial({
    color: 0xc2def5,
    transparent: true,
    opacity: 0.2,
    roughness: 0.12,
    metalness: 0.08
  });
  const woodTopMat = new THREE.MeshStandardMaterial({ color: 0xc5a27a, roughness: 0.54, metalness: 0.04 });
  const workbenchTopMat = new THREE.MeshStandardMaterial({ color: 0xb5bec6, roughness: 0.48, metalness: 0.12 });
  const deskLegMat = new THREE.MeshStandardMaterial({ color: 0x2b3139, roughness: 0.5, metalness: 0.45 });
  const chairSeatMat = new THREE.MeshStandardMaterial({ color: 0x24404d, roughness: 0.72, metalness: 0.05 });
  const darkEquipMat = new THREE.MeshStandardMaterial({ color: 0x1e242b, roughness: 0.44, metalness: 0.34 });
  const steelMat = new THREE.MeshStandardMaterial({ color: 0x9aa3ad, roughness: 0.34, metalness: 0.78 });
  const ductMat = new THREE.MeshStandardMaterial({ color: 0xc6ccd3, roughness: 0.64, metalness: 0.1 });
  const doorMat = new THREE.MeshStandardMaterial({ color: 0x8b6b4c, roughness: 0.62, metalness: 0.05 });
  const outsideSkyMat = new THREE.MeshBasicMaterial({ color: 0xbdd5ea });

  const tileTex = createTileTexture({ base: '#dbd8d0', alt: '#d3d0c8', grout: '#a2a099', tiles: 4 });
  tileTex.repeat.set(8.0, 4.4);
  const floorMat = new THREE.MeshStandardMaterial({ map: tileTex, roughness: 0.42, metalness: 0.03 });

  const roomW = 12.2;
  const roomD = 6.4;
  const wallH = 3.0;
  const wallT = 0.14;

  // Fully enclosed 4-wall room interior: X [-6.1, +6.1], Z [-3.2, +3.2], Y [0, 3.0].
  addBox(roomGroup, roomW, 0.1, roomD, floorMat, 0, -0.05, 0, false);
  addBox(roomGroup, roomW, 0.1, roomD, ceilingMat, 0, wallH + 0.05, 0, false);

  // Back wall (-Z), Left wall (-X), and Front wall (+Z, enclosed with lab entrance door so 360 orbit never shows void).
  addBox(roomGroup, roomW + wallT * 2, wallH, wallT, wallMat, 0, wallH * 0.5, -roomD * 0.5 - wallT * 0.5);
  addBox(roomGroup, wallT, wallH, roomD, accentWallMat, -roomW * 0.5 - wallT * 0.5, wallH * 0.5, 0);
  addBox(roomGroup, roomW + wallT * 2, wallH, wallT, wallMat, 0, wallH * 0.5, roomD * 0.5 + wallT * 0.5);

  // Right wall (+X) with wide framed window looking out to an architectural exterior backdrop.
  buildWindowWall(
    roomGroup,
    roomW * 0.5 + wallT * 0.5,
    -roomD * 0.5,
    roomD * 0.5,
    wallH,
    wallT,
    -2.1,
    1.8,
    0.88,
    2.45,
    wallMat,
    frameMat,
    glassMat
  );

  // Enclosed campus exterior backdrop just outside the right window so looking out never shows empty void.
  const outsideBackdrop = new THREE.Mesh(new THREE.PlaneGeometry(7.2, 4.2), outsideSkyMat);
  outsideBackdrop.rotation.y = -Math.PI * 0.5;
  outsideBackdrop.position.set(roomW * 0.5 + 1.4, 1.8, 0);
  roomGroup.add(outsideBackdrop);
  addBox(roomGroup, 1.5, 0.08, 7.2, new THREE.MeshStandardMaterial({ color: 0x8e99a4, roughness: 0.9 }), roomW * 0.5 + 0.75, 0.0, 0, false);

  // Entrance door on the +Z back-of-room wall so spinning 360 degrees in Mode Bebas feels like a real classroom.
  addBox(roomGroup, 1.15, 2.22, 0.06, frameMat, -4.4, 1.11, roomD * 0.5 - 0.03, false);
  addBox(roomGroup, 1.02, 2.14, 0.04, doorMat, -4.4, 1.07, roomD * 0.5 - 0.05, false);
  addBox(roomGroup, 0.03, 0.14, 0.06, steelMat, -3.98, 1.04, roomD * 0.5 - 0.08, false);

  const doorSign = new THREE.Mesh(
    new THREE.PlaneGeometry(1.1, 0.24),
    new THREE.MeshStandardMaterial({ map: createDarkPlaqueTexture('PINTU LAB TKJ', 'Area Praktikum Jaringan & FO', '#0f5f6e'), roughness: 0.55 })
  );
  doorSign.rotation.y = Math.PI;
  doorSign.position.set(-4.4, 2.46, roomD * 0.5 - 0.01);
  roomGroup.add(doorSign);

  // Baseboards along all four interior walls.
  addBox(roomGroup, roomW, 0.09, 0.02, baseboardMat, 0, 0.045, -roomD * 0.5 + 0.01, false);
  addBox(roomGroup, roomW, 0.09, 0.02, baseboardMat, 0, 0.045, roomD * 0.5 - 0.01, false);
  addBox(roomGroup, 0.02, 0.09, roomD, baseboardMat, -roomW * 0.5 + 0.01, 0.045, 0, false);
  addBox(roomGroup, 0.02, 0.09, roomD, baseboardMat, roomW * 0.5 - 0.01, 0.045, 0, false);

  // Recessed ceiling LED troffers across the extended 12.2m hall.
  for (const lx of [-3.9, 0.0, 3.9]) {
    for (const lz of [-1.25, 1.25]) {
      const lamp = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 0.34), lampMat);
      lamp.rotation.x = Math.PI * 0.5;
      lamp.position.set(lx, wallH - 0.008, lz);
      roomGroup.add(lamp);
    }
  }

  // Compact ceiling canopy above centrally mounted UniFi AP.
  addBox(roomGroup, 0.42, 0.038, 0.42, beamMat, 0.25, wallH - 0.019, -0.15, false);

  // Zone plaques, 12-core FO color chart poster, and main topology whiteboard.
  const ftthPlaque = new THREE.Mesh(
    new THREE.PlaneGeometry(1.42, 0.28),
    new THREE.MeshStandardMaterial({ map: createDarkPlaqueTexture('ZONA FIBER OPTIK (FTTH)', 'Splicer 12 Core · ODP · OLT · ONT', '#ea580c'), roughness: 0.55 })
  );
  ftthPlaque.position.set(-4.0, 2.46, -roomD * 0.5 + 0.01);
  roomGroup.add(ftthPlaque);

  addBox(roomGroup, 0.72, 0.9, 0.02, frameMat, -4.05, 1.72, -roomD * 0.5 + 0.018, false);
  const foPoster = new THREE.Mesh(
    new THREE.PlaneGeometry(0.68, 0.86),
    new THREE.MeshStandardMaterial({ map: createColorCodePosterTexture(), roughness: 0.4 })
  );
  foPoster.position.set(-4.05, 1.72, -roomD * 0.5 + 0.03);
  roomGroup.add(foPoster);

  const labPlaque = new THREE.Mesh(
    new THREE.PlaneGeometry(1.5, 0.28),
    new THREE.MeshStandardMaterial({ map: createDarkPlaqueTexture('LAB JARINGAN & FTTH SMK', '1 Ruang Praktikum Terpadu · OLT ke Cabang', '#0f5f6e'), roughness: 0.55 })
  );
  labPlaque.position.set(1.35, 2.46, -roomD * 0.5 + 0.01);
  roomGroup.add(labPlaque);

  addBox(roomGroup, 1.56, 0.92, 0.025, frameMat, 1.35, 1.66, -roomD * 0.5 + 0.018, false);
  const board = new THREE.Mesh(
    new THREE.PlaneGeometry(1.5, 0.86),
    new THREE.MeshStandardMaterial({ map: createWhiteboardTexture(), roughness: 0.34 })
  );
  board.position.set(1.35, 1.66, -roomD * 0.5 + 0.032);
  roomGroup.add(board);

  const branchPlaque = new THREE.Mesh(
    new THREE.PlaneGeometry(1.24, 0.25),
    new THREE.MeshStandardMaterial({ map: createDarkPlaqueTexture('ZONA WIRELESS & CABANG', 'MikroTik LHG PtP · Cisco 2811', '#0f7690'), roughness: 0.55 })
  );
  branchPlaque.position.set(4.1, 2.46, -roomD * 0.5 + 0.01);
  roomGroup.add(branchPlaque);

  // Horizontal upper fiber tray and vertical rack PVC cable ducts along back wall.
  addBox(roomGroup, 9.6, 0.04, 0.03, ductMat, -0.35, 2.18, -roomD * 0.5 + 0.02, false);
  addBox(roomGroup, 0.05, 1.5, 0.024, ductMat, -0.54, 1.85, -roomD * 0.5 + 0.02, false);
  addBox(roomGroup, 0.05, 1.5, 0.024, ductMat, 0.04, 1.85, -roomD * 0.5 + 0.02, false);

  // FTTH Splicing workbench & chair on the left side of the lab (hosts Swift K33 + technician + 12-core FO).
  const deskSplicer = buildDesk(roomGroup, -3.85, -1.55, 1.38, 0.74, workbenchTopMat, deskLegMat);
  buildChair(roomGroup, -3.85, -0.98, chairSeatMat, deskLegMat);

  // Central classroom workstations: PC Guru (VLAN 10) and PC Siswa (VLAN 20).
  const deskGuru = buildDesk(roomGroup, -1.55, 0.95, 1.24, 0.66, woodTopMat, deskLegMat);
  buildChair(roomGroup, -1.65, 1.55, chairSeatMat, deskLegMat);
  const pcGuru = buildWorkstation(roomGroup, {
    name: 'pc_guru',
    x: -1.55,
    y: deskGuru.topY,
    z: 0.95,
    monitorOffsetX: -0.16,
    towerOffsetX: 0.44,
    label: 'PC GURU (VLAN 10)',
    ipText: '192.168.10.10/24',
    accentHex: '#b45309',
    darkMat: darkEquipMat,
    metalMat: steelMat,
    screenMats
  });

  const deskSiswa = buildDesk(roomGroup, 0.55, 0.95, 1.24, 0.66, woodTopMat, deskLegMat);
  buildChair(roomGroup, 0.45, 1.55, chairSeatMat, deskLegMat);
  const pcSiswa = buildWorkstation(roomGroup, {
    name: 'pc_siswa',
    x: 0.55,
    y: deskSiswa.topY,
    z: 0.95,
    monitorOffsetX: -0.16,
    towerOffsetX: 0.44,
    label: 'PC SISWA (VLAN 20)',
    ipText: '192.168.20.10/24',
    accentHex: '#15803d',
    darkMat: darkEquipMat,
    metalMat: steelMat,
    screenMats
  });

  // Right branch-simulation desk inside the enclosed hall: Cisco 2811 + PC Cabang.
  const deskCabang = buildDesk(roomGroup, 3.25, -1.35, 1.66, 0.72, woodTopMat, deskLegMat);
  buildChair(roomGroup, 3.45, -0.68, chairSeatMat, deskLegMat);
  const pcCabang = buildWorkstation(roomGroup, {
    name: 'pc_cabang',
    x: 3.58,
    y: deskCabang.topY,
    z: -1.35,
    monitorOffsetX: -0.14,
    towerOffsetX: 0.36,
    label: 'PC CABANG (LAN 40)',
    ipText: '192.168.40.10/24',
    accentHex: '#0f5f6e',
    darkMat: darkEquipMat,
    metalMat: steelMat,
    screenMats
  });

  // Two indoor mini wireless poles beside the right panoramic window holding LHG-A and LHG-B.
  const lhgY = 1.78;
  const lhgAPos = new THREE.Vector3(5.25, lhgY, -1.75);
  const lhgBPos = new THREE.Vector3(5.25, lhgY, 1.15);
  buildMiniWirelessPole(roomGroup, lhgAPos.x, lhgAPos.z, 2.25);
  buildMiniWirelessPole(roomGroup, lhgBPos.x, lhgBPos.z, 2.25);

  return {
    roomGroup,
    roomRefs: { lampMat, glassMat, screenMats, outsideSkyMat },
    roomBounds: {
      minX: -5.65,
      maxX: 5.65,
      minY: 0.35,
      maxY: 2.75,
      minZ: -2.85,
      maxZ: 2.85
    },
    anchors: {
      odp1PolePos: new THREE.Vector3(-5.45, 0, -2.45),
      odp2PolePos: new THREE.Vector3(-5.45, 0, -0.25),
      splicerPos: new THREE.Vector3(-3.85, deskSplicer.topY, -1.55),
      ontPos: new THREE.Vector3(-2.15, 1.44, -roomD * 0.5 + 0.01),
      rackPos: new THREE.Vector3(-0.25, 0, -2.84),
      apPos: new THREE.Vector3(0.25, wallH - 0.039, -0.15),
      lhgAPos,
      lhgBPos,
      routerCabangPos: new THREE.Vector3(2.75, deskCabang.topY, -1.35),
      pcGuruNic: pcGuru.nicWorldPos,
      pcSiswaNic: pcSiswa.nicWorldPos,
      pcCabangNic: pcCabang.nicWorldPos,
      ceilingY: wallH
    }
  };
}
