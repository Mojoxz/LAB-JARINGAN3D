export function createConfigPanel({ panelEl, onClose }) {
  let deviceData = null;
  let loadError = null;
  let currentId = null;

  function renderEmpty() {
    panelEl.innerHTML = `
      <div class="panel-header">
        <div>
          <h2 class="panel-title">Konfigurasi Perangkat</h2>
          <p class="panel-meta">Belum ada perangkat yang dipilih</p>
        </div>
        <button type="button" class="btn-text" data-action="close" aria-label="Tutup panel konfigurasi">Tutup</button>
      </div>
      <div class="panel-section">
        <p class="panel-body">Klik salah satu perangkat di ruang 3D atau pilih dari daftar perangkat di bawah untuk melihat alamat IP, contoh konfigurasi CLI, penjelasan, dan perintah verifikasi.</p>
      </div>
    `;
    bindActions();
  }

  function renderLoading() {
    panelEl.innerHTML = `
      <div class="panel-header">
        <div>
          <h2 class="panel-title">Memuat Data Perangkat</h2>
          <p class="panel-meta">Mengambil daftar konfigurasi dari devices.json...</p>
        </div>
        <button type="button" class="btn-text" data-action="close" aria-label="Tutup panel konfigurasi">Tutup</button>
      </div>
    `;
    bindActions();
  }

  function renderError(message) {
    panelEl.innerHTML = `
      <div class="panel-header">
        <div>
          <h2 class="panel-title">Data Konfigurasi Gagal Dimuat</h2>
          <p class="panel-meta">Kesalahan pemuatan berkas devices.json</p>
        </div>
        <button type="button" class="btn-text" data-action="close" aria-label="Tutup panel konfigurasi">Tutup</button>
      </div>
      <div class="panel-section">
        <p class="panel-body">${escapeHtml(message)}</p>
        <p class="panel-body">Periksa kembali folder public/data/devices.json lalu muat ulang halaman.</p>
      </div>
    `;
    bindActions();
  }

  function renderDevice(dev) {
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

    const notesHtml =
      dev.unverifiedNotes && dev.unverifiedNotes.length > 0
        ? `
          <div class="panel-section">
            <h3 class="section-heading">Catatan Sintaks Belum Terverifikasi</h3>
            <div class="unverified-notice" role="note">
              ${dev.unverifiedNotes.map((n) => `<p>${escapeHtml(n)}</p>`).join('')}
            </div>
          </div>
        `
        : '';

    const explainHtml = dev.explanation.map((line) => `<li>${escapeHtml(line)}</li>`).join('');

    panelEl.innerHTML = `
      <div class="panel-header">
        <div class="panel-title-wrap">
          <div class="panel-kicker">
            <span class="cable-tick" style="background:${escapeHtml(dev.cableColor)}" aria-hidden="true"></span>
            <span>${escapeHtml(dev.category)} · ${escapeHtml(dev.location)}</span>
          </div>
          <h2 class="panel-title" id="config-panel-title">${escapeHtml(dev.name)}</h2>
        </div>
        <button type="button" class="btn-text" data-action="close" aria-label="Tutup panel konfigurasi">Tutup</button>
      </div>

      <div class="panel-section">
        <h3 class="section-heading">Fungsi Perangkat</h3>
        <p class="panel-body">${escapeHtml(dev.function)}</p>
      </div>

      <div class="panel-section">
        <h3 class="section-heading">Alamat IP &amp; Interface</h3>
        <dl class="iface-list">${interfacesHtml}</dl>
      </div>

      <div class="panel-section">
        <div class="section-row">
          <h3 class="section-heading">Contoh Konfigurasi (${escapeHtml(dev.platform)})</h3>
          <button type="button" class="btn-copy" data-copy="config">Salin</button>
        </div>
        <pre class="code-block"><code>${escapeHtml(dev.config)}</code></pre>
      </div>

      ${notesHtml}

      <div class="panel-section">
        <h3 class="section-heading">Penjelasan</h3>
        <ul class="explain-list">${explainHtml}</ul>
      </div>

      <div class="panel-section">
        <div class="section-row">
          <h3 class="section-heading">Perintah Verifikasi</h3>
          <button type="button" class="btn-copy" data-copy="verification">Salin</button>
        </div>
        <pre class="code-block"><code>${escapeHtml(dev.verification)}</code></pre>
      </div>

      <p class="sr-only" id="copy-live-status" aria-live="polite"></p>
    `;

    bindActions(dev);
  }

  function bindActions(dev = null) {
    const closeBtn = panelEl.querySelector('[data-action="close"]');
    if (closeBtn) {
      closeBtn.addEventListener('click', () => {
        if (onClose) onClose();
      });
    }

    const copyButtons = panelEl.querySelectorAll('[data-copy]');
    copyButtons.forEach((btn) => {
      btn.addEventListener('click', async () => {
        if (!dev) return;
        const field = btn.getAttribute('data-copy');
        const text = field === 'verification' ? dev.verification : dev.config;
        const ok = await copyText(text);
        const live = panelEl.querySelector('#copy-live-status');
        if (ok) {
          btn.textContent = 'Tersalin';
          btn.classList.add('is-copied');
          if (live) live.textContent = 'Konfigurasi berhasil disalin ke papan klip.';
          window.setTimeout(() => {
            btn.textContent = 'Salin';
            btn.classList.remove('is-copied');
          }, 1800);
        } else {
          btn.textContent = 'Gagal salin';
          if (live) live.textContent = 'Gagal menyalin otomatis. Blok teks untuk menyalin manual.';
        }
      });
    });
  }

  return {
    setData(data) {
      deviceData = data;
      loadError = null;
      if (currentId) this.show(currentId);
    },
    setError(message) {
      loadError = message;
      if (!panelEl.hidden) renderError(message);
    },
    show(deviceId) {
      currentId = deviceId;
      panelEl.hidden = false;
      panelEl.scrollTop = 0;

      if (loadError) {
        renderError(loadError);
        return;
      }
      if (!deviceData) {
        renderLoading();
        return;
      }
      const dev = deviceData.devices?.[deviceId];
      if (!dev) {
        renderEmpty();
        return;
      }
      renderDevice(dev);
    },
    hide() {
      currentId = null;
      panelEl.hidden = true;
    },
    isOpen() {
      return !panelEl.hidden;
    },
    getDeviceData() {
      return deviceData;
    }
  };
}

async function copyText(text) {
  try {
    if (navigator.clipboard && window.isSecureContext) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    // Fall back to textarea copy when clipboard API is blocked.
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

function escapeHtml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}
