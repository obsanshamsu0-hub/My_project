/* RoadMind Ethiopia — View Renderers (Trilingual: EN / AM / OM) */

window.RoadMindViews = (() => {
  const esc = (str) =>
    String(str ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');

  const t = (key, fallback) => (window.RoadMindI18n ? window.RoadMindI18n.t(key, fallback) : (fallback || key));
  const lang = () => (window.RoadMindI18n ? window.RoadMindI18n.getLang() : 'en');
  const formatEtb = (num) => `${Number(num || 0).toLocaleString()} ETB`;

  const tSev = (s) => t(`severity.${s}`, s);
  const tStatus = (s) => t(`status.${s}`, s);
  const tDamageType = (s) => t(`damageTypes.${s}`, s);
  const tDamageLabel = (s) => t(`damageLabels.${s}`, s);

  function severityBadge(severity) {
    const label = esc(tSev(severity));
    if (severity === 'High') {
      return `<span class="inline-flex items-center gap-1 px-gutter-md py-gutter-xs rounded-full bg-high-container text-on-high-container font-label text-label-md">${label}</span>`;
    }
    if (severity === 'Medium') {
      return `<span class="inline-flex items-center gap-1 px-gutter-md py-gutter-xs rounded-full bg-medium-container text-on-medium-container font-label text-label-md">${label}</span>`;
    }
    return `<span class="inline-flex items-center gap-1 px-gutter-md py-gutter-xs rounded-full bg-low-container text-on-low-container font-label text-label-md">${label}</span>`;
  }

  function statusLabel(status) {
    const colorMap = {
      'Crew Assigned': 'text-accent',
      'In Progress': 'text-medium',
      'Repaired': 'text-low',
      'Verified': 'text-primary',
      'Pending Verification': 'text-on-surface-variant',
    };
    return `<span class="font-label text-label-md ${colorMap[status] || 'text-on-surface-variant'}">${esc(tStatus(status))}</span>`;
  }

  function renderDashboard(data) {
    const { kpis, damageDistribution, severityDistribution, neighborhoods, topPriorities, recentReports } = data;
    const barColors = ['bg-accent', 'bg-primary', 'bg-medium', 'bg-high', 'bg-low'];

    const lowPct = severityDistribution.Low.percentage;
    const medPct = severityDistribution.Medium.percentage;
    const highPct = severityDistribution.High.percentage;

    return `
      <!-- 6 KPI Cards -->
      <section aria-label="Key Municipal Metrics" class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-gutter-lg">
        <article class="bg-surface rounded-md border border-outline-variant p-gutter-lg flex flex-col gap-gutter-sm">
          <div class="flex items-center justify-between">
            <span class="font-label text-label-md text-on-surface-variant">${esc(t('kpi.totalReported'))}</span>
            <span class="w-8 h-8 rounded bg-accent-container text-accent flex items-center justify-center"><i data-lucide="map-pin" class="w-4 h-4"></i></span>
          </div>
          <p class="font-display text-headline-lg text-on-surface tabular-nums">${kpis.totalReports.toLocaleString()}</p>
          <span class="font-body text-label-sm text-on-low-container">${esc(t('kpi.jimmaTelemetry'))}</span>
        </article>

        <article class="bg-surface rounded-md border border-outline-variant p-gutter-lg flex flex-col gap-gutter-sm">
          <div class="flex items-center justify-between">
            <span class="font-label text-label-md text-on-surface-variant">${esc(t('kpi.aiDetections'))}</span>
            <span class="w-8 h-8 rounded bg-primary-container text-primary flex items-center justify-center"><i data-lucide="cpu" class="w-4 h-4"></i></span>
          </div>
          <p class="font-display text-headline-lg text-on-surface tabular-nums">${kpis.aiDetections.toLocaleString()}</p>
          <span class="font-body text-label-sm text-on-surface-variant">${kpis.avgConfidence}% ${esc(t('kpi.avgConfidence'))}</span>
        </article>

        <article class="bg-surface rounded-md border border-outline-variant p-gutter-lg flex flex-col gap-gutter-sm">
          <div class="flex items-center justify-between">
            <span class="font-label text-label-md text-on-surface-variant">${esc(t('kpi.highSeverity'))}</span>
            <span class="w-8 h-8 rounded bg-high-container text-high flex items-center justify-center"><i data-lucide="alert-octagon" class="w-4 h-4"></i></span>
          </div>
          <p class="font-display text-headline-lg text-high tabular-nums">${kpis.highSeverityCases}</p>
          <span class="font-body text-label-sm text-on-high-container">${kpis.urgentCrewRequired} ${esc(t('kpi.urgentCrew'))}</span>
        </article>

        <article class="bg-surface rounded-md border border-outline-variant p-gutter-lg flex flex-col gap-gutter-sm">
          <div class="flex items-center justify-between">
            <span class="font-label text-label-md text-on-surface-variant">${esc(t('kpi.pendingMaint'))}</span>
            <span class="w-8 h-8 rounded bg-medium-container text-medium flex items-center justify-center"><i data-lucide="clock" class="w-4 h-4"></i></span>
          </div>
          <p class="font-display text-headline-lg text-on-surface tabular-nums">${kpis.pendingMaintenance}</p>
          <span class="font-body text-label-sm text-on-medium-container">${kpis.scheduledThisWeek} ${esc(t('kpi.scheduledOrders'))}</span>
        </article>

        <article class="bg-surface rounded-md border border-outline-variant p-gutter-lg flex flex-col gap-gutter-sm">
          <div class="flex items-center justify-between">
            <span class="font-label text-label-md text-on-surface-variant">${esc(t('kpi.repairedLoc'))}</span>
            <span class="w-8 h-8 rounded bg-low-container text-low flex items-center justify-center"><i data-lucide="check-circle-2" class="w-4 h-4"></i></span>
          </div>
          <p class="font-display text-headline-lg text-on-surface tabular-nums">${kpis.repairedLocations}</p>
          <span class="font-body text-label-sm text-on-low-container">${kpis.resolutionRate}% ${esc(t('kpi.resolutionRate'))}</span>
        </article>

        <article class="bg-surface rounded-md border border-outline-variant p-gutter-lg flex flex-col gap-gutter-sm">
          <div class="flex items-center justify-between">
            <span class="font-label text-label-md text-on-surface-variant">${esc(t('kpi.activeReporters'))}</span>
            <span class="w-8 h-8 rounded bg-surface-container text-primary flex items-center justify-center"><i data-lucide="users" class="w-4 h-4"></i></span>
          </div>
          <p class="font-display text-headline-lg text-on-surface tabular-nums">${kpis.activeReporters}</p>
          <span class="font-body text-label-sm text-on-surface-variant">${esc(t('kpi.citizensInspectors'))} ${kpis.inspectorsCount} ${esc(t('kpi.inspectorsWord'))}</span>
        </article>
      </section>

      <!-- Charts Row -->
      <section class="grid grid-cols-1 lg:grid-cols-12 gap-gutter-lg">
        <article class="lg:col-span-7 bg-surface rounded-md border border-outline-variant p-gutter-xl flex flex-col gap-gutter-lg">
          <div class="flex items-center justify-between gap-gutter-md">
            <div>
              <h2 class="font-headline text-title-lg text-on-surface">${esc(t('dash.damageDistTitle'))}</h2>
              <p class="font-body text-body-sm text-on-surface-variant">${esc(t('dash.damageDistSub'))}</p>
            </div>
            <span class="font-mono text-mono-sm text-on-surface-variant tabular-nums">n = ${kpis.totalReports}</span>
          </div>

          <div class="flex flex-col gap-gutter-md">
            ${damageDistribution.map((item, idx) => `
              <div class="flex flex-col gap-gutter-xs">
                <div class="flex items-center justify-between font-body text-body-sm">
                  <span class="font-medium text-on-surface">${esc(tDamageType(item.type))}</span>
                  <span class="font-mono text-mono-sm text-on-surface-variant tabular-nums">${item.count} (${item.percentage}%)</span>
                </div>
                <div class="w-full h-3 rounded-full bg-surface-container overflow-hidden">
                  <div class="h-full rounded-full ${barColors[idx % barColors.length]} transition-all duration-300" style="width: ${item.percentage}%"></div>
                </div>
              </div>
            `).join('')}
          </div>
        </article>

        <article class="lg:col-span-5 bg-surface rounded-md border border-outline-variant p-gutter-xl flex flex-col justify-between gap-gutter-lg">
          <div>
            <h2 class="font-headline text-title-lg text-on-surface">${esc(t('dash.severityDistTitle'))}</h2>
            <p class="font-body text-body-sm text-on-surface-variant">${esc(t('dash.severityDistSub'))}</p>
          </div>

          <div class="flex flex-col sm:flex-row items-center gap-gutter-xl">
            <div class="relative w-40 h-40 shrink-0">
              <svg viewBox="0 0 36 36" class="w-full h-full -rotate-90" aria-label="Severity breakdown chart">
                <circle cx="18" cy="18" r="15.915" fill="none" stroke="#EFF1F3" stroke-width="3.8"></circle>
                <circle cx="18" cy="18" r="15.915" fill="none" stroke="#16A34A" stroke-width="3.8" stroke-dasharray="${lowPct} ${100 - lowPct}" stroke-dashoffset="0"></circle>
                <circle cx="18" cy="18" r="15.915" fill="none" stroke="#EA580C" stroke-width="3.8" stroke-dasharray="${medPct} ${100 - medPct}" stroke-dashoffset="-${lowPct}"></circle>
                <circle cx="18" cy="18" r="15.915" fill="none" stroke="#DC2626" stroke-width="3.8" stroke-dasharray="${highPct} ${100 - highPct}" stroke-dashoffset="-${lowPct + medPct}"></circle>
              </svg>
              <div class="absolute inset-0 flex flex-col items-center justify-center text-center px-2">
                <span class="font-display text-headline-md text-on-surface tabular-nums">${severityDistribution.total}</span>
                <span class="font-label text-label-sm text-on-surface-variant leading-tight">${esc(t('dash.totalReportsCenter'))}</span>
              </div>
            </div>

            <div class="flex-1 w-full flex flex-col gap-gutter-md">
              <div class="flex items-center justify-between p-gutter-sm rounded bg-low-container/50">
                <span class="flex items-center gap-gutter-sm font-label text-label-md text-on-low-container">
                  <span class="w-2.5 h-2.5 rounded-full bg-low"></span>${esc(t('dash.lowSeverity'))}
                </span>
                <span class="font-mono text-mono-sm text-on-low-container tabular-nums">${severityDistribution.Low.count} (${lowPct}%)</span>
              </div>
              <div class="flex items-center justify-between p-gutter-sm rounded bg-medium-container/60">
                <span class="flex items-center gap-gutter-sm font-label text-label-md text-on-medium-container">
                  <span class="w-2.5 h-2.5 rounded-full bg-medium"></span>${esc(t('dash.mediumSeverity'))}
                </span>
                <span class="font-mono text-mono-sm text-on-medium-container tabular-nums">${severityDistribution.Medium.count} (${medPct}%)</span>
              </div>
              <div class="flex items-center justify-between p-gutter-sm rounded bg-high-container/70">
                <span class="flex items-center gap-gutter-sm font-label text-label-md text-on-high-container">
                  <span class="w-2.5 h-2.5 rounded-full bg-high"></span>${esc(t('dash.highSeverity'))}
                </span>
                <span class="font-mono text-mono-sm text-on-high-container tabular-nums">${severityDistribution.High.count} (${highPct}%)</span>
              </div>
            </div>
          </div>

          <a href="#severity" data-nav="severity" class="inline-flex items-center justify-center gap-gutter-xs px-gutter-md py-gutter-sm rounded border border-outline-variant text-on-surface hover:bg-surface-container-low font-label text-label-md transition-colors duration-state-change">
            <span>${esc(t('dash.inspectThresholds'))}</span>
            <i data-lucide="arrow-right" class="w-4 h-4"></i>
          </a>
        </article>
      </section>

      <!-- Middle Row -->
      <section class="grid grid-cols-1 lg:grid-cols-12 gap-gutter-lg">
        <article class="lg:col-span-5 bg-surface rounded-md border border-outline-variant p-gutter-xl flex flex-col gap-gutter-md">
          <div class="flex items-center justify-between">
            <h2 class="font-headline text-title-lg text-on-surface">${esc(t('dash.affectedNeighborhoods'))}</h2>
            <a href="#map" data-nav="map" class="font-label text-label-md text-accent hover:underline">${esc(t('dash.viewOnMap'))}</a>
          </div>
          <div class="divide-y divide-outline-variant">
            ${neighborhoods.slice(0, 4).map((n) => `
              <div class="py-gutter-md flex items-center justify-between gap-gutter-md">
                <div>
                  <p class="font-title text-title-md text-on-surface">${esc(n.name)}</p>
                  <p class="font-body text-body-sm text-on-surface-variant">${esc(n.description)} • ${n.highRiskCases} ${esc(t('dash.highRisk'))}</p>
                </div>
                <button type="button" data-filter-kebele="${esc(n.id)}" class="px-gutter-md py-gutter-xs rounded-full ${n.highRiskCases >= 3 ? 'bg-high-container text-on-high-container' : 'bg-medium-container text-on-medium-container'} font-mono text-mono-sm tabular-nums hover:opacity-85">
                  ${n.totalCases} ${esc(t('dash.cases'))}
                </button>
              </div>
            `).join('')}
          </div>
        </article>

        <article class="lg:col-span-7 bg-surface rounded-md border border-outline-variant p-gutter-xl flex flex-col gap-gutter-md">
          <div class="flex items-center justify-between">
            <div>
              <h2 class="font-headline text-title-lg text-on-surface">${esc(t('dash.highestPriorityTitle'))}</h2>
              <p class="font-body text-body-sm text-on-surface-variant">${esc(t('dash.highestPrioritySub'))}</p>
            </div>
            <a href="#priority" data-nav="priority" class="px-gutter-md py-gutter-xs rounded bg-primary text-on-primary font-label text-label-md hover:bg-accent transition-colors duration-state-change">${esc(t('dash.fullRanking'))}</a>
          </div>
          <div class="flex flex-col gap-gutter-md">
            ${topPriorities.slice(0, 3).map((r, i) => `
              <div class="p-gutter-md rounded border border-outline-variant bg-surface-container-low flex flex-col sm:flex-row sm:items-center justify-between gap-gutter-md">
                <div class="flex items-start gap-gutter-md">
                  <span class="w-8 h-8 rounded ${r.severity === 'High' ? 'bg-high text-on-high' : 'bg-medium text-on-medium'} flex items-center justify-center font-mono text-mono-sm shrink-0">#${i + 1}</span>
                  <div>
                    <p class="font-title text-title-md text-on-surface">${esc(r.road_name)}</p>
                    <p class="font-body text-body-sm text-on-surface-variant">${esc(tDamageLabel(r.damage_label))} • ${r.citizen_reports_count} ${esc(t('dash.citizenReportsWord'))} • ${r.ai_confidence}% ${esc(t('dash.aiConfidenceWord'))}</p>
                  </div>
                </div>
                <div class="flex items-center gap-gutter-md shrink-0">
                  <span class="px-gutter-md py-gutter-xs rounded-full ${r.severity === 'High' ? 'bg-high-container text-on-high-container' : 'bg-medium-container text-on-medium-container'} font-label text-label-md">${esc(t('dash.scoreWord'))} ${r.priority_score}</span>
                  <button type="button" data-dispatch-id="${esc(r.id)}" class="text-accent font-label text-label-md hover:underline">${esc(t('dash.dispatch'))}</button>
                </div>
              </div>
            `).join('')}
          </div>
        </article>
      </section>

      <!-- Recent Reports Table -->
      <section class="bg-surface rounded-md border border-outline-variant overflow-hidden">
        <div class="p-gutter-xl border-b border-outline-variant flex flex-wrap items-center justify-between gap-gutter-md">
          <div>
            <h2 class="font-headline text-title-lg text-on-surface">${esc(t('dash.recentReportsTitle'))}</h2>
            <p class="font-body text-body-sm text-on-surface-variant">${esc(t('dash.recentReportsSub'))}</p>
          </div>
          <div class="flex items-center gap-gutter-sm">
            <input type="search" id="dashboard-report-search" placeholder="${esc(t('dash.searchPlaceholder'))}" class="px-gutter-md py-gutter-xs rounded border border-outline-variant bg-surface text-body-sm focus:border-accent focus:ring-accent">
            <a href="#reports" data-nav="reports" class="px-gutter-md py-gutter-xs rounded border border-outline-variant font-label text-label-md text-on-surface hover:bg-surface-container-low">${esc(t('dash.viewAll'))}</a>
          </div>
        </div>

        <div class="overflow-x-auto">
          <table class="w-full text-left border-collapse">
            <thead>
              <tr class="bg-surface-container-low border-b border-outline-variant">
                <th class="px-gutter-lg py-gutter-md font-label text-label-md text-on-surface-variant">${esc(t('table.reportId'))}</th>
                <th class="px-gutter-lg py-gutter-md font-label text-label-md text-on-surface-variant">${esc(t('table.locationKebele'))}</th>
                <th class="px-gutter-lg py-gutter-md font-label text-label-md text-on-surface-variant">${esc(t('table.damageType'))}</th>
                <th class="px-gutter-lg py-gutter-md font-label text-label-md text-on-surface-variant">${esc(t('table.severity'))}</th>
                <th class="px-gutter-lg py-gutter-md font-label text-label-md text-on-surface-variant">${esc(t('table.aiConfidence'))}</th>
                <th class="px-gutter-lg py-gutter-md font-label text-label-md text-on-surface-variant">${esc(t('table.status'))}</th>
                <th class="px-gutter-lg py-gutter-md font-label text-label-md text-on-surface-variant text-right">${esc(t('table.action'))}</th>
              </tr>
            </thead>
            <tbody id="dashboard-reports-tbody" class="divide-y divide-outline-variant">
              ${recentReports.slice(0, 6).map((r) => `
                <tr class="hover:bg-surface-container-low transition-colors duration-state-change">
                  <td class="px-gutter-lg py-gutter-md font-mono text-mono-sm text-on-surface tabular-nums">${esc(r.id)}</td>
                  <td class="px-gutter-lg py-gutter-md">
                    <p class="font-body text-body-md font-medium text-on-surface">${esc(r.road_name)}</p>
                    <p class="font-body text-label-sm text-on-surface-variant">${esc(r.neighborhood_name)}</p>
                  </td>
                  <td class="px-gutter-lg py-gutter-md font-body text-body-md text-on-surface-variant">${esc(tDamageLabel(r.damage_label))}</td>
                  <td class="px-gutter-lg py-gutter-md">${severityBadge(r.severity)}</td>
                  <td class="px-gutter-lg py-gutter-md font-mono text-mono-sm text-on-surface tabular-nums">${r.ai_confidence}%</td>
                  <td class="px-gutter-lg py-gutter-md">${statusLabel(r.status)}</td>
                  <td class="px-gutter-lg py-gutter-md text-right">
                    <button type="button" data-open-report="${esc(r.id)}" class="font-label text-label-md text-accent hover:underline">${esc(t('dash.inspect'))}</button>
                  </td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>
      </section>
    `;
  }

  function renderAIDetection(neighborhoods, currentScan) {
    return `
      <div class="grid grid-cols-1 lg:grid-cols-12 gap-gutter-lg">
        <!-- Upload & Metadata Controls -->
        <section class="lg:col-span-5 bg-surface rounded-md border border-outline-variant p-gutter-xl flex flex-col gap-gutter-lg">
          <div>
            <h2 class="font-headline text-title-lg text-on-surface">${esc(t('ai.scannerTitle'))}</h2>
            <p class="font-body text-body-sm text-on-surface-variant">${esc(t('ai.scannerSub'))}</p>
          </div>

          <form id="ai-scan-form" class="flex flex-col gap-gutter-md">
            <label for="ai-image-input" class="border-2 border-dashed border-outline-variant hover:border-accent rounded-md p-gutter-lg flex flex-col items-center justify-center gap-gutter-sm cursor-pointer bg-surface-container-low transition-colors">
              <div class="w-10 h-10 rounded-full bg-accent-container text-accent flex items-center justify-center">
                <i data-lucide="upload-cloud" class="w-5 h-5"></i>
              </div>
              <p class="font-label text-label-md text-on-surface text-center">${esc(t('ai.uploadPrompt'))}</p>
              <p id="ai-file-name" class="font-body text-label-sm text-on-surface-variant">${esc(t('ai.sampleHint'))}</p>
              <input type="file" id="ai-image-input" accept="image/*" class="hidden">
            </label>

            <div>
              <span class="block font-label text-label-sm text-on-surface-variant mb-1.5">${esc(t('ai.samplesTitle'))}</span>
              <div class="grid grid-cols-2 gap-gutter-sm">
                <button type="button" data-sample-preset="pothole" class="px-gutter-sm py-gutter-xs rounded border border-outline-variant hover:border-accent hover:bg-accent-container/30 text-left font-label text-label-sm text-on-surface">${esc(tDamageLabel('Deep Pothole'))} (Agaro Hwy)</button>
                <button type="button" data-sample-preset="alligator" class="px-gutter-sm py-gutter-xs rounded border border-outline-variant hover:border-accent hover:bg-accent-container/30 text-left font-label text-label-sm text-on-surface">${esc(tDamageLabel('Alligator Cracking'))} (Merkato)</button>
                <button type="button" data-sample-preset="drainage" class="px-gutter-sm py-gutter-xs rounded border border-outline-variant hover:border-accent hover:bg-accent-container/30 text-left font-label text-label-sm text-on-surface">${esc(tDamageLabel('Drainage Subsidence'))}</button>
                <button type="button" data-sample-preset="erosion" class="px-gutter-sm py-gutter-xs rounded border border-outline-variant hover:border-accent hover:bg-accent-container/30 text-left font-label text-label-sm text-on-surface">${esc(tDamageLabel('Edge Erosion'))} (Mendera)</button>
              </div>
            </div>

            <div>
              <label for="ai-road-name" class="block font-label text-label-md text-on-surface mb-1">${esc(t('ai.roadNameLabel'))}</label>
              <input type="text" id="ai-road-name" required value="Jimma–Agaro Hwy Km 3.1" class="w-full rounded border-outline-variant text-body-sm focus:border-accent focus:ring-accent">
            </div>

            <div class="grid grid-cols-1 sm:grid-cols-2 gap-gutter-md">
              <div>
                <label for="ai-neighborhood" class="block font-label text-label-md text-on-surface mb-1">${esc(t('ai.kebeleLabel'))}</label>
                <select id="ai-neighborhood" class="w-full rounded border-outline-variant text-body-sm focus:border-accent focus:ring-accent">
                  ${neighborhoods.map((n) => `<option value="${esc(n.id)}">${esc(n.name)}</option>`).join('')}
                </select>
              </div>
              <div>
                <label for="ai-traffic" class="block font-label text-label-md text-on-surface mb-1">${esc(t('ai.trafficLabel'))}</label>
                <select id="ai-traffic" class="w-full rounded border-outline-variant text-body-sm focus:border-accent focus:ring-accent">
                  <option value="High">${esc(tSev('High'))}</option>
                  <option value="Medium">${esc(tSev('Medium'))}</option>
                  <option value="Low">${esc(tSev('Low'))}</option>
                </select>
              </div>
            </div>

            <div>
              <label for="ai-notes" class="block font-label text-label-md text-on-surface mb-1">${esc(t('ai.notesLabel'))}</label>
              <textarea id="ai-notes" rows="2" placeholder="${esc(t('ai.notesPlaceholder'))}" class="w-full rounded border-outline-variant text-body-sm focus:border-accent focus:ring-accent"></textarea>
            </div>

            <button type="submit" id="ai-run-btn" class="w-full inline-flex items-center justify-center gap-gutter-sm px-gutter-lg py-gutter-sm rounded bg-accent text-on-accent hover:bg-primary font-label text-label-lg transition-colors">
              <i data-lucide="scan-line" class="w-4 h-4"></i>
              <span>${esc(t('ai.runScanBtn'))}</span>
            </button>
          </form>
        </section>

        <!-- Vision Canvas & Diagnostic Output -->
        <section class="lg:col-span-7 bg-surface rounded-md border border-outline-variant p-gutter-xl flex flex-col gap-gutter-lg">
          <div class="flex items-center justify-between">
            <div>
              <h2 class="font-headline text-title-lg text-on-surface">${esc(t('ai.canvasTitle'))}</h2>
              <p class="font-body text-body-sm text-on-surface-variant">${esc(t('ai.canvasSub'))}</p>
            </div>
            <span id="ai-model-tag" class="px-gutter-md py-gutter-xs rounded-full bg-surface-container font-mono text-label-sm text-on-surface-variant">RoadMind-Vision-v2.4</span>
          </div>

          <div id="ai-preview-stage" class="relative w-full h-72 rounded-md border border-outline-variant bg-primary/95 overflow-hidden flex items-center justify-center">
            <img id="ai-preview-img" alt="Road inspection preview" class="hidden w-full h-full object-cover">
            <div id="ai-bbox-layer" class="absolute inset-0 pointer-events-none"></div>
            <div id="ai-empty-placeholder" class="text-center px-gutter-xl text-on-primary/70 flex flex-col items-center gap-gutter-sm">
              <i data-lucide="camera" class="w-10 h-10 text-primary-container"></i>
              <p class="font-label text-label-lg text-on-primary">${esc(t('ai.emptyTitle'))}</p>
              <p class="font-body text-body-sm text-primary-container/80">${esc(t('ai.emptySub'))}</p>
            </div>
          </div>

          <div id="ai-results-panel" class="${currentScan ? '' : 'hidden'} flex flex-col gap-gutter-md border-t border-outline-variant pt-gutter-lg">
            ${currentScan ? renderAiResultCard(currentScan) : ''}
          </div>
        </section>
      </div>
    `;
  }

  function renderAiResultCard(scan) {
    const a = scan.analysis;
    const recText = (a.recommendationLocalized && a.recommendationLocalized[lang()]) || a.recommendation;
    return `
      <div class="flex flex-wrap items-center justify-between gap-gutter-md">
        <div class="flex items-center gap-gutter-md">
          ${severityBadge(a.severity)}
          <div>
            <p class="font-title text-title-md text-on-surface">${esc(tDamageLabel(a.damageLabel))} <span class="font-body text-body-sm text-on-surface-variant">(${esc(tDamageType(a.damageType))})</span></p>
            <p class="font-mono text-mono-sm text-on-surface-variant">${esc(t('table.aiConfidence'))}: ${a.aiConfidence}% • ${a.severityScore}/100</p>
          </div>
        </div>
        <span class="px-gutter-md py-gutter-xs rounded-full bg-accent-container text-on-accent-container font-mono text-mono-sm">${esc(t('table.priority'))} ${a.priorityScore}</span>
      </div>

      <div class="grid grid-cols-1 sm:grid-cols-3 gap-gutter-md">
        <div class="p-gutter-md rounded bg-surface-container-low border border-outline-variant">
          <span class="font-label text-label-sm text-on-surface-variant">${esc(t('ai.estArea'))}</span>
          <p class="font-display text-title-lg text-on-surface tabular-nums">${a.estimatedAreaM2} m²</p>
        </div>
        <div class="p-gutter-md rounded bg-surface-container-low border border-outline-variant">
          <span class="font-label text-label-sm text-on-surface-variant">${esc(t('ai.repairEst'))}</span>
          <p class="font-display text-title-lg text-on-surface tabular-nums">${formatEtb(a.estimatedCostEtb)}</p>
        </div>
        <div class="p-gutter-md rounded bg-surface-container-low border border-outline-variant">
          <span class="font-label text-label-sm text-on-surface-variant">${esc(t('ai.detectionsFound'))}</span>
          <p class="font-display text-title-lg text-on-surface tabular-nums">${a.boundingBoxes.length}</p>
        </div>
      </div>

      <div class="p-gutter-md rounded bg-accent-container/40 border border-accent/20">
        <p class="font-label text-label-md text-on-accent-container mb-1">${esc(t('ai.recTitle'))}</p>
        <p class="font-body text-body-sm text-on-surface">${esc(recText)}</p>
      </div>

      <div class="flex flex-wrap items-center justify-end gap-gutter-sm">
        <button type="button" id="ai-save-report-btn" class="inline-flex items-center gap-gutter-sm px-gutter-lg py-gutter-sm rounded bg-low text-white hover:opacity-90 font-label text-label-md">
          <i data-lucide="check-circle" class="w-4 h-4"></i>
          <span>${esc(t('ai.publishBtn'))}</span>
        </button>
      </div>
    `;
  }

  function renderReportsView(reports, neighborhoods, filters) {
    return `
      <section class="bg-surface rounded-md border border-outline-variant p-gutter-xl flex flex-col gap-gutter-lg">
        <div class="flex flex-wrap items-center justify-between gap-gutter-md">
          <div>
            <h2 class="font-headline text-title-lg text-on-surface">${esc(t('reportsPage.title'))}</h2>
            <p class="font-body text-body-sm text-on-surface-variant">${esc(t('reportsPage.subPrefix'))} (${reports.length} ${esc(t('reportsPage.matching'))})</p>
          </div>
          <div class="flex flex-wrap items-center gap-gutter-sm">
            <a href="/api/reports/export?format=csv" class="inline-flex items-center gap-gutter-xs px-gutter-md py-gutter-xs rounded border border-outline-variant hover:bg-surface-container-low font-label text-label-md text-on-surface">
              <i data-lucide="download" class="w-4 h-4"></i>
              <span>${esc(t('common.exportCsv'))}</span>
            </a>
            <a href="#ai-detection" data-nav="ai-detection" class="inline-flex items-center gap-gutter-xs px-gutter-md py-gutter-xs rounded bg-accent text-on-accent hover:bg-primary font-label text-label-md">
              <i data-lucide="plus" class="w-4 h-4"></i>
              <span>${esc(t('common.newAiScan'))}</span>
            </a>
          </div>
        </div>

        <!-- Filters Bar -->
        <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-gutter-sm">
          <input type="search" id="reports-filter-search" value="${esc(filters.search || '')}" placeholder="${esc(t('reportsPage.searchPlaceholder'))}" class="rounded border-outline-variant text-body-sm focus:border-accent focus:ring-accent">
          <select id="reports-filter-severity" class="rounded border-outline-variant text-body-sm focus:border-accent focus:ring-accent">
            <option value="All">${esc(t('common.allSeverities'))}</option>
            <option value="High" ${filters.severity === 'High' ? 'selected' : ''}>${esc(t('dash.highSeverity'))}</option>
            <option value="Medium" ${filters.severity === 'Medium' ? 'selected' : ''}>${esc(t('dash.mediumSeverity'))}</option>
            <option value="Low" ${filters.severity === 'Low' ? 'selected' : ''}>${esc(t('dash.lowSeverity'))}</option>
          </select>
          <select id="reports-filter-status" class="rounded border-outline-variant text-body-sm focus:border-accent focus:ring-accent">
            <option value="All">${esc(t('common.allStatuses'))}</option>
            ${['Pending Verification', 'Verified', 'Crew Assigned', 'In Progress', 'Repaired'].map((s) =>
              `<option value="${s}" ${filters.status === s ? 'selected' : ''}>${esc(tStatus(s))}</option>`
            ).join('')}
          </select>
          <select id="reports-filter-kebele" class="rounded border-outline-variant text-body-sm focus:border-accent focus:ring-accent">
            <option value="All">${esc(t('common.allKebeles'))}</option>
            ${neighborhoods.map((n) =>
              `<option value="${esc(n.id)}" ${filters.neighborhood === n.id ? 'selected' : ''}>${esc(n.name)}</option>`
            ).join('')}
          </select>
          <select id="reports-filter-sort" class="rounded border-outline-variant text-body-sm focus:border-accent focus:ring-accent">
            <option value="newest" ${filters.sort === 'newest' ? 'selected' : ''}>${esc(t('reportsPage.sortNewest'))}</option>
            <option value="priority" ${filters.sort === 'priority' ? 'selected' : ''}>${esc(t('reportsPage.sortPriority'))}</option>
            <option value="severity" ${filters.sort === 'severity' ? 'selected' : ''}>${esc(t('reportsPage.sortSeverity'))}</option>
          </select>
        </div>

        <div class="overflow-x-auto border border-outline-variant rounded">
          <table class="w-full text-left border-collapse">
            <thead>
              <tr class="bg-surface-container-low border-b border-outline-variant">
                <th class="px-gutter-md py-gutter-md font-label text-label-md text-on-surface-variant">${esc(t('table.reportId'))}</th>
                <th class="px-gutter-md py-gutter-md font-label text-label-md text-on-surface-variant">${esc(t('table.locationKebele'))}</th>
                <th class="px-gutter-md py-gutter-md font-label text-label-md text-on-surface-variant">${esc(t('table.defect'))}</th>
                <th class="px-gutter-md py-gutter-md font-label text-label-md text-on-surface-variant">${esc(t('table.severity'))}</th>
                <th class="px-gutter-md py-gutter-md font-label text-label-md text-on-surface-variant">${esc(t('table.priority'))}</th>
                <th class="px-gutter-md py-gutter-md font-label text-label-md text-on-surface-variant">${esc(t('table.estCost'))}</th>
                <th class="px-gutter-md py-gutter-md font-label text-label-md text-on-surface-variant">${esc(t('table.status'))}</th>
                <th class="px-gutter-md py-gutter-md font-label text-label-md text-on-surface-variant text-right">${esc(t('table.actions'))}</th>
              </tr>
            </thead>
            <tbody class="divide-y divide-outline-variant">
              ${reports.length ? reports.map((r) => `
                <tr class="hover:bg-surface-container-low transition-colors">
                  <td class="px-gutter-md py-gutter-md font-mono text-mono-sm text-on-surface tabular-nums">${esc(r.id)}</td>
                  <td class="px-gutter-md py-gutter-md">
                    <p class="font-body text-body-md font-medium text-on-surface">${esc(r.road_name)}</p>
                    <p class="font-body text-label-sm text-on-surface-variant">${esc(r.neighborhood_name)} • ${esc(r.source)}</p>
                  </td>
                  <td class="px-gutter-md py-gutter-md font-body text-body-sm text-on-surface-variant">${esc(tDamageLabel(r.damage_label))} (${r.ai_confidence}%)</td>
                  <td class="px-gutter-md py-gutter-md">${severityBadge(r.severity)}</td>
                  <td class="px-gutter-md py-gutter-md font-mono text-mono-sm tabular-nums">${r.priority_score}</td>
                  <td class="px-gutter-md py-gutter-md font-mono text-mono-sm tabular-nums">${formatEtb(r.estimated_cost_etb)}</td>
                  <td class="px-gutter-md py-gutter-md">${statusLabel(r.status)}</td>
                  <td class="px-gutter-md py-gutter-md text-right whitespace-nowrap">
                    <button type="button" data-open-report="${esc(r.id)}" class="font-label text-label-md text-accent hover:underline mr-3">${esc(t('dash.inspect'))}</button>
                    ${r.status !== 'Repaired' ? `<button type="button" data-dispatch-id="${esc(r.id)}" class="font-label text-label-md text-primary hover:underline">${esc(t('dash.dispatch'))}</button>` : ''}
                  </td>
                </tr>
              `).join('') : `
                <tr><td colspan="8" class="p-gutter-xl text-center text-on-surface-variant">${esc(t('common.noMatchingReports'))}</td></tr>
              `}
            </tbody>
          </table>
        </div>
      </section>
    `;
  }

  function renderMapView(reports, neighborhoods, activeSeverity) {
    return `
      <div class="grid grid-cols-1 lg:grid-cols-12 gap-gutter-lg">
        <section class="lg:col-span-8 bg-surface rounded-md border border-outline-variant p-gutter-xl flex flex-col gap-gutter-md">
          <div class="flex flex-wrap items-center justify-between gap-gutter-md">
            <div>
              <h2 class="font-headline text-title-lg text-on-surface">${esc(t('mapPage.title'))}</h2>
              <p class="font-body text-body-sm text-on-surface-variant">${esc(t('mapPage.sub'))}</p>
            </div>
            <div class="flex items-center gap-gutter-xs">
              ${['All', 'High', 'Medium', 'Low'].map((sev) => `
                <button type="button" data-map-severity="${sev}" class="px-gutter-md py-gutter-xs rounded-full font-label text-label-sm border ${activeSeverity === sev ? 'bg-primary text-on-primary border-primary' : 'border-outline-variant text-on-surface hover:bg-surface-container-low'}">
                  ${sev === 'All' ? esc(t('mapPage.all')) : esc(tSev(sev))}
                </button>
              `).join('')}
            </div>
          </div>

          <div id="leaflet-map" class="w-full h-[500px] rounded-md border border-outline-variant overflow-hidden bg-surface-container-low relative"></div>
        </section>

        <aside class="lg:col-span-4 bg-surface rounded-md border border-outline-variant p-gutter-xl flex flex-col gap-gutter-md">
          <h3 class="font-headline text-title-md text-on-surface">${esc(t('mapPage.sideTitle'))}</h3>
          <div id="map-selected-card" class="p-gutter-md rounded border border-outline-variant bg-surface-container-low">
            <p class="font-body text-body-sm text-on-surface-variant">${esc(t('mapPage.clickHint'))}</p>
          </div>
          <div class="border-t border-outline-variant pt-gutter-md flex flex-col gap-gutter-sm">
            <span class="font-label text-label-md text-on-surface-variant">${esc(t('mapPage.kebeleZones'))} (${neighborhoods.length})</span>
            ${neighborhoods.map((n) => {
              const count = reports.filter((r) => r.neighborhood_id === n.id && (activeSeverity === 'All' || r.severity === activeSeverity)).length;
              return `
                <button type="button" data-focus-kebele="${esc(n.id)}" class="p-gutter-sm rounded border border-outline-variant hover:border-accent flex items-center justify-between text-left transition-colors">
                  <div>
                    <p class="font-label text-label-md text-on-surface">${esc(n.name)}</p>
                    <p class="font-body text-label-sm text-on-surface-variant">${n.center_lat.toFixed(4)}°N, ${n.center_lng.toFixed(4)}°E</p>
                  </div>
                  <span class="px-gutter-sm py-0.5 rounded-full bg-surface-container font-mono text-mono-sm">${count}</span>
                </button>
              `;
            }).join('')}
          </div>
        </aside>
      </div>
    `;
  }

  function renderSeverityView(data) {
    const { severityDistribution, damageDistribution, settings } = data;
    return `
      <div class="grid grid-cols-1 lg:grid-cols-12 gap-gutter-lg">
        <section class="lg:col-span-5 bg-surface rounded-md border border-outline-variant p-gutter-xl flex flex-col gap-gutter-lg">
          <div>
            <h2 class="font-headline text-title-lg text-on-surface">${esc(t('severityPage.calibTitle'))}</h2>
            <p class="font-body text-body-sm text-on-surface-variant">${esc(t('severityPage.calibSub'))}</p>
          </div>

          <form id="severity-calib-form" class="flex flex-col gap-gutter-md">
            <div>
              <div class="flex justify-between font-label text-label-md mb-1">
                <span>${esc(t('severityPage.highCutoff'))}</span>
                <span id="sev-high-val" class="font-mono text-high">${settings.highSeverityThreshold}</span>
              </div>
              <input type="range" id="sev-high-range" min="65" max="95" value="${settings.highSeverityThreshold}" class="w-full accent-accent">
            </div>

            <div>
              <div class="flex justify-between font-label text-label-md mb-1">
                <span>${esc(t('severityPage.medCutoff'))}</span>
                <span id="sev-med-val" class="font-mono text-medium">${settings.mediumSeverityThreshold}</span>
              </div>
              <input type="range" id="sev-med-range" min="30" max="64" value="${settings.mediumSeverityThreshold}" class="w-full accent-accent">
            </div>

            <div>
              <div class="flex justify-between font-label text-label-md mb-1">
                <span>${esc(t('severityPage.drainageMult'))}</span>
                <span id="sev-drain-val" class="font-mono text-accent">${settings.drainageRiskFactor}x</span>
              </div>
              <input type="range" id="sev-drain-range" min="1.0" max="1.6" step="0.05" value="${settings.drainageRiskFactor}" class="w-full accent-accent">
            </div>

            <button type="submit" class="px-gutter-lg py-gutter-sm rounded bg-accent text-on-accent hover:bg-primary font-label text-label-md">
              ${esc(t('severityPage.applyBtn'))}
            </button>
          </form>
        </section>

        <section class="lg:col-span-7 bg-surface rounded-md border border-outline-variant p-gutter-xl flex flex-col gap-gutter-lg">
          <div>
            <h2 class="font-headline text-title-lg text-on-surface">${esc(t('severityPage.matrixTitle'))}</h2>
            <p class="font-body text-body-sm text-on-surface-variant">${esc(t('severityPage.matrixSubPrefix'))} ${severityDistribution.total} ${esc(t('severityPage.matrixSubSuffix'))}</p>
          </div>

          <div class="grid grid-cols-1 sm:grid-cols-3 gap-gutter-md">
            <div class="p-gutter-lg rounded-md bg-high-container/50 border border-high/20">
              <span class="font-label text-label-md text-on-high-container">${esc(t('severityPage.highRisk'))} (≥${settings.highSeverityThreshold})</span>
              <p class="font-display text-headline-lg text-high mt-1 tabular-nums">${severityDistribution.High.count}</p>
              <p class="font-body text-label-sm text-on-high-container">${severityDistribution.High.percentage}% ${esc(t('severityPage.ofNetwork'))}</p>
            </div>
            <div class="p-gutter-lg rounded-md bg-medium-container/60 border border-medium/20">
              <span class="font-label text-label-md text-on-medium-container">${esc(t('severityPage.medRisk'))} (${settings.mediumSeverityThreshold}–${Number(settings.highSeverityThreshold) - 1})</span>
              <p class="font-display text-headline-lg text-medium mt-1 tabular-nums">${severityDistribution.Medium.count}</p>
              <p class="font-body text-label-sm text-on-medium-container">${severityDistribution.Medium.percentage}% ${esc(t('severityPage.ofNetwork'))}</p>
            </div>
            <div class="p-gutter-lg rounded-md bg-low-container/50 border border-low/20">
              <span class="font-label text-label-md text-on-low-container">${esc(t('severityPage.lowRisk'))} (&lt;${settings.mediumSeverityThreshold})</span>
              <p class="font-display text-headline-lg text-low mt-1 tabular-nums">${severityDistribution.Low.count}</p>
              <p class="font-body text-label-sm text-on-low-container">${severityDistribution.Low.percentage}% ${esc(t('severityPage.ofNetwork'))}</p>
            </div>
          </div>

          <div class="divide-y divide-outline-variant border border-outline-variant rounded">
            ${damageDistribution.map((d) => `
              <div class="p-gutter-md flex items-center justify-between">
                <span class="font-body text-body-md font-medium text-on-surface">${esc(tDamageType(d.type))}</span>
                <div class="flex items-center gap-gutter-md">
                  <span class="font-mono text-mono-sm text-on-surface-variant">${d.count} ${esc(t('severityPage.reportsWord'))}</span>
                  <span class="px-gutter-sm py-0.5 rounded bg-surface-container font-mono text-label-sm">${d.percentage}%</span>
                </div>
              </div>
            `).join('')}
          </div>
        </section>
      </div>
    `;
  }

  function renderPriorityView(reports, workOrders) {
    const activeRanked = reports
      .filter((r) => r.status !== 'Repaired')
      .sort((a, b) => b.priority_score - a.priority_score);

    return `
      <div class="flex flex-col gap-gutter-xl">
        <section class="bg-surface rounded-md border border-outline-variant p-gutter-xl flex flex-col gap-gutter-md">
          <div class="flex flex-wrap items-center justify-between gap-gutter-md">
            <div>
              <h2 class="font-headline text-title-lg text-on-surface">${esc(t('priorityPage.title'))}</h2>
              <p class="font-body text-body-sm text-on-surface-variant">${esc(t('priorityPage.sub'))}</p>
            </div>
            <span class="px-gutter-md py-gutter-xs rounded-full bg-high-container text-on-high-container font-label text-label-md">${activeRanked.length} ${esc(t('priorityPage.activeSites'))}</span>
          </div>

          <div class="overflow-x-auto border border-outline-variant rounded">
            <table class="w-full text-left border-collapse">
              <thead>
                <tr class="bg-surface-container-low border-b border-outline-variant">
                  <th class="px-gutter-md py-gutter-md font-label text-label-md text-on-surface-variant">${esc(t('table.rank'))}</th>
                  <th class="px-gutter-md py-gutter-md font-label text-label-md text-on-surface-variant">${esc(t('table.locationKebele'))}</th>
                  <th class="px-gutter-md py-gutter-md font-label text-label-md text-on-surface-variant">${esc(t('priorityPage.defectArea'))}</th>
                  <th class="px-gutter-md py-gutter-md font-label text-label-md text-on-surface-variant">${esc(t('table.traffic'))}</th>
                  <th class="px-gutter-md py-gutter-md font-label text-label-md text-on-surface-variant">${esc(t('dash.scoreWord'))}</th>
                  <th class="px-gutter-md py-gutter-md font-label text-label-md text-on-surface-variant">${esc(t('priorityPage.estBudget'))}</th>
                  <th class="px-gutter-md py-gutter-md font-label text-label-md text-on-surface-variant">${esc(t('table.status'))}</th>
                  <th class="px-gutter-md py-gutter-md font-label text-label-md text-on-surface-variant text-right">${esc(t('dash.dispatch'))}</th>
                </tr>
              </thead>
              <tbody class="divide-y divide-outline-variant">
                ${activeRanked.map((r, i) => `
                  <tr class="hover:bg-surface-container-low">
                    <td class="px-gutter-md py-gutter-md font-mono text-mono-sm font-bold">#${i + 1}</td>
                    <td class="px-gutter-md py-gutter-md">
                      <p class="font-body text-body-md font-medium text-on-surface">${esc(r.road_name)}</p>
                      <p class="font-body text-label-sm text-on-surface-variant">${esc(r.id)} • ${esc(r.neighborhood_name)}</p>
                    </td>
                    <td class="px-gutter-md py-gutter-md font-body text-body-sm text-on-surface-variant">${esc(tDamageLabel(r.damage_label))} (${r.estimated_area_m2} m²)</td>
                    <td class="px-gutter-md py-gutter-md font-label text-label-sm">${esc(tSev(r.traffic_volume))}</td>
                    <td class="px-gutter-md py-gutter-md">
                      <span class="px-gutter-sm py-0.5 rounded-full ${r.priority_score >= 85 ? 'bg-high-container text-on-high-container' : 'bg-medium-container text-on-medium-container'} font-mono text-mono-sm">${r.priority_score}</span>
                    </td>
                    <td class="px-gutter-md py-gutter-md font-mono text-mono-sm tabular-nums">${formatEtb(r.estimated_cost_etb)}</td>
                    <td class="px-gutter-md py-gutter-md">${statusLabel(r.status)}</td>
                    <td class="px-gutter-md py-gutter-md text-right whitespace-nowrap">
                      <button type="button" data-dispatch-id="${esc(r.id)}" class="px-gutter-md py-gutter-xs rounded bg-primary text-on-primary hover:bg-accent font-label text-label-sm">${esc(t('common.dispatchCrew'))}</button>
                    </td>
                  </tr>
                `).join('')}
              </tbody>
            </table>
          </div>
        </section>

        <!-- Work Orders -->
        <section class="bg-surface rounded-md border border-outline-variant p-gutter-xl flex flex-col gap-gutter-md">
          <div>
            <h2 class="font-headline text-title-lg text-on-surface">${esc(t('priorityPage.workOrdersTitle'))}</h2>
            <p class="font-body text-body-sm text-on-surface-variant">${esc(t('priorityPage.workOrdersSub'))}</p>
          </div>
          <div class="grid grid-cols-1 md:grid-cols-2 gap-gutter-md">
            ${workOrders.map((wo) => `
              <article class="p-gutter-md rounded border border-outline-variant bg-surface-container-low flex flex-col gap-gutter-sm">
                <div class="flex items-center justify-between">
                  <span class="font-mono text-mono-sm text-accent">${esc(wo.id)} → ${esc(wo.report_id)}</span>
                  <span class="px-gutter-sm py-0.5 rounded-full font-label text-label-sm ${wo.status === 'Completed' ? 'bg-low-container text-on-low-container' : wo.status === 'In Progress' ? 'bg-medium-container text-on-medium-container' : 'bg-accent-container text-on-accent-container'}">${esc(tStatus(wo.status))}</span>
                </div>
                <p class="font-title text-title-md text-on-surface">${esc(wo.road_name)}</p>
                <p class="font-body text-body-sm text-on-surface-variant">${esc(wo.crew_name)} • ${esc(t('priorityPage.leadLabel'))} ${esc(wo.inspector_name || 'Assigned')}</p>
                <p class="font-body text-label-sm text-on-surface-variant">${esc(t('priorityPage.scheduledLabel'))} ${esc(wo.scheduled_date)} • ${esc(t('priorityPage.budgetLabel'))} <span class="font-mono">${formatEtb(wo.budget_etb)}</span></p>
                <div class="flex items-center gap-gutter-sm pt-gutter-xs">
                  ${wo.status === 'Scheduled' ? `<button type="button" data-wo-status="${esc(wo.id)}:In Progress" class="px-gutter-md py-gutter-xs rounded bg-medium text-white font-label text-label-sm">${esc(t('common.startWork'))}</button>` : ''}
                  ${wo.status !== 'Completed' ? `<button type="button" data-wo-status="${esc(wo.id)}:Completed" class="px-gutter-md py-gutter-xs rounded bg-low text-white font-label text-label-sm">${esc(t('common.markCompleted'))}</button>` : ''}
                </div>
              </article>
            `).join('')}
          </div>
        </section>
      </div>
    `;
  }

  function renderInspectorsView(inspectors, pendingReports) {
    return `
      <div class="flex flex-col gap-gutter-xl">
        <!-- Pending AI Verification Queue -->
        <section class="bg-surface rounded-md border border-outline-variant p-gutter-xl flex flex-col gap-gutter-md">
          <div class="flex items-center justify-between">
            <div>
              <h2 class="font-headline text-title-lg text-on-surface">${esc(t('inspectorsPage.queueTitle'))}</h2>
              <p class="font-body text-body-sm text-on-surface-variant">${esc(t('inspectorsPage.queueSub'))}</p>
            </div>
            <span class="px-gutter-md py-gutter-xs rounded-full bg-medium-container text-on-medium-container font-label text-label-md">${pendingReports.length} ${esc(t('inspectorsPage.awaitingReview'))}</span>
          </div>

          <div class="divide-y divide-outline-variant border border-outline-variant rounded">
            ${pendingReports.length ? pendingReports.map((r) => `
              <div class="p-gutter-md flex flex-col sm:flex-row sm:items-center justify-between gap-gutter-md">
                <div>
                  <div class="flex items-center gap-gutter-sm">
                    <span class="font-mono text-mono-sm text-accent">${esc(r.id)}</span>
                    ${severityBadge(r.severity)}
                    <span class="font-body text-label-sm text-on-surface-variant">${esc(r.source)} • ${r.ai_confidence}% AI</span>
                  </div>
                  <p class="font-title text-title-md text-on-surface mt-1">${esc(r.road_name)} (${esc(r.neighborhood_name)})</p>
                  <p class="font-body text-body-sm text-on-surface-variant">${esc(tDamageLabel(r.damage_label))} — ${esc(r.notes || '')}</p>
                </div>
                <div class="flex items-center gap-gutter-sm shrink-0">
                  <button type="button" data-open-report="${esc(r.id)}" class="px-gutter-md py-gutter-xs rounded border border-outline-variant font-label text-label-sm hover:bg-surface-container-low">${esc(t('dash.inspect'))}</button>
                  <button type="button" data-verify-report="${esc(r.id)}" class="px-gutter-md py-gutter-xs rounded bg-low text-white font-label text-label-sm hover:opacity-90">${esc(t('common.approveVerify'))}</button>
                </div>
              </div>
            `).join('') : `<p class="p-gutter-lg text-center text-on-surface-variant">${esc(t('common.allVerified'))}</p>`}
          </div>
        </section>

        <!-- Field Engineering Team -->
        <section class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-gutter-lg">
          ${inspectors.map((ins) => `
            <article class="bg-surface rounded-md border border-outline-variant p-gutter-xl flex flex-col gap-gutter-md">
              <div class="flex items-center justify-between">
                <div class="flex items-center gap-gutter-md">
                  <div class="w-11 h-11 rounded-full bg-primary text-on-primary flex items-center justify-center font-headline text-title-md">${esc(ins.initials)}</div>
                  <div>
                    <p class="font-title text-title-md text-on-surface">${esc(ins.name)}</p>
                    <p class="font-body text-label-sm text-on-surface-variant">${esc(ins.role)}</p>
                  </div>
                </div>
                <span class="px-gutter-sm py-0.5 rounded-full text-label-sm font-label ${ins.status === 'On Dispatch' ? 'bg-medium-container text-on-medium-container' : 'bg-low-container text-on-low-container'}">${esc(ins.status)}</span>
              </div>
              <div class="grid grid-cols-3 gap-gutter-sm pt-gutter-sm border-t border-outline-variant text-center">
                <div>
                  <p class="font-mono text-title-md text-on-surface">${ins.activeAssignments}</p>
                  <p class="font-body text-label-sm text-on-surface-variant">${esc(t('inspectorsPage.activeWord'))}</p>
                </div>
                <div>
                  <p class="font-mono text-title-md text-high">${ins.urgentAssignments}</p>
                  <p class="font-body text-label-sm text-on-surface-variant">${esc(t('inspectorsPage.urgentWord'))}</p>
                </div>
                <div>
                  <p class="font-mono text-title-md text-low">${ins.completed_inspections}</p>
                  <p class="font-body text-label-sm text-on-surface-variant">${esc(t('inspectorsPage.verifiedWord'))}</p>
                </div>
              </div>
              <p class="font-body text-label-sm text-on-surface-variant">${esc(t('inspectorsPage.zoneWord'))} <strong class="text-on-surface">${esc(ins.assigned_kebele)}</strong> • ${esc(ins.phone)}</p>
            </article>
          `).join('')}
        </section>
      </div>
    `;
  }

  function renderAnalyticsView(analytics) {
    const maxVal = Math.max(20, ...analytics.weeklySeries.map((w) => Math.max(w.detected, w.repaired)));
    return `
      <div class="flex flex-col gap-gutter-xl">
        <section class="grid grid-cols-1 md:grid-cols-3 gap-gutter-lg">
          <article class="bg-surface rounded-md border border-outline-variant p-gutter-xl">
            <span class="font-label text-label-md text-on-surface-variant">${esc(t('analyticsPage.backlogTitle'))}</span>
            <p class="font-display text-headline-lg text-on-surface mt-1 tabular-nums">${formatEtb(analytics.totalEstimatedBudgetEtb)}</p>
            <span class="font-body text-label-sm text-on-surface-variant">${esc(t('analyticsPage.backlogSub'))}</span>
          </article>
          <article class="bg-surface rounded-md border border-outline-variant p-gutter-xl">
            <span class="font-label text-label-md text-on-surface-variant">${esc(t('analyticsPage.allocatedTitle'))}</span>
            <p class="font-display text-headline-lg text-accent mt-1 tabular-nums">${formatEtb(analytics.allocatedWorkOrderBudgetEtb)}</p>
            <span class="font-body text-label-sm text-on-surface-variant">${esc(t('analyticsPage.allocatedSub'))}</span>
          </article>
          <article class="bg-surface rounded-md border border-outline-variant p-gutter-xl">
            <span class="font-label text-label-md text-on-surface-variant">${esc(t('analyticsPage.damagedAreaTitle'))}</span>
            <p class="font-display text-headline-lg text-on-surface mt-1 tabular-nums">${analytics.totalDamagedAreaM2} m²</p>
            <span class="font-body text-label-sm text-on-surface-variant">${esc(t('analyticsPage.damagedAreaSub'))}</span>
          </article>
        </section>

        <section class="bg-surface rounded-md border border-outline-variant p-gutter-xl flex flex-col gap-gutter-lg">
          <div class="flex flex-wrap items-center justify-between gap-gutter-md">
            <div>
              <h2 class="font-headline text-title-lg text-on-surface">${esc(t('analyticsPage.trendTitle'))}</h2>
              <p class="font-body text-body-sm text-on-surface-variant">${esc(t('analyticsPage.trendSub'))}</p>
            </div>
            <div class="flex items-center gap-gutter-sm">
              <a href="/api/reports/export?format=csv" class="px-gutter-md py-gutter-xs rounded border border-outline-variant font-label text-label-md hover:bg-surface-container-low">${esc(t('common.exportCsv'))}</a>
              <a href="/api/reports/export?format=json" class="px-gutter-md py-gutter-xs rounded bg-primary text-on-primary font-label text-label-md hover:bg-accent">${esc(t('common.exportJson'))}</a>
            </div>
          </div>

          <div class="grid grid-cols-4 gap-gutter-lg items-end h-52 pt-gutter-lg border-b border-outline-variant pb-gutter-md">
            ${analytics.weeklySeries.map((w) => `
              <div class="flex flex-col items-center gap-gutter-sm h-full justify-end">
                <div class="flex items-end gap-2 h-36">
                  <div class="w-7 rounded-t bg-accent" style="height: ${Math.round((w.detected / maxVal) * 100)}%" title="Detected: ${w.detected}"></div>
                  <div class="w-7 rounded-t bg-low" style="height: ${Math.round((w.repaired / maxVal) * 100)}%" title="Repaired: ${w.repaired}"></div>
                </div>
                <span class="font-mono text-mono-sm text-on-surface-variant">${esc(w.week)} (${w.detected}/${w.repaired})</span>
              </div>
            `).join('')}
          </div>
          <div class="flex items-center gap-gutter-lg font-label text-label-sm text-on-surface-variant">
            <span class="flex items-center gap-2"><span class="w-3 h-3 rounded bg-accent"></span> ${esc(t('analyticsPage.detectedLegend'))}</span>
            <span class="flex items-center gap-2"><span class="w-3 h-3 rounded bg-low"></span> ${esc(t('analyticsPage.repairedLegend'))}</span>
          </div>
        </section>

        <section class="bg-surface rounded-md border border-outline-variant overflow-hidden">
          <div class="p-gutter-xl border-b border-outline-variant">
            <h2 class="font-headline text-title-lg text-on-surface">${esc(t('analyticsPage.matrixTitle'))}</h2>
          </div>
          <div class="overflow-x-auto">
            <table class="w-full text-left border-collapse">
              <thead>
                <tr class="bg-surface-container-low border-b border-outline-variant">
                  <th class="px-gutter-lg py-gutter-md font-label text-label-md text-on-surface-variant">${esc(t('analyticsPage.kebeleCol'))}</th>
                  <th class="px-gutter-lg py-gutter-md font-label text-label-md text-on-surface-variant">${esc(t('analyticsPage.totalCol'))}</th>
                  <th class="px-gutter-lg py-gutter-md font-label text-label-md text-on-surface-variant">${esc(tSev('High'))}</th>
                  <th class="px-gutter-lg py-gutter-md font-label text-label-md text-on-surface-variant">${esc(tSev('Medium'))}</th>
                  <th class="px-gutter-lg py-gutter-md font-label text-label-md text-on-surface-variant">${esc(tSev('Low'))}</th>
                  <th class="px-gutter-lg py-gutter-md font-label text-label-md text-on-surface-variant">${esc(t('analyticsPage.repairedCol'))}</th>
                  <th class="px-gutter-lg py-gutter-md font-label text-label-md text-on-surface-variant text-right">${esc(t('analyticsPage.openCostCol'))}</th>
                </tr>
              </thead>
              <tbody class="divide-y divide-outline-variant">
                ${analytics.byNeighborhood.map((n) => `
                  <tr>
                    <td class="px-gutter-lg py-gutter-md font-title text-title-md text-on-surface">${esc(n.name)}</td>
                    <td class="px-gutter-lg py-gutter-md font-mono text-mono-sm">${n.total}</td>
                    <td class="px-gutter-lg py-gutter-md font-mono text-mono-sm text-high">${n.high}</td>
                    <td class="px-gutter-lg py-gutter-md font-mono text-mono-sm text-medium">${n.medium}</td>
                    <td class="px-gutter-lg py-gutter-md font-mono text-mono-sm text-low">${n.low}</td>
                    <td class="px-gutter-lg py-gutter-md font-mono text-mono-sm">${n.repaired}</td>
                    <td class="px-gutter-lg py-gutter-md font-mono text-mono-sm text-right">${formatEtb(n.estimatedCostEtb)}</td>
                  </tr>
                `).join('')}
              </tbody>
            </table>
          </div>
        </section>
      </div>
    `;
  }

  function renderCitizenMobileView(neighborhoods, lastCitizenResult) {
    return `
      <div class="grid grid-cols-1 lg:grid-cols-12 gap-gutter-xl items-start">
        <!-- Mobile Phone Frame -->
        <div class="lg:col-span-5 flex justify-center">
          <div class="w-full max-w-[390px] bg-primary rounded-[36px] p-3 shadow-2xl border-4 border-primary">
            <div class="bg-background rounded-[28px] overflow-hidden flex flex-col min-h-[640px]">
              <div class="bg-primary text-on-primary px-5 py-4 flex items-center justify-between">
                <div>
                  <span class="font-headline text-title-md block">${esc(t('citizen.appTitle'))}</span>
                  <span class="font-label text-label-sm text-primary-container">${esc(t('citizen.appSub'))}</span>
                </div>
                <span class="px-2.5 py-0.5 rounded-full bg-accent text-on-accent font-label text-label-sm">${esc(t('citizen.liveSync'))}</span>
              </div>

              <form id="citizen-submit-form" class="p-4 flex flex-col gap-3 flex-1">
                <div>
                  <label class="block font-label text-label-sm text-on-surface mb-1">${esc(t('citizen.roadLabel'))}</label>
                  <input type="text" id="cit-road-name" required placeholder="${esc(t('citizen.roadPlaceholder'))}" class="w-full rounded border-outline-variant text-body-sm">
                </div>
                <div>
                  <label class="block font-label text-label-sm text-on-surface mb-1">${esc(t('citizen.kebeleLabel'))}</label>
                  <select id="cit-kebele" class="w-full rounded border-outline-variant text-body-sm">
                    ${neighborhoods.map((n) => `<option value="${esc(n.id)}">${esc(n.name)}</option>`).join('')}
                  </select>
                </div>
                <div>
                  <label class="block font-label text-label-sm text-on-surface mb-1">${esc(t('citizen.nameLabel'))}</label>
                  <input type="text" id="cit-reporter" value="Gemechu B. (Resident)" class="w-full rounded border-outline-variant text-body-sm">
                </div>
                <div>
                  <label class="block font-label text-label-sm text-on-surface mb-1">${esc(t('citizen.photoLabel'))}</label>
                  <input type="file" id="cit-image" accept="image/*" class="w-full text-label-sm text-on-surface-variant file:mr-3 file:py-1.5 file:px-3 file:rounded file:border-0 file:bg-accent-container file:text-on-accent-container file:font-label">
                </div>
                <div>
                  <label class="block font-label text-label-sm text-on-surface mb-1">${esc(t('citizen.descLabel'))}</label>
                  <textarea id="cit-notes" rows="3" placeholder="${esc(t('citizen.descPlaceholder'))}" class="w-full rounded border-outline-variant text-body-sm"></textarea>
                </div>
                <button type="submit" class="mt-auto w-full py-2.5 rounded bg-accent text-on-accent hover:bg-primary font-label text-label-lg">
                  ${esc(t('citizen.submitBtn'))}
                </button>
              </form>
            </div>
          </div>
        </div>

        <!-- Live Result & Citizen Tracking -->
        <div class="lg:col-span-7 flex flex-col gap-gutter-lg">
          <section class="bg-surface rounded-md border border-outline-variant p-gutter-xl flex flex-col gap-gutter-md">
            <h2 class="font-headline text-title-lg text-on-surface">${esc(t('citizen.trackTitle'))}</h2>
            <p class="font-body text-body-sm text-on-surface-variant">${esc(t('citizen.trackSub'))}</p>
            <form id="citizen-track-form" class="flex gap-gutter-sm">
              <input type="text" id="cit-track-input" value="${esc(lastCitizenResult?.trackingId || 'RM-JM-4092')}" placeholder="RM-JM-4092" class="flex-1 rounded border-outline-variant font-mono text-body-sm">
              <button type="submit" class="px-gutter-lg py-gutter-sm rounded bg-primary text-on-primary hover:bg-accent font-label text-label-md">${esc(t('citizen.trackBtn'))}</button>
            </form>
            <div id="citizen-track-result"></div>
          </section>

          ${lastCitizenResult ? `
            <section class="bg-low-container/40 rounded-md border border-low/30 p-gutter-xl flex flex-col gap-gutter-sm">
              <div class="flex items-center justify-between">
                <span class="font-label text-label-md text-on-low-container">${esc(t('citizen.triagedBanner'))}</span>
                <span class="font-mono text-mono-sm font-bold text-on-surface">${esc(lastCitizenResult.trackingId)}</span>
              </div>
              <p class="font-body text-body-sm text-on-surface">
                <strong>${esc(tDamageLabel(lastCitizenResult.analysis.damageLabel))}</strong> (${esc(tSev(lastCitizenResult.analysis.severity))}, ${lastCitizenResult.analysis.aiConfidence}% AI)
              </p>
            </section>
          ` : ''}
        </div>
      </div>
    `;
  }

  return {
    esc,
    t,
    tSev,
    tStatus,
    tDamageType,
    tDamageLabel,
    formatEtb,
    severityBadge,
    statusLabel,
    renderDashboard,
    renderAIDetection,
    renderAiResultCard,
    renderReportsView,
    renderMapView,
    renderSeverityView,
    renderPriorityView,
    renderInspectorsView,
    renderAnalyticsView,
    renderCitizenMobileView,
  };
})();
