/* ===========================
   analyses.js — Analyses list page logic
   =========================== */

const Analyses = (() => {
  let cache = [];

  async function fetchAll() {
    const { ok, data } = await Api.get('/api/analysis');
    if (!ok) return cache;
    cache = data;
    return data;
  }

  function getCache() {
    return cache;
  }

  function renderList(analyses) {
    const el = document.getElementById('analyses-list');

    if (!analyses.length) {
      el.innerHTML = `
        <div class="empty">
          <div class="empty-icon">📂</div>
          <div class="empty-text">Nenhuma análise ainda. Faça um upload para começar.</div>
        </div>`;
      return;
    }

    el.innerHTML = analyses.map(a => `
      <div class="analysis-item" onclick="Detail.open('${a.id}')">
        <div class="analysis-period">${UI.MONTHS[a.month - 1]}/${a.year}</div>
        <div class="analysis-meta">
          <div>${UI.statusBadge(a.status)}</div>
          <div class="analysis-counts">
            Receitas: ${UI.formatMoney(a.totalIncome)} &nbsp;·&nbsp; Despesas: ${UI.formatMoney(a.totalExpenses)}
          </div>
        </div>
        <span style="color:var(--muted); font-size:18px;">›</span>
      </div>
    `).join('');
  }

  async function load() {
    const analyses = await fetchAll();
    renderList(analyses);
  }

  return { fetchAll, getCache, renderList, load };
})();
