/* ===========================
   report.js — Report rendering logic
   =========================== */

const Report = (() => {
  function formatSummary(text) {
    return text
      .replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>')
      .replace(/\*(.*?)\*/g, '<em>$1</em>')
      .split(/\n+/)
      .filter(p => p.trim())
      .map(p => `<p style="margin-bottom:12px;line-height:1.7;">${p}</p>`)
      .join('');
  }

  function loadChartJs(callback) {
    if (typeof Chart !== 'undefined') { callback(); return; }
    const script = document.createElement('script');
    script.src = 'https://cdnjs.cloudflare.com/ajax/libs/Chart.js/4.4.1/chart.umd.min.js';
    script.onload = callback;
    document.head.appendChild(script);
  }

  function buildHtml(a) {
    const r = a.report;
    const categories = r.topCategories || [];

    const approvedInsights = (a.insights || []).filter(i => i.status === 'APPROVED');
    const anomalies = (a.transactions || []).filter(t => t.isAnomaly);

    const insightsHtml = approvedInsights.length ? `
      <div style="margin-top:28px;">
        <div style="font-size:15px; font-weight:500; margin-bottom:16px;">Análise do agente</div>
        ${approvedInsights.map(i => {
          const typeMap = { PATTERN: 'Padrão', ANOMALY: 'Anomalia', RECOMMENDATION: 'Recomendação' };
          return `<div style="padding:12px 0; border-bottom:1px solid var(--border);">
            <span class="badge badge-info" style="margin-bottom:6px;">${typeMap[i.type] || i.type}</span>
            <div style="font-size:13px; line-height:1.7; color:var(--text);">${i.content}</div>
            ${i.humanFeedback ? `<div style="margin-top:6px; font-size:12px; color:var(--muted); font-style:italic;">Nota do analista: ${i.humanFeedback}</div>` : ''}
          </div>`;
        }).join('')}
      </div>` : '';

    const anomaliesHtml = anomalies.length ? `
      <div style="margin-top:28px;">
        <div style="font-size:15px; font-weight:500; margin-bottom:16px;">Transações atípicas</div>
        ${anomalies.map(t => `
          <div style="padding:12px 0; border-bottom:1px solid var(--border);">
            <div style="font-size:13px; font-weight:500;">${t.description}</div>
            <div style="font-family:var(--mono); font-size:12px; color:var(--danger); margin-top:4px;">${UI.formatMoney(t.amount)}</div>
            <div style="margin-top:6px; padding:8px 12px; background:var(--surface2); border-radius:6px; font-size:12px; color:var(--muted);">${t.anomalyReason || 'Transação atípica identificada pelo agente'}</div>
          </div>`).join('')}
      </div>` : '';

    const txRows = (a.transactions || []).map(t => `
      <tr>
        <td style="padding:8px 0; border-bottom:1px solid var(--border); font-family:var(--mono); font-size:11px; color:var(--muted);">${t.date ? t.date.slice(0, 10) : '—'}</td>
        <td style="padding:8px 0; border-bottom:1px solid var(--border); font-size:13px;">${t.description}${t.category ? `<div style="font-size:11px; color:var(--muted);">${t.category}</div>` : ''}</td>
        <td style="padding:8px 0; border-bottom:1px solid var(--border); font-family:var(--mono); font-size:13px; text-align:right; color:${t.type === 'INCOME' ? 'var(--accent)' : 'var(--danger)'};">${t.type === 'EXPENSE' ? '−' : '+'}${UI.formatMoney(t.amount)}</td>
      </tr>`).join('');

    const chartHtml = categories.length ? `
      <div style="margin-top:28px;">
        <div style="font-size:15px; font-weight:500; margin-bottom:16px;">Distribuição dos gastos</div>
        <div style="display:flex; align-items:center; gap:24px; flex-wrap:wrap;">
          <div style="position:relative; width:220px; height:220px; flex-shrink:0; overflow:visible; padding:16px; margin:-16px;">
            <canvas id="pie-chart-${a.id}"></canvas>
          </div>
          <div id="pie-legend-${a.id}" style="display:flex; flex-direction:column; gap:8px; flex:1; min-width:120px; padding-left:8px;"></div>
        </div>
      </div>` : '';

    return `
      <div class="report-print-bar" style="display:flex; justify-content:flex-end; margin-bottom:20px;">
        <button onclick="Report.print('${a.id}')" style="display:inline-flex; align-items:center; gap:7px; padding:8px 16px; border:1px solid var(--border2); border-radius:8px; background:none; color:var(--text); font-family:var(--font); font-size:13px; cursor:pointer;">
          🖨 Imprimir / Salvar PDF
        </button>
      </div>
      <div class="report-summary">${formatSummary(r.summary)}</div>
      <div class="stats-grid" style="margin-top:20px;">
        <div class="stat-card"><div class="stat-label">Receita total</div><div class="stat-value green" style="font-size:16px;">${UI.formatMoney(r.totalIncome)}</div></div>
        <div class="stat-card"><div class="stat-label">Despesa total</div><div class="stat-value red" style="font-size:16px;">${UI.formatMoney(r.totalExpenses)}</div></div>
        <div class="stat-card"><div class="stat-label">Saldo</div><div class="stat-value ${r.balance >= 0 ? 'green' : 'red'}" style="font-size:16px;">${UI.formatMoney(r.balance)}</div></div>
        <div class="stat-card"><div class="stat-label">Taxa de poupança</div><div class="stat-value amber" style="font-size:16px;">${Number(r.savingsRate).toFixed(1)}%</div></div>
      </div>
      ${chartHtml}
      ${insightsHtml}
      ${anomaliesHtml}
      ${txRows ? `
      <div style="margin-top:28px;">
        <div style="font-size:15px; font-weight:500; margin-bottom:16px;">Extrato completo</div>
        <table style="width:100%; border-collapse:collapse;">
          <thead><tr>
            <th style="font-size:10px; text-transform:uppercase; letter-spacing:0.6px; color:var(--muted); text-align:left; padding:0 0 8px; font-weight:400;">Data</th>
            <th style="font-size:10px; text-transform:uppercase; letter-spacing:0.6px; color:var(--muted); text-align:left; padding:0 0 8px; font-weight:400;">Descrição</th>
            <th style="font-size:10px; text-transform:uppercase; letter-spacing:0.6px; color:var(--muted); text-align:right; padding:0 0 8px; font-weight:400;">Valor</th>
          </tr></thead>
          <tbody>${txRows}</tbody>
        </table>
      </div>` : ''}`;
  }

  function initChart(analysisId, categories) {
    if (!categories || !categories.length) return;
    loadChartJs(() => {
      const canvas = document.getElementById('pie-chart-' + analysisId);
      if (!canvas) return;
      const colors = ['#b5f5a0','#85b7eb','#fac775','#f09595','#9FE1CB'];
      const labels = categories.map(c => c.category);
      const values = categories.map(c => c.amount);
      const total = values.reduce((a, b) => a + b, 0);

      new Chart(canvas.getContext('2d'), {
        type: 'doughnut',
        data: {
          labels,
          datasets: [{
            data: values,
            backgroundColor: colors,
            borderColor: '#141416',
            borderWidth: 3,
            hoverOffset: 14,
            hoverBorderWidth: 0,
          }]
        },
        options: {
          cutout: '62%',
          plugins: {
            legend: { display: false },
            tooltip: {
              callbacks: {
                label: ctx => ' R$ ' + ctx.parsed.toLocaleString('pt-BR', { minimumFractionDigits: 2 })
              }
            }
          },
          onHover: (event, elements) => {
            const items = document.getElementById('pie-legend-' + analysisId).querySelectorAll('.legend-item');
            if (elements.length) {
              const idx = elements[0].index;
              items.forEach((el, i) => el.style.opacity = i === idx ? '1' : '0.3');
            } else {
              items.forEach(el => el.style.opacity = '1');
            }
          }
        }
      });

      const legend = document.getElementById('pie-legend-' + analysisId);
      legend.innerHTML = labels.map((label, i) => `
        <div class="legend-item" style="display:flex; align-items:center; gap:10px; transition:opacity 0.2s; cursor:default;">
          <div style="width:10px; height:10px; border-radius:50%; background:${colors[i]}; flex-shrink:0;"></div>
          <span style="font-size:13px; flex:1; color:var(--text);">${label}</span>
          <span style="font-family:var(--mono); font-size:12px; color:var(--muted); min-width:44px; text-align:right;">${((values[i]/total)*100).toFixed(1)}%</span>
        </div>
      `).join('');
    });
  }

  function print(analysisId) {
    const body = document.getElementById('report-modal-body');
    if (!body) return;

    const canvas = document.getElementById('pie-chart-' + analysisId);
    const chartImage = canvas ? canvas.toDataURL('image/png') : null;

    let html = body.innerHTML;

    if (chartImage) {
      const tempDiv = document.createElement('div');
      tempDiv.innerHTML = html;
      const canvasEl = tempDiv.querySelector('#pie-chart-' + analysisId);
      if (canvasEl) {
        const wrapper = canvasEl.closest('div[style*="position:relative"]') || canvasEl.parentNode;
        const img = document.createElement('img');
        img.src = chartImage;
        img.style.cssText = 'width:180px; height:180px; display:block;';
        wrapper.replaceChild(img, canvasEl);
      }
      html = tempDiv.innerHTML;
    }

    let iframe = document.getElementById('print-iframe');
    if (iframe) iframe.remove();
    iframe = document.createElement('iframe');
    iframe.id = 'print-iframe';
    iframe.style.cssText = 'position:fixed; top:-9999px; left:-9999px; width:900px; height:700px; border:none;';
    document.body.appendChild(iframe);

    const doc = iframe.contentDocument || iframe.contentWindow.document;
    doc.open();
    doc.write(`
      <!DOCTYPE html>
      <html lang="pt-BR">
      <head>
        <meta charset="UTF-8">
        <title>Relatório Financeiro — Finwise</title>
        <link href="https://fonts.googleapis.com/css2?family=DM+Mono:wght@400;500&family=DM+Sans:wght@300;400;500&display=swap" rel="stylesheet">
        <style>
          *, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; }
          body { font-family: 'DM Sans', sans-serif; background: white; color: #1a1916; padding: 48px; font-size: 14px; line-height: 1.7; }
          .report-print-bar { display: none !important; }
          .stats-grid { display: grid; grid-template-columns: repeat(4, 1fr); gap: 12px; margin-bottom: 20px; }
          .stat-card { border: 1px solid #e8e4dc; border-radius: 10px; padding: 16px 18px; }
          .stat-label { font-size: 11px; text-transform: uppercase; letter-spacing: 0.6px; color: #b0aba3; margin-bottom: 6px; }
          .stat-value { font-family: 'DM Mono', monospace; font-size: 18px; font-weight: 500; }
          .stat-value.green { color: #1a5c38; }
          .stat-value.red { color: #8b2020; }
          .stat-value.amber { color: #7a4e0a; }
          .section-title { font-size: 15px; font-weight: 500; margin: 24px 0 14px; padding-bottom: 10px; border-bottom: 1px solid #e8e4dc; }
          .insight-item { padding: 12px 0; border-bottom: 1px solid #e8e4dc; font-size: 13px; }
          .insight-item:last-child { border-bottom: none; }
          .insight-type { display: inline-block; font-size: 10px; text-transform: uppercase; letter-spacing: 0.6px; padding: 2px 8px; border-radius: 20px; margin-bottom: 5px; }
          .type-pattern { background: #e8f0fb; color: #1a4a8a; }
          .type-anomaly { background: #fdf3e3; color: #7a4e0a; }
          .type-recommendation { background: #e8f3ec; color: #1a5c38; }
          .chart-section { display: flex; align-items: center; gap: 32px; margin-bottom: 8px; }
          .chart-section img { width: 180px; height: 180px; flex-shrink: 0; }
          .legend-item { display: flex; align-items: center; gap: 10px; margin-bottom: 8px; font-size: 13px; }
          table { width: 100%; border-collapse: collapse; font-size: 13px; margin-top: 8px; }
          th { font-size: 10px; text-transform: uppercase; color: #b0aba3; text-align: left; padding: 0 0 8px; border-bottom: 1px solid #e8e4dc; font-weight: 400; }
          td { padding: 9px 0; border-bottom: 1px solid #e8e4dc; }
          tr:last-child td { border-bottom: none; }
          p { margin-bottom: 10px; }
        </style>
      </head>
      <body>${html}</body>
      </html>
    `);
    doc.close();

    iframe.onload = function() {
      setTimeout(() => {
        iframe.contentWindow.print();
      }, 500);
    };
  }

  return { buildHtml, initChart, print };
})();
