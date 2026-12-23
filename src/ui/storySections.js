function escapeHtml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

async function copyText(text) {
  try {
    if (navigator.clipboard && window.isSecureContext) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    // Fall back to textarea selection when Clipboard API is unavailable.
  }

  try {
    const area = document.createElement('textarea');
    area.value = text;
    area.setAttribute('readonly', '');
    area.style.position = 'fixed';
    area.style.opacity = '0';
    document.body.appendChild(area);
    area.select();
    const ok = document.execCommand('copy');
    document.body.removeChild(area);
    return ok;
  } catch {
    return false;
  }
}

function renderDeviceBlock(dev) {
  const interfacesHtml = dev.interfaces
    .map(
      (item) => `
        <div class="iface-row">
          <dt class="mono">${escapeHtml(item.port)}</dt>
          <dd>
            <span class="mono iface-ip">${escapeHtml(item.ip)}</span>
            <span class="iface-note">${escapeHtml(item.note)}</span>
          </dd>
        </div>
      `
    )
    .join('');

  const unverifiedHtml =
    dev.unverifiedNotes && dev.unverifiedNotes.length > 0
      ? `
        <div class="unverified-notice" role="note">
          ${dev.unverifiedNotes.map((n) => `<p>${escapeHtml(n)}</p>`).join('')}
        </div>
      `
      : '';

  const explainHtml = dev.explanation.map((line) => `<li>${escapeHtml(line)}</li>`).join('');

  return `
    <div class="story-kicker">
      <span class="cable-tick" style="background:${escapeHtml(dev.cableColor)}" aria-hidden="true"></span>
      <span>${escapeHtml(dev.category)} · ${escapeHtml(dev.location)}</span>
    </div>
    <h2 class="story-title">${escapeHtml(dev.name)}</h2>
    <p class="story-lead">${escapeHtml(dev.function)}</p>

    <div class="story-block">
      <h3 class="section-heading">Alamat IP &amp; Interface</h3>
      <dl class="iface-list">${interfacesHtml}</dl>
    </div>

    <div class="story-block">
      <div class="section-row">
        <h3 class="section-heading">Contoh Konfigurasi (${escapeHtml(dev.platform)})</h3>
        <button type="button" class="btn-copy" data-copy-id="${escapeHtml(dev.id)}" data-copy-field="config">Salin</button>
      </div>
      <pre class="code-block"><code>${escapeHtml(dev.config)}</code></pre>
      ${unverifiedHtml}
    </div>

    <div class="story-block">
      <h3 class="section-heading">Penjelasan &amp; Verifikasi</h3>
      <ul class="explain-list">${explainHtml}</ul>
      <div class="section-row verify-row">
        <span class="verify-label">Perintah Verifikasi</span>
        <button type="button" class="btn-copy" data-copy-id="${escapeHtml(dev.id)}" data-copy-field="verification">Salin Verifikasi</button>
      </div>
      <pre class="code-block"><code>${escapeHtml(dev.verification)}</code></pre>
    </div>
  `;
}

export function hydrateStorySections({ containerEl, deviceData, onOpenPing, onEnterFreeMode }) {
  const devs = deviceData.devices;

  const singleSlots = [
    'splicer',
    'odp',
    'ont',
    'olt',
    'firewall',
    'core-router',
    'switch',
    'access-point',
    'router-cabang'
  ];
  for (const id of singleSlots) {
    const slot = containerEl.querySelector(`[data-device-slot="${id}"]`);
    if (slot && devs[id]) {
      slot.innerHTML = renderDeviceBlock(devs[id]);
    }
  }

  // Wireless section toggles cleanly between LHG-A (AP Bridge) and LHG-B (Station Bridge).
  const wirelessSlot = containerEl.querySelector('[data-device-slot="wireless"]');
  if (wirelessSlot && devs['lhg-a'] && devs['lhg-b']) {
    let activeLhg = 'lhg-a';
    const renderWireless = () => {
      const dev = devs[activeLhg];
      wirelessSlot.innerHTML = `
        <div class="tab-bar" role="tablist" aria-label="Pilih sisi antena LHG">
          <button type="button" role="tab" class="tab-btn ${activeLhg === 'lhg-a' ? 'is-active' : ''}" aria-selected="${activeLhg === 'lhg-a'}" data-lhg-tab="lhg-a">
            MikroTik LHG-A (AP Bridge · .2)
          </button>
          <button type="button" role="tab" class="tab-btn ${activeLhg === 'lhg-b' ? 'is-active' : ''}" aria-selected="${activeLhg === 'lhg-b'}" data-lhg-tab="lhg-b">
            MikroTik LHG-B (Station · .3)
          </button>
        </div>
        ${renderDeviceBlock(dev)}
      `;
    };
    renderWireless();

    wirelessSlot.addEventListener('click', (e) => {
      const tab = e.target.closest('button[data-lhg-tab]');
      if (!tab) return;
      const next = tab.getAttribute('data-lhg-tab');
      if (next && next !== activeLhg) {
        activeLhg = next;
        renderWireless();
      }
    });
  }

  // Delegate copy actions across all rendered sections.
  containerEl.addEventListener('click', async (e) => {
    const copyBtn = e.target.closest('button[data-copy-id]');
    if (copyBtn) {
      const id = copyBtn.getAttribute('data-copy-id');
      const field = copyBtn.getAttribute('data-copy-field');
      const dev = devs[id];
      if (!dev) return;
      const text = field === 'verification' ? dev.verification : dev.config;
      const origLabel = copyBtn.textContent;
      const ok = await copyText(text);
      const live = document.getElementById('global-live-status');
      if (ok) {
        copyBtn.textContent = 'Tersalin';
        copyBtn.classList.add('is-copied');
        if (live) live.textContent = `Konfigurasi ${dev.name} berhasil disalin.`;
        window.setTimeout(() => {
          copyBtn.textContent = origLabel;
          copyBtn.classList.remove('is-copied');
        }, 1800);
      }
      return;
    }

    if (e.target.closest('[data-action="open-ping"]')) {
      if (onOpenPing) onOpenPing();
      return;
    }

    if (e.target.closest('[data-action="enter-free"]')) {
      if (onEnterFreeMode) onEnterFreeMode();
    }
  });
}
