import { PING_ENDPOINTS, NODE_LABELS, findNetworkRoute } from '../scene/animations.js';

export function createPingControl({
  toggleBtn,
  drawerEl,
  fromSelect,
  toSelect,
  runBtn,
  stopBtn,
  closeBtn,
  statusEl,
  hopsEl,
  animations,
  onStartPing
}) {
  function populateSelects() {
    fromSelect.innerHTML = '';
    toSelect.innerHTML = '';

    for (const ep of PING_ENDPOINTS) {
      if (ep.canSource) {
        const opt = document.createElement('option');
        opt.value = ep.id;
        opt.textContent = ep.label;
        fromSelect.appendChild(opt);
      }
      const optTo = document.createElement('option');
      optTo.value = ep.id;
      optTo.textContent = ep.label;
      toSelect.appendChild(optTo);
    }

    fromSelect.value = 'pc-guru';
    toSelect.value = 'pc-cabang';
  }

  function setStatus(text, tone = 'neutral') {
    statusEl.textContent = text;
    statusEl.className = `ping-status ping-status-${tone}`;
  }

  function renderRouteList(route, activeStepIndex = -1, phase = 'idle') {
    hopsEl.innerHTML = '';
    if (!route || route.length === 0) return;

    const nodes = [route[0].from, ...route.map((h) => h.to)];
    nodes.forEach((nodeId, idx) => {
      const li = document.createElement('li');
      li.textContent = NODE_LABELS[nodeId] || nodeId;
      if (phase === 'request' && idx === activeStepIndex) li.classList.add('hop-request');
      if (phase === 'reply' && idx === nodes.length - 1 - activeStepIndex) li.classList.add('hop-reply');
      if (phase === 'done') li.classList.add('hop-done');
      hopsEl.appendChild(li);
    });
  }

  function openDrawer() {
    drawerEl.hidden = false;
    toggleBtn.setAttribute('aria-expanded', 'true');
    toggleBtn.classList.add('is-active');
    fromSelect.focus();
  }

  function closeDrawer() {
    drawerEl.hidden = true;
    toggleBtn.setAttribute('aria-expanded', 'false');
    toggleBtn.classList.remove('is-active');
    animations.stopPing();
    stopBtn.disabled = true;
  }

  function handleRun() {
    const fromId = fromSelect.value;
    const toId = toSelect.value;

    if (fromId === toId) {
      setStatus('Pilih perangkat asal dan tujuan yang berbeda.', 'warn');
      hopsEl.innerHTML = '';
      return;
    }

    const previewRoute = findNetworkRoute(fromId, toId);
    if (!previewRoute) {
      setStatus('Jalur antar perangkat tidak ditemukan.', 'warn');
      hopsEl.innerHTML = '';
      return;
    }

    if (onStartPing) onStartPing();

    stopBtn.disabled = false;
    setStatus(`Mengirim ICMP Echo Request (${previewRoute.length} hop)...`, 'active');
    renderRouteList(previewRoute, 0, 'request');

    animations.startPing(fromId, toId, {
      onHop({ phase, hopIndex, hop }) {
        const label = phase === 'request' ? 'ICMP Request' : 'ICMP Reply';
        const fromName = NODE_LABELS[hop.from] || hop.from;
        const toName = NODE_LABELS[hop.to] || hop.to;
        setStatus(`${label}: ${fromName} -> ${toName}`, 'active');
        renderRouteList(previewRoute, hopIndex + 1, phase);
      },
      onComplete({ route, usesNat }) {
        const natNote = usesNat ? ' (translasi NAT di FortiGate 30G)' : ' (routing dua arah tanpa NAT)';
        setStatus(`Ping berhasil melewati ${route.length} hop${natNote}.`, 'ok');
        renderRouteList(route, -1, 'done');
      }
    });
  }

  function handleStop() {
    animations.stopPing();
    stopBtn.disabled = true;
    setStatus('Simulasi ping dihentikan. Pilih asal dan tujuan untuk menguji lagi.', 'neutral');
    hopsEl.innerHTML = '';
  }

  populateSelects();
  stopBtn.disabled = true;

  toggleBtn.addEventListener('click', () => {
    if (drawerEl.hidden) openDrawer();
    else closeDrawer();
  });

  closeBtn.addEventListener('click', () => {
    closeDrawer();
    toggleBtn.focus();
  });

  runBtn.addEventListener('click', handleRun);
  stopBtn.addEventListener('click', handleStop);

  window.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && !drawerEl.hidden) {
      e.preventDefault();
      closeDrawer();
      toggleBtn.focus();
    }
  });

  return {
    open: openDrawer,
    close: closeDrawer,
    isOpen: () => !drawerEl.hidden
  };
}
