import * as THREE from 'three';
import { buildOltHsgq } from './fiberDevices.js';
import { getPerfProfile } from './perfProfile.js';

let sharedLhgGridTex = null;
let sharedLhgFeedTex = null;

function makeCanvasTex(width, height, drawFn, { srgb = true, alpha = false } = {}) {
  const perf = getPerfProfile();
  const cw = Math.max(64, Math.round(width * perf.texScale));
  const ch = Math.max(64, Math.round(height * perf.texScale));
  const canvas = document.createElement('canvas');
  canvas.width = cw;
  canvas.height = ch;
  const ctx = canvas.getContext('2d');
  ctx.scale(cw / width, ch / height);
  drawFn(ctx, width, height);
  const tex = new THREE.CanvasTexture(canvas);
  if (srgb) tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = perf.anisotropy;
  return { tex, canvas, ctx };
}

function addLedMesh(parent, ledList, deviceId, { x, y, z, w = 0.0045, h = 0.0045, d = 0.003, color = 0x22c55e, steady = false, shape = 'box' }) {
  const geo =
    shape === 'circle'
      ? new THREE.CylinderGeometry(w * 0.5, w * 0.5, d, 12)
      : new THREE.BoxGeometry(w, h, d);
  const mat = new THREE.MeshStandardMaterial({
    color,
    emissive: new THREE.Color(color),
    emissiveIntensity: steady ? 2.1 : 2.5,
    roughness: 0.25,
    toneMapped: false
  });
  const mesh = new THREE.Mesh(geo, mat);
  if (shape === 'circle') mesh.rotation.x = Math.PI * 0.5;
  mesh.position.set(x, y, z);
  mesh.userData.deviceId = deviceId;
  parent.add(mesh);

  ledList.push({
    mesh,
    material: mat,
    deviceId,
    phase: Math.random() * Math.PI * 2,
    speed: 3.4 + Math.random() * 5.2,
    steady
  });
  return mesh;
}

// Draw a realistic metallic RJ45 jack cavity inside a 2D faceplate canvas.
function drawRj45(ctx, x, y, w, h, label, { darkBody = false } = {}) {
  ctx.fillStyle = darkBody ? '#8f99a6' : '#aeb6bf';
  ctx.fillRect(x, y, w, h);
  ctx.strokeStyle = '#535c66';
  ctx.lineWidth = 2;
  ctx.strokeRect(x + 1, y + 1, w - 2, h - 2);

  const pad = Math.max(4, w * 0.12);
  ctx.fillStyle = '#101419';
  ctx.fillRect(x + pad, y + pad, w - pad * 2, h - pad * 2);

  // Notch at bottom center of RJ45 socket.
  ctx.fillRect(x + w * 0.34, y + h - pad, w * 0.32, pad * 0.65);

  // 8 gold contact pins at top inside cavity.
  ctx.fillStyle = '#d4a946';
  const pinSpan = w - pad * 2.8;
  for (let i = 0; i < 8; i++) {
    const px = x + pad * 1.4 + (i / 7) * pinSpan;
    ctx.fillRect(px - 1, y + pad + 2, 2, h * 0.26);
  }

  if (label) {
    ctx.fillStyle = darkBody ? '#d8e0e8' : '#1c2228';
    ctx.font = '600 18px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(label, x + w * 0.5, y + h + 22);
    ctx.textAlign = 'left';
  }
}

function drawSfpCage(ctx, x, y, w, h, label, darkBody = false) {
  ctx.fillStyle = '#7e8894';
  ctx.fillRect(x, y, w, h);
  ctx.fillStyle = '#0e1217';
  ctx.fillRect(x + 4, y + 4, w - 8, h - 8);
  ctx.strokeStyle = '#a3adb8';
  ctx.lineWidth = 1.5;
  ctx.strokeRect(x + 2, y + 2, w - 4, h - 4);
  if (label) {
    ctx.fillStyle = darkBody ? '#cbd5e1' : '#334155';
    ctx.font = '600 14px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(label, x + w * 0.5, y + h + 16);
    ctx.textAlign = 'left';
  }
}

// FortiGate 30G chassis, faceplate ports, status LEDs, and rubber feet.
export function buildFortiGate30G(ledList) {
  const group = new THREE.Group();
  group.name = 'device_firewall';
  const W = 0.22;
  const H = 0.044;
  const D = 0.165;

  const { tex: topTex } = makeCanvasTex(1024, 512, (ctx, w, h) => {
    ctx.fillStyle = '#dfe3e7';
    ctx.fillRect(0, 0, w, h);
    // Subtle embossed FORTINET wordmark on top cover.
    ctx.fillStyle = 'rgba(130, 140, 150, 0.28)';
    ctx.font = '800 72px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('FORTINET', w * 0.5, h * 0.54);
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.55)';
    ctx.lineWidth = 2;
    ctx.strokeText('FORTINET', w * 0.5, h * 0.54);
  });

  const { tex: frontTex } = makeCanvasTex(1024, 224, (ctx, w, h) => {
    const grad = ctx.createLinearGradient(0, 0, 0, h);
    grad.addColorStop(0, '#e5e8ec');
    grad.addColorStop(1, '#cfd4da');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);

    // Subtle chassis seam line near top.
    ctx.fillStyle = 'rgba(0,0,0,0.08)';
    ctx.fillRect(0, 8, w, 3);

    // FORTINET logo with red 8-block O on top-left.
    ctx.fillStyle = '#111519';
    ctx.font = '800 38px sans-serif';
    ctx.fillText('F', 34, 52);
    const ox = 64;
    const oy = 25;
    ctx.fillStyle = '#d9272e';
    const blocks = [
      [0, 0], [1, 0], [2, 0],
      [0, 1], [2, 1],
      [0, 2], [1, 2], [2, 2]
    ];
    for (const [bx, by] of blocks) {
      ctx.fillRect(ox + bx * 11, oy + by * 9, 8, 6);
    }
    ctx.fillStyle = '#111519';
    ctx.fillText('RTINET', 102, 52);

    ctx.fillStyle = '#252b32';
    ctx.fillRect(34, 65, 3, 18);
    ctx.fillRect(41, 65, 3, 18);
    ctx.fillRect(48, 65, 3, 18);
    ctx.font = '600 22px sans-serif';
    ctx.fillText('FortiGate 30G', 62, 82);

    // Reset pinhole.
    ctx.fillStyle = '#181c20';
    ctx.beginPath();
    ctx.arc(62, 148, 7, 0, Math.PI * 2);
    ctx.fill();
    ctx.font = '600 17px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('RESET', 62, 178);
    ctx.textAlign = 'left';

    // Console RJ45 socket.
    drawRj45(ctx, 126, 98, 92, 74, 'CONSOLE');

    // Status LED labels beside physical LEDs.
    ctx.fillStyle = '#222830';
    ctx.font = '600 16px sans-serif';
    ctx.fillText('STATUS', 236, 130);
    ctx.fillText('PWR', 258, 164);
    ctx.fillText('HA', 354, 164);

    // 2 rows x 6 pill cooling vents on upper right.
    ctx.fillStyle = '#14181d';
    for (let r = 0; r < 2; r++) {
      for (let c = 0; c < 6; c++) {
        const vx = 528 + c * 52;
        const vy = 26 + r * 24;
        ctx.beginPath();
        ctx.roundRect(vx, vy, 30, 12, 6);
        ctx.fill();
      }
    }

    // Recessed 4-port metallic RJ45 block: WAN, 1, 2, A.
    ctx.fillStyle = '#8e97a1';
    ctx.fillRect(466, 94, 412, 82);
    ctx.strokeStyle = '#505862';
    ctx.lineWidth = 3;
    ctx.strokeRect(466, 94, 412, 82);
    const portNames = ['WAN', '1', '2', 'A'];
    portNames.forEach((pName, idx) => {
      drawRj45(ctx, 476 + idx * 98, 100, 92, 70, pName);
    });
  });

  const bodyMat = new THREE.MeshStandardMaterial({ color: 0xd8dce0, roughness: 0.36, metalness: 0.32 });
  const topMat = new THREE.MeshStandardMaterial({ map: topTex, roughness: 0.34, metalness: 0.28 });
  const frontMat = new THREE.MeshStandardMaterial({ map: frontTex, roughness: 0.34, metalness: 0.26 });

  const chassis = new THREE.Mesh(
    new THREE.BoxGeometry(W, H, D),
    [bodyMat, bodyMat, topMat, bodyMat, frontMat, bodyMat]
  );
  chassis.position.set(0, H * 0.5 + 0.005, 0);
  chassis.castShadow = true;
  chassis.receiveShadow = true;
  group.add(chassis);

  // Rubber feet underneath the compact desktop chassis.
  const footMat = new THREE.MeshStandardMaterial({ color: 0x1a1d22, roughness: 0.85 });
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      const foot = new THREE.Mesh(new THREE.CylinderGeometry(0.009, 0.011, 0.006, 12), footMat);
      foot.position.set(sx * (W * 0.42), 0.003, sz * (D * 0.38));
      group.add(foot);
    }
  }

  // Physical status LEDs (STATUS, PWR, HA) and active link LEDs on WAN and Port 1.
  const fz = D * 0.5 + 0.0014;
  addLedMesh(group, ledList, 'firewall', { x: -0.036, y: 0.025, z: fz, w: 0.005, h: 0.005, color: 0x22c55e, steady: false, shape: 'circle' });
  addLedMesh(group, ledList, 'firewall', { x: -0.036, y: 0.018, z: fz, w: 0.005, h: 0.005, color: 0x22c55e, steady: true, shape: 'circle' });
  addLedMesh(group, ledList, 'firewall', { x: -0.024, y: 0.018, z: fz, w: 0.005, h: 0.005, color: 0xf59e0b, steady: true, shape: 'circle' });
  addLedMesh(group, ledList, 'firewall', { x: 0.005, y: 0.016, z: fz, w: 0.004, h: 0.003, color: 0x22c55e });
  addLedMesh(group, ledList, 'firewall', { x: 0.026, y: 0.016, z: fz, w: 0.004, h: 0.003, color: 0x22c55e });

  // Local RJ45 port coordinates for cable attachment.
  const ports = {
    wan: new THREE.Vector3(0.007, 0.022, D * 0.5 + 0.002),
    port1: new THREE.Vector3(0.028, 0.022, D * 0.5 + 0.002)
  };

  return { group, ports, size: new THREE.Vector3(W, H + 0.006, D) };
}

// MikroTik CCR1036 1U chassis with chevron vents, 12 RJ45 ports, and live traffic LCD.
export function buildMikroTikCCR1036(ledList) {
  const group = new THREE.Group();
  group.name = 'device_core-router';
  const W = 0.44;
  const H = 0.044;
  const D = 0.21;

  const { tex: frontTex } = makeCanvasTex(2048, 224, (ctx, w, h) => {
    const grad = ctx.createLinearGradient(0, 0, 0, h);
    grad.addColorStop(0, '#eef1f4');
    grad.addColorStop(1, '#dce1e6');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);

    // Iconic MikroTik black chevron triangle vent pattern across top front panel.
    ctx.fillStyle = '#15191f';
    for (let i = 0; i < 18; i++) {
      const bx = 240 + i * 62;
      ctx.beginPath();
      ctx.moveTo(bx, 68);
      ctx.lineTo(bx + 24, 24);
      ctx.lineTo(bx + 48, 68);
      ctx.lineTo(bx + 36, 68);
      ctx.lineTo(bx + 24, 44);
      ctx.lineTo(bx + 12, 68);
      ctx.closePath();
      ctx.fill();

      ctx.beginPath();
      ctx.moveTo(bx + 31, 24);
      ctx.lineTo(bx + 55, 68);
      ctx.lineTo(bx + 79, 24);
      ctx.lineTo(bx + 67, 24);
      ctx.lineTo(bx + 55, 48);
      ctx.lineTo(bx + 43, 24);
      ctx.closePath();
      ctx.fill();
    }

    // 4 SFP cages on left (2x2).
    drawSfpCage(ctx, 42, 46, 72, 54, '', false);
    drawSfpCage(ctx, 120, 46, 72, 54, '', false);
    drawSfpCage(ctx, 42, 114, 72, 54, 'SFP1', false);
    drawSfpCage(ctx, 120, 114, 72, 54, 'SFP2', false);

    // 12 Gigabit Ethernet ports (3 banks of 4).
    for (let bank = 0; bank < 3; bank++) {
      const bankX = 244 + bank * 308;
      ctx.fillStyle = '#8b95a1';
      ctx.fillRect(bankX - 4, 96, 288, 76);
      for (let p = 0; p < 4; p++) {
        const portNum = bank * 4 + p + 1;
        drawRj45(ctx, bankX + p * 70, 102, 66, 64, `ETH${portNum}`);
      }
    }

    // Console RJ45 and USB port.
    drawRj45(ctx, 1184, 102, 66, 64, 'CONSOLE');
    ctx.fillStyle = '#7e8894';
    ctx.fillRect(1264, 100, 32, 66);
    ctx.fillStyle = '#12161b';
    ctx.fillRect(1270, 108, 20, 50);

    // Status LED labels.
    ctx.fillStyle = '#252d36';
    ctx.font = '600 15px sans-serif';
    ['USER', 'FAULT', 'PWR 2', 'PWR 1'].forEach((lbl, idx) => {
      ctx.fillText(lbl, 1344, 116 + idx * 20);
    });

    // Right side branding matching Cloud Core Router photo.
    ctx.fillStyle = '#1a2028';
    ctx.font = '700 32px sans-serif';
    ctx.fillText('Cloud Core Router', 1732, 58);
    ctx.fillStyle = '#475569';
    ctx.font = '600 19px monospace';
    ctx.fillText('CCR1036-12G-4S', 1808, 88);

    ctx.fillStyle = '#11151a';
    ctx.font = 'italic 800 38px sans-serif';
    ctx.fillText('MikroTik', 1824, 190);

    // Recessed bezel around LCD area.
    ctx.strokeStyle = '#9aa5b2';
    ctx.lineWidth = 4;
    ctx.strokeRect(1462, 24, 232, 174);
  });

  const bodyMat = new THREE.MeshStandardMaterial({ color: 0xe7ebef, roughness: 0.34, metalness: 0.34 });
  const frontMat = new THREE.MeshStandardMaterial({ map: frontTex, roughness: 0.34, metalness: 0.25 });
  const earMat = new THREE.MeshStandardMaterial({ color: 0xcbd2da, roughness: 0.32, metalness: 0.65 });

  const chassis = new THREE.Mesh(
    new THREE.BoxGeometry(W, H, D),
    [bodyMat, bodyMat, bodyMat, bodyMat, frontMat, bodyMat]
  );
  chassis.position.set(0, H * 0.5, 0);
  chassis.castShadow = true;
  chassis.receiveShadow = true;
  group.add(chassis);

  // Rack-mount ears left and right.
  for (const sx of [-1, 1]) {
    const ear = new THREE.Mesh(new THREE.BoxGeometry(0.022, H, 0.004), earMat);
    ear.position.set(sx * (W * 0.5 + 0.011), H * 0.5, D * 0.5 - 0.006);
    group.add(ear);
  }

  // Live animated LCD touchscreen displaying red/blue eth1 traffic graph.
  const lcdCanvas = document.createElement('canvas');
  lcdCanvas.width = 160;
  lcdCanvas.height = 120;
  const lcdCtx = lcdCanvas.getContext('2d');
  lcdCtx.scale(160 / 256, 120 / 192);
  const lcdTex = new THREE.CanvasTexture(lcdCanvas);
  lcdTex.colorSpace = THREE.SRGBColorSpace;
  lcdTex.generateMipmaps = false;
  lcdTex.minFilter = THREE.LinearFilter;
  const historyRx = Array.from({ length: 28 }, (_, i) => 0.25 + 0.35 * Math.sin(i * 0.45) ** 2);
  const historyTx = Array.from({ length: 28 }, (_, i) => 0.15 + 0.28 * Math.cos(i * 0.37) ** 2);

  function drawLcd() {
    lcdCtx.fillStyle = '#f8fafc';
    lcdCtx.fillRect(0, 0, 256, 192);
    lcdCtx.fillStyle = '#1e293b';
    lcdCtx.fillRect(0, 0, 256, 26);
    lcdCtx.fillStyle = '#ffffff';
    lcdCtx.font = '600 14px monospace';
    lcdCtx.fillText('Rx/Tx ether1 (Mbps)', 10, 18);

    lcdCtx.strokeStyle = '#cbd5e1';
    lcdCtx.lineWidth = 1;
    for (let g = 1; g <= 4; g++) {
      const gy = 26 + g * 33;
      lcdCtx.beginPath();
      lcdCtx.moveTo(8, gy);
      lcdCtx.lineTo(248, gy);
      lcdCtx.stroke();
    }

    // Red RX fill curve.
    lcdCtx.fillStyle = 'rgba(220, 38, 38, 0.55)';
    lcdCtx.beginPath();
    lcdCtx.moveTo(8, 182);
    historyRx.forEach((v, i) => {
      lcdCtx.lineTo(8 + (i / (historyRx.length - 1)) * 240, 182 - v * 135);
    });
    lcdCtx.lineTo(248, 182);
    lcdCtx.closePath();
    lcdCtx.fill();

    // Blue TX fill curve.
    lcdCtx.fillStyle = 'rgba(37, 99, 235, 0.58)';
    lcdCtx.beginPath();
    lcdCtx.moveTo(8, 182);
    historyTx.forEach((v, i) => {
      lcdCtx.lineTo(8 + (i / (historyTx.length - 1)) * 240, 182 - v * 120);
    });
    lcdCtx.lineTo(248, 182);
    lcdCtx.closePath();
    lcdCtx.fill();

    lcdTex.needsUpdate = true;
  }
  drawLcd();

  const lcdMat = new THREE.MeshStandardMaterial({
    map: lcdTex,
    emissive: new THREE.Color(0xffffff),
    emissiveMap: lcdTex,
    emissiveIntensity: 0.75,
    roughness: 0.18
  });
  const lcdScreen = new THREE.Mesh(new THREE.PlaneGeometry(0.048, 0.032), lcdMat);
  lcdScreen.position.set(0.119, H * 0.5, D * 0.5 + 0.0012);
  group.add(lcdScreen);

  const fz = D * 0.5 + 0.0014;
  // Status LEDs (USER, PWR 2, PWR 1) and active port LEDs on ether1, ether2, ether3.
  addLedMesh(group, ledList, 'core-router', { x: 0.064, y: 0.025, z: fz, w: 0.0036, h: 0.0036, color: 0x22c55e, shape: 'circle' });
  addLedMesh(group, ledList, 'core-router', { x: 0.064, y: 0.017, z: fz, w: 0.0036, h: 0.0036, color: 0x3b82f6, steady: true, shape: 'circle' });
  addLedMesh(group, ledList, 'core-router', { x: 0.064, y: 0.013, z: fz, w: 0.0036, h: 0.0036, color: 0x22c55e, steady: true, shape: 'circle' });

  const ethX = (idx) => -W * 0.5 + ((244 + idx * 70 + 33) / 2048) * W;
  for (let i = 0; i < 3; i++) {
    addLedMesh(group, ledList, 'core-router', { x: ethX(i) - 0.004, y: 0.025, z: fz, w: 0.003, h: 0.0025, color: 0x22c55e });
  }

  let lcdTimer = 0;
  const lcdInterval = getPerfProfile().isMobile ? 1.1 : 0.55;
  function tickLcd(dt) {
    lcdTimer += dt;
    if (lcdTimer < lcdInterval) return;
    lcdTimer = 0;
    historyRx.shift();
    historyRx.push(0.22 + Math.random() * 0.58);
    historyTx.shift();
    historyTx.push(0.14 + Math.random() * 0.42);
    drawLcd();
  }

  const ports = {
    ether1: new THREE.Vector3(ethX(0), 0.017, D * 0.5 + 0.002),
    ether2: new THREE.Vector3(ethX(1), 0.017, D * 0.5 + 0.002),
    ether3: new THREE.Vector3(ethX(2), 0.017, D * 0.5 + 0.002)
  };

  return { group, ports, tickLcd, lcdMat, size: new THREE.Vector3(W + 0.044, H, D) };
}

// TP-Link Omada 24-port gunmetal switch with LED matrix and 4 SFP cages.
export function buildOmadaSwitch24(ledList) {
  const group = new THREE.Group();
  group.name = 'device_switch';
  const W = 0.44;
  const H = 0.044;
  const D = 0.21;

  const { tex: topTex } = makeCanvasTex(1024, 512, (ctx, w, h) => {
    ctx.fillStyle = '#2d323a';
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = 'rgba(226, 232, 240, 0.72)';
    ctx.font = '700 44px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('tp-link  |  omada', w * 0.5, h * 0.55);
  });

  const { tex: frontTex } = makeCanvasTex(2048, 224, (ctx, w, h) => {
    const grad = ctx.createLinearGradient(0, 0, 0, h);
    grad.addColorStop(0, '#343a44');
    grad.addColorStop(1, '#252a32');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);

    // Left Omada branding & status matrix.
    ctx.fillStyle = '#e2e8f0';
    ctx.font = '700 28px sans-serif';
    ctx.fillText('tp-link | omada', 34, 58);
    ctx.fillStyle = '#94a3b8';
    ctx.font = '500 18px monospace';
    ctx.fillText('SG2428P 24-Port Gigabit PoE+', 34, 90);

    // LED indicator matrix grid on left side.
    ctx.strokeStyle = '#64748b';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(214, 108, 360, 80);
    ctx.fillStyle = '#cbd5e1';
    ctx.font = '500 14px monospace';
    ctx.fillText('PWR  SYS  PoE MAX', 34, 134);
    ctx.fillText('1  3  5  7  9 11 13 15 17 19 21 23', 224, 134);
    ctx.fillText('2  4  6  8 10 12 14 16 18 20 22 24', 224, 174);

    // 24 metallic shielded RJ45 ports: 3 blocks of 8 (2 rows x 4 cols).
    for (let block = 0; block < 3; block++) {
      const bx = 660 + block * 324;
      ctx.fillStyle = '#cbd5e1';
      ctx.fillRect(bx - 6, 36, 306, 154);
      for (let col = 0; col < 4; col++) {
        const px = bx + col * 74;
        drawRj45(ctx, px, 42, 68, 66, '', { darkBody: true });
        drawRj45(ctx, px, 116, 68, 66, '', { darkBody: true });
      }
      ctx.fillStyle = '#cbd5e1';
      ctx.font = '600 14px monospace';
      for (let col = 0; col < 4; col++) {
        const topP = block * 8 + col * 2 + 1;
        ctx.fillText(String(topP), bx + col * 74 + 26, 26);
        ctx.fillText(String(topP + 1), bx + col * 74 + 26, 208);
      }
    }

    // 4 SFP cages on right (2x2).
    for (let col = 0; col < 2; col++) {
      drawSfpCage(ctx, 1666 + col * 102, 44, 88, 64, '', true);
      drawSfpCage(ctx, 1666 + col * 102, 118, 88, 64, `SFP${col + 1}`, true);
    }
  });

  const bodyMat = new THREE.MeshStandardMaterial({ color: 0x2b3038, roughness: 0.44, metalness: 0.52 });
  const topMat = new THREE.MeshStandardMaterial({ map: topTex, roughness: 0.42, metalness: 0.48 });
  const frontMat = new THREE.MeshStandardMaterial({ map: frontTex, roughness: 0.4, metalness: 0.44 });
  const earMat = new THREE.MeshStandardMaterial({ color: 0x232830, roughness: 0.45, metalness: 0.6 });

  const chassis = new THREE.Mesh(
    new THREE.BoxGeometry(W, H, D),
    [bodyMat, bodyMat, topMat, bodyMat, frontMat, bodyMat]
  );
  chassis.position.set(0, H * 0.5, 0);
  chassis.castShadow = true;
  chassis.receiveShadow = true;
  group.add(chassis);

  for (const sx of [-1, 1]) {
    const ear = new THREE.Mesh(new THREE.BoxGeometry(0.022, H, 0.004), earMat);
    ear.position.set(sx * (W * 0.5 + 0.011), H * 0.5, D * 0.5 - 0.006);
    group.add(ear);
  }

  const fz = D * 0.5 + 0.0014;
  // PWR, SYS, and blinking LEDs for active Ports 1, 3, 5, 7 (plus PoE amber LED on Port 7).
  addLedMesh(group, ledList, 'switch', { x: -0.206, y: 0.015, z: fz, w: 0.0036, h: 0.0036, color: 0x22c55e, steady: true });
  addLedMesh(group, ledList, 'switch', { x: -0.195, y: 0.015, z: fz, w: 0.0036, h: 0.0036, color: 0x22c55e });

  const topPortX = (colIndex) => -W * 0.5 + ((660 + colIndex * 74 + 34) / 2048) * W;
  [0, 1, 2, 3].forEach((col, i) => {
    addLedMesh(group, ledList, 'switch', { x: -0.166 + i * 0.011, y: 0.02, z: fz, w: 0.003, h: 0.003, color: 0x22c55e });
    addLedMesh(group, ledList, 'switch', { x: topPortX(col) - 0.004, y: 0.036, z: fz, w: 0.003, h: 0.0025, color: i === 3 ? 0xf59e0b : 0x22c55e });
  });

  const ports = {
    port1: new THREE.Vector3(topPortX(0), 0.029, D * 0.5 + 0.002),
    port3: new THREE.Vector3(topPortX(1), 0.029, D * 0.5 + 0.002),
    port5: new THREE.Vector3(topPortX(2), 0.029, D * 0.5 + 0.002),
    port7: new THREE.Vector3(topPortX(3), 0.029, D * 0.5 + 0.002)
  };

  return { group, ports, size: new THREE.Vector3(W + 0.044, H, D) };
}

// Ubiquiti UniFi AP white saucer dome with recessed blue LED ring and U emblem.
export function buildUniFiAP(ledList) {
  const group = new THREE.Group();
  group.name = 'device_access-point';

  // Smooth convex saucer profile facing downward (-Y) when mounted on the ceiling (top flat at y = 0).
  const profile = [
    new THREE.Vector2(0.0, -0.036),
    new THREE.Vector2(0.036, -0.0355),
    new THREE.Vector2(0.04, -0.0335),
    new THREE.Vector2(0.044, -0.035),
    new THREE.Vector2(0.072, -0.0315),
    new THREE.Vector2(0.094, -0.022),
    new THREE.Vector2(0.104, -0.011),
    new THREE.Vector2(0.105, -0.004),
    new THREE.Vector2(0.098, 0.0),
    new THREE.Vector2(0.0, 0.0)
  ];
  const domeGeo = new THREE.LatheGeometry(profile, 40);
  const whiteMat = new THREE.MeshStandardMaterial({
    color: 0xf4f6f8,
    roughness: 0.36,
    metalness: 0.04
  });
  const dome = new THREE.Mesh(domeGeo, whiteMat);
  dome.castShadow = true;
  dome.receiveShadow = true;
  group.add(dome);

  // Central cap disc with minimalist Ubiquiti 'U' logo.
  const { tex: capTex } = makeCanvasTex(512, 512, (ctx, w, h) => {
    ctx.fillStyle = '#f1f3f6';
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = '#9aa3ae';
    ctx.lineWidth = 22;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(w * 0.41, h * 0.36);
    ctx.lineTo(w * 0.41, h * 0.55);
    ctx.arc(w * 0.5, h * 0.55, w * 0.09, Math.PI, 0, true);
    ctx.lineTo(w * 0.59, h * 0.44);
    ctx.stroke();
    // Signature pixelated dots at upper-right of the U logo.
    ctx.fillStyle = '#9aa3ae';
    ctx.fillRect(w * 0.57, h * 0.34, 14, 14);
    ctx.fillRect(w * 0.61, h * 0.38, 12, 12);
  });
  const capMesh = new THREE.Mesh(
    new THREE.CircleGeometry(0.036, 32),
    new THREE.MeshStandardMaterial({ map: capTex, roughness: 0.35, metalness: 0.05 })
  );
  capMesh.rotation.x = Math.PI * 0.5;
  capMesh.position.y = -0.0362;
  group.add(capMesh);

  // Iconic soft blue LED ring seated inside the saucer groove.
  const ringMat = new THREE.MeshStandardMaterial({
    color: 0x60a5fa,
    emissive: new THREE.Color(0x4f8bff),
    emissiveIntensity: 2.3,
    roughness: 0.2,
    toneMapped: false
  });
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.04, 0.003, 12, 48), ringMat);
  ring.rotation.x = Math.PI * 0.5;
  ring.position.y = -0.0352;
  group.add(ring);
  ledList.push({
    mesh: ring,
    material: ringMat,
    deviceId: 'access-point',
    phase: 0,
    speed: 1.5,
    steady: true
  });

  // Rear Ethernet PoE socket facing -Z toward ceiling cable drop.
  const ethMat = new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.45, metalness: 0.5 });
  const ethBox = new THREE.Mesh(new THREE.BoxGeometry(0.018, 0.012, 0.014), ethMat);
  ethBox.position.set(0, -0.008, -0.098);
  group.add(ethBox);

  const ports = {
    eth: new THREE.Vector3(0, -0.008, -0.105)
  };

  return { group, ports, size: new THREE.Vector3(0.21, 0.038, 0.21) };
}

// MikroTik LHG parabolic grid dish with sculpted 3-arm white tripod and red logo.
export function buildMikroTikLHG(ledList, deviceId) {
  const group = new THREE.Group();
  group.name = `device_${deviceId}`;

  // Share grid texture between LHG-A and LHG-B instead of allocating two large alpha canvases.
  if (!sharedLhgGridTex) {
    sharedLhgGridTex = makeCanvasTex(1024, 1024, (ctx, w, h) => {
    ctx.clearRect(0, 0, w, h);
    const cx = w * 0.5;
    const cy = h * 0.5;
    const maxR = w * 0.48;

    // Fine white wire mesh grid clipped inside dish circle.
    ctx.save();
    ctx.beginPath();
    ctx.arc(cx, cy, maxR, 0, Math.PI * 2);
    ctx.clip();

    // Concentric fine rings.
    ctx.strokeStyle = '#eef2f6';
    ctx.lineWidth = 5;
    for (let r = 42; r <= maxR; r += 26) {
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.stroke();
    }

    // Radial spokes.
    ctx.lineWidth = 4;
    for (let a = 0; a < 36; a++) {
      const ang = (a / 36) * Math.PI * 2;
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(ang) * 46, cy + Math.sin(ang) * 46);
      ctx.lineTo(cx + Math.cos(ang) * maxR, cy + Math.sin(ang) * maxR);
      ctx.stroke();
    }

    // Bold honeycomb structural ribs like the real MikroTik LHG dish.
    ctx.strokeStyle = '#d4dae2';
    ctx.lineWidth = 10;
    for (let r = 130; r <= maxR - 40; r += 115) {
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.stroke();
    }
    for (let a = 0; a < 12; a++) {
      const ang = (a / 12) * Math.PI * 2;
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(ang) * 80, cy + Math.sin(ang) * 80);
      ctx.lineTo(cx + Math.cos(ang) * maxR, cy + Math.sin(ang) * maxR);
      ctx.stroke();
    }

    // Solid molded central hub backing.
    ctx.fillStyle = '#e5e9ef';
    ctx.beginPath();
    ctx.arc(cx, cy, 108, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#b9c2cc';
    ctx.lineWidth = 6;
    ctx.stroke();
    ctx.restore();
    }, { alpha: true }).tex;
  }
  const gridTex = sharedLhgGridTex;

  // Parabolic dish surface rotated so concavity faces +Z.
  const dishR = 0.2;
  const dishGeo = new THREE.SphereGeometry(0.46, 36, 16, 0, Math.PI * 2, 0, 0.46);
  const pos = dishGeo.attributes.position;
  const uv = dishGeo.attributes.uv;
  // Project planar UVs so the circular grid maps cleanly without polar stretching.
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const z = pos.getZ(i);
    uv.setXY(i, x / (dishR * 2.08) + 0.5, z / (dishR * 2.08) + 0.5);
  }
  dishGeo.rotateX(Math.PI * 0.5);
  dishGeo.translate(0, 0, -0.42);

  const dishMat = new THREE.MeshStandardMaterial({
    map: gridTex,
    alphaTest: 0.42,
    side: THREE.DoubleSide,
    roughness: 0.38,
    metalness: 0.22
  });
  const dishMesh = new THREE.Mesh(dishGeo, dishMat);
  dishMesh.castShadow = true;
  dishMesh.receiveShadow = true;
  group.add(dishMesh);

  // Molded white outer dish rim ring.
  const whitePlastic = new THREE.MeshStandardMaterial({ color: 0xf1f4f7, roughness: 0.34, metalness: 0.08 });
  const rim = new THREE.Mesh(new THREE.TorusGeometry(0.203, 0.0085, 10, 48), whitePlastic);
  rim.position.z = -0.005;
  rim.castShadow = true;
  group.add(rim);

  // Sculpted 3-arm white Y-tripod feedhorn arms sweeping from the rim to the central feed head.
  const feedZ = 0.145;
  const armAngles = [Math.PI * 0.14, Math.PI * 0.86, -Math.PI * 0.5];
  for (const ang of armAngles) {
    const p0 = new THREE.Vector3(Math.cos(ang) * 0.198, Math.sin(ang) * 0.198, -0.002);
    const p1 = new THREE.Vector3(Math.cos(ang) * 0.135, Math.sin(ang) * 0.135, 0.095);
    const p2 = new THREE.Vector3(Math.cos(ang) * 0.03, Math.sin(ang) * 0.03, feedZ);
    const armCurve = new THREE.CatmullRomCurve3([p0, p1, p2]);
    const armMesh = new THREE.Mesh(new THREE.TubeGeometry(armCurve, 18, 0.0115, 8, false), whitePlastic);
    armMesh.castShadow = true;
    group.add(armMesh);
  }

  // Share feedhorn logo texture between LHG-A and LHG-B.
  if (!sharedLhgFeedTex) {
    sharedLhgFeedTex = makeCanvasTex(256, 256, (ctx, w, h) => {
      ctx.fillStyle = '#f3f5f8';
      ctx.fillRect(0, 0, w, h);
      ctx.strokeStyle = '#d42027';
      ctx.lineWidth = 14;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.arc(w * 0.54, h * 0.44, 48, Math.PI * 0.35, Math.PI * 1.15);
      ctx.stroke();
      ctx.lineWidth = 11;
      ctx.beginPath();
      ctx.arc(w * 0.56, h * 0.43, 28, Math.PI * 0.3, Math.PI * 1.15);
      ctx.stroke();
    }).tex;
  }
  const feedTex = sharedLhgFeedTex;

  const feedBody = new THREE.Mesh(
    new THREE.CylinderGeometry(0.036, 0.044, 0.042, 24),
    [
      whitePlastic,
      new THREE.MeshStandardMaterial({ map: feedTex, roughness: 0.3 }),
      whitePlastic
    ]
  );
  feedBody.rotation.x = Math.PI * 0.5;
  feedBody.position.set(0, 0, feedZ - 0.004);
  feedBody.name = 'radio';
  feedBody.castShadow = true;
  group.add(feedBody);

  addLedMesh(group, ledList, deviceId, { x: 0, y: -0.022, z: feedZ + 0.018, w: 0.0045, h: 0.0045, color: 0x22c55e, shape: 'circle' });

  // Rear mounting collar clamping to the outdoor mast.
  const clampMat = new THREE.MeshStandardMaterial({ color: 0x3b424c, roughness: 0.46, metalness: 0.65 });
  const clamp = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.075, 0.06), clampMat);
  clamp.position.set(0, 0, -0.068);
  group.add(clamp);

  const ports = {
    radio: new THREE.Vector3(0, 0, feedZ + 0.018),
    ethMount: new THREE.Vector3(0, -0.032, -0.068)
  };

  return { group, ports, size: new THREE.Vector3(0.41, 0.41, 0.26) };
}

// Cisco 2811 ISR with diagonal slate-blue louvered bezel and silver port bay.
export function buildCiscoRouter(ledList) {
  const group = new THREE.Group();
  group.name = 'device_router-cabang';
  const W = 0.44;
  const H = 0.056;
  const D = 0.24;

  const { tex: frontTex } = makeCanvasTex(2048, 260, (ctx, w, h) => {
    // Silver-white right half face.
    ctx.fillStyle = '#dde2e7';
    ctx.fillRect(0, 0, w, h);

    // Iconic Cisco slate-teal diagonal wing on left and bottom edge.
    ctx.fillStyle = '#36657e';
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(w, 0);
    ctx.lineTo(w, 28);
    ctx.lineTo(860, 28);
    ctx.lineTo(740, h - 22);
    ctx.lineTo(w, h - 22);
    ctx.lineTo(w, h);
    ctx.lineTo(0, h);
    ctx.closePath();
    ctx.fill();

    // Horizontal cooling louver vents across left Cisco blue wing.
    ctx.fillStyle = '#18303e';
    for (let r = 0; r < 10; r++) {
      const ly = 44 + r * 18;
      const maxX = 760 - r * 8;
      ctx.fillRect(145, ly, maxX - 145, 7);
    }

    // Minimalist Cisco bridge bars mark on far left.
    ctx.fillStyle = '#e6f0f5';
    const bars = [14, 24, 38, 24, 14, 24, 38, 24, 14];
    bars.forEach((bh, i) => {
      ctx.fillRect(34 + i * 10, 128 - bh * 0.5, 5, bh);
    });
    ctx.font = '700 22px sans-serif';
    ctx.fillText('CISCO', 36, 174);
    ctx.font = '600 16px monospace';
    ctx.fillText('2811 ISR', 36, 198);

    // Right silver bay: FastEthernet0/0, FastEthernet0/1, Console, AUX, and HWIC slots.
    drawRj45(ctx, 842, 74, 76, 68, 'Fa0/0');
    drawRj45(ctx, 934, 74, 76, 68, 'Fa0/1');
    drawRj45(ctx, 1034, 74, 76, 68, 'CON');
    drawRj45(ctx, 1126, 74, 76, 68, 'AUX');

    // HWIC expansion slot plates on right.
    for (let s = 0; s < 2; s++) {
      const sx = 1264 + s * 340;
      ctx.fillStyle = '#535c66';
      ctx.fillRect(sx, 60, 310, 124);
      ctx.strokeStyle = '#9aa5b2';
      ctx.lineWidth = 3;
      ctx.strokeRect(sx + 4, 64, 302, 116);
      ctx.fillStyle = '#94a3b8';
      ctx.beginPath();
      ctx.arc(sx + 20, 122, 8, 0, Math.PI * 2);
      ctx.arc(sx + 290, 122, 8, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.fillStyle = '#334155';
    ctx.font = '600 16px monospace';
    ctx.fillText('SYS   ACT   LINK', 842, 54);
  });

  const chassisMat = new THREE.MeshStandardMaterial({ color: 0x4b525a, roughness: 0.45, metalness: 0.48 });
  const frontMat = new THREE.MeshStandardMaterial({ map: frontTex, roughness: 0.36, metalness: 0.28 });
  const earMat = new THREE.MeshStandardMaterial({ color: 0x626b75, roughness: 0.38, metalness: 0.6 });

  const chassis = new THREE.Mesh(
    new THREE.BoxGeometry(W, H, D),
    [chassisMat, chassisMat, chassisMat, chassisMat, frontMat, chassisMat]
  );
  chassis.position.set(0, H * 0.5 + 0.004, 0);
  chassis.castShadow = true;
  chassis.receiveShadow = true;
  group.add(chassis);

  const footMat = new THREE.MeshStandardMaterial({ color: 0x1c2026, roughness: 0.85 });
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      const foot = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 0.012, 0.005, 10), footMat);
      foot.position.set(sx * (W * 0.42), 0.0025, sz * (D * 0.38));
      group.add(foot);
    }
    const ear = new THREE.Mesh(new THREE.BoxGeometry(0.02, H, 0.004), earMat);
    ear.position.set(sx * (W * 0.5 + 0.01), H * 0.5 + 0.004, D * 0.5 - 0.008);
    group.add(ear);
  }

  const fz = D * 0.5 + 0.0014;
  const pxToX = (px) => -W * 0.5 + (px / 2048) * W;
  addLedMesh(group, ledList, 'router-cabang', { x: pxToX(856), y: 0.046, z: fz, w: 0.004, h: 0.0035, color: 0x22c55e, steady: true });
  addLedMesh(group, ledList, 'router-cabang', { x: pxToX(916), y: 0.046, z: fz, w: 0.004, h: 0.0035, color: 0x22c55e });
  addLedMesh(group, ledList, 'router-cabang', { x: pxToX(976), y: 0.046, z: fz, w: 0.004, h: 0.0035, color: 0x22c55e });

  const ports = {
    fa00: new THREE.Vector3(pxToX(880), 0.036, D * 0.5 + 0.002),
    fa01: new THREE.Vector3(pxToX(972), 0.036, D * 0.5 + 0.002)
  };

  return { group, ports, size: new THREE.Vector3(W + 0.04, H + 0.005, D) };
}

// Open 19-inch steel lab rack holding OLT HSGQ, FortiGate, CCR1036, Omada switch, and PDU.
export function buildLabRack(ledList) {
  const group = new THREE.Group();
  group.name = 'lab_network_rack';
  const W = 0.58;
  const H = 1.48;
  const D = 0.42;

  const frameMat = new THREE.MeshStandardMaterial({ color: 0x1d2229, roughness: 0.46, metalness: 0.62 });
  const shelfMat = new THREE.MeshStandardMaterial({ color: 0x282f38, roughness: 0.5, metalness: 0.52 });
  const railMat = new THREE.MeshStandardMaterial({ color: 0x3b4450, roughness: 0.42, metalness: 0.68 });

  const postW = 0.032;
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      const post = new THREE.Mesh(new THREE.BoxGeometry(postW, H, postW), frameMat);
      post.position.set(sx * (W * 0.5 - postW * 0.5), H * 0.5, sz * (D * 0.5 - postW * 0.5));
      post.castShadow = true;
      post.receiveShadow = true;
      group.add(post);
    }
    for (const sy of [0.04, H - 0.02]) {
      const sideBar = new THREE.Mesh(new THREE.BoxGeometry(0.024, 0.032, D), frameMat);
      sideBar.position.set(sx * (W * 0.5 - 0.012), sy, 0);
      group.add(sideBar);
    }
    const strip = new THREE.Mesh(new THREE.BoxGeometry(0.016, H - 0.1, 0.006), railMat);
    strip.position.set(sx * 0.244, H * 0.5, D * 0.5 - 0.035);
    group.add(strip);
  }

  for (const sy of [0.04, H - 0.02]) {
    for (const sz of [-1, 1]) {
      const bar = new THREE.Mesh(new THREE.BoxGeometry(W, 0.032, 0.028), frameMat);
      bar.position.set(0, sy, sz * (D * 0.5 - 0.014));
      group.add(bar);
    }
  }
  const topPlate = new THREE.Mesh(new THREE.BoxGeometry(W - 0.04, 0.012, D - 0.04), shelfMat);
  topPlate.position.set(0, H - 0.006, 0);
  topPlate.receiveShadow = true;
  group.add(topPlate);

  // Four evenly spaced U shelves: OLT HSGQ, FortiGate 30G, MikroTik CCR1036, TP-Link Omada 24P.
  const shelfHeights = [1.18, 0.94, 0.7, 0.46];
  for (const sy of shelfHeights) {
    const shelf = new THREE.Mesh(new THREE.BoxGeometry(W - 0.06, 0.012, D - 0.06), shelfMat);
    shelf.position.set(0, sy - 0.006, 0);
    shelf.castShadow = true;
    shelf.receiveShadow = true;
    group.add(shelf);
  }

  const pdu = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.044, 0.12), frameMat);
  pdu.position.set(0, 0.16, D * 0.5 - 0.09);
  group.add(pdu);
  addLedMesh(group, ledList, 'rack', { x: -0.19, y: 0.16, z: D * 0.5 - 0.029, w: 0.014, h: 0.018, color: 0xef4444, steady: true });

  const olt = buildOltHsgq(ledList);
  olt.group.position.set(0, 1.18, 0.045);
  group.add(olt.group);

  const firewall = buildFortiGate30G(ledList);
  firewall.group.position.set(0, 0.94, 0.055);
  group.add(firewall.group);

  const coreRouter = buildMikroTikCCR1036(ledList);
  coreRouter.group.position.set(0, 0.7, 0.045);
  group.add(coreRouter.group);

  const sw = buildOmadaSwitch24(ledList);
  sw.group.position.set(0, 0.46, 0.045);
  group.add(sw.group);

  return {
    group,
    olt,
    firewall,
    coreRouter,
    sw,
    rackHeight: H
  };
}
