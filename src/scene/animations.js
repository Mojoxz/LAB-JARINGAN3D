import * as THREE from 'three';
import { getPerfProfile } from './perfProfile.js';

const NETWORK_GRAPH = [
  { linkId: 'olt-odp', a: 'olt', b: 'odp' },
  { linkId: 'odp1-odp2-12core', a: 'odp', b: 'odp2' },
  { linkId: 'odp-ont', a: 'odp2', b: 'ont' },
  { linkId: 'ont-fw', a: 'ont', b: 'firewall' },
  { linkId: 'fw-core', a: 'firewall', b: 'core-router' },
  { linkId: 'core-switch', a: 'core-router', b: 'switch' },
  { linkId: 'switch-pc-guru', a: 'switch', b: 'pc-guru' },
  { linkId: 'switch-pc-siswa', a: 'switch', b: 'pc-siswa' },
  { linkId: 'switch-ap', a: 'switch', b: 'access-point' },
  { linkId: 'core-lhga', a: 'core-router', b: 'lhg-a' },
  { linkId: 'wireless-lhg', a: 'lhg-a', b: 'lhg-b' },
  { linkId: 'lhgb-cisco', a: 'lhg-b', b: 'router-cabang' },
  { linkId: 'cisco-pc-cabang', a: 'router-cabang', b: 'pc-cabang' }
];

export const PING_ENDPOINTS = [
  { id: 'pc-guru', label: 'PC Guru (VLAN 10 · 192.168.10.10)', canSource: true },
  { id: 'pc-siswa', label: 'PC Siswa (VLAN 20 · 192.168.20.10)', canSource: true },
  { id: 'access-point', label: 'UniFi AP / Wi-Fi (VLAN 30 · 192.168.30.10)', canSource: true },
  { id: 'pc-cabang', label: 'PC Cabang (LAN 40 · 192.168.40.10)', canSource: true },
  { id: 'switch', label: 'Switch Omada (192.168.99.2)', canSource: true },
  { id: 'core-router', label: 'MikroTik CCR1036 (10.0.0.2)', canSource: true },
  { id: 'firewall', label: 'FortiGate 30G (10.0.0.1)', canSource: true },
  { id: 'router-cabang', label: 'Cisco 2811 (10.0.1.4 / 192.168.40.1)', canSource: true },
  { id: 'olt', label: 'Internet / OLT HSGQ FTTH (8.8.8.8 via NAT)', canSource: false }
];

export const NODE_LABELS = {
  'pc-guru': 'PC Guru (192.168.10.10)',
  'pc-siswa': 'PC Siswa (192.168.20.10)',
  'access-point': 'UniFi AP (VLAN 30 / 99)',
  switch: 'Switch Omada 24P',
  'core-router': 'MikroTik CCR1036',
  firewall: 'FortiGate 30G',
  ont: 'ONT Huawei (Bridge FO)',
  odp: 'ODP-1 Mini Tiang (Distribusi)',
  odp2: 'ODP-2 Mini Tiang (12 Core · Splitter 1:8)',
  olt: 'OLT HSGQ / Internet (8.8.8.8)',
  'lhg-a': 'MikroTik LHG-A (10.0.1.2)',
  'lhg-b': 'MikroTik LHG-B (10.0.1.3)',
  'router-cabang': 'Cisco 2811 (10.0.1.4)',
  'pc-cabang': 'PC Cabang (192.168.40.10)'
};

export function findNetworkRoute(fromId, toId) {
  if (fromId === toId) return null;
  const adj = new Map();
  for (const edge of NETWORK_GRAPH) {
    if (!adj.has(edge.a)) adj.set(edge.a, []);
    if (!adj.has(edge.b)) adj.set(edge.b, []);
    adj.get(edge.a).push({ next: edge.b, linkId: edge.linkId });
    adj.get(edge.b).push({ next: edge.a, linkId: edge.linkId });
  }

  const queue = [[fromId, []]];
  const visited = new Set([fromId]);

  while (queue.length > 0) {
    const [curr, path] = queue.shift();
    if (curr === toId) return path;

    for (const step of adj.get(curr) || []) {
      if (visited.has(step.next)) continue;
      visited.add(step.next);
      queue.push([step.next, [...path, { from: curr, to: step.next, linkId: step.linkId }]]);
    }
  }
  return null;
}

export function createLabAnimations({ scene, leds, links, waveRings, getSelectedId }) {
  const perf = getPerfProfile();
  const reducedQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
  let paused = reducedQuery.matches;

  // Ambient data packets use unlit MeshBasicMaterial to avoid 28 redundant PBR shader evaluations per frame.
  const ambientGroup = new THREE.Group();
  ambientGroup.name = 'ambient_data_packets';
  scene.add(ambientGroup);

  const packetGeo = new THREE.SphereGeometry(0.011, 6, 6);
  const ambientPackets = [];

  for (const link of links.values()) {
    const count = link.isWireless ? (perf.isMobile ? 2 : 3) : perf.ambientPacketsPerLink;
    for (let i = 0; i < count; i++) {
      const col = link.color.clone().lerp(new THREE.Color(0xffffff), 0.32);
      const mat = new THREE.MeshBasicMaterial({
        color: col,
        toneMapped: false
      });
      const mesh = new THREE.Mesh(packetGeo, mat);
      ambientGroup.add(mesh);

      const length = Math.max(link.curve.getLength(), 0.25);
      ambientPackets.push({
        mesh,
        curve: link.curve,
        t: i / count,
        dir: i % 2 === 0 ? 1 : -1,
        speed: (link.isWireless ? 0.55 : 0.72) / length
      });
    }
  }

  // Ping simulation visuals: highlighted route tubes plus active ICMP request/reply pulse sphere.
  const pingGroup = new THREE.Group();
  pingGroup.name = 'ping_simulation_layer';
  scene.add(pingGroup);

  const pingPulseMat = new THREE.MeshBasicMaterial({
    color: 0x0ea5e9,
    toneMapped: false
  });
  const pingPulse = new THREE.Mesh(new THREE.SphereGeometry(0.024, 10, 10), pingPulseMat);
  pingPulse.visible = false;
  pingGroup.add(pingPulse);

  const pingHaloMat = new THREE.MeshBasicMaterial({
    color: 0x38bdf8,
    transparent: true,
    opacity: 0.35,
    toneMapped: false
  });
  const pingHalo = new THREE.Mesh(new THREE.SphereGeometry(0.044, 10, 10), pingHaloMat);
  pingHalo.visible = false;
  pingGroup.add(pingHalo);

  let pingTrailMeshes = [];
  let activePing = null;

  function clearPingTrail() {
    for (const m of pingTrailMeshes) {
      pingGroup.remove(m);
      m.geometry.dispose();
      m.material.dispose();
    }
    pingTrailMeshes = [];
    pingPulse.visible = false;
    pingHalo.visible = false;
  }

  function buildPingSegments(route) {
    const segments = [];
    for (const hop of route) {
      const link = links.get(hop.linkId);
      if (!link) continue;
      const forward = link.from === hop.from;
      segments.push({
        ...hop,
        curve: link.curve,
        forward,
        isWireless: link.isWireless,
        duration: Math.max(0.45, Math.min(1.15, link.curve.getLength() * 0.38))
      });
    }
    return segments;
  }

  function addTrailHighlight(segments) {
    clearPingTrail();
    const trailSegs = perf.isMobile ? 28 : 48;
    for (const seg of segments) {
      const tubeGeo = new THREE.TubeGeometry(seg.curve, trailSegs, seg.isWireless ? 0.008 : 0.0095, 6, false);
      const tubeMat = new THREE.MeshBasicMaterial({
        color: 0x0ea5e9,
        transparent: true,
        opacity: 0.78,
        toneMapped: false
      });
      const mesh = new THREE.Mesh(tubeGeo, tubeMat);
      pingGroup.add(mesh);
      pingTrailMeshes.push(mesh);
    }
  }

  function startPing(fromId, toId, callbacks = {}) {
    const route = findNetworkRoute(fromId, toId);
    if (!route || route.length === 0) return false;

    const forwardSegs = buildPingSegments(route);
    const replySegs = [...forwardSegs]
      .reverse()
      .map((s) => ({
        ...s,
        from: s.to,
        to: s.from,
        forward: !s.forward
      }));

    addTrailHighlight(forwardSegs);
    ambientGroup.visible = false;

    if (reducedQuery.matches) {
      // Honor reduced-motion by highlighting the route statically and completing immediately.
      if (callbacks.onComplete) {
        callbacks.onComplete({ route, usesNat: toId === 'olt' || fromId === 'olt' });
      }
      activePing = { staticOnly: true, route };
      return true;
    }

    activePing = {
      staticOnly: false,
      phase: 'request',
      segIndex: 0,
      segElapsed: 0,
      forwardSegs,
      replySegs,
      route,
      usesNat: toId === 'olt' || fromId === 'olt',
      callbacks
    };

    pingPulseMat.color.setHex(0x0ea5e9);
    pingHaloMat.color.setHex(0x38bdf8);
    pingPulse.visible = true;
    pingHalo.visible = true;

    if (callbacks.onHop) {
      callbacks.onHop({ phase: 'request', hopIndex: 0, hop: forwardSegs[0] });
    }
    return true;
  }

  function stopPing() {
    activePing = null;
    clearPingTrail();
    ambientGroup.visible = !paused;
  }

  function setPaused(nextPaused) {
    paused = Boolean(nextPaused);
    ambientGroup.visible = !paused && !activePing;
    if (paused) {
      for (const led of leds) {
        const selectedId = getSelectedId ? getSelectedId() : null;
        const dimmed =
          selectedId !== null &&
          led.deviceId !== selectedId &&
          !(selectedId === 'lhg-pair' && (led.deviceId === 'lhg-a' || led.deviceId === 'lhg-b'));
        led.material.emissiveIntensity = dimmed ? 0.35 : 2.1;
      }
    }
  }

  const tmpPos = new THREE.Vector3();
  let ledAccum = 0;

  function update(dt, elapsed) {
    const selectedId = getSelectedId ? getSelectedId() : null;

    if (!paused) {
      ledAccum += dt;
      // Throttle LED blink updates to ~16 Hz on mobile to keep main-thread work light.
      if (!perf.isMobile || ledAccum >= 0.06) {
        ledAccum = 0;
        for (const led of leds) {
          const dimmed =
            selectedId !== null &&
            led.deviceId !== selectedId &&
            !(selectedId === 'lhg-pair' && (led.deviceId === 'lhg-a' || led.deviceId === 'lhg-b'));
          if (dimmed) {
            led.material.emissiveIntensity = 0.35;
            continue;
          }
          if (led.steady) {
            led.material.emissiveIntensity = 2.35;
            continue;
          }
          const wave = Math.sin(elapsed * led.speed + led.phase) * Math.sin(elapsed * (led.speed * 0.43) + led.phase * 1.7);
          led.material.emissiveIntensity = wave > 0.08 ? 2.85 : 0.75;
        }
      }

      // Gentle breathing opacity along wireless Fresnel rings.
      for (const wr of waveRings) {
        wr.mesh.material.opacity = 0.25 + 0.35 * (0.5 + 0.5 * Math.sin(elapsed * 3.2 - wr.phase));
      }

      // Move ambient data packets continuously when no ping simulation is running.
      if (!activePing) {
        ambientGroup.visible = true;
        for (const p of ambientPackets) {
          p.t += dt * p.speed * p.dir;
          if (p.t > 1) p.t -= 1;
          if (p.t < 0) p.t += 1;
          p.curve.getPointAt(p.t, tmpPos);
          p.mesh.position.copy(tmpPos);
        }
      }
    }

    // Active ICMP Ping simulation runs even when ambient traffic is paused unless reduced-motion static mode is active.
    if (activePing && !activePing.staticOnly) {
      const segs = activePing.phase === 'request' ? activePing.forwardSegs : activePing.replySegs;
      const seg = segs[activePing.segIndex];
      if (!seg) return;

      activePing.segElapsed += dt;
      const u = Math.min(activePing.segElapsed / seg.duration, 1);
      const curveT = seg.forward ? u : 1 - u;
      seg.curve.getPointAt(curveT, tmpPos);
      pingPulse.position.copy(tmpPos);
      pingHalo.position.copy(tmpPos);
      const pulseScale = 1 + 0.22 * Math.sin(elapsed * 10);
      pingHalo.scale.setScalar(pulseScale);

      if (u >= 1) {
        activePing.segIndex += 1;
        activePing.segElapsed = 0;

        if (activePing.segIndex < segs.length) {
          if (activePing.callbacks.onHop) {
            activePing.callbacks.onHop({
              phase: activePing.phase,
              hopIndex: activePing.segIndex,
              hop: segs[activePing.segIndex]
            });
          }
        } else if (activePing.phase === 'request') {
          activePing.phase = 'reply';
          activePing.segIndex = 0;
          activePing.segElapsed = 0;
          pingPulseMat.color.setHex(0x22c55e);
          pingHaloMat.color.setHex(0x4ade80);
          for (const m of pingTrailMeshes) {
            m.material.color.setHex(0x22c55e);
          }
          if (activePing.callbacks.onHop) {
            activePing.callbacks.onHop({
              phase: 'reply',
              hopIndex: 0,
              hop: activePing.replySegs[0]
            });
          }
        } else {
          const donePing = activePing;
          activePing = { staticOnly: true, route: donePing.route };
          pingPulse.visible = false;
          pingHalo.visible = false;
          if (donePing.callbacks.onComplete) {
            donePing.callbacks.onComplete({
              route: donePing.route,
              usesNat: donePing.usesNat
            });
          }
        }
      }
    }
  }

  return {
    update,
    setPaused,
    isPaused: () => paused,
    startPing,
    stopPing,
    isPingActive: () => activePing !== null
  };
}
