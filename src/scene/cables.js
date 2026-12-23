import * as THREE from 'three';
import { getPerfProfile } from './perfProfile.js';

const CABLE_RADIUS = 0.0044;

function createCableTube(points, colorHex, radius = CABLE_RADIUS, segments = 64) {
  const perf = getPerfProfile();
  const segCount = Math.max(16, Math.round(segments * perf.cableSegScale));
  const curve = new THREE.CatmullRomCurve3(points, false, 'catmullrom', 0.2);
  const geometry = new THREE.TubeGeometry(curve, segCount, radius, perf.cableRadial, false);
  const material = new THREE.MeshStandardMaterial({
    color: colorHex,
    roughness: 0.5,
    metalness: 0.08
  });
  const mesh = new THREE.Mesh(geometry, material);
  // Only thick aerial feeder cables cast shadows on desktop; thin cables skip shadow-map passes.
  mesh.castShadow = !perf.isMobile && radius >= 0.006;
  mesh.receiveShadow = !perf.isMobile;
  return { mesh, curve, color: new THREE.Color(colorHex) };
}

function buildWirelessVisual(parent, start, end) {
  const group = new THREE.Group();
  group.name = 'wireless_link_lhg';

  const mid = start.clone().lerp(end, 0.5);
  const curve = new THREE.CatmullRomCurve3([start.clone(), mid, end.clone()]);

  const lineGeo = new THREE.BufferGeometry().setFromPoints(curve.getPoints(36));
  const lineMat = new THREE.LineDashedMaterial({
    color: 0xea580c,
    dashSize: 0.08,
    gapSize: 0.06,
    transparent: true,
    opacity: 0.82
  });
  const line = new THREE.Line(lineGeo, lineMat);
  line.computeLineDistances();
  group.add(line);

  const waveRings = [];
  const fractions = [0.2, 0.38, 0.62, 0.8];
  const radii = [0.065, 0.1, 0.1, 0.065];
  const perf = getPerfProfile();
  const ringSegs = perf.isMobile ? 18 : 24;
  fractions.forEach((f, idx) => {
    const ringGeo = new THREE.TorusGeometry(radii[idx], 0.0036, 6, ringSegs);
    const ringMat = new THREE.MeshBasicMaterial({
      color: 0xf97316,
      transparent: true,
      opacity: 0.58,
      toneMapped: false
    });
    const ring = new THREE.Mesh(ringGeo, ringMat);
    ring.position.lerpVectors(start, end, f);
    group.add(ring);
    waveRings.push({ mesh: ring, phase: idx * 0.85 });
  });

  parent.add(group);
  return { group, curve, waveRings };
}

export function buildCablesAndWireless(scene, anchors, assets) {
  const cableGroup = new THREE.Group();
  cableGroup.name = 'lab_cables';
  scene.add(cableGroup);

  const p = assets.portAnchors;
  const links = new Map();

  function addLink(id, from, to, colorHex, points, { radius = CABLE_RADIUS, segments = 64 } = {}) {
    const tube = createCableTube(points, colorHex, radius, segments);
    tube.mesh.name = `cable_${id}`;
    cableGroup.add(tube.mesh);
    links.set(id, { id, from, to, color: tube.color, curve: tube.curve, isWireless: false });
  }

  // Thick black 12-core aerial feeder connecting Mini Pole ODP-1 and Mini Pole ODP-2 with realistic catenary sag.
  const midSpan = p.odp1Aerial.clone().lerp(p.odp2Aerial, 0.5);
  midSpan.y -= 0.14;
  addLink('odp1-odp2-12core', 'odp', 'odp2', 0x14181e, [
    p.odp1FeederIn.clone(),
    new THREE.Vector3(-5.42, 1.72, -2.42),
    p.odp1Aerial.clone(),
    midSpan,
    p.odp2Aerial.clone(),
    new THREE.Vector3(-5.42, 1.72, -0.28),
    p.odp2FeederIn.clone()
  ], { radius: 0.0085, segments: 64 });

  // Branch of the black 12-core feeder descending from ODP-2 pole onto the Swift K33 splicing workbench.
  const feederToBench = createCableTube([
    p.odp2FeederIn.clone(),
    new THREE.Vector3(-5.25, 0.65, -0.45),
    new THREE.Vector3(-4.65, 0.72, -1.15),
    new THREE.Vector3(-4.52, 0.765, -1.55),
    p.splicerTrunkIn.clone()
  ], 0x16191f, 0.0075, 48);
  cableGroup.add(feederToBench.mesh);

  // Splicer Swift K33 output: yellow single-mode FTTH pigtail spliced from 12-core routed up to ODP-1.
  addLink('splicer-odp', 'splicer', 'odp', 0xfacc15, [
    p.splicerYellowOut.clone(),
    new THREE.Vector3(-3.55, 0.82, -1.62),
    new THREE.Vector3(-3.55, 0.78, -1.96),
    new THREE.Vector3(-4.72, 0.92, -2.28),
    new THREE.Vector3(-5.25, 1.1, -2.35),
    p.odp1DropSplicer.clone()
  ], { radius: 0.0038, segments: 56 });

  // OLT HSGQ PON 1 -> ODP-1 Mini Tiang (yellow single-mode FTTH trunk running along upper back wall fiber tray).
  addLink('olt-odp', 'olt', 'odp', 0xfacc15, [
    p.oltPon1.clone(),
    p.oltPon1.clone().add(new THREE.Vector3(-0.02, 0, 0.06)),
    new THREE.Vector3(-0.54, 1.2, -2.66),
    new THREE.Vector3(-0.54, 1.54, -2.96),
    new THREE.Vector3(-0.54, 2.18, -3.14),
    new THREE.Vector3(-5.32, 2.18, -3.14),
    new THREE.Vector3(-5.35, 1.72, -2.75),
    new THREE.Vector3(-5.32, 1.15, -2.38),
    p.odp1OltIn.clone()
  ], { radius: 0.004, segments: 96 });

  // ODP-2 -> Huawei ONT Rosette: black FTTH dropcore transitioning via blue coupler to yellow FTTH into wall rosette.
  const spliceTransitionPt = new THREE.Vector3(-3.08, 1.12, -3.14);
  const blackDropPts = [
    p.odp2DropOnt.clone(),
    new THREE.Vector3(-5.42, 1.06, -0.34),
    new THREE.Vector3(-5.88, 1.06, -0.58),
    new THREE.Vector3(-5.94, 1.08, -1.75),
    new THREE.Vector3(-5.92, 1.1, -2.98),
    new THREE.Vector3(-5.55, 1.11, -3.14),
    new THREE.Vector3(-3.65, 1.12, -3.14),
    spliceTransitionPt.clone()
  ];
  const yellowDropPts = [
    spliceTransitionPt.clone(),
    new THREE.Vector3(-2.55, 1.18, -3.16),
    new THREE.Vector3(-2.45, 1.68, -3.16),
    new THREE.Vector3(-2.04, 1.68, -3.16),
    p.ontRosetteIn.clone()
  ];
  const dropBlackMesh = createCableTube(blackDropPts, 0x14171c, 0.0044, 68).mesh;
  const dropYellowMesh = createCableTube(yellowDropPts, 0xfacc15, 0.004, 44).mesh;
  cableGroup.add(dropBlackMesh, dropYellowMesh);

  const coupler = new THREE.Mesh(
    new THREE.BoxGeometry(0.036, 0.018, 0.018),
    new THREE.MeshStandardMaterial({ color: 0x2563eb, roughness: 0.35 })
  );
  coupler.position.copy(spliceTransitionPt);
  cableGroup.add(coupler);

  links.set('odp-ont', {
    id: 'odp-ont',
    from: 'odp2',
    to: 'ont',
    color: new THREE.Color(0xfacc15),
    curve: new THREE.CatmullRomCurve3([...blackDropPts, ...yellowDropPts.slice(1)], false, 'catmullrom', 0.2),
    isWireless: false
  });

  // Huawei ONT LAN -> FortiGate 30G WAN (red Ethernet uplink replacing the old generic ISP box).
  addLink('ont-fw', 'ont', 'firewall', 0xd2322d, [
    p.ontLanOut.clone(),
    new THREE.Vector3(-2.28, 1.18, -3.14),
    new THREE.Vector3(-0.62, 1.18, -3.14),
    new THREE.Vector3(-0.56, 0.98, -2.84),
    new THREE.Vector3(-0.46, 0.96, -2.54),
    p.fwWan.clone().add(new THREE.Vector3(0, 0, 0.055)),
    p.fwWan.clone()
  ], { segments: 76 });

  // OLT HSGQ Uplink GE1 -> FortiGate / ISP optical uplink indicator (cyan patch cable inside top rack).
  const oltUplinkMesh = createCableTube([
    p.oltUplink1.clone(),
    p.oltUplink1.clone().add(new THREE.Vector3(0, 0.01, 0.055)),
    new THREE.Vector3(0.05, 1.24, -2.68),
    new THREE.Vector3(0.05, 2.18, -3.14)
  ], 0x06b6d4, 0.0042, 44).mesh;
  cableGroup.add(oltUplinkMesh);

  // FortiGate port 1 -> MikroTik CCR ether1 (blue patch cable inside rack).
  addLink('fw-core', 'firewall', 'core-router', 0x2563eb, [
    p.fwPort1.clone(),
    p.fwPort1.clone().add(new THREE.Vector3(0.01, -0.01, 0.065)),
    new THREE.Vector3(-0.28, 0.83, -2.56),
    p.ccrEther1.clone().add(new THREE.Vector3(0, 0.01, 0.065)),
    p.ccrEther1.clone()
  ], { segments: 44 });

  // MikroTik CCR ether2 -> Switch Omada port 1 (purple VLAN 10/20/30/99 trunk).
  addLink('core-switch', 'core-router', 'switch', 0x8b5cf6, [
    p.ccrEther2.clone(),
    p.ccrEther2.clone().add(new THREE.Vector3(0, -0.01, 0.06)),
    new THREE.Vector3(-0.32, 0.6, -2.57),
    p.swPort1.clone().add(new THREE.Vector3(0, 0.01, 0.06)),
    p.swPort1.clone()
  ], { segments: 44 });

  // Switch Omada port 3 -> PC Guru (yellow VLAN 10 cable via floor channel behind central row).
  const guruNic = anchors.pcGuruNic.clone();
  addLink('switch-pc-guru', 'switch', 'pc-guru', 0xeab308, [
    p.swPort3.clone(),
    p.swPort3.clone().add(new THREE.Vector3(-0.02, -0.01, 0.055)),
    new THREE.Vector3(-0.54, 0.44, -2.64),
    new THREE.Vector3(-0.56, 0.026, -2.76),
    new THREE.Vector3(-0.62, 0.026, -1.85),
    new THREE.Vector3(-0.62, 0.026, 0.52),
    new THREE.Vector3(guruNic.x, 0.026, 0.54),
    new THREE.Vector3(guruNic.x, 0.45, 0.56),
    new THREE.Vector3(guruNic.x, guruNic.y, 0.58),
    guruNic
  ], { segments: 96 });

  // Switch Omada port 5 -> PC Siswa (green VLAN 20 cable parallel along floor channel).
  const siswaNic = anchors.pcSiswaNic.clone();
  addLink('switch-pc-siswa', 'switch', 'pc-siswa', 0x16a34a, [
    p.swPort5.clone(),
    p.swPort5.clone().add(new THREE.Vector3(-0.02, -0.015, 0.06)),
    new THREE.Vector3(-0.57, 0.41, -2.64),
    new THREE.Vector3(-0.58, 0.026, -2.72),
    new THREE.Vector3(-0.55, 0.026, 0.48),
    new THREE.Vector3(siswaNic.x, 0.026, 0.5),
    new THREE.Vector3(siswaNic.x, 0.45, 0.54),
    new THREE.Vector3(siswaNic.x, siswaNic.y, 0.58),
    siswaNic
  ], { segments: 96 });

  // Switch Omada port 7 -> UniFi AP (white PoE cable up rack duct and across ceiling to port_eth).
  const apPort = p.apEth.clone();
  addLink('switch-ap', 'switch', 'access-point', 0xe6e9ef, [
    p.swPort7.clone(),
    p.swPort7.clone().add(new THREE.Vector3(-0.02, -0.015, 0.065)),
    new THREE.Vector3(-0.54, 0.48, -2.66),
    new THREE.Vector3(-0.54, 1.48, -3.14),
    new THREE.Vector3(-0.54, 2.94, -3.14),
    new THREE.Vector3(0.25, 2.96, -2.8),
    new THREE.Vector3(0.25, 2.96, -0.6),
    new THREE.Vector3(apPort.x, 2.96, apPort.z - 0.14),
    apPort
  ], { segments: 88 });

  // MikroTik CCR ether3 -> LHG-A (orange cable along upper back wall tray to right-side mini pole LHG-A).
  addLink('core-lhga', 'core-router', 'lhg-a', 0xea7817, [
    p.ccrEther3.clone(),
    p.ccrEther3.clone().add(new THREE.Vector3(0.02, -0.01, 0.06)),
    new THREE.Vector3(0.06, 0.72, -2.66),
    new THREE.Vector3(0.06, 1.54, -3.14),
    new THREE.Vector3(0.06, 2.18, -3.14),
    new THREE.Vector3(5.25, 2.18, -3.14),
    new THREE.Vector3(5.25, 2.15, -2.1),
    new THREE.Vector3(5.25, 1.98, -1.86),
    p.lhgAEth.clone()
  ], { segments: 100 });

  // Wireless PtP link: LHG-A radio ))) ((( LHG-B radio inside the right panoramic window bay.
  const wireless = buildWirelessVisual(cableGroup, p.lhgARadio, p.lhgBRadio);
  links.set('wireless-lhg', {
    id: 'wireless-lhg',
    from: 'lhg-a',
    to: 'lhg-b',
    color: new THREE.Color(0xf97316),
    curve: wireless.curve,
    isWireless: true
  });

  // LHG-B -> Cisco 2811 Fa0/0 (orange cable down LHG-B mini pole, floor duct, and up Cisco desk left edge).
  const fa00 = p.ciscoFa00.clone();
  addLink('lhgb-cisco', 'lhg-b', 'router-cabang', 0xea7817, [
    p.lhgBEth.clone(),
    new THREE.Vector3(5.25, 1.55, 1.24),
    new THREE.Vector3(5.25, 0.08, 1.24),
    new THREE.Vector3(5.15, 0.026, 1.12),
    new THREE.Vector3(4.55, 0.026, -1.78),
    new THREE.Vector3(2.44, 0.026, -1.78),
    new THREE.Vector3(2.44, 0.72, -1.72),
    new THREE.Vector3(2.45, 0.752, -1.35),
    new THREE.Vector3(2.48, 0.756, -1.16),
    new THREE.Vector3(fa00.x, 0.764, -1.16),
    fa00
  ], { segments: 104 });

  // Cisco 2811 Fa0/1 -> PC Cabang (teal-blue patch cable looping neatly across desk to PC Cabang rear NIC).
  const fa01 = p.ciscoFa01.clone();
  const cabangNic = anchors.pcCabangNic.clone();
  addLink('cisco-pc-cabang', 'router-cabang', 'pc-cabang', 0x0f7690, [
    fa01,
    new THREE.Vector3(fa01.x + 0.01, 0.764, -1.15),
    new THREE.Vector3(3.01, 0.752, -1.16),
    new THREE.Vector3(3.07, 0.752, -1.35),
    new THREE.Vector3(3.08, 0.752, -1.68),
    new THREE.Vector3(cabangNic.x, 0.756, -1.72),
    new THREE.Vector3(cabangNic.x, cabangNic.y, -1.7),
    cabangNic
  ], { segments: 72 });

  return {
    cableGroup,
    links,
    waveRings: wireless.waveRings
  };
}
