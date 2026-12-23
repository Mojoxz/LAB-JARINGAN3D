import * as THREE from 'three';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { getPerfProfile } from './perfProfile.js';

gsap.registerPlugin(ScrollTrigger);

// Compute interior camera keyframes inside the 12.2m x 6.4m enclosed lab so the camera never exits into void.
function buildKeyframes(assets, isNarrow) {
  const overview = isNarrow
    ? { pos: [0.1, 2.05, 2.85], target: [0.0, 0.95, -2.1], focus: null }
    : { pos: [0.55, 2.05, 2.85], target: [0.4, 1.15, -2.1], focus: null };

  function frameDevice(id, { normal, distMult = 1.5, rightShift = 0.2, mobileDown = 0.16, yOffset = 0 }) {
    const dev = assets.devices.get(id);
    if (!dev) return overview;
    const box = new THREE.Box3().setFromObject(dev.object);
    const center = box.getCenter(new THREE.Vector3());
    center.y += yOffset;
    const size = box.getSize(new THREE.Vector3());
    const maxDim = Math.max(size.x, size.y, size.z, 0.2);

    const fovRad = THREE.MathUtils.degToRad(44);
    const baseDist = (maxDim * 0.5) / Math.tan(fovRad * 0.5);
    const dist = Math.max(baseDist * distMult * (isNarrow ? 1.72 : 1.0), 0.5);

    const n = new THREE.Vector3(...normal).normalize();
    const camPos = center.clone().addScaledVector(n, dist);
    const target = center.clone();

    if (!isNarrow) {
      const viewDir = target.clone().sub(camPos).normalize();
      const right = new THREE.Vector3().crossVectors(viewDir, new THREE.Vector3(0, 1, 0)).normalize();
      const shift = dist * rightShift;
      target.addScaledVector(right, shift);
      camPos.addScaledVector(right, shift);
    } else {
      const shiftY = dist * mobileDown;
      target.y -= shiftY;
      camPos.y -= shiftY;
    }

    // Keep every scroll camera stop strictly inside the 4 walls of the lab.
    camPos.x = THREE.MathUtils.clamp(camPos.x, -5.6, 5.6);
    camPos.y = THREE.MathUtils.clamp(camPos.y, 0.45, 2.75);
    camPos.z = THREE.MathUtils.clamp(camPos.z, -2.8, 2.85);

    return {
      pos: [camPos.x, camPos.y, camPos.z],
      target: [target.x, target.y, target.z],
      focus: id
    };
  }

  // Front-right 3/4 view clearly framing the seated figure's face, black peci, navy suit, red tie, hands, Swift K33, and 12-core fibers.
  const splicerFrame = isNarrow
    ? { pos: [-2.68, 1.38, -2.38], target: [-3.85, 0.88, -1.3], focus: 'splicer' }
    : { pos: [-2.82, 1.34, -2.24], target: [-3.96, 1.02, -1.46], focus: 'splicer' };

  // Unobstructed view framing both ODP-1 and ODP-2 mini poles plus the overhead black 12-core aerial trunk.
  const odpFrame = isNarrow
    ? { pos: [-2.05, 1.84, 2.42], target: [-5.45, 1.18, -1.35], focus: 'odp' }
    : { pos: [-3.1, 1.78, 1.55], target: [-4.95, 1.58, -2.08], focus: 'odp' };

  // Upward-angled close-up showing the ceiling UniFi AP white dome, U emblem, and glowing blue LED ring.
  const apDev = assets.devices.get('access-point');
  const apCenter = apDev ? new THREE.Box3().setFromObject(apDev.object).getCenter(new THREE.Vector3()) : new THREE.Vector3(0.25, 2.94, -0.15);
  const apFrame = isNarrow
    ? {
        pos: [apCenter.x, apCenter.y - 0.62, apCenter.z + 0.44],
        target: [apCenter.x, apCenter.y - 0.08, apCenter.z],
        focus: 'access-point'
      }
    : {
        pos: [apCenter.x + 0.14, apCenter.y - 0.48, apCenter.z + 0.36],
        target: [apCenter.x + 0.12, apCenter.y, apCenter.z],
        focus: 'access-point'
      };

  // Indoor right window-bay view framing both LHG-A and LHG-B dishes and glowing wireless rings.
  const wirelessFrame = isNarrow
    ? { pos: [3.1, 1.95, 0.15], target: [5.25, 1.52, -0.35], focus: 'lhg-pair' }
    : { pos: [3.35, 1.92, 0.52], target: [5.25, 1.78, -0.95], focus: 'lhg-pair' };

  return [
    { id: 'overview', ...overview },
    { id: 'splicer', ...splicerFrame },
    { id: 'odp', ...odpFrame },
    { id: 'ont', ...frameDevice('ont', { normal: [0.06, 0.04, 0.99], distMult: 1.65, rightShift: 0.22 }) },
    { id: 'olt', ...frameDevice('olt', { normal: [0.03, 0.14, 0.99], distMult: 1.38, rightShift: 0.2 }) },
    { id: 'firewall', ...frameDevice('firewall', { normal: [0.04, 0.14, 0.99], distMult: 1.48, rightShift: 0.22 }) },
    { id: 'core-router', ...frameDevice('core-router', { normal: [0.03, 0.12, 0.99], distMult: 1.38, rightShift: 0.2 }) },
    { id: 'switch', ...frameDevice('switch', { normal: [0.03, 0.14, 0.99], distMult: 1.38, rightShift: 0.2 }) },
    { id: 'access-point', ...apFrame },
    { id: 'wireless', ...wirelessFrame },
    { id: 'router-cabang', ...frameDevice('router-cabang', { normal: [0.02, 0.24, 0.97], distMult: 1.44, rightShift: 0.2 }) },
    { id: 'ping', ...overview }
  ];
}

export function createScrollChoreography({ camera, assets, storyContainer, onActiveSection }) {
  const camState = { px: 0.55, py: 2.05, pz: 2.85, tx: 0.4, ty: 1.15, tz: -2.1 };
  const lookTarget = new THREE.Vector3(camState.tx, camState.ty, camState.tz);
  let timeline = null;
  let sectionTriggers = [];
  let enabled = true;
  let activeId = 'overview';
  let keyframes = [];

  function applyCamState() {
    if (!enabled) return;
    camera.position.set(camState.px, camState.py, camState.pz);
    lookTarget.set(camState.tx, camState.ty, camState.tz);
    camera.lookAt(lookTarget);
  }

  const perf = getPerfProfile();

  function applyFocusDimming(focusId) {
    // Skip full-scene transparent dimming during mobile scroll to avoid heavy overdraw and shader hitches.
    if (perf.isMobile) return;
    for (const dev of assets.devices.values()) {
      const isFocused =
        focusId === null ||
        dev.id === focusId ||
        (focusId === 'lhg-pair' && (dev.id === 'lhg-a' || dev.id === 'lhg-b'));
      dev.object.traverse((obj) => {
        if (!obj.isMesh || !obj.material || Array.isArray(obj.material)) return;
        const mat = obj.material;
        if (mat.userData.isLed) {
          mat.emissiveIntensity = isFocused ? mat.userData.baseEmissiveIntensity ?? 2.4 : 0.45;
          return;
        }
        const nextTransparent = isFocused ? Boolean(mat.userData.origTransparent) : true;
        const nextOpacity = isFocused ? mat.userData.origOpacity ?? 1 : 0.34;
        const nextDepthWrite = isFocused;
        const transparencyChanged = mat.transparent !== nextTransparent;
        mat.transparent = nextTransparent;
        mat.opacity = nextOpacity;
        mat.depthWrite = nextDepthWrite;
        if (transparencyChanged) mat.needsUpdate = true;
      });
    }
  }

  function rebuild() {
    if (timeline) {
      if (timeline.scrollTrigger) timeline.scrollTrigger.kill();
      timeline.kill();
      timeline = null;
    }
    sectionTriggers.forEach((st) => st.kill());
    sectionTriggers = [];

    const isNarrow = window.innerWidth <= 900;
    keyframes = buildKeyframes(assets, isNarrow);

    const sections = [...storyContainer.querySelectorAll('.story-section[data-step]')];
    const maxScroll = Math.max(storyContainer.scrollHeight - window.innerHeight, 1);

    const stops = keyframes.map((kf, idx) => {
      const sec = sections.find((s) => s.getAttribute('data-step') === kf.id);
      const raw = sec ? sec.offsetTop / maxScroll : idx / Math.max(keyframes.length - 1, 1);
      return { kf, progress: Math.min(Math.max(raw, 0), 1) };
    });

    const first = stops[0].kf;
    camState.px = first.pos[0];
    camState.py = first.pos[1];
    camState.pz = first.pos[2];
    camState.tx = first.target[0];
    camState.ty = first.target[1];
    camState.tz = first.target[2];

    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    timeline = gsap.timeline({
      scrollTrigger: {
        trigger: storyContainer,
        start: 'top top',
        end: 'bottom bottom',
        scrub: reduced ? false : isNarrow ? 0.25 : 0.6,
        invalidateOnRefresh: true
      }
    });

    for (let i = 1; i < stops.length; i++) {
      const prev = stops[i - 1];
      const curr = stops[i];
      const span = Math.max(curr.progress - prev.progress, 0.008);
      const holdPortion = i === 1 ? 0.1 : 0.42;
      const moveStart = prev.progress + span * holdPortion;
      const moveDur = Math.max(curr.progress - moveStart, 0.008);

      timeline.to(
        camState,
        {
          px: curr.kf.pos[0],
          py: curr.kf.pos[1],
          pz: curr.kf.pos[2],
          tx: curr.kf.target[0],
          ty: curr.kf.target[1],
          tz: curr.kf.target[2],
          duration: moveDur,
          ease: 'power1.inOut',
          onUpdate: applyCamState
        },
        moveStart
      );
    }

    const lastProgress = stops[stops.length - 1].progress;
    if (lastProgress < 1) {
      timeline.to({}, { duration: 1 - lastProgress }, lastProgress);
    }

    sections.forEach((sec) => {
      const stepId = sec.getAttribute('data-step');
      const kf = keyframes.find((k) => k.id === stepId);
      const st = ScrollTrigger.create({
        trigger: sec,
        start: 'top 45%',
        end: 'bottom 45%',
        onEnter: () => activate(stepId, kf),
        onEnterBack: () => activate(stepId, kf)
      });
      sectionTriggers.push(st);
    });

    ScrollTrigger.refresh();
    applyCamState();
  }

  function activate(stepId, kf) {
    if (!enabled) return;
    activeId = stepId;
    applyFocusDimming(kf ? kf.focus : null);
    if (onActiveSection) onActiveSection(stepId);
  }

  function setEnabled(nextEnabled) {
    enabled = Boolean(nextEnabled);
    if (enabled) {
      ScrollTrigger.refresh();
      applyCamState();
      const kf = keyframes.find((k) => k.id === activeId);
      applyFocusDimming(kf ? kf.focus : null);
    } else {
      applyFocusDimming(null);
    }
  }

  function scrollToStep(stepId) {
    const targetSec = storyContainer.querySelector(`.story-section[data-step="${stepId}"]`);
    if (!targetSec) return;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    window.scrollTo({
      top: targetSec.offsetTop,
      behavior: reduced ? 'auto' : 'smooth'
    });
  }

  return {
    rebuild,
    applyCamState,
    setEnabled,
    scrollToStep,
    isEnabled: () => enabled,
    getActiveId: () => activeId,
    getActiveFocusId: () => {
      const kf = keyframes.find((k) => k.id === activeId);
      return kf ? kf.focus : null;
    },
    getLookTarget: () => lookTarget.clone(),
    getOverviewFrame: () => (keyframes[0] || { pos: [0.55, 2.05, 2.85], target: [0.4, 1.15, -2.1] })
  };
}
