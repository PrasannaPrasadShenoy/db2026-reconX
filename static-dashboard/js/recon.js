// Recon page — run recon job, view breaks, resolve breaks
// API base: http://localhost:8081/api  (falls back to demo data when unreachable)
(function () {
  const API = 'http://localhost:8081/api/v1/recon';

  // DOM refs
  const form          = document.getElementById('recon-form');
  const runBtn        = document.getElementById('run-btn');
  const jobBanner     = document.getElementById('job-banner');
  const jobLabel      = document.getElementById('job-label');
  const jobIdEl       = document.getElementById('job-id');
  const jobStatusBadge = document.getElementById('job-status-badge');
  const resultsSection = document.getElementById('results-section');
  const resultsTbody  = document.getElementById('breaks-tbody');
  const resultsCount  = document.getElementById('results-count');

  // modal refs
  const modal          = document.getElementById('resolve-modal');
  const modalBreakInfo = document.getElementById('modal-break-info');
  const resolveNote    = document.getElementById('resolve-note');
  const confirmBtn     = document.getElementById('confirm-resolve');
  const cancelBtn      = document.getElementById('cancel-resolve');

  // in-memory breaks (allows local resolve when backend is absent)
  let breaks = [];
  let pendingResolveId = null;

  // ---------- demo data (used when backend is not running) ----------
  const DEMO_BREAKS = [
    { id: 1, tradeId: 101, discrepancyType: 'PRICE_MISMATCH',    status: 'OPEN',     detectedAt: '2026-06-03T08:12:00Z', resolvedAt: null, resolutionNote: null },
    { id: 2, tradeId: 204, discrepancyType: 'QUANTITY_MISMATCH', status: 'OPEN',     detectedAt: '2026-06-03T08:14:30Z', resolvedAt: null, resolutionNote: null },
    { id: 3, tradeId: 317, discrepancyType: 'MISSING_TRADE',     status: 'RESOLVED', detectedAt: '2026-06-03T07:55:00Z', resolvedAt: '2026-06-03T09:00:00Z', resolutionNote: 'Confirmed with counterparty — duplicate booking removed.' },
    { id: 4, tradeId: 422, discrepancyType: 'SETTLEMENT_FAIL',   status: 'OPEN',     detectedAt: '2026-06-03T08:20:00Z', resolvedAt: null, resolutionNote: null },
  ];

  // ---------- helpers ----------
  function escapeHtml(s) {
    if (s == null) return '';
    return String(s)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }

  function fmtDate(iso) {
    if (!iso) return '—';
    return new Date(iso).toLocaleString('en-GB', { dateStyle: 'short', timeStyle: 'short' });
  }

  function breakStatusClass(status) {
    return status === 'RESOLVED' ? 'status--matched' : 'status--break';
  }

  // ---------- render ----------
  function renderBreaks() {
    const open     = breaks.filter(b => b.status === 'OPEN').length;
    const resolved = breaks.filter(b => b.status === 'RESOLVED').length;
    resultsCount.textContent = `${breaks.length} break${breaks.length !== 1 ? 's' : ''} — ${open} open, ${resolved} resolved`;

    resultsTbody.innerHTML = breaks.map(b => `
      <tr data-id="${b.id}">
        <td>${escapeHtml(b.id)}</td>
        <td>${escapeHtml(b.tradeId)}</td>
        <td><code>${escapeHtml(b.discrepancyType)}</code></td>
        <td><span class="status-badge ${breakStatusClass(b.status)}">${escapeHtml(b.status)}</span></td>
        <td>${fmtDate(b.detectedAt)}</td>
        <td>${fmtDate(b.resolvedAt)}</td>
        <td>
          ${b.status === 'OPEN'
            ? `<button class="btn btn--sm resolve-btn" data-id="${b.id}" data-trade="${escapeHtml(b.tradeId)}" data-type="${escapeHtml(b.discrepancyType)}">Resolve</button>`
            : `<span class="resolution-note" title="${escapeHtml(b.resolutionNote)}">${escapeHtml(b.resolutionNote) || '—'}</span>`
          }
        </td>
      </tr>`).join('');

    resultsSection.hidden = false;

    // wire resolve buttons
    resultsTbody.querySelectorAll('.resolve-btn').forEach(btn => {
      btn.addEventListener('click', () => openModal(
        Number(btn.dataset.id), btn.dataset.trade, btn.dataset.type
      ));
    });
  }

  // ---------- run recon ----------
  form.addEventListener('submit', async e => {
    e.preventDefault();
    const from           = document.getElementById('from-date').value;
    const to             = document.getElementById('to-date').value;
    const counterpartyRaw = document.getElementById('counterparty').value;

    if (!from || !to) {
      alert('Please fill in both From and To dates.');
      return;
    }

    runBtn.disabled = true;
    runBtn.textContent = 'Running…';
    jobBanner.hidden = false;
    jobLabel.textContent = 'Job: ';
    jobIdEl.textContent = '—';
    jobStatusBadge.textContent = 'QUEUED';
    jobStatusBadge.className = 'status-badge status--pending';

    const body = { from, to };
    if (counterpartyRaw) body.counterpartyId = Number(counterpartyRaw);

    let jobId;
    try {
      const res = await fetch(`${API}/run`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });
      if (!res.ok) throw new Error('HTTP ' + res.status);
      const data = await res.json();
      jobId = data.jobId;
      jobStatusBadge.textContent = data.status || 'QUEUED';
    } catch {
      // backend not reachable — generate a demo jobId
      jobId = 'demo-' + Math.random().toString(36).slice(2, 10);
      jobStatusBadge.textContent = 'QUEUED (demo)';
    }

    jobIdEl.textContent = jobId;
    jobStatusBadge.className = 'status-badge status--pending';
    runBtn.disabled = false;
    runBtn.textContent = 'Run Recon';

    await loadResults(jobId);
  });

  // ---------- load results ----------
  async function loadResults(jobId) {
    try {
      const res = await fetch(`${API}/jobs/${encodeURIComponent(jobId)}/results`);
      if (!res.ok) throw new Error('HTTP ' + res.status);
      const data = await res.json();
      // real API returns empty list when job is still in progress; use demo if empty
      breaks = (data && data.length > 0) ? data : DEMO_BREAKS;
    } catch {
      breaks = DEMO_BREAKS;
    }
    renderBreaks();
  }

  // ---------- resolve modal ----------
  function openModal(id, tradeId, discrepancyType) {
    pendingResolveId = id;
    resolveNote.value = '';
    modalBreakInfo.textContent = `Break #${id} — Trade ${tradeId} (${discrepancyType})`;
    modal.hidden = false;
    resolveNote.focus();
  }

  function closeModal() {
    modal.hidden = true;
    pendingResolveId = null;
    resolveNote.value = '';
  }

  cancelBtn.addEventListener('click', closeModal);

  modal.addEventListener('click', e => {
    if (e.target === modal) closeModal(); // click outside closes
  });

  document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && !modal.hidden) closeModal();
  });

  confirmBtn.addEventListener('click', async () => {
    const id   = pendingResolveId;
    const note = resolveNote.value.trim();
    if (!note) { resolveNote.focus(); return; }

    confirmBtn.disabled = true;
    confirmBtn.textContent = 'Saving…';

    try {
      const res = await fetch(`${API}/results/${id}/resolve`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ note }),
      });
      if (!res.ok) throw new Error('HTTP ' + res.status);
      const updated = await res.json();
      // replace the break in local array
      breaks = breaks.map(b => b.id === id ? updated : b);
    } catch {
      // backend absent — resolve locally
      breaks = breaks.map(b => b.id === id
        ? { ...b, status: 'RESOLVED', resolvedAt: new Date().toISOString(), resolutionNote: note }
        : b
      );
    }

    confirmBtn.disabled = false;
    confirmBtn.textContent = 'Confirm Resolve';
    closeModal();
    renderBreaks();
  });

  // ---------- default date range (today) ----------
  const today = new Date().toISOString().slice(0, 10);
  document.getElementById('from-date').value = today;
  document.getElementById('to-date').value   = today;
})();
