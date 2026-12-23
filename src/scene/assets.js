import * as THREE from 'three';
import {
  buildLabRack,
  buildUniFiAP,
  buildMikroTikLHG,
  buildCiscoRouter
} from './realisticDevices.js';
import {
  buildMiniPoleAndOdp,
  buildSplicerWorkbench,
  buildOntHuaweiUnit
} from './fiberDevices.js';

function tagDeviceMeshes(root, deviceId) {
  root.traverse((obj) => {
    if (!obj.isMesh) return;
    obj.userData.deviceId = deviceId;
    if (obj.material && !Array.isArray(obj.material)) {
      obj.material.userData.origOpacity = obj.material.opacity;
      obj.material.userData.origTransparent = obj.material.transparent;
      if (obj.material.emissiveIntensity >= 1.5 && obj.material.toneMapped === false) {
        obj.material.userData.isLed = true;
        obj.material.userData.baseEmissiveIntensity = obj.material.emissiveIntensity;
      }
    }
  });
}

function localToWorld(obj, localVec) {
  return localVec.clone().applyMatrix4(obj.matrixWorld);
}

export function buildLabDevices(scene, anchors) {
  const devices = new Map();
  const leds = [];

  // Two mini FTTH poles (ODP-1 North & ODP-2 South) linked overhead by a 12-core feeder trunk.
  const odpPairGroup = new THREE.Group();
  odpPairGroup.name = 'device_odp';
  scene.add(odpPairGroup);

  const odp1Unit = buildMiniPoleAndOdp(leds, { deviceId: 'odp', label: 'ODP-1 · DISTRIBUSI' });
  odp1Unit.group.position.copy(anchors.odp1PolePos);
  odp1Unit.group.rotation.y = 0.75;
  odpPairGroup.add(odp1Unit.group);

  const odp2Unit = buildMiniPoleAndOdp(leds, { deviceId: 'odp', label: 'ODP-2 · SPLITTER 1:8' });
  odp2Unit.group.position.copy(anchors.odp2PolePos);
  odp2Unit.group.rotation.y = 1.25;
  odpPairGroup.add(odp2Unit.group);

  tagDeviceMeshes(odpPairGroup, 'odp');

  devices.set('odp', {
    id: 'odp',
    label: '2 Mini Tiang ODP (12 Core)',
    object: odpPairGroup,
    frontNormal: new THREE.Vector3(0.65, 0.14, 0.75).normalize(),
    zoomScale: 1.05,
    focusOffsetY: 0.22
  });

  // Fusion Splicer Swift K33 workbench with 12-core FO cable, yellow/black FTTH coils, and technician.
  const splicerUnit = buildSplicerWorkbench(leds);
  splicerUnit.group.position.copy(anchors.splicerPos);
  scene.add(splicerUnit.group);
  tagDeviceMeshes(splicerUnit.group, 'splicer');

  devices.set('splicer', {
    id: 'splicer',
    label: 'Fusion Splicer Swift K33',
    object: splicerUnit.group,
    frontNormal: new THREE.Vector3(0.76, 0.34, -0.55).normalize(),
    zoomScale: 0.96,
    focusOffsetY: 0.14
  });

  // Wall-mounted Huawei ONT beside white optical rosette and power adapter.
  const ontUnit = buildOntHuaweiUnit(leds);
  ontUnit.group.position.copy(anchors.ontPos);
  scene.add(ontUnit.group);
  tagDeviceMeshes(ontUnit.group, 'ont');

  devices.set('ont', {
    id: 'ont',
    label: 'ONT Huawei & Roset FO',
    object: ontUnit.group,
    frontNormal: new THREE.Vector3(0, 0.05, 1).normalize(),
    zoomScale: 1.65
  });

  // 19-inch open rack holding OLT HSGQ-G08L, FortiGate 30G, MikroTik CCR1036, and TP-Link Omada 24P.
  const rack = buildLabRack(leds);
  rack.group.position.copy(anchors.rackPos);
  scene.add(rack.group);

  tagDeviceMeshes(rack.olt.group, 'olt');
  tagDeviceMeshes(rack.firewall.group, 'firewall');
  tagDeviceMeshes(rack.coreRouter.group, 'core-router');
  tagDeviceMeshes(rack.sw.group, 'switch');

  devices.set('olt', {
    id: 'olt',
    label: 'OLT HSGQ-G08L',
    object: rack.olt.group,
    frontNormal: new THREE.Vector3(0.03, 0.14, 0.99).normalize(),
    zoomScale: 1.42
  });

  devices.set('firewall', {
    id: 'firewall',
    label: 'FortiGate 30G',
    object: rack.firewall.group,
    frontNormal: new THREE.Vector3(0.04, 0.14, 0.99).normalize(),
    zoomScale: 1.52
  });

  devices.set('core-router', {
    id: 'core-router',
    label: 'MikroTik CCR1036',
    object: rack.coreRouter.group,
    frontNormal: new THREE.Vector3(0.03, 0.12, 0.99).normalize(),
    zoomScale: 1.42
  });

  devices.set('switch', {
    id: 'switch',
    label: 'TP-Link Omada 24 port',
    object: rack.sw.group,
    frontNormal: new THREE.Vector3(0.03, 0.14, 0.99).normalize(),
    zoomScale: 1.42
  });

  // Ceiling-mounted UniFi AP facing downward in the center of the hall.
  const ap = buildUniFiAP(leds);
  ap.group.position.copy(anchors.apPos);
  scene.add(ap.group);
  tagDeviceMeshes(ap.group, 'access-point');

  devices.set('access-point', {
    id: 'access-point',
    label: 'UniFi AP',
    object: ap.group,
    frontNormal: new THREE.Vector3(0.18, -0.78, 0.6).normalize(),
    zoomScale: 2.2
  });

  // Indoor window-bay MikroTik LHG pair mounted on black/blue mini poles facing each other along Z.
  const lhgA = buildMikroTikLHG(leds, 'lhg-a');
  lhgA.group.position.copy(anchors.lhgAPos);
  lhgA.group.rotation.y = 0;
  scene.add(lhgA.group);
  tagDeviceMeshes(lhgA.group, 'lhg-a');

  devices.set('lhg-a', {
    id: 'lhg-a',
    label: 'MikroTik LHG-A (AP Bridge)',
    object: lhgA.group,
    frontNormal: new THREE.Vector3(-0.74, 0.12, 0.66).normalize(),
    zoomScale: 1.65
  });

  const lhgB = buildMikroTikLHG(leds, 'lhg-b');
  lhgB.group.position.copy(anchors.lhgBPos);
  lhgB.group.rotation.y = Math.PI;
  scene.add(lhgB.group);
  tagDeviceMeshes(lhgB.group, 'lhg-b');

  devices.set('lhg-b', {
    id: 'lhg-b',
    label: 'MikroTik LHG-B (Station Bridge)',
    object: lhgB.group,
    frontNormal: new THREE.Vector3(-0.74, 0.12, -0.66).normalize(),
    zoomScale: 1.65
  });

  // Branch router Cisco 2811 on the right-side simulation desk inside the enclosed hall.
  const cisco = buildCiscoRouter(leds);
  cisco.group.position.copy(anchors.routerCabangPos);
  scene.add(cisco.group);
  tagDeviceMeshes(cisco.group, 'router-cabang');

  devices.set('router-cabang', {
    id: 'router-cabang',
    label: 'Cisco 2811',
    object: cisco.group,
    frontNormal: new THREE.Vector3(0, 0.24, 0.97).normalize(),
    zoomScale: 1.5
  });

  scene.updateMatrixWorld(true);

  const portAnchors = {
    odp1Aerial: localToWorld(odp1Unit.group, odp1Unit.ports.aerialTop),
    odp1FeederIn: localToWorld(odp1Unit.group, odp1Unit.ports.feederIn),
    odp1OltIn: localToWorld(odp1Unit.group, odp1Unit.ports.oltIn),
    odp1DropSplicer: localToWorld(odp1Unit.group, odp1Unit.ports.dropOutSplicer),
    odp2Aerial: localToWorld(odp2Unit.group, odp2Unit.ports.aerialTop),
    odp2FeederIn: localToWorld(odp2Unit.group, odp2Unit.ports.feederIn),
    odp2DropOnt: localToWorld(odp2Unit.group, odp2Unit.ports.dropOutOnt),
    odp2DropSplicer: localToWorld(odp2Unit.group, odp2Unit.ports.dropOutSplicer),
    splicerTrunkIn: localToWorld(splicerUnit.group, splicerUnit.ports.trunkIn),
    splicerYellowOut: localToWorld(splicerUnit.group, splicerUnit.ports.yellowOut),
    splicerDropIn: localToWorld(splicerUnit.group, splicerUnit.ports.dropIn),
    ontRosetteIn: localToWorld(ontUnit.group, ontUnit.ports.rosetteIn),
    ontLanOut: localToWorld(ontUnit.group, ontUnit.ports.lanOut),
    oltPon1: localToWorld(rack.olt.group, rack.olt.ports.pon1),
    oltPon2: localToWorld(rack.olt.group, rack.olt.ports.pon2),
    oltUplink1: localToWorld(rack.olt.group, rack.olt.ports.uplink1),
    fwWan: localToWorld(rack.firewall.group, rack.firewall.ports.wan),
    fwPort1: localToWorld(rack.firewall.group, rack.firewall.ports.port1),
    ccrEther1: localToWorld(rack.coreRouter.group, rack.coreRouter.ports.ether1),
    ccrEther2: localToWorld(rack.coreRouter.group, rack.coreRouter.ports.ether2),
    ccrEther3: localToWorld(rack.coreRouter.group, rack.coreRouter.ports.ether3),
    swPort1: localToWorld(rack.sw.group, rack.sw.ports.port1),
    swPort3: localToWorld(rack.sw.group, rack.sw.ports.port3),
    swPort5: localToWorld(rack.sw.group, rack.sw.ports.port5),
    swPort7: localToWorld(rack.sw.group, rack.sw.ports.port7),
    apEth: localToWorld(ap.group, ap.ports.eth),
    lhgARadio: localToWorld(lhgA.group, lhgA.ports.radio),
    lhgAEth: localToWorld(lhgA.group, lhgA.ports.ethMount),
    lhgBRadio: localToWorld(lhgB.group, lhgB.ports.radio),
    lhgBEth: localToWorld(lhgB.group, lhgB.ports.ethMount),
    ciscoFa00: localToWorld(cisco.group, cisco.ports.fa00),
    ciscoFa01: localToWorld(cisco.group, cisco.ports.fa01)
  };

  return {
    rackRoot: rack.group,
    devices,
    leds,
    portAnchors,
    tickLcd: rack.coreRouter.tickLcd,
    tickSplicer: splicerUnit.tickSplicer
  };
}
