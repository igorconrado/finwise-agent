/* ===========================
   detail.js — Analysis detail page logic
   =========================== */

const Detail = (() => {
  let activeId = null;

  async function open(id) {
    activeId = id;
    await App.navigate('detail');

    const el = document.getElementById('detail-content');
    el.innerHTML = '<div class="loading"><div class="spinner"></div> Carregando análise...</div>';
    UI.hideAlert('detail-alert');

    const { ok, data } = await Api.get(`/api/analysis/${id}`);
    if (!ok) {
      el.innerHTML = '<div class="alert alert-danger">Erro ao carregar análise.</div>';
      return;
    }

    render(data);
  }

  function render(a) {
    const title = `${UI.MONTHS[a.month - 1]}/${a.year}`;
    document.getElementById('detail-title').textContent = `Análise · ${title}`;
    document.getElementById('detail-sub').textContent = `ID: ${a.id}`;

    const balance = a.totalIncome - a.totalExpenses;
    const balClass = balance >= 0 ? 'green' : 'red';

    let html = `
      <div class="stats-grid">
        <div class="stat-card"><div class="stat-label">Status</div><div class="stat-value" style="font-size:16px;margin-top:8px;">${UI.statusBadge(a.status)}</div></div>
        <div class="stat-card"><div class="stat-label">Receitas</div><div class="stat-value green" style="font-size:18px;">${UI.formatMoney(a.totalIncome)}</div></div>
        <div class="stat-card"><div class="stat-label">Despesas</div><div class="stat-value red" style="font-size:18px;">${UI.formatMoney(a.totalExpenses)}</div></div>
        <div class="stat-card"><div class="stat-label">Saldo</div><div class="stat-value ${balClass}" style="font-size:18px;">${UI.formatMoney(balance)}</div></div>
      </div>`;

    if (a.status === 'PENDING') {
      html += `
        <div class="alert alert-info">Esta análise ainda não foi processada pelo agente.</div>
        <button class="btn btn-primary" onclick="Detail.runAnalysis('${a.id}')">▶ Processar com agente IA</button>`;
    }

    if (a.transactions && a.transactions.length) {
      html += renderTransactions(a.transactions);
    }

    if (a.insights && a.insights.length) {
      html += renderInsights(a.insights, a.id);
    }

    if (a.status === 'AWAITING_REVIEW') {
      html += `<hr class="divider">
        <button class="btn btn-primary" onclick="Detail.generateReport('${a.id}')">📄 Gerar relatório final</button>`;
    }

    if (a.report) {
      html += `
      <div style="margin-top: 24px; padding: 20px 24px; background: var(--surface2); border: 1px solid var(--border); border-radius: var(--radius); display: flex; align-items: center; justify-content: space-between; gap: 16px;">
        <div>
          <div style="font-size: 13px; font-weight: 500;">Relatório gerado</div>
          <div style="font-size: 12px; color: var(--muted); margin-top: 2px;">Clique para abrir a versão formatada para o cliente</div>
        </div>
        <button class="btn btn-primary btn-sm" onclick="Detail.loadReport('${a.id}')">Ver relatório</button>
      </div>`;
    }

    document.getElementById('detail-content').innerHTML = html;
  }

  function renderTransactions(transactions) {
    return `<hr class="divider">
      <div class="section-header">
        <span class="section-title">Transações categorizadas</span>
        <span class="text-muted" style="font-size:12px;">${transactions.length} registros</span>
      </div>
      <div class="table-wrap">
        <table>
          <thead><tr>
            <th>Data</th><th>Descrição</th><th>Categoria</th><th>Tipo</th><th style="text-align:right">Valor</th><th>Anomalia</th>
          </tr></thead>
          <tbody>
            ${transactions.map(t => `
              <tr>
                <td class="text-mono text-muted">${t.date ? t.date.slice(0, 10) : '—'}</td>
                <td>${t.description}</td>
                <td>${t.category ? `<span class="badge badge-info">${t.category}</span>` : '<span class="text-muted">—</span>'}</td>
                <td>${t.type === 'INCOME' ? '<span class="badge badge-green">INCOME</span>' : '<span class="badge badge-red">EXPENSE</span>'}</td>
                <td style="text-align:right;font-family:var(--mono);color:${t.type === 'INCOME' ? 'var(--accent)' : 'var(--danger)'};">${UI.formatMoney(t.amount)}</td>
                <td>${t.isAnomaly ? `<span class="badge badge-amber" title="${t.anomalyReason || ''}">⚠ Sim</span>` : '<span class="text-muted">—</span>'}</td>
              </tr>
            `).join('')}
          </tbody>
        </table>
      </div>`;
  }

  function renderInsights(insights, analysisId) {
    const pending = insights.filter(i => i.status === 'PENDING').length;

    let html = `<hr class="divider">
      <div class="section-header">
        <span class="section-title">Insights do agente</span>
        <span>${pending > 0
          ? `<span class="badge badge-amber">${pending} para revisar</span>`
          : '<span class="badge badge-green">Todos revisados</span>'}</span>
      </div>
      ${insights.map(insight => renderSingleInsight(insight, analysisId)).join('')}`;

    if (pending > 0) {
      html += `
        <div style="margin-top:16px; display:flex; gap:10px; flex-wrap:wrap;">
          <button class="btn btn-primary" onclick="Detail.bulkReview('${analysisId}','APPROVED')">✓ Aprovar todos</button>
          <button class="btn btn-danger" onclick="Detail.bulkReview('${analysisId}','REJECTED')">✕ Rejeitar todos</button>
        </div>`;
    }

    return html;
  }

  function renderSingleInsight(insight, analysisId) {
    const typeBadge = {
      PATTERN: '<span class="badge badge-info">Padrão</span>',
      ANOMALY: '<span class="badge badge-amber">Anomalia</span>',
      RECOMMENDATION: '<span class="badge badge-green">Recomendação</span>',
    }[insight.type] || `<span class="badge badge-gray">${insight.type}</span>`;

    const statusEl = {
      PENDING: '',
      APPROVED: '<span class="badge badge-green">✓ Aprovado</span>',
      REJECTED: '<span class="badge badge-red">✕ Rejeitado</span>',
    }[insight.status] || '';

    let reviewControls = '';
    if (insight.status === 'PENDING') {
      reviewControls = `
        <div class="review-actions">
          <input class="feedback-input" type="text" placeholder="Feedback opcional..." id="fb-${insight.id}">
        </div>
        <div class="review-actions">
          <button class="btn btn-sm" style="color:var(--accent);border-color:var(--accent-dim);" onclick="Detail.reviewInsight('${analysisId}','${insight.id}','APPROVED')">✓ Aprovar</button>
          <button class="btn btn-sm btn-danger" onclick="Detail.reviewInsight('${analysisId}','${insight.id}','REJECTED')">✕ Rejeitar</button>
        </div>`;
    } else if (insight.humanFeedback) {
      reviewControls = `<div style="margin-top:8px;font-size:12px;color:var(--muted);">Feedback: "${insight.humanFeedback}"</div>`;
    }

    return `
      <div class="insight-card" id="insight-${insight.id}">
        <div class="insight-header">
          <div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap;">${typeBadge} ${statusEl}</div>
        </div>
        <div class="insight-content">${insight.content}</div>
        ${reviewControls}
      </div>`;
  }

  async function runAnalysis(id) {
    const btn = event.target;
    btn.disabled = true;
    btn.textContent = '⏳ Processando...';
    UI.showAlert('detail-alert', 'Agente em execução, aguarde...', 'info');

    const { ok, data } = await Api.post(`/api/analysis/${id}/run`);

    if (!ok) {
      UI.showAlert('detail-alert', data.error || 'Erro ao processar.');
      btn.disabled = false;
      btn.textContent = '▶ Processar com agente IA';
      return;
    }

    UI.hideAlert('detail-alert');
    render(data);
  }

  async function reviewInsight(analysisId, insightId, status) {
    const fb = document.getElementById(`fb-${insightId}`)?.value || undefined;
    const body = { status };
    if (fb) body.humanFeedback = fb;

    const { ok } = await Api.patch(`/api/analysis/${analysisId}/insights/${insightId}/review`, body);

    if (!ok) {
      UI.showAlert('detail-alert', 'Erro ao revisar insight.');
      return;
    }

    await open(analysisId);
  }

  async function bulkReview(analysisId, status) {
    const { ok: detailOk, data: detailData } = await Api.get(`/api/analysis/${analysisId}`);
    if (!detailOk) return;

    const pending = detailData.insights.filter(i => i.status === 'PENDING');
    if (!pending.length) return;

    const body = pending.map(i => ({ insightId: i.id, status }));
    const { ok } = await Api.post(`/api/analysis/${analysisId}/insights/bulk-review`, body);

    if (!ok) {
      UI.showAlert('detail-alert', 'Erro ao revisar em lote.');
      return;
    }

    await open(analysisId);
  }

  async function generateReport(id) {
    const btn = event.target;
    btn.disabled = true;
    btn.textContent = '⏳ Gerando...';

    const { ok, data } = await Api.post(`/api/analysis/${id}/report`);

    btn.disabled = false;
    btn.textContent = '📄 Gerar relatório final';

    if (!ok) {
      UI.showAlert('detail-alert', data.error || 'Erro ao gerar relatório. Revise todos os insights.');
      return;
    }

    await open(id);
  }

  async function loadReport(id) {
    const modal = document.getElementById('report-modal');
    const body = document.getElementById('report-modal-body');
    body.innerHTML = '<div class="loading"><div class="spinner"></div> Carregando...</div>';
    modal.style.display = 'block';
    document.body.style.overflow = 'hidden';

    const { ok, data } = await Api.get(`/api/analysis/${id}`);
    if (!ok || !data.report) {
      body.innerHTML = '<div class="alert alert-danger">Erro ao carregar relatório.</div>';
      return;
    }
    body.innerHTML = Report.buildHtml(data);
    Report.initChart(data.id, data.report.topCategories);
  }

  function closeReport() {
    document.getElementById('report-modal').style.display = 'none';
    document.body.style.overflow = '';
  }

  function openClientReport(id) {
    window.open(`report.html?id=${id}`, '_blank');
  }

  return { open, runAnalysis, reviewInsight, bulkReview, generateReport, loadReport, closeReport, openClientReport };
})();
