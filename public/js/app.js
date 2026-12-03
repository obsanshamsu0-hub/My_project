/* RoadMind Ethiopia — Application Controller */

(() => {
  const V = window.RoadMindViews;
  const I18n = window.RoadMindI18n;

  const state = {
    currentView: 'dashboard',
    dashboardData: null,
    reports: [],
    inspectors: [],
    workOrders: [],
    analytics: null,
    settings: null,
    reportFilters: { search: '', severity: 'All', status: 'All', neighborhood: 'All', sort: 'newest' },
    mapSeverity: 'All',
    aiScan: null,
    aiImageDataUrl: null,
    aiSelectedFile: null,
    aiPresetKey: '',
    lastCitizenResult: null,
    leafletMap: null,
  };

  const VALID_VIEWS = ['dashboard', 'ai-detection', 'reports', 'map', 'severity', 'priority', 'inspectors', 'analytics', 'citizen'];

  function applyShellTranslations() {
    document.querySelectorAll('[data-i18n]').forEach((el) => {
      el.textContent = I18n.t(el.getAttribute('data-i18n'));
    });
    document.querySelectorAll('[data-i18n-placeholder]').forEach((el) => {
      el.setAttribute('placeholder', I18n.t(el.getAttribute('data-i18n-placeholder')));
    });
    const activeLang = I18n.getLang();
    document.querySelectorAll('[data-lang-btn]').forEach((btn) => {
      const isAct = btn.getAttribute('data-lang-btn') === activeLang;
      btn.classList.toggle('bg-primary', isAct);
      btn.classList.toggle('text-on-primary', isAct);
      btn.classList.toggle('text-on-surface-variant', !isAct);
    });
  }

  async function switchLanguage(lang, persistToServer = true) {
    I18n.setLang(lang);
    applyShellTranslations();
    if (persistToServer) {
      api('/api/settings', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ language: lang }),
      }).catch(() => {});
    }
    await navigate(state.currentView);
  }

  async function api(url, options = {}) {
    const res = await fetch(url, options);
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      throw new Error(data.error || `Request failed (${res.status})`);
    }
    return data;
  }

  function showToast(msg) {
    const toast = document.getElementById('state-toast');
    const text = document.getElementById('state-toast-msg');
    if (toast && text) {
      text.textContent = msg;
      toast.classList.remove('hidden');
      lucide.createIcons();
    }
  }

  function setActiveNav(view) {
    document.querySelectorAll('.nav-link').forEach((el) => {
      const target = el.getAttribute('data-nav');
      if (target === view) {
        el.classList.add('bg-accent', 'text-on-accent');
        el.classList.remove('text-on-primary/80');
      } else {
        el.classList.remove('bg-accent', 'text-on-accent');
        if (!el.closest('.border-t')) {
          el.classList.add('text-on-primary/80');
        }
      }
    });

    const meta = I18n.t(`views.${view}`);
    if (Array.isArray(meta)) {
      document.getElementById('header-title').textContent = meta[0];
      document.getElementById('header-subtitle').textContent = meta[1];
    }
  }

  function updateSidebarAndSettingsUI(kpis, settings) {
    const badge = document.getElementById('sidebar-reports-badge');
    if (badge && kpis) {
      badge.textContent = kpis.pendingMaintenance;
    }
    if (settings) {
      state.settings = settings;
      const cityLabel = document.getElementById('header-city-label');
      const sideTag = document.getElementById('sidebar-city-tag');
      if (cityLabel) cityLabel.textContent = `${I18n.t('cityPilotPrefix')} ${settings.activeCity || 'Jimma (Pilot)'}`;
      if (sideTag) sideTag.textContent = I18n.t('cityTag');
    }
  }

  async function ensureCoreData() {
    const [dash, insp] = await Promise.all([
      api('/api/dashboard'),
      api('/api/inspectors'),
    ]);
    state.dashboardData = dash;
    state.inspectors = insp.inspectors;
    updateSidebarAndSettingsUI(dash.kpis, dash.settings);
  }

  async function navigate(view) {
    if (!VALID_VIEWS.includes(view)) view = 'dashboard';
    state.currentView = view;
    if (window.location.hash !== `#${view}`) {
      window.location.hash = `#${view}`;
    }
    setActiveNav(view);

    // Close mobile sidebar
    const sidebar = document.getElementById('sidebar');
    if (sidebar) sidebar.classList.add('-translate-x-full');

    const container = document.getElementById('app-view');
    try {
      await ensureCoreData();

      if (view === 'dashboard') {
        container.innerHTML = V.renderDashboard(state.dashboardData);
        bindDashboardEvents();
      } else if (view === 'ai-detection') {
        container.innerHTML = V.renderAIDetection(state.dashboardData.neighborhoods, state.aiScan);
        bindAIDetectionEvents();
      } else if (view === 'reports') {
        await loadAndRenderReports();
      } else if (view === 'map') {
        const res = await api('/api/reports');
        state.reports = res.reports;
        container.innerHTML = V.renderMapView(state.reports, state.dashboardData.neighborhoods, state.mapSeverity);
        bindMapEvents();
      } else if (view === 'severity') {
        container.innerHTML = V.renderSeverityView(state.dashboardData);
        bindSeverityEvents();
      } else if (view === 'priority') {
        const [repRes, woRes] = await Promise.all([
          api('/api/reports?sort=priority'),
          api('/api/work-orders'),
        ]);
        state.reports = repRes.reports;
        state.workOrders = woRes.workOrders;
        container.innerHTML = V.renderPriorityView(state.reports, state.workOrders);
        bindPriorityEvents();
      } else if (view === 'inspectors') {
        const [inspRes, pendRes] = await Promise.all([
          api('/api/inspectors'),
          api('/api/reports?status=Pending%20Verification'),
        ]);
        state.inspectors = inspRes.inspectors;
        container.innerHTML = V.renderInspectorsView(state.inspectors, pendRes.reports);
        bindInspectorEvents();
      } else if (view === 'analytics') {
        state.analytics = await api('/api/analytics');
        container.innerHTML = V.renderAnalyticsView(state.analytics);
      } else if (view === 'citizen') {
        container.innerHTML = V.renderCitizenMobileView(state.dashboardData.neighborhoods, state.lastCitizenResult);
        bindCitizenEvents();
      }

      lucide.createIcons();
    } catch (err) {
      container.innerHTML = `
        <div class="bg-high-container text-on-high-container rounded-md p-gutter-xl border border-high/20">
          <p class="font-title text-title-md">Unable to load view</p>
          <p class="font-body text-body-sm mt-1">${V.esc(err.message)}</p>
        </div>
      `;
    }
  }

  function bindCommonActionButtons(scope = document) {
    scope.querySelectorAll('[data-open-report]').forEach((btn) => {
      btn.addEventListener('click', () => openReportDrawer(btn.getAttribute('data-open-report')));
    });
    scope.querySelectorAll('[data-dispatch-id]').forEach((btn) => {
      btn.addEventListener('click', () => openDispatchModal(btn.getAttribute('data-dispatch-id')));
    });
  }

  function bindDashboardEvents() {
    bindCommonActionButtons();
    const search = document.getElementById('dashboard-report-search');
    const rows = document.querySelectorAll('#dashboard-reports-tbody tr');
    if (search) {
      search.addEventListener('input', (e) => {
        const q = e.target.value.toLowerCase();
        rows.forEach((row) => {
          row.style.display = row.textContent.toLowerCase().includes(q) ? '' : 'none';
        });
      });
    }
    document.querySelectorAll('[data-filter-kebele]').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.reportFilters.neighborhood = btn.getAttribute('data-filter-kebele');
        navigate('reports');
      });
    });
  }

  async function loadAndRenderReports() {
    const params = new URLSearchParams(state.reportFilters);
    const res = await api(`/api/reports?${params.toString()}`);
    state.reports = res.reports;
    const container = document.getElementById('app-view');
    container.innerHTML = V.renderReportsView(state.reports, state.dashboardData.neighborhoods, state.reportFilters);
    lucide.createIcons();
    bindCommonActionButtons();

    const sInput = document.getElementById('reports-filter-search');
    const sSev = document.getElementById('reports-filter-severity');
    const sStat = document.getElementById('reports-filter-status');
    const sKeb = document.getElementById('reports-filter-kebele');
    const sSort = document.getElementById('reports-filter-sort');

    const applyFilter = () => {
      state.reportFilters = {
        search: sInput.value,
        severity: sSev.value,
        status: sStat.value,
        neighborhood: sKeb.value,
        sort: sSort.value,
      };
      loadAndRenderReports();
    };

    let timer;
    sInput.addEventListener('input', () => {
      clearTimeout(timer);
      timer = setTimeout(applyFilter, 200);
    });
    [sSev, sStat, sKeb, sSort].forEach((el) => el.addEventListener('change', applyFilter));
  }

  // Generate realistic procedural asphalt road scene on canvas for instant AI testing
  function generateRoadSampleDataUrl(presetKey) {
    const canvas = document.createElement('canvas');
    canvas.width = 720;
    canvas.height = 420;
    const ctx = canvas.getContext('2d');

    // Asphalt base
    ctx.fillStyle = '#334155';
    ctx.fillRect(0, 0, 720, 420);

    // Asphalt grain noise
    for (let i = 0; i < 3200; i++) {
      const x = (i * 73) % 720;
      const y = (i * 137) % 420;
      ctx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.06)' : 'rgba(15,23,42,0.18)';
      ctx.fillRect(x, y, 2, 2);
    }

    // Road lane dashes
    ctx.fillStyle = '#FACC15';
    for (let x = 20; x < 720; x += 110) {
      ctx.fillRect(x, 65, 65, 8);
    }

    if (presetKey === 'pothole') {
      ctx.fillStyle = '#0F172A';
      ctx.beginPath();
      ctx.ellipse(320, 230, 95, 58, 0.15, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#64748B';
      ctx.lineWidth = 6;
      ctx.stroke();
      ctx.fillStyle = '#1E293B';
      ctx.beginPath();
      ctx.ellipse(330, 235, 62, 34, 0.1, 0, Math.PI * 2);
      ctx.fill();
    } else if (presetKey === 'alligator') {
      ctx.strokeStyle = '#0F172A';
      ctx.lineWidth = 3;
      for (let i = 0; i < 18; i++) {
        ctx.beginPath();
        ctx.moveTo(190 + (i % 6) * 55, 160 + Math.floor(i / 6) * 45);
        ctx.lineTo(240 + ((i * 3) % 5) * 45, 210 + ((i * 2) % 3) * 40);
        ctx.stroke();
      }
    } else if (presetKey === 'drainage') {
      ctx.fillStyle = '#1E293B';
      ctx.fillRect(230, 175, 220, 140);
      ctx.fillStyle = '#0284C7';
      ctx.globalAlpha = 0.45;
      ctx.beginPath();
      ctx.ellipse(340, 245, 125, 68, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 1.0;
    } else {
      ctx.fillStyle = '#78350F';
      ctx.beginPath();
      ctx.moveTo(0, 320);
      ctx.lineTo(720, 285);
      ctx.lineTo(720, 420);
      ctx.lineTo(0, 420);
      ctx.closePath();
      ctx.fill();
    }

    return canvas.toDataURL('image/png');
  }

  function renderBoundingBoxes(boxes) {
    const layer = document.getElementById('ai-bbox-layer');
    if (!layer) return;
    layer.innerHTML = (boxes || []).map((b) => `
      <div class="bbox-animate absolute border-2 border-high bg-high/15 rounded-sm"
           style="left: ${b.x}%; top: ${b.y}%; width: ${b.width}%; height: ${b.height}%;">
        <span class="absolute -top-6 left-0 px-2 py-0.5 bg-high text-on-high font-mono text-label-sm rounded-sm whitespace-nowrap shadow">
          ${V.esc(b.label)} • ${b.confidence}%
        </span>
      </div>
    `).join('');
  }

  function bindAIDetectionEvents() {
    const fileInput = document.getElementById('ai-image-input');
    const fileLabel = document.getElementById('ai-file-name');
    const previewImg = document.getElementById('ai-preview-img');
    const placeholder = document.getElementById('ai-empty-placeholder');
    const roadInput = document.getElementById('ai-road-name');
    const kebeleSelect = document.getElementById('ai-neighborhood');
    const notesInput = document.getElementById('ai-notes');

    if (state.aiImageDataUrl) {
      previewImg.src = state.aiImageDataUrl;
      previewImg.classList.remove('hidden');
      placeholder.classList.add('hidden');
      if (state.aiScan) {
        renderBoundingBoxes(state.aiScan.analysis.boundingBoxes);
      }
    }

    fileInput.addEventListener('change', (e) => {
      const file = e.target.files[0];
      if (!file) return;
      state.aiSelectedFile = file;
      state.aiPresetKey = '';
      fileLabel.textContent = `Selected: ${file.name}`;
      const reader = new FileReader();
      reader.onload = () => {
        state.aiImageDataUrl = reader.result;
        previewImg.src = state.aiImageDataUrl;
        previewImg.classList.remove('hidden');
        placeholder.classList.add('hidden');
        document.getElementById('ai-bbox-layer').innerHTML = '';
      };
      reader.readAsDataURL(file);
    });

    const PRESET_DEFAULTS = {
      pothole: { road: 'Jimma–Agaro Hwy Km 3.1', kebele: 'hermata-merkato', notes: 'Deep pothole cluster near transit bay.' },
      alligator: { road: 'Hermata Merkato Bus Approach', kebele: 'hermata-merkato', notes: 'Alligator fatigue cracking under heavy buses.' },
      drainage: { road: 'Bosa Addis Ketema — Hospital Jct', kebele: 'bosa-addis-ketema', notes: 'Blocked stormwater culvert and water pooling.' },
      erosion: { road: 'Mendera Kochi Freight Corridor', kebele: 'mendera-kochi', notes: 'Severe asphalt edge erosion from freight trucks.' },
    };

    document.querySelectorAll('[data-sample-preset]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const key = btn.getAttribute('data-sample-preset');
        state.aiPresetKey = key;
        state.aiSelectedFile = null;
        const meta = PRESET_DEFAULTS[key];
        roadInput.value = meta.road;
        kebeleSelect.value = meta.kebele;
        notesInput.value = meta.notes;
        fileLabel.textContent = `Sample Scene: ${btn.textContent.trim()}`;
        state.aiImageDataUrl = generateRoadSampleDataUrl(key);
        previewImg.src = state.aiImageDataUrl;
        previewImg.classList.remove('hidden');
        placeholder.classList.add('hidden');
        document.getElementById('ai-bbox-layer').innerHTML = '';
      });
    });

    document.getElementById('ai-scan-form').addEventListener('submit', async (e) => {
      e.preventDefault();
      const formData = new FormData();
      if (state.aiSelectedFile) {
        formData.append('image', state.aiSelectedFile);
      }
      formData.append('roadName', roadInput.value);
      formData.append('trafficVolume', document.getElementById('ai-traffic').value);
      formData.append('notes', notesInput.value);
      formData.append('presetKey', state.aiPresetKey || '');

      try {
        const res = await api('/api/ai/analyze', { method: 'POST', body: formData });
        state.aiScan = {
          ...res,
          roadName: roadInput.value,
          neighborhoodId: kebeleSelect.value,
          trafficVolume: document.getElementById('ai-traffic').value,
          notes: notesInput.value,
        };
        if (!state.aiImageDataUrl) {
          state.aiImageDataUrl = generateRoadSampleDataUrl(state.aiPresetKey || 'pothole');
          previewImg.src = state.aiImageDataUrl;
          previewImg.classList.remove('hidden');
          placeholder.classList.add('hidden');
        }
        renderBoundingBoxes(res.analysis.boundingBoxes);

        const panel = document.getElementById('ai-results-panel');
        panel.innerHTML = V.renderAiResultCard(state.aiScan);
        panel.classList.remove('hidden');
        lucide.createIcons();
        bindSaveAiReport();
      } catch (err) {
        showToast(`AI scan error: ${err.message}`);
      }
    });

    if (state.aiScan) {
      bindSaveAiReport();
    }
  }

  function bindSaveAiReport() {
    const saveBtn = document.getElementById('ai-save-report-btn');
    if (!saveBtn || !state.aiScan) return;
    saveBtn.addEventListener('click', async () => {
      const a = state.aiScan.analysis;
      try {
        const res = await api('/api/reports', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            road_name: state.aiScan.roadName,
            neighborhood_id: state.aiScan.neighborhoodId,
            damage_type: a.damageType,
            damage_label: a.damageLabel,
            severity: a.severity,
            severity_score: a.severityScore,
            ai_confidence: a.aiConfidence,
            status: 'Verified',
            source: 'AI Camera',
            traffic_volume: state.aiScan.trafficVolume,
            estimated_area_m2: a.estimatedAreaM2,
            estimated_cost_etb: a.estimatedCostEtb,
            image_url: state.aiScan.imageUrl,
            boundingBoxes: a.boundingBoxes,
            notes: state.aiScan.notes || a.recommendation,
            reporter_name: 'RoadMind AI Vision Unit',
          }),
        });
        showToast(`Published report ${res.report.id} (${res.report.damage_label} • ${res.report.severity}) to Jimma municipal database.`);
        await ensureCoreData();
        openReportDrawer(res.report.id);
      } catch (err) {
        showToast(`Failed to save report: ${err.message}`);
      }
    });
  }

  function bindMapEvents() {
    document.querySelectorAll('[data-map-severity]').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.mapSeverity = btn.getAttribute('data-map-severity');
        navigate('map');
      });
    });

    const filtered = state.reports.filter((r) => state.mapSeverity === 'All' || r.severity === state.mapSeverity);
    const mapEl = document.getElementById('leaflet-map');

    const selectMapReport = (r) => {
      const card = document.getElementById('map-selected-card');
      if (!card) return;
      card.innerHTML = `
        <div class="flex items-center justify-between mb-2">
          <span class="font-mono text-mono-sm text-accent">${V.esc(r.id)}</span>
          ${V.severityBadge(r.severity)}
        </div>
        <p class="font-title text-title-md text-on-surface">${V.esc(r.road_name)}</p>
        <p class="font-body text-body-sm text-on-surface-variant mb-2">${V.esc(r.neighborhood_name)} • ${V.esc(V.tDamageLabel(r.damage_label))} (${r.ai_confidence}%)</p>
        <p class="font-mono text-label-sm text-on-surface-variant mb-3">GPS: ${r.lat.toFixed(4)}, ${r.lng.toFixed(4)} • ${V.esc(I18n.t('dash.scoreWord'))} ${r.priority_score}</p>
        <div class="flex gap-2">
          <button type="button" data-open-report="${V.esc(r.id)}" class="px-3 py-1 rounded border border-outline-variant font-label text-label-sm hover:bg-surface">${V.esc(I18n.t('dash.inspect'))}</button>
          ${r.status !== 'Repaired' ? `<button type="button" data-dispatch-id="${V.esc(r.id)}" class="px-3 py-1 rounded bg-accent text-on-accent font-label text-label-sm">${V.esc(I18n.t('dash.dispatch'))}</button>` : ''}
        </div>
      `;
      bindCommonActionButtons(card);
    };

    if (window.L && mapEl) {
      if (state.leafletMap) {
        state.leafletMap.remove();
        state.leafletMap = null;
      }
      const map = L.map('leaflet-map').setView([7.6765, 36.8395], 14);
      state.leafletMap = map;
      L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        attribution: '&copy; OpenStreetMap contributors',
        maxZoom: 19,
      }).addTo(map);

      const colorFor = (s) => (s === 'High' ? '#DC2626' : s === 'Medium' ? '#EA580C' : '#16A34A');

      filtered.forEach((r) => {
        const marker = L.circleMarker([r.lat, r.lng], {
          radius: r.severity === 'High' ? 9 : 7,
          color: '#FFFFFF',
          weight: 2,
          fillColor: colorFor(r.severity),
          fillOpacity: 0.9,
        }).addTo(map);
        marker.bindTooltip(`${r.id}: ${r.road_name} (${r.severity})`);
        marker.on('click', () => selectMapReport(r));
      });

      document.querySelectorAll('[data-focus-kebele]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const id = btn.getAttribute('data-focus-kebele');
          const n = state.dashboardData.neighborhoods.find((x) => x.id === id);
          if (n) map.setView([n.center_lat, n.center_lng], 15);
        });
      });
    } else if (mapEl) {
      // Clean SVG Jimma GIS Fallback if offline
      const minLat = 7.661, maxLat = 7.694, minLng = 36.821, maxLng = 36.865;
      const toX = (lng) => ((lng - minLng) / (maxLng - minLng)) * 760 + 20;
      const toY = (lat) => (1 - (lat - minLat) / (maxLat - minLat)) * 440 + 20;
      mapEl.innerHTML = `
        <svg viewBox="0 0 800 480" class="w-full h-full bg-surface-container-low">
          <path d="M40 310 Q 250 260 440 280 T 760 140" fill="none" stroke="#CBD5E1" stroke-width="10"/>
          <path d="M120 80 L 420 280 L 660 410" fill="none" stroke="#CBD5E1" stroke-width="7"/>
          <path d="M180 420 Q 340 240 520 110" fill="none" stroke="#BFDBFE" stroke-width="12"/>
          ${filtered.map((r) => {
            const fill = r.severity === 'High' ? '#DC2626' : r.severity === 'Medium' ? '#EA580C' : '#16A34A';
            return `<circle cx="${toX(r.lng).toFixed(1)}" cy="${toY(r.lat).toFixed(1)}" r="8" fill="${fill}" stroke="#fff" stroke-width="2" class="cursor-pointer" data-svg-pin="${V.esc(r.id)}"/>`;
          }).join('')}
        </svg>
      `;
      mapEl.querySelectorAll('[data-svg-pin]').forEach((el) => {
        el.addEventListener('click', () => {
          const rep = filtered.find((x) => x.id === el.getAttribute('data-svg-pin'));
          if (rep) selectMapReport(rep);
        });
      });
    }

    if (filtered.length) selectMapReport(filtered[0]);
  }

  function bindSeverityEvents() {
    const highR = document.getElementById('sev-high-range');
    const medR = document.getElementById('sev-med-range');
    const drainR = document.getElementById('sev-drain-range');
    highR.addEventListener('input', () => { document.getElementById('sev-high-val').textContent = highR.value; });
    medR.addEventListener('input', () => { document.getElementById('sev-med-val').textContent = medR.value; });
    drainR.addEventListener('input', () => { document.getElementById('sev-drain-val').textContent = `${drainR.value}x`; });

    document.getElementById('severity-calib-form').addEventListener('submit', async (e) => {
      e.preventDefault();
      await api('/api/settings', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          highSeverityThreshold: Number(highR.value),
          mediumSeverityThreshold: Number(medR.value),
          drainageRiskFactor: Number(drainR.value),
        }),
      });
      showToast('Severity thresholds saved and all Jimma road network scores recalculated.');
      navigate('severity');
    });
  }

  function bindPriorityEvents() {
    bindCommonActionButtons();
    document.querySelectorAll('[data-wo-status]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        const [woId, nextStatus] = btn.getAttribute('data-wo-status').split(':');
        await api(`/api/work-orders/${encodeURIComponent(woId)}`, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ status: nextStatus }),
        });
        showToast(`Work order ${woId} updated to ${nextStatus}.`);
        navigate('priority');
      });
    });
  }

  function bindInspectorEvents() {
    bindCommonActionButtons();
    document.querySelectorAll('[data-verify-report]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        const id = btn.getAttribute('data-verify-report');
        await api(`/api/reports/${encodeURIComponent(id)}`, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ status: 'Verified', actor: 'Field Verification Desk' }),
        });
        showToast(`Report ${id} verified and cleared for maintenance scheduling.`);
        navigate('inspectors');
      });
    });
  }

  function bindCitizenEvents() {
    const submitForm = document.getElementById('citizen-submit-form');
    submitForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      const fd = new FormData();
      fd.append('road_name', document.getElementById('cit-road-name').value);
      fd.append('neighborhood_id', document.getElementById('cit-kebele').value);
      fd.append('reporter_name', document.getElementById('cit-reporter').value || 'Jimma Resident');
      fd.append('notes', document.getElementById('cit-notes').value);
      const file = document.getElementById('cit-image').files[0];
      if (file) fd.append('image', file);

      try {
        const res = await api('/api/citizen/reports', { method: 'POST', body: fd });
        state.lastCitizenResult = res;
        showToast(`Citizen report ${res.trackingId} received & triaged by RoadMind AI.`);
        navigate('citizen');
      } catch (err) {
        showToast(`Submission failed: ${err.message}`);
      }
    });

    const trackForm = document.getElementById('citizen-track-form');
    const runTrack = async (id) => {
      const target = document.getElementById('citizen-track-result');
      try {
        const res = await api(`/api/citizen/reports/${encodeURIComponent(id)}`);
        const r = res.report;
        target.innerHTML = `
          <div class="p-gutter-md rounded border border-outline-variant bg-surface-container-low flex flex-col gap-gutter-sm">
            <div class="flex items-center justify-between">
              <span class="font-title text-title-md text-on-surface">${V.esc(r.road_name)}</span>
              ${V.severityBadge(r.severity)}
            </div>
            <p class="font-body text-body-sm text-on-surface-variant">${V.esc(r.neighborhood_name)} • ${V.esc(V.tDamageLabel(r.damage_label))} • ${V.esc(I18n.t('table.status'))}: <strong>${V.esc(V.tStatus(r.status))}</strong></p>
            <div class="border-t border-outline-variant pt-2 flex flex-col gap-1">
              ${res.events.map((ev) => `
                <p class="font-body text-label-sm text-on-surface-variant">• <strong>${V.esc(ev.action)}</strong>: ${V.esc(ev.details || '')}</p>
              `).join('')}
            </div>
          </div>
        `;
      } catch (err) {
        target.innerHTML = `<p class="text-high font-body text-body-sm">${V.esc(err.message)}</p>`;
      }
    };

    trackForm.addEventListener('submit', (e) => {
      e.preventDefault();
      const id = document.getElementById('cit-track-input').value.trim();
      if (id) runTrack(id);
    });
    runTrack(document.getElementById('cit-track-input').value.trim());
  }

  // Report Detail Slide-Over Drawer
  async function openReportDrawer(id) {
    const backdrop = document.getElementById('report-drawer-backdrop');
    const body = document.getElementById('drawer-body');
    backdrop.classList.remove('hidden');
    body.innerHTML = '<p class="text-on-surface-variant">Loading report telemetry...</p>';

    try {
      const { report, events, workOrders } = await api(`/api/reports/${encodeURIComponent(id)}`);
      document.getElementById('drawer-report-id').textContent = report.id;
      document.getElementById('drawer-report-title').textContent = report.road_name;

      body.innerHTML = `
        <div class="flex flex-wrap items-center gap-gutter-sm">
          ${V.severityBadge(report.severity)}
          <span class="px-gutter-md py-gutter-xs rounded-full bg-surface-container font-label text-label-sm">${V.esc(V.tStatus(report.status))}</span>
          <span class="px-gutter-md py-gutter-xs rounded-full bg-accent-container text-on-accent-container font-mono text-mono-sm">${V.esc(I18n.t('table.priority'))} ${report.priority_score}</span>
        </div>

        ${report.image_url ? `
          <div class="relative rounded-md overflow-hidden border border-outline-variant h-48 bg-primary">
            <img src="${V.esc(report.image_url)}" alt="Road damage evidence" class="w-full h-full object-cover">
          </div>
        ` : ''}

        <div class="grid grid-cols-2 gap-gutter-md p-gutter-md rounded bg-surface-container-low border border-outline-variant">
          <div><span class="text-label-sm text-on-surface-variant block">${V.esc(I18n.t('drawer.kebele'))}</span><strong class="text-body-md">${V.esc(report.neighborhood_name)}</strong></div>
          <div><span class="text-label-sm text-on-surface-variant block">${V.esc(I18n.t('drawer.damageClass'))}</span><strong class="text-body-md">${V.esc(V.tDamageLabel(report.damage_label))}</strong></div>
          <div><span class="text-label-sm text-on-surface-variant block">${V.esc(I18n.t('drawer.aiConfidence'))}</span><strong class="font-mono text-body-md">${report.ai_confidence}%</strong></div>
          <div><span class="text-label-sm text-on-surface-variant block">${V.esc(I18n.t('drawer.areaCost'))}</span><strong class="font-mono text-body-md">${report.estimated_area_m2} m² / ${V.formatEtb(report.estimated_cost_etb)}</strong></div>
          <div><span class="text-label-sm text-on-surface-variant block">${V.esc(I18n.t('drawer.gps'))}</span><strong class="font-mono text-label-sm">${report.lat}, ${report.lng}</strong></div>
          <div><span class="text-label-sm text-on-surface-variant block">${V.esc(I18n.t('drawer.source'))}</span><strong class="text-body-md">${V.esc(report.source)}</strong></div>
        </div>

        <div>
          <h3 class="font-label text-label-md text-on-surface mb-1">${V.esc(I18n.t('drawer.fieldNotes'))}</h3>
          <p class="font-body text-body-sm text-on-surface-variant">${V.esc(report.notes || I18n.t('drawer.noNotes'))}</p>
        </div>

        <div class="flex flex-wrap gap-gutter-sm border-y border-outline-variant py-gutter-md">
          ${report.status === 'Pending Verification' ? `<button type="button" data-drawer-status="Verified" class="px-3 py-1.5 rounded bg-primary text-on-primary font-label text-label-sm">${V.esc(I18n.t('common.verifyReport'))}</button>` : ''}
          ${report.status !== 'Repaired' ? `<button type="button" id="drawer-dispatch-btn" class="px-3 py-1.5 rounded bg-accent text-on-accent font-label text-label-sm">${V.esc(I18n.t('common.dispatchCrew'))}</button>` : ''}
          ${report.status !== 'Repaired' ? `<button type="button" data-drawer-status="Repaired" class="px-3 py-1.5 rounded bg-low text-white font-label text-label-sm">${V.esc(I18n.t('common.markRepaired'))}</button>` : ''}
        </div>

        ${workOrders.length ? `
          <div>
            <h3 class="font-label text-label-md text-on-surface mb-2">${V.esc(I18n.t('drawer.workOrders'))}</h3>
            <div class="flex flex-col gap-2">
              ${workOrders.map((w) => `
                <div class="p-gutter-sm rounded border border-outline-variant bg-surface-container-low text-body-sm">
                  <span class="font-mono text-accent">${V.esc(w.id)}</span> — ${V.esc(w.crew_name)} (${V.esc(V.tStatus(w.status))}, ${V.esc(w.scheduled_date)})
                </div>
              `).join('')}
            </div>
          </div>
        ` : ''}

        <div>
          <h3 class="font-label text-label-md text-on-surface mb-2">${V.esc(I18n.t('drawer.timeline'))}</h3>
          <div class="flex flex-col gap-2 border-l-2 border-accent/30 pl-3">
            ${events.map((ev) => `
              <div>
                <p class="font-label text-label-sm text-on-surface">${V.esc(ev.action)} <span class="text-on-surface-variant font-normal">• ${V.esc(ev.actor)}</span></p>
                <p class="font-body text-label-sm text-on-surface-variant">${V.esc(ev.details || '')}</p>
              </div>
            `).join('')}
          </div>
        </div>
      `;

      body.querySelectorAll('[data-drawer-status]').forEach((btn) => {
        btn.addEventListener('click', async () => {
          const status = btn.getAttribute('data-drawer-status');
          await api(`/api/reports/${encodeURIComponent(report.id)}`, {
            method: 'PATCH',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ status }),
          });
          showToast(`${report.id} updated to ${status}.`);
          openReportDrawer(report.id);
          navigate(state.currentView);
        });
      });

      const dBtn = document.getElementById('drawer-dispatch-btn');
      if (dBtn) {
        dBtn.addEventListener('click', () => {
          backdrop.classList.add('hidden');
          openDispatchModal(report.id);
        });
      }
    } catch (err) {
      body.innerHTML = `<p class="text-high">${V.esc(err.message)}</p>`;
    }
  }

  // Dispatch Modal
  async function openDispatchModal(reportId) {
    const modal = document.getElementById('dispatch-modal');
    const repData = await api(`/api/reports/${encodeURIComponent(reportId)}`);
    const report = repData.report;

    document.getElementById('dispatch-report-id').value = report.id;
    document.getElementById('dispatch-subtitle').textContent = `${report.id} • ${report.road_name} (${report.neighborhood_name})`;
    document.getElementById('dispatch-budget').value = report.estimated_cost_etb;
    document.getElementById('dispatch-date').value = new Date(Date.now() + 86400000).toISOString().slice(0, 10);
    document.getElementById('dispatch-priority').value = report.severity === 'High' ? 'Urgent' : report.severity === 'Medium' ? 'High' : 'Medium';

    const inspSelect = document.getElementById('dispatch-inspector');
    inspSelect.innerHTML = state.inspectors.map((i) =>
      `<option value="${V.esc(i.id)}" ${i.id === report.inspector_id ? 'selected' : ''}>${V.esc(i.name)} (${V.esc(i.assigned_kebele)})</option>`
    ).join('');

    modal.classList.remove('hidden');
  }

  function openSettingsModal() {
    const s = state.settings || {};
    document.getElementById('setting-city').value = s.activeCity || 'Jimma (Pilot)';
    document.getElementById('setting-language').value = I18n.getLang();
    document.getElementById('setting-high-thresh').value = s.highSeverityThreshold ?? 80;
    document.getElementById('setting-med-thresh').value = s.mediumSeverityThreshold ?? 50;
    document.getElementById('setting-auto-verify').value = s.aiAutoVerifyThreshold ?? 92;
    document.getElementById('setting-drainage').value = s.drainageRiskFactor ?? 1.25;
    document.getElementById('settings-modal').classList.remove('hidden');
  }

  function initShellListeners() {
    const sidebar = document.getElementById('sidebar');
    document.getElementById('open-sidebar').addEventListener('click', () => sidebar.classList.remove('-translate-x-full'));
    document.getElementById('close-sidebar').addEventListener('click', () => sidebar.classList.add('-translate-x-full'));

    document.querySelectorAll('[data-lang-btn]').forEach((btn) => {
      btn.addEventListener('click', () => switchLanguage(btn.getAttribute('data-lang-btn')));
    });

    document.querySelectorAll('[data-nav]').forEach((el) => {
      el.addEventListener('click', (e) => {
        e.preventDefault();
        navigate(el.getAttribute('data-nav'));
      });
    });

    document.getElementById('close-drawer-btn').addEventListener('click', () => {
      document.getElementById('report-drawer-backdrop').classList.add('hidden');
    });
    document.getElementById('report-drawer-backdrop').addEventListener('click', (e) => {
      if (e.target.id === 'report-drawer-backdrop') {
        e.currentTarget.classList.add('hidden');
      }
    });

    const closeDispatch = () => document.getElementById('dispatch-modal').classList.add('hidden');
    document.getElementById('close-dispatch-btn').addEventListener('click', closeDispatch);
    document.getElementById('cancel-dispatch-btn').addEventListener('click', closeDispatch);

    document.getElementById('dispatch-form').addEventListener('submit', async (e) => {
      e.preventDefault();
      const payload = {
        report_id: document.getElementById('dispatch-report-id').value,
        crew_name: document.getElementById('dispatch-crew').value,
        inspector_id: document.getElementById('dispatch-inspector').value,
        priority_level: document.getElementById('dispatch-priority').value,
        scheduled_date: document.getElementById('dispatch-date').value,
        budget_etb: Number(document.getElementById('dispatch-budget').value),
        notes: document.getElementById('dispatch-notes').value,
      };
      const res = await api('/api/work-orders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      closeDispatch();
      showToast(`Dispatched ${res.workOrder.id} (${payload.crew_name}) for ${payload.report_id}.`);
      navigate(state.currentView);
    });

    const closeSettings = () => document.getElementById('settings-modal').classList.add('hidden');
    document.getElementById('open-settings-btn').addEventListener('click', openSettingsModal);
    document.getElementById('city-pill-btn').addEventListener('click', openSettingsModal);
    document.getElementById('close-settings-btn').addEventListener('click', closeSettings);
    document.getElementById('cancel-settings-btn').addEventListener('click', closeSettings);

    document.getElementById('settings-form').addEventListener('submit', async (e) => {
      e.preventDefault();
      const nextLang = document.getElementById('setting-language').value;
      I18n.setLang(nextLang);
      applyShellTranslations();
      await api('/api/settings', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          activeCity: document.getElementById('setting-city').value,
          language: nextLang,
          highSeverityThreshold: Number(document.getElementById('setting-high-thresh').value),
          mediumSeverityThreshold: Number(document.getElementById('setting-med-thresh').value),
          aiAutoVerifyThreshold: Number(document.getElementById('setting-auto-verify').value),
          drainageRiskFactor: Number(document.getElementById('setting-drainage').value),
        }),
      });
      closeSettings();
      showToast('Municipal node settings saved and network priorities updated.');
      navigate(state.currentView);
    });

    window.addEventListener('hashchange', () => {
      const hashView = window.location.hash.replace('#', '') || 'dashboard';
      if (hashView !== state.currentView) {
        navigate(hashView);
      }
    });
  }

  document.addEventListener('DOMContentLoaded', () => {
    I18n.setLang(I18n.getLang());
    applyShellTranslations();
    initShellListeners();
    const initialView = window.location.hash.replace('#', '') || 'dashboard';
    navigate(initialView);
  });
})();
