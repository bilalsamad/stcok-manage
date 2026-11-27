/* =========================================================
   charts.js — dependency-free SVG charts
   ========================================================= */
(function (w) {
  'use strict';
  const NF = (w.NF = w.NF || {});
  const U = NF.utils;

  function shortMoney(n) {
    n = U.num(n);
    if (Math.abs(n) >= 1000000) return 'Rs ' + (n / 1000000).toFixed(1) + 'M';
    if (Math.abs(n) >= 1000) return 'Rs ' + Math.round(n / 1000) + 'K';
    return 'Rs ' + Math.round(n);
  }

  function groupedBars(series, labels, opts) {
    opts = opts || {};
    const W = opts.width || 760, H = opts.height || 270;
    const pad = { l: 58, r: 14, t: 14, b: 34 };
    const pw = W - pad.l - pad.r, ph = H - pad.t - pad.b;
    const all = [];
    series.forEach(s => (s.data || []).forEach(v => all.push(U.num(v))));
    let max = Math.max(1, ...all);
    const magnitude = Math.pow(10, Math.floor(Math.log10(max)));
    max = Math.ceil(max / magnitude) * magnitude;
    if (max <= 0) max = 1;
    const gridCount = 4;
    let svg = '<svg viewBox="0 0 ' + W + ' ' + H + '" preserveAspectRatio="xMidYMid meet" role="img" aria-label="Bar chart">';
    svg += '<defs>';
    series.forEach((s, i) => {
      svg += '<linearGradient id="grad' + i + '" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="' + s.color + '" stop-opacity="1"/><stop offset="100%" stop-color="' + s.color + '" stop-opacity=".55"/></linearGradient>';
    });
    svg += '</defs>';

    for (let g = 0; g <= gridCount; g++) {
      const y = pad.t + (ph / gridCount) * g;
      const val = max - (max / gridCount) * g;
      svg += '<line x1="' + pad.l + '" x2="' + (W - pad.r) + '" y1="' + y + '" y2="' + y + '" stroke="#edf1f6" stroke-width="1"/>';
      svg += '<text x="' + (pad.l - 8) + '" y="' + (y + 4) + '" text-anchor="end" font-size="10" fill="#94a3b8">' + shortMoney(val) + '</text>';
    }
    const n = labels.length || 1;
    const groupW = pw / n;
    const barW = Math.min(20, Math.max(5, (groupW - 14) / Math.max(1, series.length)));
    series.forEach((s, si) => {
      (s.data || []).forEach((v, i) => {
        const val = U.num(v);
        const h = Math.max(val > 0 ? 2 : 0, (val / max) * ph);
        const x = pad.l + i * groupW + (groupW - barW * series.length) / 2 + si * barW;
        const y = pad.t + ph - h;
        svg += '<rect x="' + x.toFixed(1) + '" y="' + y.toFixed(1) + '" width="' + (barW - 2).toFixed(1) +
          '" height="' + h.toFixed(1) + '" rx="3" fill="url(#grad' + si + ')"><title>' +
          U.esc(s.name + ' · ' + labels[i] + ': ' + U.money(val)) + '</title></rect>';
      });
    });
    labels.forEach((label, i) => {
      const x = pad.l + i * groupW + groupW / 2;
      svg += '<text x="' + x.toFixed(1) + '" y="' + (H - 11) + '" text-anchor="middle" font-size="10.5" fill="#64748b">' + U.esc(label) + '</text>';
    });
    svg += '<line x1="' + pad.l + '" x2="' + (W - pad.r) + '" y1="' + (pad.t + ph) + '" y2="' + (pad.t + ph) + '" stroke="#d7dee8"/>';
    svg += '</svg>';
    return svg;
  }

  function legend(series) {
    return '<div class="chart-legend">' + series.map(s =>
      '<span><i class="legend-dot" style="background:' + s.color + '"></i>' + U.esc(s.name) + '</span>'
    ).join('') + '</div>';
  }

  function miniBars(items, emptyText) {
    if (!items || !items.length) return '<p class="muted text-center" style="padding:18px 0;margin:0">' + U.esc(emptyText || 'No data') + '</p>';
    const max = Math.max(1, ...items.map(i => U.num(i.value)));
    return '<div style="display:grid;gap:12px">' + items.map(i =>
      '<div><div style="display:flex;justify-content:space-between;font-size:12px;gap:10px;margin-bottom:5px">' +
      '<span style="color:#475569">' + U.esc(i.label) + '</span><strong>' + U.money(i.value) + '</strong></div>' +
      '<div style="height:7px;border-radius:7px;background:#eef2f7;overflow:hidden">' +
      '<div style="height:100%;width:' + ((U.num(i.value) / max) * 100).toFixed(1) + '%;border-radius:7px;background:' + (i.color || '#2563eb') + '"></div>' +
      '</div></div>'
    ).join('') + '</div>';
  }

  NF.charts = { groupedBars, legend, miniBars, shortMoney, monthlySeries: NF.engine.monthlySeries };
})(window);
