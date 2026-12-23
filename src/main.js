import './style.css';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { createRendererBundle } from './scene/renderer.js';
import { getPerfProfile } from './scene/perfProfile.js';
import { buildLabRoom } from './scene/labRoom.js';
import { buildLabDevices } from './scene/assets.js';
import { buildCablesAndWireless } from './scene/cables.js';
import { createLabAnimations } from './scene/animations.js';
import { createScrollChoreography } from './scene/scrollTimeline.js';
import { createConfigPanel } from './ui/configPanel.js';
import { createLabInteraction } from './ui/interaction.js';
import { createPingControl } from './ui/pingControl.js';
import { hydrateStorySections } from './ui/storySections.js';

const INITIAL_CAMERA_POS = new THREE.Vector3(0.55, 2.05, 2.85);
const INITIAL_TARGET = new THREE.Vector3(0.4, 1.15, -2.1);

const canvasWrap = document.getElementById('canvas-wrap');
const storyContainer = document.getElementById('scroll-story');
const statusOverlay = document.getElementById('status-overlay');
const statusTitle = document.getElementById('status-title');
const statusDesc = document.getElementById('status-desc');
const btnRetry = document.getElementById('btn-retry');
const btnKembali = document.getElementById('btn-kembali');
const btnMode = document.getElementById('btn-mode');
const btnTheme = document.getElementById('btn-theme');
const btnPing = document.getElementById('btn-ping');
const btnAnimToggle = document.getElementById('btn-anim-toggle');
const pingPanelEl = document.getElementById('ping-panel');
const pingFromEl = document.getElementById('ping-from');
const pingToEl = document.getElementById('ping-to');
const btnPingRun = document.getElementById('btn-ping-run');
const btnPingStop = document.getElementById('btn-ping-stop');
const btnPingClose = document.getElementById('btn-ping-close');
const pingStatusEl = document.getElementById('ping-status');
const pingHopsEl = document.getElementById('ping-hops');
const configPanelEl = document.getElementById('config-panel');
const tooltipEl = document.getElementById('hover-tooltip');
const deviceNavEl = document.getElementById('daftar-perangkat');
const walkControlsEl = document.getElementById('free-walk-controls');
const webglFallback = document.getElementById('webgl-fallback');

function hasWebGL() {
  try {
    const test = document.createElement('canvas');
    return Boolean(test.getContext('webgl2') || test.getContext('webgl'));
  } catch {
    return false;
  }
}

btnRetry.addEventListener('click', () => window.location.reload());

async function fetchDeviceData() {
  const res = await fetch('/data/devices.json');
  if (!res.ok) throw new Error(`Gagal membaca devices.json (HTTP ${res.status})`);
  return res.json();
}

function clampToRoom(vec, bounds) {
  vec.x = THREE.MathUtils.clamp(vec.x, bounds.minX, bounds.maxX);
  vec.y = THREE.MathUtils.clamp(vec.y, bounds.minY, bounds.maxY);
  vec.z = THREE.MathUtils.clamp(vec.z, bounds.minZ, bounds.maxZ);
}

async function init() {
  if (!hasWebGL()) {
    statusOverlay.hidden = true;
    webglFallback.hidden = false;
    return;
  }

  let bundle;
  try {
    bundle = createRendererBundle(canvasWrap);
  } catch (err) {
    statusOverlay.hidden = true;
    webglFallback.hidden = false;
    console.error(err);
    return;
  }

  const { renderer, scene, camera, renderFrame, setTimeMode, refreshShadows, resize } = bundle;

  const controls = new OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true;
  controls.dampingFactor = 0.07;
  controls.enablePan = true;
  controls.screenSpacePanning = true;
  controls.panSpeed = 1.5;
  controls.target.copy(INITIAL_TARGET);
  controls.minDistance = 0.35;
  controls.maxDistance = 7.5;
  controls.minPolarAngle = 0.14;
  controls.maxPolarAngle = Math.PI * 0.85;
  controls.enabled = false;

  const { anchors, roomRefs, roomBounds } = buildLabRoom(scene);
  const assets = buildLabDevices(scene, anchors);
  const cableBundle = buildCablesAndWireless(scene, anchors, assets);
  refreshShadows();

  let freeMode = false;
  let currentTheme = 'day';
  let interaction = null;
  let pingControl = null;

  const configPanel = createConfigPanel({
    panelEl: configPanelEl,
    onClose: () => {
      if (interaction) interaction.resetToOverview();
    }
  });

  let deviceData = null;
  try {
    deviceData = await fetchDeviceData();
    configPanel.setData(deviceData);
  } catch (err) {
    console.error(err);
    configPanel.setError(err.message || 'Tidak dapat memuat devices.json');
  }

  const scrollChoreo = createScrollChoreography({
    camera,
    assets,
    storyContainer,
    onActiveSection: (stepId) => {
      if (interaction && !freeMode) {
        interaction.setActiveNavKey(stepId === 'ping' ? 'overview' : stepId);
      }
    }
  });

  interaction = createLabInteraction({
    renderer,
    camera,
    controls,
    devices: assets.devices,
    configPanel,
    tooltipEl,
    btnKembali,
    deviceNavEl,
    initialCameraPos: INITIAL_CAMERA_POS,
    initialTarget: INITIAL_TARGET,
    isFreeMode: () => freeMode,
    onScrollJump: (stepId) => {
      scrollChoreo.scrollToStep(stepId);
    },
    onSelectChange: (activeId) => {
      document.body.classList.toggle('panel-open', activeId !== null);
      if (activeId !== null && pingControl && pingControl.isOpen()) {
        pingControl.close();
      }
    }
  });

  function setMode(nextFree) {
    freeMode = Boolean(nextFree);
    document.body.classList.toggle('free-mode', freeMode);
    controls.enabled = freeMode;
    btnMode.textContent = freeMode ? 'Mode Scroll' : 'Mode Bebas 3D';
    btnMode.setAttribute('aria-pressed', freeMode ? 'true' : 'false');
    btnMode.classList.toggle('is-active', freeMode);

    if (freeMode) {
      scrollChoreo.setEnabled(false);
      controls.target.copy(scrollChoreo.getLookTarget());
      clampToRoom(camera.position, roomBounds);
      clampToRoom(controls.target, roomBounds);
      controls.update();
    } else {
      clearMoveState();
      interaction.clearHoverBox();
      interaction.hideTooltip();
      configPanel.hide();
      btnKembali.hidden = true;
      document.body.classList.remove('panel-open');
      // Rebuild scroll geometry after #scroll-story becomes visible again so breakpoints stay in sync.
      scrollChoreo.rebuild();
      scrollChoreo.setEnabled(true);
    }
  }

  function applyTheme(nextTheme) {
    currentTheme = nextTheme;
    document.documentElement.dataset.theme = currentTheme;
    setTimeMode(currentTheme, roomRefs);
    const isNight = currentTheme === 'night';
    btnTheme.textContent = isNight ? 'Lab Siang' : 'Lab Malam';
    btnTheme.setAttribute('aria-pressed', isNight ? 'true' : 'false');
    btnTheme.classList.toggle('is-active', isNight);
  }

  const animations = createLabAnimations({
    scene,
    leds: assets.leds,
    links: cableBundle.links,
    waveRings: cableBundle.waveRings,
    getSelectedId: () => (freeMode ? interaction.getSelectedId() : scrollChoreo.getActiveFocusId())
  });

  pingControl = createPingControl({
    toggleBtn: btnPing,
    drawerEl: pingPanelEl,
    fromSelect: pingFromEl,
    toSelect: pingToEl,
    runBtn: btnPingRun,
    stopBtn: btnPingStop,
    closeBtn: btnPingClose,
    statusEl: pingStatusEl,
    hopsEl: pingHopsEl,
    animations,
    onStartPing: () => {
      if (freeMode) {
        if (interaction.getSelectedId() !== null) interaction.resetToOverview();
      } else {
        setMode(true);
        interaction.resetToOverview();
      }
    }
  });

  if (deviceData) {
    hydrateStorySections({
      containerEl: storyContainer,
      deviceData,
      onOpenPing: () => pingControl.open(),
      onEnterFreeMode: () => {
        setMode(true);
        interaction.resetToOverview();
      }
    });
  }

  btnMode.addEventListener('click', () => setMode(!freeMode));
  btnTheme.addEventListener('click', () => applyTheme(currentTheme === 'day' ? 'night' : 'day'));

  // Free-mode horizontal camera glide via WASD, Arrow keys, or on-screen directional buttons.
  const moveState = { left: false, right: false, forward: false, back: false };
  const keyToMove = {
    KeyA: 'left',
    ArrowLeft: 'left',
    KeyD: 'right',
    ArrowRight: 'right',
    KeyW: 'forward',
    ArrowUp: 'forward',
    KeyS: 'back',
    ArrowDown: 'back'
  };
  const camForward = new THREE.Vector3();
  const camRight = new THREE.Vector3();
  const moveDelta = new THREE.Vector3();
  const nextCamPos = new THREE.Vector3();
  const appliedDelta = new THREE.Vector3();
  const targetBounds = {
    minX: roomBounds.minX - 0.3,
    maxX: roomBounds.maxX + 0.3,
    minY: 0.25,
    maxY: 2.85,
    minZ: roomBounds.minZ - 0.2,
    maxZ: roomBounds.maxZ + 0.2
  };

  function translateCameraHorizontal(rightAmt, forwardAmt) {
    if (!freeMode) return;
    interaction.killCameraTweens();
    camera.getWorldDirection(camForward);
    camForward.y = 0;
    if (camForward.lengthSq() < 1e-5) camForward.set(0, 0, -1);
    camForward.normalize();
    camRight.crossVectors(camForward, camera.up).normalize();

    moveDelta.set(0, 0, 0);
    moveDelta.addScaledVector(camRight, rightAmt);
    moveDelta.addScaledVector(camForward, forwardAmt);

    nextCamPos.copy(camera.position).add(moveDelta);
    clampToRoom(nextCamPos, roomBounds);
    appliedDelta.copy(nextCamPos).sub(camera.position);

    camera.position.copy(nextCamPos);
    controls.target.add(appliedDelta);
    clampToRoom(controls.target, targetBounds);
    controls.update();
  }

  function isTypingTarget(el) {
    if (!el) return false;
    const tag = el.tagName;
    return tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || el.isContentEditable;
  }

  function clearMoveState() {
    moveState.left = false;
    moveState.right = false;
    moveState.forward = false;
    moveState.back = false;
    if (walkControlsEl) {
      walkControlsEl.querySelectorAll('.walk-btn.is-pressed').forEach((b) => b.classList.remove('is-pressed'));
    }
  }

  window.addEventListener('keydown', (e) => {
    if (!freeMode || e.ctrlKey || e.metaKey || e.altKey || isTypingTarget(document.activeElement)) return;
    const dir = keyToMove[e.code];
    if (!dir) return;
    e.preventDefault();
    moveState[dir] = true;
  });

  window.addEventListener('keyup', (e) => {
    const dir = keyToMove[e.code];
    if (dir) moveState[dir] = false;
  });

  window.addEventListener('blur', clearMoveState);

  if (walkControlsEl) {
    let pointerHoldStart = 0;
    let activeHoldDir = null;
    let activeHoldBtn = null;

    const releaseHold = () => {
      if (!activeHoldDir) return;
      const elapsedMs = performance.now() - pointerHoldStart;
      const dir = activeHoldDir;
      moveState[dir] = false;
      if (activeHoldBtn) activeHoldBtn.classList.remove('is-pressed');
      activeHoldDir = null;
      activeHoldBtn = null;
      // Short click/tap nudges decisively so users do not need to hold the button down.
      if (elapsedMs < 180) {
        const step = 1.05;
        translateCameraHorizontal(
          dir === 'right' ? step : dir === 'left' ? -step : 0,
          dir === 'forward' ? step : dir === 'back' ? -step : 0
        );
      }
    };

    walkControlsEl.addEventListener('pointerdown', (e) => {
      const btn = e.target.closest('button[data-move]');
      if (!btn || !freeMode) return;
      const dir = btn.getAttribute('data-move');
      if (!dir) return;
      activeHoldDir = dir;
      activeHoldBtn = btn;
      pointerHoldStart = performance.now();
      moveState[dir] = true;
      btn.classList.add('is-pressed');
    });

    window.addEventListener('pointerup', releaseHold);
    window.addEventListener('pointercancel', releaseHold);

    walkControlsEl.addEventListener('click', (e) => {
      // Handle keyboard activation (Enter/Space where detail === 0).
      if (e.detail !== 0 || !freeMode) return;
      const btn = e.target.closest('button[data-move]');
      if (!btn) return;
      const dir = btn.getAttribute('data-move');
      const step = 1.05;
      translateCameraHorizontal(
        dir === 'right' ? step : dir === 'left' ? -step : 0,
        dir === 'forward' ? step : dir === 'back' ? -step : 0
      );
    });
  }

  function syncAnimButton() {
    const isPaused = animations.isPaused();
    btnAnimToggle.textContent = isPaused ? 'Lanjut Animasi' : 'Jeda Animasi';
    btnAnimToggle.setAttribute('aria-pressed', isPaused ? 'true' : 'false');
    btnAnimToggle.classList.toggle('is-active', isPaused);
  }
  syncAnimButton();

  btnAnimToggle.addEventListener('click', () => {
    animations.setPaused(!animations.isPaused());
    syncAnimButton();
  });

  scrollChoreo.rebuild();
  if (document.fonts && document.fonts.ready) {
    document.fonts.ready.then(() => {
      if (!freeMode) scrollChoreo.rebuild();
    });
  }
  applyTheme('day');
  statusOverlay.hidden = true;

  let resizeTimer = null;
  window.addEventListener('resize', () => {
    resize();
    window.clearTimeout(resizeTimer);
    resizeTimer = window.setTimeout(() => {
      if (!freeMode) scrollChoreo.rebuild();
    }, 160);
  });

  const perf = getPerfProfile();
  const clock = new THREE.Clock();
  let activeUntil = 0;
  let mobileIdleAccum = 0;
  const markUserActive = () => {
    activeUntil = performance.now() + 900;
  };
  window.addEventListener('scroll', markUserActive, { passive: true });
  window.addEventListener('pointerdown', markUserActive, { passive: true });
  window.addEventListener('pointermove', markUserActive, { passive: true });
  window.addEventListener('touchmove', markUserActive, { passive: true });
  window.addEventListener('wheel', markUserActive, { passive: true });
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden) clock.getDelta();
  });

  renderer.setAnimationLoop(() => {
    // Skip rendering while tab is hidden to save mobile GPU and battery.
    if (document.hidden) return;
    const rawDt = Math.min(clock.getDelta(), 0.05);
    const moveX = freeMode ? (moveState.right ? 1 : 0) - (moveState.left ? 1 : 0) : 0;
    const moveZ = freeMode ? (moveState.forward ? 1 : 0) - (moveState.back ? 1 : 0) : 0;

    // On mobile, hold 60 FPS during scroll/touch/ping/walking and pace to 30 FPS while reading statically.
    if (perf.isMobile) {
      const isInteracting = performance.now() < activeUntil || moveX !== 0 || moveZ !== 0 || animations.isPingActive();
      if (!isInteracting) {
        mobileIdleAccum += rawDt;
        if (mobileIdleAccum < 0.032) return;
      }
      const dt = Math.min(rawDt + mobileIdleAccum, 0.05);
      mobileIdleAccum = 0;
      const elapsed = clock.elapsedTime;
      animations.update(dt, elapsed);
      if (!animations.isPaused()) {
        if (assets.tickLcd) assets.tickLcd(dt);
        if (assets.tickSplicer) assets.tickSplicer(dt);
      }
      if (freeMode) {
        if (moveX !== 0 || moveZ !== 0) {
          translateCameraHorizontal(moveX * 2.8 * dt, moveZ * 2.8 * dt);
        }
        controls.update();
        clampToRoom(camera.position, roomBounds);
        clampToRoom(controls.target, targetBounds);
      }
      renderFrame();
      return;
    }

    const dt = rawDt;
    const elapsed = clock.elapsedTime;
    animations.update(dt, elapsed);
    if (!animations.isPaused()) {
      if (assets.tickLcd) assets.tickLcd(dt);
      if (assets.tickSplicer) assets.tickSplicer(dt);
    }
    if (freeMode) {
      if (moveX !== 0 || moveZ !== 0) {
        translateCameraHorizontal(moveX * 2.8 * dt, moveZ * 2.8 * dt);
      }
      controls.update();
      // Keep free-explore orbit strictly inside the 4 enclosed lab walls so no outside void appears.
      clampToRoom(camera.position, roomBounds);
      clampToRoom(controls.target, targetBounds);
    }
    renderFrame();
  });
}

init();
