// TICKET-ADV106 — sortable columns, resizable columns, frozen header
(function () {
  const table = document.getElementById('trades-table');
  const tbody = document.getElementById('trades-tbody');
  const countEl = document.getElementById('trades-count');
  if (!table || !tbody) return;

  let rows = []; // canonical data array — sort operates on this, not the DOM

  // ---------- demo seed data (used when backend is not running) ----------
  const DEMO_ROWS = [
    { tradeRef: 'EQU-20260603-0001', symbol: 'SAP.DE',   quantity: 1000,      price: 125.50,  status: 'MATCHED'   },
    { tradeRef: 'FX-20260603-0001',  symbol: 'EUR/USD',  quantity: 1000000,   price: 1.0852,  status: 'PENDING'   },
    { tradeRef: 'EQU-20260603-0002', symbol: 'AAPL',     quantity: 500,       price: 178.20,  status: 'BREAK'     },
    { tradeRef: 'EQU-20260603-0003', symbol: 'MSFT',     quantity: 250,       price: 412.30,  status: 'MATCHED'   },
    { tradeRef: 'FX-20260603-0002',  symbol: 'GBP/USD',  quantity: 500000,    price: 1.2741,  status: 'MATCHED'   },
    { tradeRef: 'EQU-20260603-0004', symbol: 'NVDA',     quantity: 100,       price: 875.60,  status: 'BREAK'     },
    { tradeRef: 'EQU-20260603-0005', symbol: 'ASML.AS',  quantity: 75,        price: 923.40,  status: 'MATCHED'   },
    { tradeRef: 'FX-20260603-0003',  symbol: 'USD/JPY',  quantity: 2000000,   price: 149.82,  status: 'PENDING'   },
    { tradeRef: 'EQU-20260603-0006', symbol: 'GOOGL',    quantity: 300,       price: 172.50,  status: 'MATCHED'   },
    { tradeRef: 'EQU-20260603-0007', symbol: 'DB.DE',    quantity: 800,       price: 14.32,   status: 'BREAK'     },
  ];

  // ---------- helpers ----------
  function escapeHtml(s) {
    return String(s)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  const fmtQty   = new Intl.NumberFormat('en-US');
  const fmtPrice = new Intl.NumberFormat('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 4 });

  function statusClass(status) {
    switch ((status || '').toUpperCase()) {
      case 'MATCHED':   return 'status--matched';
      case 'BREAK':     return 'status--break';
      default:          return 'status--pending';
    }
  }

  // ---------- render ----------
  function renderRows() {
    tbody.innerHTML = rows.map(r => `
      <tr>
        <td>${escapeHtml(r.tradeRef)}</td>
        <td>${escapeHtml(r.symbol)}</td>
        <td class="num">${fmtQty.format(r.quantity)}</td>
        <td class="num">${fmtPrice.format(r.price)}</td>
        <td><span class="status-badge ${statusClass(r.status)}">${escapeHtml(r.status)}</span></td>
      </tr>`).join('');
    if (countEl) countEl.textContent = `${rows.length} trade${rows.length !== 1 ? 's' : ''}`;
  }

  // ---------- sortable columns ----------
  table.querySelectorAll('thead th').forEach(th => {
    th.addEventListener('click', e => {
      if (e.target.classList.contains('resize-handle')) return; // ignore resize clicks

      const col  = th.dataset.col;
      const type = th.dataset.type || 'string';
      const cur  = th.getAttribute('aria-sort');
      const dir  = cur === 'ascending' ? 'descending' : 'ascending';

      // clear all, then set this one
      table.querySelectorAll('thead th').forEach(o => o.setAttribute('aria-sort', 'none'));
      th.setAttribute('aria-sort', dir);

      const mult = dir === 'ascending' ? 1 : -1;
      rows.sort((a, b) => {
        const av = a[col], bv = b[col];
        if (type === 'number') return (Number(av) - Number(bv)) * mult;
        return String(av).localeCompare(String(bv)) * mult;
      });
      renderRows();
    });
  });

  // ---------- resizable columns ----------
  table.querySelectorAll('.resize-handle').forEach(handle => {
    handle.addEventListener('mousedown', e => {
      e.preventDefault();
      e.stopPropagation(); // prevent the th click handler from firing

      const th         = handle.closest('th');
      const startX     = e.clientX;
      const startWidth = th.offsetWidth;

      // Attach to document so drag survives leaving the handle
      function onMove(ev) {
        th.style.width = Math.max(60, startWidth + ev.clientX - startX) + 'px';
      }
      function onUp() {
        document.removeEventListener('mousemove', onMove);
        document.removeEventListener('mouseup',   onUp);
      }
      document.addEventListener('mousemove', onMove);
      document.addEventListener('mouseup',   onUp);
    });
  });

  // ---------- initial data load ----------
  fetch('/api/v1/trades?size=200')
    .then(r => {
      if (!r.ok) throw new Error('API returned ' + r.status);
      return r.json();
    })
    .then(data => {
      rows = data.content || data;
      renderRows();
    })
    .catch(() => {
      // Backend not running — fall back to demo seed data
      rows = DEMO_ROWS;
      renderRows();
    });
})();
