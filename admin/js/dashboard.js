/* ===========================
   dashboard.js — Dashboard page logic
   =========================== */

const Dashboard = (() => {
  function updateStats(analyses) {
    document.getElementById('stat-total').textContent = analyses.length;
    document.getElementById('stat-pending').textContent = analyses.filter(a => a.status === 'AWAITING_REVIEW').length;
    document.getElementById('stat-done').textContent = analyses.filter(a => a.status === 'COMPLETED').length;
    document.getElementById('stat-proc').textContent = analyses.filter(a => ['PENDING', 'RUNNING'].includes(a.status)).length;
  }

  function renderRecent(analyses) {
    const el = document.getElementById('dash-recent');
    const recent = analyses.slice(0, 5);

    if (!recent.length) {
      el.innerHTML = '<div class="empty"><div class="empty-text">Nenhuma análise ainda.</div></div>';
      return;
    }

    el.innerHTML = `
      <table>
        <thead><tr>
          <th>Período</th><th>Status</th><th>Transações</th><th>Saldo</th><th></th>
        </tr></thead>
        <tbody>
          ${recent.map(a => `
            <tr style="cursor:pointer;" onclick="Detail.open('${a.id}')">
              <td class="text-mono">${UI.MONTHS[a.month - 1]}/${a.year}</td>
              <td>${UI.statusBadge(a.status)}</td>
              <td class="text-muted">${a.transactionCount ?? '—'}</td>
              <td class="${(a.totalIncome - a.totalExpenses) >= 0 ? 'green' : 'red'}" style="font-family:var(--mono);">${UI.formatMoney(a.totalIncome - a.totalExpenses)}</td>
              <td style="color:var(--muted);">›</td>
            </tr>
          `).join('')}
        </tbody>
      </table>`;
  }

  async function load() {
    const analyses = await Analyses.fetchAll();
    updateStats(analyses);
    renderRecent(analyses);
  }

  return { load, updateStats, renderRecent };
})();
