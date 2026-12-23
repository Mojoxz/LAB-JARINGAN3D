import * as THREE from 'three';
import { getPerfProfile } from './perfProfile.js';

function makeCanvasTex(width, height, drawFn) {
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
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = perf.anisotropy;
  return { tex, canvas, ctx };
}

function addLed(parent, ledList, deviceId, { x, y, z, w = 0.004, h = 0.004, d = 0.003, color = 0x22c55e, steady = false }) {
  const mat = new THREE.MeshStandardMaterial({
    color,
    emissive: new THREE.Color(color),
    emissiveIntensity: steady ? 2.1 : 2.5,
    toneMapped: false
  });
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
  mesh.position.set(x, y, z);
  mesh.userData.deviceId = deviceId;
  parent.add(mesh);
  ledList.push({
    mesh,
    material: mat,
    deviceId,
    phase: Math.random() * Math.PI * 2,
    speed: 3.2 + Math.random() * 4.5,
    steady
  });
  return mesh;
}

// Standard 12-core optical fiber TIA-598 color sequence.
const CORE_12_COLORS = [
  0x2563eb, 0xf97316, 0x16a34a, 0x854d0e,
  0x64748b, 0xf8fafc, 0xdc2626, 0x18181b,
  0xeab308, 0x9333ea, 0xec4899, 0x06b6d4
];

// OLT HSGQ-G08L matching the uploaded dark chassis with perforated OLT top cutout and red HSGQ mark.
export function buildOltHsgq(ledList) {
  const group = new THREE.Group();
  group.name = 'device_olt';
  const W = 0.44;
  const H = 0.044;
  const D = 0.22;

  const { tex: topTex } = makeCanvasTex(1024, 512, (ctx, w, h) => {
    ctx.fillStyle = '#2f343c';
    ctx.fillRect(0, 0, w, h);

    ctx.fillStyle = 'rgba(18, 22, 27, 0.55)';
    ctx.font = '800 54px sans-serif';
    ctx.fillText('HSGQ', 42, 74);

    // Signature perforated ventilation slots forming large "O L T" letters on the top lid.
    ctx.fillStyle = '#12161c';
    const drawSlotsRect = (rx, ry, rw, rh, vertical = true) => {
      if (vertical) {
        for (let sx = rx; sx < rx + rw; sx += 11) {
          ctx.fillRect(sx, ry, 5, rh);
        }
      } else {
        for (let sy = ry; sy < ry + rh; sy += 11) {
          ctx.fillRect(rx, sy, rw, 5);
        }
      }
    };
    // Letter O.
    drawSlotsRect(270, 145, 130, 26, true);
    drawSlotsRect(270, 325, 130, 26, true);
    drawSlotsRect(262, 172, 26, 152, false);
    drawSlotsRect(382, 172, 26, 152, false);
    // Letter L.
    drawSlotsRect(458, 145, 26, 206, false);
    drawSlotsRect(458, 325, 128, 26, true);
    // Letter T.
    drawSlotsRect(618, 145, 148, 26, true);
    drawSlotsRect(678, 172, 28, 178, false);

    // Spec sticker at front-right top lid.
    ctx.fillStyle = '#e5e7eb';
    ctx.fillRect(808, 386, 156, 72);
    ctx.fillStyle = '#1e293b';
    ctx.font = '600 14px monospace';
    ctx.fillText('HSGQ-G08L', 822, 416);
    ctx.fillText('8-PON GPON OLT', 822, 440);
  });

  const { tex: frontTex } = makeCanvasTex(2048, 220, (ctx, w, h) => {
    ctx.fillStyle = '#adb4bc';
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#252a32';
    ctx.fillRect(0, 0, w, 16);
    ctx.fillRect(0, h - 14, w, 14);

    // Red HSGQ logo on front-left.
    ctx.fillStyle = '#d9272e';
    ctx.font = '800 42px sans-serif';
    ctx.fillText('HSGQ', 38, 86);
    ctx.fillStyle = '#1f2937';
    ctx.font = '600 22px monospace';
    ctx.fillText('HSGQ-G08L', 38, 172);

    ctx.fillStyle = '#1e293b';
    ctx.font = '600 18px sans-serif';
    ctx.fillText('PON (1 - 8)', 540, 44);
    ctx.fillText('UP LINK (GE 1-4 / SFP 5-6 / XGE 1-2)', 1140, 44);

    const drawCage = (x, y, cw, ch, lbl) => {
      ctx.fillStyle = '#525b66';
      ctx.fillRect(x, y, cw, ch);
      ctx.fillStyle = '#0e1318';
      ctx.fillRect(x + 5, y + 5, cw - 10, ch - 10);
      ctx.fillStyle = '#1e293b';
      ctx.font = '600 16px monospace';
      ctx.textAlign = 'center';
      ctx.fillText(lbl, x + cw * 0.5, y - 8);
      ctx.textAlign = 'left';
    };

    // 8 PON SFP ports (two banks of 4).
    for (let i = 0; i < 4; i++) drawCage(320 + i * 74, 86, 66, 72, String(i + 1));
    for (let i = 0; i < 4; i++) drawCage(654 + i * 74, 86, 66, 72, String(i + 5));

    // 4 RJ45 Uplink + 4 SFP/XGE Uplink.
    for (let i = 0; i < 4; i++) {
      const ux = 1006 + i * 70;
      ctx.fillStyle = '#737d89';
      ctx.fillRect(ux, 88, 62, 68);
      ctx.fillStyle = '#101419';
      ctx.fillRect(ux + 7, 96, 48, 52);
      ctx.fillStyle = '#d4a946';
      ctx.fillRect(ux + 12, 99, 38, 10);
      ctx.fillStyle = '#1e293b';
      ctx.font = '600 15px monospace';
      ctx.fillText(`GE${i + 1}`, ux + 14, 78);
    }
    ['SFP5', 'SFP6', 'XGE1', 'XGE2'].forEach((lbl, i) => {
      drawCage(1320 + i * 74, 86, 66, 72, lbl);
    });

    // ETH + CONSOLE RJ45 + LED legend on far right.
    drawCage(1660, 88, 62, 68, 'ETH');
    drawCage(1734, 88, 62, 68, 'CON');
    ctx.fillStyle = '#1e293b';
    ctx.font = '600 14px monospace';
    ctx.fillText('PWR  SYS', 1835, 112);
    ctx.fillText('PON  ALM', 1835, 152);
  });

  const bodyMat = new THREE.MeshStandardMaterial({ color: 0x2c3138, roughness: 0.44, metalness: 0.52 });
  const topMat = new THREE.MeshStandardMaterial({ map: topTex, roughness: 0.42, metalness: 0.48 });
  const frontMat = new THREE.MeshStandardMaterial({ map: frontTex, roughness: 0.36, metalness: 0.32 });
  const earMat = new THREE.MeshStandardMaterial({ color: 0x252a32, roughness: 0.45, metalness: 0.62 });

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

  const pxToX = (px) => -W * 0.5 + (px / 2048) * W;
  const fz = D * 0.5 + 0.0014;
  addLed(group, ledList, 'olt', { x: pxToX(1820), y: 0.024, z: fz, color: 0x22c55e, steady: true });
  addLed(group, ledList, 'olt', { x: pxToX(1820), y: 0.016, z: fz, color: 0x22c55e });
  addLed(group, ledList, 'olt', { x: pxToX(353), y: 0.031, z: fz, w: 0.003, h: 0.003, color: 0x22c55e });
  addLed(group, ledList, 'olt', { x: pxToX(427), y: 0.031, z: fz, w: 0.003, h: 0.003, color: 0x22c55e });
  addLed(group, ledList, 'olt', { x: pxToX(1037), y: 0.031, z: fz, w: 0.003, h: 0.003, color: 0x3b82f6 });

  const ports = {
    pon1: new THREE.Vector3(pxToX(353), 0.02, D * 0.5 + 0.002),
    pon2: new THREE.Vector3(pxToX(427), 0.02, D * 0.5 + 0.002),
    uplink1: new THREE.Vector3(pxToX(1037), 0.02, D * 0.5 + 0.002)
  };

  return { group, ports, size: new THREE.Vector3(W + 0.044, H, D) };
}

// Wall-mounted Huawei ONT beside white optical rosette and dual power outlet matching uploaded photo.
export function buildOntHuaweiUnit(ledList) {
  const group = new THREE.Group();
  group.name = 'device_ont';

  const { tex: ontFaceTex } = makeCanvasTex(512, 384, (ctx, w, h) => {
    ctx.fillStyle = '#f3f5f8';
    ctx.fillRect(0, 0, w, h);

    // Top-left label sticker and QR code block.
    ctx.fillStyle = '#e2e8f0';
    ctx.fillRect(22, 18, 174, 58);
    ctx.fillStyle = '#334155';
    ctx.font = '600 13px monospace';
    ctx.fillText('HG8245H5 GPON ONT', 30, 42);
    ctx.fillText('SN: HWTC94A2F01', 30, 62);

    ctx.fillStyle = '#1e293b';
    for (let r = 0; r < 5; r++) {
      for (let c = 0; c < 5; c++) {
        if ((r + c) % 2 === 0 || (r === 2 && c === 2)) {
          ctx.fillRect(142 + c * 9, 24 + r * 9, 7, 7);
        }
      }
    }

    ctx.fillStyle = '#1f2937';
    ctx.font = '700 22px sans-serif';
    ctx.fillText('HUAWEI', 392, 42);

    // Signature perforated micro-dot grid covering the lower 75% of the white ONT face.
    ctx.fillStyle = '#aeb6c0';
    for (let y = 98; y < h - 22; y += 12) {
      for (let x = 24; x < w - 24; x += 12) {
        ctx.beginPath();
        ctx.arc(x, y, 2.3, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  });

  const whiteMat = new THREE.MeshStandardMaterial({ color: 0xf2f4f7, roughness: 0.36, metalness: 0.05 });
  const ontFrontMat = new THREE.MeshStandardMaterial({ map: ontFaceTex, roughness: 0.36, metalness: 0.04 });

  // Huawei ONT enclosure (left unit).
  const ontBox = new THREE.Mesh(
    new THREE.BoxGeometry(0.22, 0.165, 0.036),
    [whiteMat, whiteMat, whiteMat, whiteMat, ontFrontMat, whiteMat]
  );
  ontBox.position.set(-0.12, 0.09, 0.02);
  ontBox.castShadow = true;
  ontBox.receiveShadow = true;
  group.add(ontBox);

  // Green status LEDs along upper-right of Huawei ONT (POWER, PON, LAN1).
  addLed(group, ledList, 'ont', { x: -0.055, y: 0.145, z: 0.039, w: 0.005, h: 0.004, color: 0x22c55e, steady: true });
  addLed(group, ledList, 'ont', { x: -0.044, y: 0.145, z: 0.039, w: 0.005, h: 0.004, color: 0x22c55e });
  addLed(group, ledList, 'ont', { x: -0.033, y: 0.145, z: 0.039, w: 0.005, h: 0.004, color: 0x22c55e });

  // Companion white optical rosette (OTP) box mounted right beside the ONT.
  const { tex: rosetteTex } = makeCanvasTex(256, 256, (ctx, w, h) => {
    ctx.fillStyle = '#f2f4f7';
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#475569';
    ctx.fillRect(72, 74, 112, 10);
    ctx.fillStyle = '#64748b';
    ctx.font = '600 18px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('ROSET FO', w * 0.5, 130);
  });
  const rosette = new THREE.Mesh(
    new THREE.BoxGeometry(0.115, 0.125, 0.028),
    [whiteMat, whiteMat, whiteMat, whiteMat, new THREE.MeshStandardMaterial({ map: rosetteTex, roughness: 0.4 }), whiteMat]
  );
  rosette.position.set(0.115, 0.095, 0.016);
  rosette.castShadow = true;
  group.add(rosette);

  // Green SC/APC adapter boot at bottom of rosette & ONT optical port.
  const scGreenMat = new THREE.MeshStandardMaterial({ color: 0x16a34a, roughness: 0.4 });
  const scRosette = new THREE.Mesh(new THREE.BoxGeometry(0.014, 0.024, 0.014), scGreenMat);
  scRosette.position.set(0.145, 0.022, 0.02);
  group.add(scRosette);

  const scOnt = new THREE.Mesh(new THREE.BoxGeometry(0.014, 0.024, 0.014), scGreenMat);
  scOnt.position.set(-0.075, -0.002, 0.02);
  group.add(scOnt);

  // Yellow FTTH patchcord curving neatly between Roset FO and Huawei ONT optical port just like the photo.
  const yellowPatchCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.145, 0.012, 0.022),
    new THREE.Vector3(0.12, -0.055, 0.026),
    new THREE.Vector3(0.02, -0.078, 0.028),
    new THREE.Vector3(-0.06, -0.055, 0.026),
    new THREE.Vector3(-0.075, -0.006, 0.022)
  ]);
  const yellowPatch = new THREE.Mesh(
    new THREE.TubeGeometry(yellowPatchCurve, 28, 0.0038, 8, false),
    new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.42 })
  );
  group.add(yellowPatch);

  // White wall power socket plate + black DC power brick plugged in below.
  const socketPlate = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.088, 0.012), whiteMat);
  socketPlate.position.set(0.095, -0.145, 0.008);
  group.add(socketPlate);

  const darkMat = new THREE.MeshStandardMaterial({ color: 0x181c22, roughness: 0.55 });
  const brick = new THREE.Mesh(new THREE.BoxGeometry(0.044, 0.072, 0.036), darkMat);
  brick.position.set(0.08, -0.145, 0.028);
  group.add(brick);

  const pwrCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.08, -0.18, 0.028),
    new THREE.Vector3(-0.04, -0.22, 0.026),
    new THREE.Vector3(-0.185, -0.19, 0.024),
    new THREE.Vector3(-0.195, -0.004, 0.02)
  ]);
  const pwrCord = new THREE.Mesh(new THREE.TubeGeometry(pwrCurve, 24, 0.0028, 6, false), darkMat);
  group.add(pwrCord);

  const ports = {
    rosetteIn: new THREE.Vector3(0.115, 0.158, 0.016),
    lanOut: new THREE.Vector3(-0.135, 0.004, 0.022)
  };

  return { group, ports, size: new THREE.Vector3(0.42, 0.36, 0.08) };
}

// Mini utility pole (black steel pipe with blue top cap and white stripe) + open ODP box.
export function buildMiniPoleAndOdp(ledList, { deviceId = 'odp', label = 'ODP-1 · SPLITTER 1:8' } = {}) {
  const group = new THREE.Group();
  group.name = `device_${deviceId}`;

  const poleH = 2.52;
  const blackPoleMat = new THREE.MeshStandardMaterial({ color: 0x1b2026, roughness: 0.44, metalness: 0.65 });
  const blueCapMat = new THREE.MeshStandardMaterial({ color: 0x0284c7, roughness: 0.38, metalness: 0.25 });
  const whiteBandMat = new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.45 });

  const basePlate = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.14, 0.03, 18), blackPoleMat);
  basePlate.position.y = 0.015;
  basePlate.receiveShadow = true;
  group.add(basePlate);

  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.046, poleH - 0.3, 18), blackPoleMat);
  shaft.position.y = (poleH - 0.3) * 0.5 + 0.02;
  shaft.castShadow = true;
  shaft.receiveShadow = true;
  group.add(shaft);

  const whiteRing = new THREE.Mesh(new THREE.CylinderGeometry(0.043, 0.043, 0.09, 18), whiteBandMat);
  whiteRing.position.y = poleH - 0.23;
  group.add(whiteRing);

  const blueTop = new THREE.Mesh(new THREE.CylinderGeometry(0.043, 0.043, 0.18, 18), blueCapMat);
  blueTop.position.y = poleH - 0.095;
  blueTop.castShadow = true;
  group.add(blueTop);

  // Aerial suspension clamp bracket near upper pole for the 12-core span between ODP-1 and ODP-2.
  const bracket = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.036, 0.11), blackPoleMat);
  bracket.position.set(0, poleH - 0.34, 0);
  group.add(bracket);

  const odpY = 1.48;
  const odpZ = 0.095;
  const odpW = 0.32;
  const odpH = 0.4;
  const odpD = 0.11;

  const { tex: odpInteriorTex } = makeCanvasTex(512, 640, (ctx, w, h) => {
    ctx.fillStyle = '#dde1e6';
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = '#9aa3ae';
    ctx.lineWidth = 10;
    ctx.strokeRect(5, 5, w - 10, h - 10);

    ctx.fillStyle = '#eef1f4';
    ctx.fillRect(28, 28, w - 56, 330);
    ctx.strokeStyle = '#cbd5e1';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(124, 140, 62, 0, Math.PI * 2);
    ctx.arc(384, 140, 62, 0, Math.PI * 2);
    ctx.stroke();

    ctx.fillStyle = '#94a3b8';
    ctx.fillRect(190, 108, 132, 62);
    ctx.strokeStyle = '#334155';
    ctx.lineWidth = 2;
    for (let i = 0; i < 6; i++) {
      ctx.beginPath();
      ctx.moveTo(196, 116 + i * 9);
      ctx.lineTo(316, 116 + i * 9);
      ctx.stroke();
    }

    ctx.strokeStyle = '#facc15';
    ctx.lineWidth = 6;
    for (let loop = 0; loop < 3; loop++) {
      ctx.beginPath();
      ctx.ellipse(270 + loop * 10, 170 + loop * 12, 135 - loop * 10, 96 - loop * 8, 0.15, 0, Math.PI * 2);
      ctx.stroke();
    }

    ctx.fillStyle = '#cfd5dc';
    ctx.fillRect(148, 198, 224, 152);
    ctx.strokeStyle = '#94a3b8';
    ctx.lineWidth = 3;
    ctx.strokeRect(148, 198, 224, 152);
    ctx.fillStyle = '#1e293b';
    ctx.font = '700 18px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(label, 260, 280);
    ctx.textAlign = 'left';

    ctx.fillStyle = '#334155';
    ctx.fillRect(28, 378, w - 56, 26);
    for (let i = 0; i < 8; i++) {
      const px = 148 + i * 32;
      ctx.fillStyle = '#2563eb';
      ctx.fillRect(px, 404, 24, 54);
      ctx.fillStyle = '#facc15';
      ctx.fillRect(px + 2, 412, 20, 18);
      ctx.fillStyle = '#111827';
      ctx.beginPath();
      ctx.moveTo(px + 12, 415);
      ctx.lineTo(px + 6, 427);
      ctx.lineTo(px + 18, 427);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#111827';
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.moveTo(px + 12, 458);
      ctx.lineTo(px + 12, 620);
      ctx.stroke();
    }

    ctx.fillStyle = '#181c22';
    ctx.fillRect(62, 378, 28, 250);
    ctx.fillRect(108, 378, 24, 250);
    ctx.fillRect(422, 378, 26, 250);
  });

  const greyBoxMat = new THREE.MeshStandardMaterial({ color: 0xd5dae0, roughness: 0.45, metalness: 0.08 });
  const odpFrontMat = new THREE.MeshStandardMaterial({ map: odpInteriorTex, roughness: 0.42, metalness: 0.06 });

  const odpBody = new THREE.Mesh(
    new THREE.BoxGeometry(odpW, odpH, odpD),
    [greyBoxMat, greyBoxMat, greyBoxMat, greyBoxMat, odpFrontMat, greyBoxMat]
  );
  odpBody.position.set(0, odpY, odpZ);
  odpBody.castShadow = true;
  odpBody.receiveShadow = true;
  group.add(odpBody);

  const openDoor = new THREE.Mesh(new THREE.BoxGeometry(0.018, odpH, odpW * 0.88), greyBoxMat);
  openDoor.position.set(-odpW * 0.5 - 0.02, odpY, odpZ + odpW * 0.44);
  openDoor.rotation.y = -0.22;
  openDoor.castShadow = true;
  group.add(openDoor);

  const strapMat = new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.35, metalness: 0.78 });
  for (const dy of [-0.14, 0.14]) {
    const strap = new THREE.Mesh(new THREE.TorusGeometry(0.048, 0.005, 8, 20), strapMat);
    strap.rotation.x = Math.PI * 0.5;
    strap.position.set(0, odpY + dy, 0);
    group.add(strap);
  }

  // Coiled black 12-core reserve slack loop mounted neatly beside the pole just like field FTTH installations.
  const slackMat = new THREE.MeshStandardMaterial({ color: 0x16191f, roughness: 0.55 });
  for (let i = 0; i < 3; i++) {
    const coil = new THREE.Mesh(new THREE.TorusGeometry(0.14 + i * 0.006, 0.0065, 8, 28), slackMat);
    coil.rotation.y = Math.PI * 0.5;
    coil.position.set(0.065 + i * 0.006, poleH - 0.54, -0.02);
    group.add(coil);
  }

  addLed(group, ledList, deviceId, { x: 0.0, y: odpY + 0.01, z: odpZ + odpD * 0.5 + 0.002, w: 0.005, h: 0.005, color: 0x38bdf8, steady: true });

  const ports = {
    aerialTop: new THREE.Vector3(0, poleH - 0.34, 0.04),
    feederIn: new THREE.Vector3(-0.1, odpY - odpH * 0.5, odpZ + 0.01),
    oltIn: new THREE.Vector3(0.11, odpY - odpH * 0.5, odpZ + 0.01),
    dropOutOnt: new THREE.Vector3(-0.02, odpY - odpH * 0.5, odpZ + 0.02),
    dropOutSplicer: new THREE.Vector3(0.04, odpY - odpH * 0.5, odpZ + 0.02)
  };

  return { group, ports, odpCenterY: odpY, size: new THREE.Vector3(0.48, poleH, 0.45) };
}

// Swift K33 Arc Fusion Splicer (black rubber bumpers, bright orange body, live dual-axis fiber screen + fusion arc)
// accompanied by a stripped 12-core colorful FO cable, black dropcore coil, yellow FTTH pigtail, and a technician figure.
export function buildSplicerWorkbench(ledList) {
  const group = new THREE.Group();
  group.name = 'device_splicer';

  const darkMat = new THREE.MeshStandardMaterial({ color: 0x1e232a, roughness: 0.52, metalness: 0.25 });
  const rubberMat = new THREE.MeshStandardMaterial({ color: 0x14171c, roughness: 0.85, metalness: 0.05 });
  const orangeMat = new THREE.MeshStandardMaterial({ color: 0xea580c, roughness: 0.36, metalness: 0.12 });
  const steelMat = new THREE.MeshStandardMaterial({ color: 0x94a3b8, roughness: 0.32, metalness: 0.78 });

  // Swift K33 Splicer centered on the desk (y = 0 sits flush on tabletop).
  const splicer = new THREE.Group();
  splicer.position.set(0, 0, 0.02);

  // Orange rugged core housing.
  const coreBody = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.115, 0.155), orangeMat);
  coreBody.position.set(0, 0.062, 0);
  coreBody.castShadow = true;
  coreBody.receiveShadow = true;
  splicer.add(coreBody);

  // Black rubber shock-absorbing corner bumpers matching Swift K33 photo.
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      const bumper = new THREE.Mesh(new THREE.BoxGeometry(0.032, 0.125, 0.032), rubberMat);
      bumper.position.set(sx * 0.072, 0.064, sz * 0.068);
      bumper.castShadow = true;
      splicer.add(bumper);
    }
  }

  // Top dark control deck + wind protector hood with SWIFT K33 label.
  const { tex: hoodTex } = makeCanvasTex(256, 160, (ctx, w, h) => {
    ctx.fillStyle = '#252b34';
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = '#e2e8f0';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.ellipse(w * 0.5, 48, 52, 22, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = '#f8fafc';
    ctx.font = 'italic 800 24px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('SWIFT', w * 0.5, 56);
    ctx.fillStyle = '#cbd5e1';
    ctx.font = '600 14px sans-serif';
    ctx.fillText('ARC FUSION SPLICER', w * 0.5, 102);
    ctx.fillStyle = '#ffffff';
    ctx.font = '800 28px sans-serif';
    ctx.fillText('K33', w * 0.5, 136);
  });

  const topDeck = new THREE.Mesh(new THREE.BoxGeometry(0.17, 0.022, 0.16), darkMat);
  topDeck.position.set(0, 0.126, 0);
  splicer.add(topDeck);

  const hood = new THREE.Mesh(
    new THREE.BoxGeometry(0.095, 0.036, 0.088),
    [darkMat, darkMat, new THREE.MeshStandardMaterial({ map: hoodTex, roughness: 0.42 }), darkMat, darkMat, darkMat]
  );
  hood.position.set(0, 0.15, -0.008);
  hood.castShadow = true;
  splicer.add(hood);

  // Rear heat-shrink oven cover with silver sleeve slot.
  const oven = new THREE.Mesh(new THREE.BoxGeometry(0.135, 0.024, 0.044), darkMat);
  oven.position.set(0, 0.145, -0.068);
  splicer.add(oven);

  // Tilted front LCD screen showing live X/Y fiber core alignment & periodic electric fusion arc.
  const lcdCanvas = document.createElement('canvas');
  lcdCanvas.width = 160;
  lcdCanvas.height = 110;
  const lcdCtx = lcdCanvas.getContext('2d');
  lcdCtx.scale(160 / 256, 110 / 176);
  const lcdTex = new THREE.CanvasTexture(lcdCanvas);
  lcdTex.colorSpace = THREE.SRGBColorSpace;
  lcdTex.generateMipmaps = false;
  lcdTex.minFilter = THREE.LinearFilter;

  function drawSplicerLcd(arcPhase) {
    lcdCtx.fillStyle = '#121820';
    lcdCtx.fillRect(0, 0, 256, 176);
    lcdCtx.fillStyle = '#1e293b';
    lcdCtx.fillRect(0, 0, 256, 26);
    lcdCtx.fillStyle = '#f8fafc';
    lcdCtx.font = '700 14px monospace';
    lcdCtx.fillText('SWIFT K33  SM-AUTO', 10, 18);

    // X and Y microscope windows.
    for (const [label, cy] of [['X', 66], ['Y', 124]]) {
      lcdCtx.fillStyle = '#334155';
      lcdCtx.fillRect(10, cy - 22, 236, 44);
      // Left 12-core strand and right yellow FTTH strand meeting at center.
      lcdCtx.fillStyle = '#cbd5e1';
      lcdCtx.fillRect(12, cy - 8, 114, 16);
      lcdCtx.fillRect(130, cy - 8, 114, 16);
      lcdCtx.fillStyle = '#f8fafc';
      lcdCtx.fillRect(12, cy - 2, 114, 4);
      lcdCtx.fillRect(130, cy - 2, 114, 4);

      if (arcPhase > 0.72) {
        const glow = (arcPhase - 0.72) / 0.28;
        lcdCtx.fillStyle = `rgba(125, 211, 252, ${0.4 + 0.6 * Math.sin(glow * Math.PI)})`;
        lcdCtx.beginPath();
        lcdCtx.arc(128, cy, 18, 0, Math.PI * 2);
        lcdCtx.fill();
      }

      lcdCtx.fillStyle = '#86efac';
      lcdCtx.font = '700 13px monospace';
      lcdCtx.fillText(label, 16, cy - 8);
    }

    lcdCtx.fillStyle = '#86efac';
    lcdCtx.font = '600 13px monospace';
    lcdCtx.fillText('LOSS: 0.02 dB  OK', 12, 168);
    lcdTex.needsUpdate = true;
  }
  drawSplicerLcd(0);

  const lcdScreen = new THREE.Mesh(
    new THREE.PlaneGeometry(0.118, 0.082),
    new THREE.MeshStandardMaterial({
      map: lcdTex,
      emissive: new THREE.Color(0xffffff),
      emissiveMap: lcdTex,
      emissiveIntensity: 0.85,
      roughness: 0.2
    })
  );
  lcdScreen.position.set(0, 0.068, 0.083);
  lcdScreen.rotation.x = -0.18;
  splicer.add(lcdScreen);

  // Subtle fusion arc flash LED peeking under the wind hood.
  const arcLed = addLed(splicer, ledList, 'splicer', { x: 0, y: 0.136, z: 0.038, w: 0.008, h: 0.005, color: 0x38bdf8 });
  addLed(splicer, ledList, 'splicer', { x: -0.058, y: 0.138, z: 0.056, w: 0.005, h: 0.004, color: 0x22c55e, steady: true });
  group.add(splicer);

  // Stripped 12-Core FO trunk cable on left side of workbench showing outer jacket, buffer, and 12 colorful fibers.
  const trunkGroup = new THREE.Group();
  trunkGroup.position.set(-0.34, 0.024, 0.02);

  const jacket = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.22, 16), rubberMat);
  jacket.rotation.z = Math.PI * 0.5;
  jacket.position.set(-0.08, 0, 0);
  trunkGroup.add(jacket);

  const armor = new THREE.Mesh(
    new THREE.CylinderGeometry(0.014, 0.014, 0.045, 16),
    new THREE.MeshStandardMaterial({ color: 0xc2b280, roughness: 0.45, metalness: 0.4 })
  );
  armor.rotation.z = Math.PI * 0.5;
  armor.position.set(0.045, 0, 0);
  trunkGroup.add(armor);

  // Fan out all 12 color-coded optical cores with one core feeding directly into the Swift K33 left clamp.
  CORE_12_COLORS.forEach((col, idx) => {
    const angle = (idx / 12) * Math.PI * 2;
    const isActiveCore = idx === 0;
    const endX = isActiveCore ? 0.26 : 0.145 + (idx % 3) * 0.014;
    const endY = isActiveCore ? 0.11 : Math.sin(angle) * 0.022 + 0.008;
    const endZ = isActiveCore ? 0.0 : Math.cos(angle) * 0.028;
    const coreCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0.06, Math.sin(angle) * 0.009, Math.cos(angle) * 0.009),
      new THREE.Vector3(0.11, endY * 0.5, endZ * 0.7),
      new THREE.Vector3(endX, endY, endZ)
    ]);
    const coreTube = new THREE.Mesh(
      new THREE.TubeGeometry(coreCurve, 14, 0.0022, 6, false),
      new THREE.MeshStandardMaterial({ color: col, roughness: 0.35 })
    );
    trunkGroup.add(coreTube);
  });
  group.add(trunkGroup);

  // Coiled yellow FTTH single-mode patchcord with blue SC connectors on right side of splicer.
  const yellowCoilGroup = new THREE.Group();
  yellowCoilGroup.position.set(0.28, 0.012, 0.12);
  const yellowMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.4 });
  const scBlueMat = new THREE.MeshStandardMaterial({ color: 0x2563eb, roughness: 0.36 });
  for (let i = 0; i < 3; i++) {
    const loop = new THREE.Mesh(new THREE.TorusGeometry(0.075 + i * 0.005, 0.0032, 8, 28), yellowMat);
    loop.rotation.x = Math.PI * 0.5;
    loop.position.y = i * 0.0035;
    yellowCoilGroup.add(loop);
  }
  const scYellowBoot = new THREE.Mesh(new THREE.BoxGeometry(0.024, 0.012, 0.012), scBlueMat);
  scYellowBoot.position.set(0.085, 0.008, 0.03);
  yellowCoilGroup.add(scYellowBoot);
  group.add(yellowCoilGroup);

  // Coiled black FTTH dropcore spool with blue SC connector on front-left of table (black -> yellow splice demo).
  const dropCoilGroup = new THREE.Group();
  dropCoilGroup.position.set(-0.28, 0.015, 0.18);
  for (let i = 0; i < 4; i++) {
    const loop = new THREE.Mesh(new THREE.TorusGeometry(0.07 + i * 0.005, 0.0036, 8, 28), rubberMat);
    loop.rotation.x = Math.PI * 0.5;
    loop.position.y = i * 0.004;
    dropCoilGroup.add(loop);
  }
  const scBlackBoot = new THREE.Mesh(new THREE.BoxGeometry(0.024, 0.012, 0.012), scBlueMat);
  scBlackBoot.position.set(0.075, 0.009, 0.02);
  dropCoilGroup.add(scBlackBoot);
  group.add(dropCoilGroup);

  // Precision fiber cleaver tool beside the Swift K33.
  const cleaver = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.038, 0.06), steelMat);
  cleaver.position.set(0.17, 0.019, -0.08);
  cleaver.castShadow = true;
  group.add(cleaver);

  // Anatomically proportioned SMK TKJ technician seated at the workbench operating the Swift K33.
  const { person: tech, tickPerson } = buildTechnicianFigure();
  tech.position.set(0.0, -0.74, 0.5);
  group.add(tech);

  let arcTimer = 0;
  let idleElapsed = 0;
  let lcdAccum = 0;
  let lastArcLit = false;
  function tickSplicer(dt) {
    arcTimer = (arcTimer + dt * 0.42) % 1;
    idleElapsed += dt;
    lcdAccum += dt;
    const isArcLit = arcTimer > 0.72;
    arcLed.material.emissiveIntensity = isArcLit ? 3.2 : 0.45;
    // Redraw splicer LCD only during active arc flash transitions (at most 4 Hz) to avoid 60 FPS GPU uploads.
    if (lcdAccum >= 0.25 && (isArcLit || lastArcLit)) {
      lcdAccum = 0;
      lastArcLit = isArcLit;
      drawSplicerLcd(arcTimer);
    }
    tickPerson(idleElapsed);
  }

  const ports = {
    trunkIn: new THREE.Vector3(-0.46, 0.024, 0.02),
    yellowOut: new THREE.Vector3(0.085, 0.135, 0.02),
    dropIn: new THREE.Vector3(-0.35, 0.02, 0.18)
  };

  return { group, ports, tickSplicer, size: new THREE.Vector3(0.95, 0.95, 0.95) };
}

function createFormalSuitTexture() {
  const { tex } = makeCanvasTex(512, 512, (ctx, w, h) => {
    // Deep midnight navy worsted suit fabric.
    ctx.fillStyle = '#141d2e';
    ctx.fillRect(0, 0, w, h);

    // Subtle fine woven suiting texture.
    ctx.strokeStyle = 'rgba(255,255,255,0.025)';
    ctx.lineWidth = 1.5;
    for (let i = -h; i < w + h; i += 8) {
      ctx.beginPath();
      ctx.moveTo(i, 0);
      ctx.lineTo(i - h, h);
      ctx.stroke();
    }

    // Center front white shirt V-opening at u = 0.5 (-Z chest) with tailored lapels.
    ctx.fillStyle = '#f4f6f9';
    ctx.beginPath();
    ctx.moveTo(w * 0.425, 0);
    ctx.lineTo(w * 0.575, 0);
    ctx.lineTo(w * 0.5, h * 0.46);
    ctx.closePath();
    ctx.fill();

    // Subtle shaded wide peak lapels flanking the white V-shirt.
    ctx.fillStyle = '#1b273d';
    ctx.beginPath();
    ctx.moveTo(w * 0.425, 0);
    ctx.lineTo(w * 0.355, h * 0.14);
    ctx.lineTo(w * 0.39, h * 0.22);
    ctx.lineTo(w * 0.365, h * 0.28);
    ctx.lineTo(w * 0.5, h * 0.47);
    ctx.closePath();
    ctx.fill();

    ctx.beginPath();
    ctx.moveTo(w * 0.575, 0);
    ctx.lineTo(w * 0.645, h * 0.14);
    ctx.lineTo(w * 0.61, h * 0.22);
    ctx.lineTo(w * 0.635, h * 0.28);
    ctx.lineTo(w * 0.5, h * 0.47);
    ctx.closePath();
    ctx.fill();

    // Crimson red silk tie centered smoothly on the white dress shirt.
    const tieGrad = ctx.createLinearGradient(w * 0.47, 0, w * 0.53, 0);
    tieGrad.addColorStop(0, '#991b1b');
    tieGrad.addColorStop(0.5, '#dc2626');
    tieGrad.addColorStop(1, '#991b1b');
    ctx.fillStyle = tieGrad;
    ctx.beginPath();
    ctx.moveTo(w * 0.482, h * 0.04);
    ctx.lineTo(w * 0.518, h * 0.04);
    ctx.lineTo(w * 0.528, h * 0.41);
    ctx.lineTo(w * 0.5, h * 0.465);
    ctx.lineTo(w * 0.472, h * 0.41);
    ctx.closePath();
    ctx.fill();

    // Crisp lapel seam lines & double-breasted suit buttons.
    ctx.strokeStyle = '#0a0f1a';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(w * 0.425, 0);
    ctx.lineTo(w * 0.5, h * 0.47);
    ctx.lineTo(w * 0.575, 0);
    ctx.stroke();

    ctx.fillStyle = '#090e18';
    for (const bx of [w * 0.455, w * 0.545]) {
      for (const by of [h * 0.58, h * 0.74]) {
        ctx.beginPath();
        ctx.arc(bx, by, 6, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // Tailored breast pocket welt on left chest.
    ctx.strokeStyle = '#2a3a57';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(w * 0.585, h * 0.34);
    ctx.lineTo(w * 0.67, h * 0.33);
    ctx.stroke();
  });
  return tex;
}

function loadPortraitFaceTexture() {
  const perf = getPerfProfile();
  const loader = new THREE.TextureLoader();
  const tex = loader.load('/textures/technician-face.jpg');
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = perf.anisotropy;
  return tex;
}

function buildTechnicianFigure() {
  const person = new THREE.Group();
  person.name = 'technician_splicer';

  const skinMat = new THREE.MeshStandardMaterial({ color: 0xd39777, roughness: 0.64, metalness: 0.02 });
  const faceMat = new THREE.MeshStandardMaterial({ map: loadPortraitFaceTexture(), roughness: 0.58, metalness: 0.02 });
  const hairMat = new THREE.MeshStandardMaterial({ color: 0x181514, roughness: 0.88, metalness: 0.03 });
  const peciMat = new THREE.MeshStandardMaterial({ color: 0x0b0c10, roughness: 0.92, metalness: 0.02 });
  const suitTexMat = new THREE.MeshStandardMaterial({ map: createFormalSuitTexture(), roughness: 0.68, metalness: 0.05 });
  const suitNavyMat = new THREE.MeshStandardMaterial({ color: 0x141d2e, roughness: 0.68, metalness: 0.05 });
  const lapelMat = new THREE.MeshStandardMaterial({ color: 0x182338, roughness: 0.64, metalness: 0.06 });
  const shirtWhiteMat = new THREE.MeshStandardMaterial({ color: 0xf4f6f9, roughness: 0.74 });
  const tieRedMat = new THREE.MeshStandardMaterial({ color: 0xb91c1c, roughness: 0.36, metalness: 0.14 });
  const pantsMat = new THREE.MeshStandardMaterial({ color: 0x121928, roughness: 0.76 });
  const shoeMat = new THREE.MeshStandardMaterial({ color: 0x111318, roughness: 0.38, metalness: 0.12 });
  const soleMat = new THREE.MeshStandardMaterial({ color: 0x262b33, roughness: 0.8 });

  // Upper body pivot allows gentle natural breathing motion.
  const upperBody = new THREE.Group();
  upperBody.position.set(0, 0.54, 0.04);
  upperBody.rotation.x = -0.14;
  person.add(upperBody);

  // Broad-shouldered tailored navy suit torso matching formal reference silhouette.
  const torsoProfile = [
    new THREE.Vector2(0.0, 0.0),
    new THREE.Vector2(0.148, 0.02),
    new THREE.Vector2(0.144, 0.14),
    new THREE.Vector2(0.162, 0.28),
    new THREE.Vector2(0.178, 0.38),
    new THREE.Vector2(0.132, 0.43),
    new THREE.Vector2(0.064, 0.44),
    new THREE.Vector2(0.0, 0.44)
  ];
  const torsoGeo = new THREE.LatheGeometry(torsoProfile, 24);
  torsoGeo.scale(1.08, 1.0, 0.7);
  const torso = new THREE.Mesh(torsoGeo, suitTexMat);
  torso.castShadow = true;
  torso.receiveShadow = true;
  upperBody.add(torso);

  // Crisp white collared dress shirt and 3D red tie knot cleanly seated at neckline without chest clipping.
  const shirtNeck = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.068, 0.048, 18), shirtWhiteMat);
  shirtNeck.position.set(0, 0.434, -0.004);
  upperBody.add(shirtNeck);

  const suitCollarBack = new THREE.Mesh(new THREE.TorusGeometry(0.069, 0.011, 8, 22, Math.PI * 1.35), lapelMat);
  suitCollarBack.rotation.set(Math.PI * 0.5, 0, -Math.PI * 0.175);
  suitCollarBack.position.set(0, 0.432, 0.002);
  upperBody.add(suitCollarBack);

  const tieKnot = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.012, 0.024, 10), tieRedMat);
  tieKnot.scale.set(1.15, 1.0, 0.7);
  tieKnot.position.set(0, 0.422, -0.068);
  upperBody.add(tieKnot);

  // Head group tilted gently toward the Swift K33 so face, forehead, smile, and peci remain clearly recognizable.
  const headGroup = new THREE.Group();
  headGroup.position.set(0, 0.455, -0.008);
  headGroup.rotation.x = -0.18;
  upperBody.add(headGroup);

  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.054, 0.085, 16), skinMat);
  neck.position.set(0, 0.032, 0);
  headGroup.add(neck);

  // Fuller oval sculpted head with equirectangular portrait projection facing -Z.
  const cranium = new THREE.Mesh(new THREE.SphereGeometry(0.102, 28, 22), faceMat);
  cranium.scale.set(0.98, 1.07, 0.96);
  cranium.rotation.y = Math.PI * 0.5;
  cranium.position.set(0, 0.136, -0.006);
  cranium.castShadow = true;
  headGroup.add(cranium);

  for (const sx of [-1, 1]) {
    const ear = new THREE.Mesh(new THREE.SphereGeometry(0.02, 10, 10), skinMat);
    ear.scale.set(0.5, 1.22, 0.85);
    ear.position.set(sx * 0.098, 0.134, 0.002);
    headGroup.add(ear);
  }

  // Neat short black hair visible below the rear and side rim of the peci.
  const hairBack = new THREE.Mesh(new THREE.SphereGeometry(0.103, 18, 14, 0, Math.PI * 2, 0, Math.PI * 0.56), hairMat);
  hairBack.scale.set(0.97, 0.98, 0.96);
  hairBack.position.set(0, 0.138, 0.012);
  hairBack.rotation.x = 1.28;
  headGroup.add(hairBack);

  // Iconic tapered matte-black velvet peci seated cleanly above the forehead so eyebrows and eyes stay fully exposed.
  const peciBody = new THREE.Mesh(new THREE.CylinderGeometry(0.082, 0.094, 0.088, 28), peciMat);
  peciBody.scale.set(0.96, 1.0, 1.06);
  peciBody.position.set(0, 0.25, 0.002);
  peciBody.rotation.x = 0.06;
  peciBody.castShadow = true;
  headGroup.add(peciBody);

  const peciRim = new THREE.Mesh(new THREE.TorusGeometry(0.081, 0.0075, 10, 26), peciMat);
  peciRim.scale.set(0.96, 1.06, 1.0);
  peciRim.rotation.x = Math.PI * 0.5 + 0.06;
  peciRim.position.set(0, 0.292, -0.001);
  headGroup.add(peciRim);

  // Tailored navy suit sleeves, white dress shirt cuffs, and hands operating the Swift K33 above the workbench.
  const handGroups = [];
  for (const sx of [-1, 1]) {
    const shoulder = new THREE.Mesh(new THREE.SphereGeometry(0.05, 14, 12), suitNavyMat);
    shoulder.position.set(sx * 0.178, 0.376, -0.008);
    shoulder.castShadow = true;
    upperBody.add(shoulder);

    const upperArm = new THREE.Mesh(new THREE.CapsuleGeometry(0.04, 0.13, 8, 12), suitNavyMat);
    upperArm.position.set(sx * 0.192, 0.338, -0.095);
    upperArm.rotation.set(1.12, 0, sx * 0.12);
    upperArm.castShadow = true;
    upperBody.add(upperArm);

    const elbow = new THREE.Mesh(new THREE.SphereGeometry(0.036, 12, 10), suitNavyMat);
    elbow.position.set(sx * 0.192, 0.298, -0.185);
    upperBody.add(elbow);

    const forearmSleeve = new THREE.Mesh(new THREE.CapsuleGeometry(0.032, 0.138, 8, 12), suitNavyMat);
    forearmSleeve.position.set(sx * 0.15, 0.332, -0.268);
    forearmSleeve.rotation.set(1.98, 0, -sx * 0.42);
    forearmSleeve.castShadow = true;
    upperBody.add(forearmSleeve);

    // Crisp white dress-shirt cuff peeking neatly out of each navy suit sleeve.
    const cuff = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.029, 0.02, 14), shirtWhiteMat);
    cuff.position.set(sx * 0.122, 0.354, -0.326);
    cuff.rotation.set(1.98, 0, -sx * 0.42);
    upperBody.add(cuff);

    if (sx === -1) {
      const watch = new THREE.Mesh(new THREE.CylinderGeometry(0.029, 0.029, 0.011, 14), shoeMat);
      watch.rotation.x = Math.PI * 0.5;
      watch.position.set(-0.114, 0.362, -0.34);
      upperBody.add(watch);
    }

    // Sculpted hand with palm, thumb, and curved fingers positioned cleanly beside the Swift K33 clamps.
    const handGroup = new THREE.Group();
    handGroup.position.set(sx * 0.098, 0.372, -0.372);
    handGroup.rotation.x = 0.22;
    const palm = new THREE.Mesh(new THREE.BoxGeometry(0.042, 0.018, 0.048), skinMat);
    handGroup.add(palm);
    const thumb = new THREE.Mesh(new THREE.CapsuleGeometry(0.0065, 0.022, 4, 8), skinMat);
    thumb.position.set(-sx * 0.021, -0.002, -0.015);
    thumb.rotation.set(1.25, 0, sx * 0.48);
    handGroup.add(thumb);
    for (let f = 0; f < 4; f++) {
      const finger = new THREE.Mesh(new THREE.CapsuleGeometry(0.0055, 0.024, 4, 8), skinMat);
      finger.position.set(-0.014 + f * 0.0095, -0.005, -0.032);
      finger.rotation.x = 1.15;
      handGroup.add(finger);
    }
    upperBody.add(handGroup);
    handGroups.push(handGroup);
  }

  // Seated hips, navy formal trousers, and polished black dress shoes resting flat on floor (y = 0).
  const pelvis = new THREE.Mesh(new THREE.CylinderGeometry(0.152, 0.16, 0.12, 18), pantsMat);
  pelvis.scale.set(1.06, 1.0, 0.72);
  pelvis.position.set(0, 0.51, 0.04);
  person.add(pelvis);

  for (const sx of [-1, 1]) {
    const thigh = new THREE.Mesh(new THREE.CapsuleGeometry(0.06, 0.29, 8, 12), pantsMat);
    thigh.position.set(sx * 0.098, 0.495, -0.11);
    thigh.rotation.x = Math.PI * 0.5;
    thigh.castShadow = true;
    person.add(thigh);

    const knee = new THREE.Mesh(new THREE.SphereGeometry(0.054, 12, 10), pantsMat);
    knee.position.set(sx * 0.098, 0.485, -0.265);
    person.add(knee);

    const shin = new THREE.Mesh(new THREE.CapsuleGeometry(0.046, 0.35, 8, 12), pantsMat);
    shin.position.set(sx * 0.098, 0.265, -0.275);
    shin.castShadow = true;
    person.add(shin);

    const shoeUpper = new THREE.Mesh(new THREE.BoxGeometry(0.082, 0.055, 0.175), shoeMat);
    shoeUpper.position.set(sx * 0.098, 0.042, -0.32);
    shoeUpper.castShadow = true;
    person.add(shoeUpper);
    const shoeToe = new THREE.Mesh(new THREE.SphereGeometry(0.041, 12, 10), shoeMat);
    shoeToe.scale.set(1.0, 0.68, 1.15);
    shoeToe.position.set(sx * 0.098, 0.038, -0.405);
    person.add(shoeToe);
    const shoeSole = new THREE.Mesh(new THREE.BoxGeometry(0.088, 0.016, 0.21), soleMat);
    shoeSole.position.set(sx * 0.098, 0.008, -0.33);
    person.add(shoeSole);
  }

  function tickPerson(elapsed) {
    upperBody.rotation.x = -0.14 + Math.sin(elapsed * 1.4) * 0.01;
    headGroup.rotation.y = Math.sin(elapsed * 0.7) * 0.035;
    handGroups[0].position.y = 0.372 + Math.sin(elapsed * 2.2) * 0.003;
    handGroups[1].position.y = 0.372 + Math.cos(elapsed * 2.2) * 0.003;
  }

  return { person, tickPerson };
}
