import * as THREE from 'three';
import { gsap } from 'gsap';

export function createLabInteraction({
  renderer,
  camera,
  controls,
  devices,
  configPanel,
  tooltipEl,
  btnKembali,
  deviceNavEl,
  initialCameraPos,
  initialTarget,
  isFreeMode,
  onScrollJump,
  onSelectChange
}) {
  const raycaster = new THREE.Raycaster();
  const pointer = new THREE.Vector2();
  const deviceList = [...devices.values()];
  const pickableMeshes = [];

  for (const dev of deviceList) {
    dev.object.traverse((obj) => {
      if (obj.isMesh) {
        obj.userData.deviceId = dev.id;
        pickableMeshes.push(obj);
      }
    });
  }

  let hoveredId = null;
  let selectedId = null;
  let pointerDownPos = null;
  let activeTweenPos = null;
  let activeTweenTarget = null;
  let hoverBoxHelper = null;

  const reducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  function killCameraTweens() {
    if (activeTweenPos) activeTweenPos.kill();
    if (activeTweenTarget) activeTweenTarget.kill();
    activeTweenPos = null;
    activeTweenTarget = null;
  }

  function clearHoverBox() {
    if (hoverBoxHelper && hoverBoxHelper.parent) {
      hoverBoxHelper.parent.remove(hoverBoxHelper);
      hoverBoxHelper.dispose();
    }
    hoverBoxHelper = null;
  }

  function showHoverBox(device) {
    clearHoverBox();
    if (!device || !device.object.parent) return;
    // Lightweight single-draw-call BoxHelper replaces multi-pass OutlinePass for 60 FPS hover feedback.
    const rootScene = renderer.domElement ? findScene(device.object) : null;
    if (!rootScene) return;
    hoverBoxHelper = new THREE.BoxHelper(device.object, 0x0ea5e9);
    hoverBoxHelper.material.transparent = true;
    hoverBoxHelper.material.opacity = 0.75;
    rootScene.add(hoverBoxHelper);
  }

  function findScene(obj) {
    let curr = obj;
    while (curr.parent) curr = curr.parent;
    return curr;
  }

  function applyDimming(activeDeviceId) {
    for (const dev of deviceList) {
      const dimmed = activeDeviceId !== null && dev.id !== activeDeviceId;
      dev.object.traverse((obj) => {
        if (!obj.isMesh || !obj.material || Array.isArray(obj.material)) return;
        const mat = obj.material;
        if (mat.userData.isLed) {
          mat.emissiveIntensity = dimmed ? 0.35 : mat.userData.baseEmissiveIntensity ?? 2.4;
          return;
        }
        const nextTransparent = dimmed ? true : Boolean(mat.userData.origTransparent);
        const nextOpacity = dimmed ? 0.24 : mat.userData.origOpacity ?? 1;
        const transparencyChanged = mat.transparent !== nextTransparent;
        mat.transparent = nextTransparent;
        mat.opacity = nextOpacity;
        mat.depthWrite = !dimmed;
        if (transparencyChanged) mat.needsUpdate = true;
      });
    }
  }

  function updateNavButtons(activeKey = selectedId) {
    if (!deviceNavEl) return;
    const buttons = deviceNavEl.querySelectorAll('button[data-step-target]');
    buttons.forEach((btn) => {
      const target = btn.getAttribute('data-step-target');
      const isSelected = target === activeKey;
      btn.setAttribute('aria-pressed', isSelected ? 'true' : 'false');
      btn.classList.toggle('is-active', isSelected);
    });
  }

  function hideTooltip() {
    tooltipEl.hidden = true;
  }

  function showTooltip(label, clientX, clientY) {
    tooltipEl.textContent = label;
    tooltipEl.hidden = false;
    const pad = 14;
    const rect = tooltipEl.getBoundingClientRect();
    let x = clientX + pad;
    let y = clientY - rect.height - 10;
    if (x + rect.width > window.innerWidth - 12) x = clientX - rect.width - pad;
    if (y < 64) y = clientY + pad;
    tooltipEl.style.transform = `translate(${Math.round(x)}px, ${Math.round(y)}px)`;
  }

  function computeDeviceCameraGoal(device) {
    const box = new THREE.Box3().setFromObject(device.object);
    const center = box.getCenter(new THREE.Vector3());
    if (device.focusOffsetY) center.y += device.focusOffsetY;
    const size = box.getSize(new THREE.Vector3());
    const maxDim = Math.max(size.x, size.y, size.z, 0.2);

    const fovRad = THREE.MathUtils.degToRad(camera.fov);
    const baseDist = (maxDim * 0.5) / Math.tan(fovRad * 0.5);
    const isMobile = window.innerWidth <= 900;
    const distance = Math.max(baseDist * (device.zoomScale || 1.55) * (isMobile ? 1.55 : 1), 0.52);

    const normal = device.frontNormal.clone().normalize();
    const camPos = center.clone().addScaledVector(normal, distance);
    const target = center.clone();

    if (!isMobile) {
      const viewDir = target.clone().sub(camPos).normalize();
      const right = new THREE.Vector3().crossVectors(viewDir, new THREE.Vector3(0, 1, 0)).normalize();
      const shift = distance * 0.17;
      target.addScaledVector(right, shift);
      camPos.addScaledVector(right, shift);
    } else {
      const shiftY = distance * 0.14;
      target.y -= shiftY;
      camPos.y -= shiftY;
    }

    // Clamp inside the enclosed 4-wall lab room so zooming never clips through a wall.
    camPos.x = THREE.MathUtils.clamp(camPos.x, -5.6, 5.6);
    camPos.y = THREE.MathUtils.clamp(camPos.y, 0.4, 2.75);
    camPos.z = THREE.MathUtils.clamp(camPos.z, -2.8, 2.85);

    return { camPos, target };
  }

  function animateCamera(camPos, target, duration = 0.8) {
    killCameraTweens();
    if (reducedMotion()) {
      camera.position.copy(camPos);
      controls.target.copy(target);
      controls.update();
      return;
    }
    activeTweenPos = gsap.to(camera.position, {
      x: camPos.x,
      y: camPos.y,
      z: camPos.z,
      duration,
      ease: 'power2.inOut'
    });
    activeTweenTarget = gsap.to(controls.target, {
      x: target.x,
      y: target.y,
      z: target.z,
      duration,
      ease: 'power2.inOut',
      onUpdate: () => controls.update()
    });
  }

  function selectDevice(deviceId) {
    const device = devices.get(deviceId);
    if (!device) return;

    selectedId = deviceId;
    hoveredId = null;
    hideTooltip();
    clearHoverBox();

    applyDimming(deviceId);
    controls.maxPolarAngle = Math.PI * 0.85;

    const { camPos, target } = computeDeviceCameraGoal(device);
    animateCamera(camPos, target, 0.85);

    btnKembali.hidden = false;
    configPanel.show(deviceId);
    updateNavButtons(deviceId === 'lhg-a' || deviceId === 'lhg-b' ? 'wireless' : deviceId);
    if (onSelectChange) onSelectChange(deviceId);
  }

  function resetToOverview() {
    selectedId = null;
    hoveredId = null;
    hideTooltip();
    clearHoverBox();

    applyDimming(null);
    controls.maxPolarAngle = Math.PI * 0.85;
    animateCamera(initialCameraPos, initialTarget, 0.8);

    btnKembali.hidden = true;
    configPanel.hide();
    updateNavButtons('overview');
    if (onSelectChange) onSelectChange(null);
  }

  function raycastDevice(clientX, clientY) {
    const rect = renderer.domElement.getBoundingClientRect();
    pointer.x = ((clientX - rect.left) / rect.width) * 2 - 1;
    pointer.y = -((clientY - rect.top) / rect.height) * 2 + 1;
    raycaster.setFromCamera(pointer, camera);

    const hits = raycaster.intersectObjects(pickableMeshes, false);
    if (hits.length === 0) return null;
    const hitId = hits[0].object.userData.deviceId;
    return hitId ? devices.get(hitId) || null : null;
  }

  renderer.domElement.addEventListener('pointermove', (e) => {
    if (!isFreeMode()) return;
    const hit = raycastDevice(e.clientX, e.clientY);
    if (hit) {
      if (hoveredId !== hit.id) {
        hoveredId = hit.id;
        showHoverBox(hit);
      }
      renderer.domElement.style.cursor = 'pointer';
      showTooltip(hit.label, e.clientX, e.clientY);
    } else {
      if (hoveredId !== null) {
        hoveredId = null;
        clearHoverBox();
      }
      renderer.domElement.style.cursor = 'grab';
      hideTooltip();
    }
  });

  renderer.domElement.addEventListener('pointerleave', () => {
    hoveredId = null;
    clearHoverBox();
    hideTooltip();
  });

  renderer.domElement.addEventListener('pointerdown', (e) => {
    if (!isFreeMode() || e.button !== 0) return;
    pointerDownPos = { x: e.clientX, y: e.clientY };
  });

  renderer.domElement.addEventListener('pointerup', (e) => {
    if (!isFreeMode() || e.button !== 0 || !pointerDownPos) return;
    const dist = Math.hypot(e.clientX - pointerDownPos.x, e.clientY - pointerDownPos.y);
    pointerDownPos = null;
    if (dist > 6) return;

    const hit = raycastDevice(e.clientX, e.clientY);
    if (hit) selectDevice(hit.id);
  });

  controls.addEventListener('start', () => {
    killCameraTweens();
  });

  btnKembali.addEventListener('click', () => {
    resetToOverview();
  });

  window.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && isFreeMode() && selectedId !== null) {
      e.preventDefault();
      resetToOverview();
    }
  });

  if (deviceNavEl) {
    deviceNavEl.addEventListener('click', (e) => {
      const btn = e.target.closest('button[data-step-target]');
      if (!btn) return;
      const target = btn.getAttribute('data-step-target');
      if (!isFreeMode()) {
        if (onScrollJump) onScrollJump(target);
        return;
      }
      if (target === 'overview' || target === 'ping') {
        resetToOverview();
      } else if (target === 'wireless') {
        selectDevice(selectedId === 'lhg-a' ? 'lhg-b' : 'lhg-a');
      } else if (target === selectedId) {
        resetToOverview();
      } else {
        selectDevice(target);
      }
    });
  }

  return {
    selectDevice,
    resetToOverview,
    killCameraTweens,
    clearHoverBox,
    hideTooltip,
    setActiveNavKey: updateNavButtons,
    getSelectedId: () => selectedId
  };
}
