/* Demystifying Thinking With Images — interaction and charts.
   All values come from assets/data.js, which shared/gen/build_site_data.py
   writes from the paper's result workbook. No number is typed in here. */
(function () {
  'use strict';
  var D = window.TWI_DATA;
  if (!D) return;

  var NS = 'http://www.w3.org/2000/svg';
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var clamp = function (v, a, b) { return Math.max(a, Math.min(b, v)); };

  // keyed views of the list-shaped parts of the data
  D.unn = {}; D.unnecessary.forEach(function (u) { D.unn[u.key] = u; });
  D.srg = {}; D.sr.groups.forEach(function (g) { D.srg[g.key] = g; });
  D.srba = {}; D.sr.before_after.forEach(function (g) { D.srba[g.key] = g; });

  var FW = {
    Thyme: { name: 'Thyme SFT', color: 'var(--s-thyme)', shape: 'circle' },
    DeepEyes: { name: 'DeepEyes', color: 'var(--s-deepeyes)', shape: 'square' },
    CoF: { name: 'CoF', color: 'var(--s-cof)', shape: 'triangle' }
  };
  var INK = 'var(--ink)', INK2 = 'var(--ink-2)', INK3 = 'var(--ink-3)';

  // ------------------------------------------------------------ formatting
  function num(v, d) { return v.toFixed(d == null ? 2 : d).replace('-', '−'); }
  function pct(v, d) { return num(v, d) + '%'; }
  function spct(v, d) { return (v > 0 ? '+' : '') + num(v, d) + '%'; }
  var FMT = {
    pct: function (v) { return pct(v); },
    spct: function (v) { return spct(v); },
    apct: function (v) { return pct(Math.abs(v)); },
    x: function (v) { return num(v); },
    iou: function (v) { return num(v, 3); }
  };
  $$('[data-v]').forEach(function (el) {
    var v = el.dataset.v.split('.').reduce(function (o, k) { return o == null ? o : o[k]; }, D);
    if (typeof v === 'number') el.textContent = (FMT[el.dataset.f] || FMT.pct)(v);
  });

  // --------------------------------------------------------------- helpers
  function S(tag, attrs, parent) {
    var e = document.createElementNS(NS, tag);
    for (var k in attrs) if (attrs[k] != null) e.setAttribute(k, attrs[k]);
    if (parent) parent.appendChild(e);
    return e;
  }
  function T(parent, x, y, text, attrs) {
    var e = S('text', Object.assign({ x: x, y: y }, attrs || {}), parent);
    e.textContent = text;
    return e;
  }
  function H(tag, attrs, parent, text) {
    var e = document.createElement(tag);
    for (var k in attrs) if (attrs[k] != null) e.setAttribute(k, attrs[k]);
    if (text != null) e.textContent = text;
    if (parent) parent.appendChild(e);
    return e;
  }
  function niceTicks(lo, hi, target) {
    var span = hi - lo, raw = span / (target || 4);
    var pow = Math.pow(10, Math.floor(Math.log10(raw)));
    var step = [1, 2, 2.5, 5, 10].map(function (m) { return m * pow; })
      .filter(function (s) { return s >= raw; })[0];
    var out = [];
    for (var t = Math.ceil(lo / step) * step; t <= hi + 1e-9; t += step) out.push(Math.round(t * 1000) / 1000);
    return out;
  }
  function tick(v) { return String(v).replace('-', '−') + '%'; }

  function mark(parent, shape, x, y, r, color, o) {
    o = o || {};
    var e, h;
    if (shape === 'square') { h = r * 0.9; e = S('rect', { x: x - h, y: y - h, width: 2 * h, height: 2 * h, rx: 1 }, parent); }
    else if (shape === 'triangle') { h = r * 1.2; e = S('path', { d: 'M' + x + ',' + (y - h * 1.05) + 'L' + (x + h * 1.1) + ',' + (y + h * 0.85) + 'L' + (x - h * 1.1) + ',' + (y + h * 0.85) + 'Z' }, parent); }
    else if (shape === 'diamond') { h = r * 1.3; e = S('path', { d: 'M' + x + ',' + (y - h) + 'L' + (x + h) + ',' + y + 'L' + x + ',' + (y + h) + 'L' + (x - h) + ',' + y + 'Z' }, parent); }
    else if (shape === 'plus') { h = r * 1.3; e = S('path', { d: 'M' + (x - h) + ',' + y + 'H' + (x + h) + 'M' + x + ',' + (y - h) + 'V' + (y + h), stroke: color, 'stroke-width': 2, fill: 'none' }, parent); return e; }
    else e = S('circle', { cx: x, cy: y, r: r }, parent);
    if (o.hollow) { e.setAttribute('fill', 'var(--surface)'); e.setAttribute('stroke', color); e.setAttribute('stroke-width', 2); }
    else { e.setAttribute('fill', color); if (o.opacity) e.setAttribute('fill-opacity', o.opacity); e.setAttribute('class', 'ring'); }
    return e;
  }
  // a legend / tooltip key: a short stroke for lines, the mark itself otherwise
  function swatch(it) {
    var s = S('svg', { width: 20, height: 12, viewBox: '0 0 20 12', 'aria-hidden': 'true' });
    if (it.line) S('line', { x1: 1, x2: 19, y1: 6, y2: 6, stroke: it.color, 'stroke-width': it.width || 2, 'stroke-dasharray': it.dash, 'stroke-linecap': 'round', 'stroke-opacity': it.opacity }, s);
    if (it.bar) S('rect', { x: 4, y: 1, width: 12, height: 10, rx: 2, fill: it.hollow ? 'var(--surface)' : it.color, 'fill-opacity': it.opacity, stroke: it.hollow ? it.color : null, 'stroke-width': it.hollow ? 1.5 : null }, s);
    else if (it.shape) mark(s, it.shape, 10, 6, it.small ? 3 : 4, it.color, { hollow: it.hollow });
    return s;
  }
  function legend(host, items) {
    var ul = H('ul', { class: 'legend' }, host);
    items.forEach(function (it) {
      var li = H('li', {}, ul);
      li.appendChild(swatch(it));
      H('span', {}, li, it.name);
    });
  }
  function dataTable(host, head, rows) {
    var d = H('details', { class: 'data' }, host);
    H('summary', {}, d, 'Table');
    var sc = H('div', { class: 'data-scroll' }, d), t = H('table', {}, sc);
    var tr = H('tr', {}, H('thead', {}, t));
    head.forEach(function (h) { H('th', { scope: 'col' }, tr, h); });
    var tb = H('tbody', {}, t);
    rows.forEach(function (r) {
      var row = H('tr', {}, tb);
      r.forEach(function (c, i) { H(i ? 'td' : 'th', i ? {} : { scope: 'row' }, row, c == null ? '–' : c); });
    });
  }

  // --------------------------------------------------------------- tooltip
  var tip = H('div', { class: 'tip', role: 'status' }, document.body);
  function tipShow(cx, cy, title, rows, note) {
    tip.textContent = '';
    H('div', { class: 'tip-title' }, tip, title);
    rows.forEach(function (r) {
      var row = H('div', { class: 'tip-row' }, tip);
      row.appendChild(r.item ? swatch(r.item) : H('span'));
      H('span', {}, row, r.name);
      H('b', {}, row, r.value);
    });
    if (note) H('div', { class: 'tip-note' }, tip, note);
    var w = tip.offsetWidth, h = tip.offsetHeight, vw = document.documentElement.clientWidth, vh = window.innerHeight;
    var x = cx + 16, y = cy - h / 2;
    if (x + w > vw - 8) x = cx - w - 16;
    tip.style.left = clamp(x, 8, vw - w - 8) + 'px';
    tip.style.top = clamp(y, 8, vh - h - 8) + 'px';
    tip.classList.add('is-on');
  }
  function tipHide() { tip.classList.remove('is-on'); }
  window.addEventListener('scroll', tipHide, { passive: true, capture: true });

  // Hover and keyboard for a chart whose readout is indexed (a category, a row).
  // Arrow keys step through the same readouts that the pointer finds.
  function indexed(svg, n, at, onShow, onHide) {
    var cur = -1;
    function show(i, cx, cy) {
      cur = i;
      var a = at(i);
      if (cx == null) { var r = svg.getBoundingClientRect(); cx = r.left + a.x; cy = r.top + a.y; }
      onShow(i, cx, cy);
    }
    function hide() { cur = -1; tipHide(); if (onHide) onHide(); }
    svg.setAttribute('tabindex', '0');
    svg.addEventListener('keydown', function (e) {
      var d = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key];
      if (!d) { if (e.key === 'Escape') hide(); return; }
      e.preventDefault();
      show(clamp((cur < 0 ? (d > 0 ? -1 : n) : cur) + d, 0, n - 1));
    });
    svg.addEventListener('focus', function () { if (svg.matches(':focus-visible')) show(0); });
    svg.addEventListener('blur', hide);
    return { show: show, hide: hide };
  }

  // ------------------------------------------------------------ line chart
  // c: {cats, series:[{name,color,values,shape,hollow,dash,width,line}], y:[lo,hi], ticks,
  //     rotate, xLabel, band:[i0,i1,label], refs:[{value,name,color,dash}], endLabels, height, aria, title}
  function lineChart(host, c) {
    var W = Math.max(host.clientWidth, 220), Hh = c.height || 200;
    var m = { l: 40, r: c.endLabels ? 88 : 10, t: 12, b: c.rotate ? 64 : (c.xLabel ? 44 : 26) };
    var svg = S('svg', { width: W, height: Hh, viewBox: '0 0 ' + W + ' ' + Hh, role: 'img', 'aria-label': c.aria }, host);
    var pw = W - m.l - m.r, ph = Hh - m.t - m.b, n = c.cats.length, step = pw / n;
    var x = function (i) { return m.l + step * (i + 0.5); };
    var y = function (v) { return m.t + ph * (1 - (v - c.y[0]) / (c.y[1] - c.y[0])); };
    if (c.band) {
      S('rect', { class: 'bandfill', x: x(c.band[0]) - step / 2, y: m.t, width: step * (c.band[1] - c.band[0] + 1), height: ph, rx: 3 }, svg);
      T(svg, x(c.band[0]) - step / 2 + step * (c.band[1] - c.band[0] + 1) / 2, m.t + ph - 6, c.band[2], { 'text-anchor': 'middle', class: 't-muted' });
    }
    c.ticks.forEach(function (t) {
      S('line', { class: t === 0 ? 'zeroline' : 'gridline', x1: m.l, x2: W - m.r, y1: y(t), y2: y(t) }, svg);
      T(svg, m.l - 6, y(t) + 3.5, tick(t), { 'text-anchor': 'end' });
    });
    c.cats.forEach(function (lab, i) {
      if (c.rotate) T(svg, x(i) + 3, Hh - m.b + 13, lab, { 'text-anchor': 'end', transform: 'rotate(' + (pw / c.cats.length < 30 ? -58 : -40) + ' ' + (x(i) + 3) + ' ' + (Hh - m.b + 13) + ')' });
      else T(svg, x(i), Hh - m.b + 16, lab, { 'text-anchor': 'middle' });
    });
    if (c.xLabel) T(svg, m.l + pw / 2, Hh - 6, c.xLabel, { 'text-anchor': 'middle', class: 't-muted' });
    (c.refs || []).forEach(function (r) {
      S('line', { x1: m.l, x2: W - m.r, y1: y(r.value), y2: y(r.value), stroke: r.color, 'stroke-width': 1.5, 'stroke-dasharray': r.dash }, svg);
    });
    var cross = S('line', { class: 'crosshair', y1: m.t, y2: m.t + ph, visibility: 'hidden' }, svg);
    var ends = [];
    c.series.forEach(function (s) {
      var d = '', pen = false;
      s.values.forEach(function (v, i) {
        if (v == null) { pen = false; return; }
        d += (pen ? 'L' : 'M') + x(i).toFixed(1) + ',' + y(v).toFixed(1);
        pen = true;
      });
      S('path', { d: d, fill: 'none', stroke: s.color, 'stroke-width': s.width || 2, 'stroke-dasharray': s.dash, 'stroke-linejoin': 'round', 'stroke-linecap': 'round' }, svg);
      if (s.shape) s.values.forEach(function (v, i) { if (v != null) mark(svg, s.shape, x(i), y(v), 3.8, s.color, { hollow: s.hollow }); });
      if (c.endLabels) {
        var li = s.values.length - 1;
        ends.push({ y: y(s.values[li]), name: s.name, strong: s.strong });
      }
    });
    if (c.endLabels) {
      ends.sort(function (a, b) { return a.y - b.y; });
      for (var i = 1; i < ends.length; i++) if (ends[i].y - ends[i - 1].y < 13) ends[i].y = ends[i - 1].y + 13;
      ends.forEach(function (e) { T(svg, W - m.r + 8, e.y + 3.5, e.name, { class: e.strong ? 't-strong' : null }); });
    }
    var hit = S('rect', { class: 'hitbox', x: m.l, y: m.t, width: pw, height: ph + (c.rotate ? 50 : 20) }, svg);
    var ix = indexed(svg, n, function (i) { return { x: x(i), y: m.t + ph / 2 }; }, function (i, cx, cy) {
      cross.setAttribute('x1', x(i)); cross.setAttribute('x2', x(i)); cross.setAttribute('visibility', 'visible');
      var rows = c.series.filter(function (s) { return s.values[i] != null; }).map(function (s) {
        return { item: s, name: s.name, value: (c.fmt || pct)(s.values[i]) };
      });
      (c.refs || []).forEach(function (r) { rows.push({ item: { line: true, color: r.color, dash: r.dash }, name: r.name, value: (c.fmt || pct)(r.value) }); });
      tipShow(cx, cy, (c.title ? c.title(c.cats[i]) : c.cats[i]), rows);
    }, function () { cross.setAttribute('visibility', 'hidden'); });
    hit.addEventListener('pointermove', function (e) {
      var r = svg.getBoundingClientRect();
      ix.show(clamp(Math.floor((e.clientX - r.left - m.l) / step), 0, n - 1), e.clientX, e.clientY);
    });
    hit.addEventListener('pointerleave', ix.hide);
  }

  // ----------------------------------------------- rows of marks on one axis
  // c: {rows:[{label, pts:[{name,value,color,shape,hollow,small}], end}], x:[lo,hi], ticks,
  //     connect, zero, ml, mr, endTitle, aria, fmt}
  function rowChart(host, c) {
    var W = Math.max(host.clientWidth, 220), rowH = c.rowH || 30;
    var m = { l: c.ml || 78, r: c.mr == null ? 62 : c.mr, t: c.endTitle ? 18 : 6, b: 24 };
    var Hh = m.t + rowH * c.rows.length + m.b;
    var svg = S('svg', { width: W, height: Hh, viewBox: '0 0 ' + W + ' ' + Hh, role: 'img', 'aria-label': c.aria }, host);
    var pw = W - m.l - m.r;
    var x = function (v) { return m.l + pw * (v - c.x[0]) / (c.x[1] - c.x[0]); };
    c.ticks.forEach(function (t) {
      S('line', { class: (c.zero && t === 0) ? 'zeroline' : 'gridline', x1: x(t), x2: x(t), y1: m.t, y2: Hh - m.b }, svg);
      T(svg, x(t), Hh - m.b + 15, tick(t), { 'text-anchor': 'middle' });
    });
    if (c.endTitle) T(svg, W - 2, 10, c.endTitle, { 'text-anchor': 'end', class: 't-muted' });
    var fmt = c.fmt || pct;
    var hl = S('rect', { class: 'bandfill', x: 0, width: W, height: rowH - 4, rx: 4, visibility: 'hidden' }, svg);
    var ys = c.rows.map(function (r, i) { return m.t + rowH * (i + 0.5); });
    c.rows.forEach(function (r, i) {
      var cy = ys[i];
      var lines = String(r.label).split('\n');
      lines.forEach(function (ln, k) { T(svg, m.l - 12, cy + 3.5 + (k - (lines.length - 1) / 2) * 13, ln, { 'text-anchor': 'end', class: 't-strong' }); });
      var vals = r.pts.map(function (p) { return p.value; });
      if (c.connect) S('line', { x1: x(Math.min.apply(null, vals)), x2: x(Math.max.apply(null, vals)), y1: cy, y2: cy, stroke: 'var(--axis)', 'stroke-width': 2 }, svg);
      r.pts.forEach(function (p) { mark(svg, p.shape, x(p.value), cy, p.small ? 3.4 : 4.6, p.color, { hollow: p.hollow }); });
      if (r.end != null) T(svg, W - 2, cy + 3.5, r.end, { 'text-anchor': 'end', class: 't-strong' });
      var hb = S('rect', { class: 'hitbox', x: 0, y: cy - rowH / 2, width: W, height: rowH }, svg);
      hb.addEventListener('pointermove', function (e) { ix.show(i, e.clientX, e.clientY); });
      hb.addEventListener('pointerleave', function () { ix.hide(); });
    });
    var ix = indexed(svg, c.rows.length, function (i) { return { x: m.l + pw / 2, y: ys[i] }; }, function (i, cx, cy) {
      hl.setAttribute('y', ys[i] - rowH / 2 + 2); hl.setAttribute('visibility', 'visible');
      var r = c.rows[i];
      var rows = r.pts.map(function (p) { return { item: p, name: p.name, value: fmt(p.value) }; });
      if (r.endRow) rows.push(r.endRow);
      tipShow(cx, cy, (c.tipTitle ? c.tipTitle(r) : String(r.label).replace('\n', ' ')), rows);
    }, function () { hl.setAttribute('visibility', 'hidden'); });
    svg.insertBefore(hl, svg.firstChild);
  }

  // ------------------------------------------------------------- bar chart
  // c: {groups:[{label, bars:[{name,value,color,opacity,hollow,fmt}]}], y:[lo,hi], ticks, height, aria}
  function barChart(host, c) {
    var W = Math.max(host.clientWidth, 220), Hh = c.height || 180;
    var m = { l: 40, r: 8, t: 18, b: 26 };
    var svg = S('svg', { width: W, height: Hh, viewBox: '0 0 ' + W + ' ' + Hh, role: 'img', 'aria-label': c.aria }, host);
    var pw = W - m.l - m.r, ph = Hh - m.t - m.b, n = c.groups.length, step = pw / n;
    var y = function (v) { return m.t + ph * (1 - (v - c.y[0]) / (c.y[1] - c.y[0])); };
    c.ticks.forEach(function (t) {
      if (t !== 0) S('line', { class: 'gridline', x1: m.l, x2: W - m.r, y1: y(t), y2: y(t) }, svg);
      T(svg, m.l - 6, y(t) + 3.5, tick(t), { 'text-anchor': 'end' });
    });
    var flat = [];
    c.groups.forEach(function (g, gi) {
      // wide enough for a value label to sit over its own bar
      var k = g.bars.length, bw = Math.max(8, Math.min(c.labels === false ? 24 : 42, (step - 16) / k - 2)), tot = k * bw + (k - 1) * 2;
      var x0 = m.l + step * (gi + 0.5) - tot / 2;
      T(svg, m.l + step * (gi + 0.5), Hh - m.b + 16, g.label, { 'text-anchor': 'middle', class: 't-strong' });
      g.bars.forEach(function (b, bi) {
        if (b.value == null) return;
        var bx = x0 + bi * (bw + 2), y0 = y(0), y1 = y(b.value), up = b.value >= 0;
        var r = Math.min(4, Math.abs(y1 - y0)), s = up ? 1 : -1;
        var d = 'M' + bx + ',' + y0 + 'V' + (y1 + s * r) + 'Q' + bx + ',' + y1 + ' ' + (bx + r) + ',' + y1 +
          'H' + (bx + bw - r) + 'Q' + (bx + bw) + ',' + y1 + ' ' + (bx + bw) + ',' + (y1 + s * r) + 'V' + y0 + 'Z';
        var p = S('path', { d: d, fill: b.hollow ? 'var(--surface)' : b.color, 'fill-opacity': b.opacity, stroke: b.hollow ? b.color : null, 'stroke-width': b.hollow ? 1.5 : null }, svg);
        var f = b.fmt || c.fmt || pct;
        if (c.labels !== false) T(svg, bx + bw / 2, up ? y1 - 5 : y1 + 13, f(b.value).replace('%', ''), { 'text-anchor': 'middle', class: 't-strong', 'font-size': bw < 38 ? 10 : null });
        var hb = S('rect', { class: 'hitbox', x: bx - 1, y: m.t - 14, width: bw + 2, height: ph + 14 }, svg);
        var idx = flat.length;
        flat.push({ g: g, b: b, x: bx + bw / 2, y: (y0 + y1) / 2, el: p, f: f });
        hb.addEventListener('pointermove', function (e) { ix.show(idx, e.clientX, e.clientY); });
        hb.addEventListener('pointerleave', function () { ix.hide(); });
      });
    });
    S('line', { class: 'zeroline', x1: m.l, x2: W - m.r, y1: y(0), y2: y(0) }, svg);
    var ix = indexed(svg, flat.length, function (i) { return flat[i]; }, function (i, cx, cy) {
      flat.forEach(function (o, k) { o.el.setAttribute('opacity', k === i ? 1 : 0.45); });
      var o = flat[i];
      tipShow(cx, cy, o.g.tip || o.g.label, [{ item: Object.assign({ bar: true }, o.b), name: o.b.name, value: o.f(o.b.value) }]);
    }, function () { flat.forEach(function (o) { o.el.removeAttribute('opacity'); }); });
  }

  // ------------------------------------- columns of dots (test time / training)
  // c: {groups:[{label,color,cols:[{name,hollow,pts:[{kind,v}]}], diamond}], y, ticks, height, aria, showAxis}
  function dotCols(host, c) {
    var W = Math.max(host.clientWidth, 160), Hh = c.height || 190;
    var m = { l: c.showAxis === false ? 8 : 40, r: 6, t: 8, b: 26 };
    var svg = S('svg', { width: W, height: Hh, viewBox: '0 0 ' + W + ' ' + Hh, role: 'img', 'aria-label': c.aria }, host);
    var pw = W - m.l - m.r, ph = Hh - m.t - m.b, n = c.groups.length, step = pw / n;
    var y = function (v) { return m.t + ph * (1 - (v - c.y[0]) / (c.y[1] - c.y[0])); };
    c.ticks.forEach(function (t) {
      S('line', { class: t === 0 ? 'zeroline' : 'gridline', x1: m.l, x2: W - m.r, y1: y(t), y2: y(t) }, svg);
      if (c.showAxis !== false) T(svg, m.l - 6, y(t) + 3.5, tick(t), { 'text-anchor': 'end' });
    });
    var hl = S('rect', { class: 'bandfill', y: m.t, width: step - 6, height: ph, rx: 4, visibility: 'hidden' }, svg);
    svg.insertBefore(hl, svg.firstChild);
    var off = Math.min(15, step / 5);
    c.groups.forEach(function (g, gi) {
      var gx = m.l + step * (gi + 0.5);
      T(svg, gx, Hh - m.b + 16, g.label, { 'text-anchor': 'middle', class: 't-strong' });
      g.cols.forEach(function (col, ci) {
        var cx = gx + (ci === 0 ? -off : off * 0.35), k = col.pts.length;
        var mean = col.pts.reduce(function (a, p) { return a + p.v; }, 0) / k;
        S('line', { x1: cx - 8, x2: cx + 8, y1: y(mean), y2: y(mean), stroke: g.color, 'stroke-width': 2, 'stroke-linecap': 'round', 'stroke-opacity': 0.55 }, svg);
        col.pts.forEach(function (p, pi) { mark(svg, 'circle', cx + (pi - (k - 1) / 2) * 5, y(p.v), 3.8, g.color, { hollow: col.hollow }); });
      });
      mark(svg, 'diamond', gx + off * 1.5, y(g.diamond), 3.8, INK, {});
      var hb = S('rect', { class: 'hitbox', x: m.l + step * gi, y: m.t, width: step, height: ph + 22 }, svg);
      hb.addEventListener('pointermove', function (e) { ix.show(gi, e.clientX, e.clientY); });
      hb.addEventListener('pointerleave', function () { ix.hide(); });
    });
    var ix = indexed(svg, n, function (i) { return { x: m.l + step * (i + 0.5), y: m.t + ph / 2 }; }, function (i, cx, cy) {
      hl.setAttribute('x', m.l + step * i + 3); hl.setAttribute('visibility', 'visible');
      var g = c.groups[i], rows = [];
      g.cols.forEach(function (col) {
        col.pts.forEach(function (p) { rows.push({ item: { shape: 'circle', color: g.color, hollow: col.hollow }, name: col.name + ', ' + p.kind, value: spct(p.v) }); });
      });
      rows.push({ item: { shape: 'diamond', color: INK }, name: 'Direct-VQA model', value: spct(g.diamond) });
      tipShow(cx, cy, g.label + ' · ' + c.tipGroup, rows);
    }, function () { hl.setAttribute('visibility', 'hidden'); });
  }

  // ----------------------------------------------------------------- radar
  // c: {axes, nHi, series:[{name,color,values,width,dash,opacity}], lo, hi, rings, aria}
  function radar(host, c) {
    var W = Math.max(host.clientWidth, 220), size = Math.min(W, 360), Hh = size;
    var svg = S('svg', { width: W, height: Hh, viewBox: '0 0 ' + W + ' ' + Hh, role: 'img', 'aria-label': c.aria }, host);
    var cx = W / 2, cy = Hh / 2 + 2, R = size / 2 - 64, n = c.axes.length;
    var ang = function (i) { return Math.PI / 2 - 2 * Math.PI * (i - 1.5) / n; };
    var rr = function (v) { return R * (clamp(v, c.lo + 0.5, c.hi) - c.lo) / (c.hi - c.lo); };
    var pt = function (i, r) { return [cx + r * Math.cos(ang(i)), cy - r * Math.sin(ang(i))]; };
    // the sector of the high-resolution benchmarks
    var a0 = pt(-0.5, R + 14), a1 = pt(c.nHi - 0.5, R + 14);
    S('path', { class: 'bandfill', d: 'M' + cx + ',' + cy + 'L' + a0[0] + ',' + a0[1] + 'A' + (R + 14) + ',' + (R + 14) + ' 0 0 1 ' + a1[0] + ',' + a1[1] + 'Z' }, svg);
    c.rings.forEach(function (t) { S('circle', { cx: cx, cy: cy, r: rr(t), fill: 'none', class: t === 0 ? 'zeroline' : 'gridline' }, svg); });
    c.axes.forEach(function (lab, i) {
      var p = pt(i, R), q = pt(i, R + 20), co = Math.cos(ang(i));
      S('line', { class: 'gridline', x1: cx, y1: cy, x2: p[0], y2: p[1] }, svg);
      T(svg, q[0], q[1] + 4, lab, { 'text-anchor': Math.abs(co) < 0.25 ? 'middle' : (co > 0 ? 'start' : 'end'), class: i < c.nHi ? 't-strong' : null });
    });
    var mid = (ang(8) + ang(9)) / 2;
    c.rings.forEach(function (t) {
      if (t === -5) return;
      var r = rr(t), tx = cx + r * Math.cos(mid), ty = cy - r * Math.sin(mid);
      var lab = t === 0 ? '0' : (t > 0 ? '+' : '−') + Math.abs(t) + '%';
      var el = T(svg, tx, ty + 3, lab, { 'text-anchor': 'middle', 'font-size': 9.5, class: t === 0 ? 't-strong' : 't-muted', 'paint-order': 'stroke', stroke: 'var(--surface)', 'stroke-width': 3 });
      el.style.strokeLinejoin = 'round';
    });
    var spoke = S('line', { x1: cx, y1: cy, stroke: INK2, 'stroke-width': 1.25, visibility: 'hidden' }, svg);
    c.series.forEach(function (s) {
      var d = s.values.map(function (v, i) { var p = pt(i, rr(v)); return (i ? 'L' : 'M') + p[0].toFixed(1) + ',' + p[1].toFixed(1); }).join('') + 'Z';
      S('path', { d: d, fill: 'none', stroke: s.color, 'stroke-width': s.width || 2, 'stroke-dasharray': s.dash, 'stroke-opacity': s.opacity, 'stroke-linejoin': 'round' }, svg);
    });
    var dots = S('g', {}, svg);
    var hit = S('circle', { class: 'hitbox', cx: cx, cy: cy, r: R + 34 }, svg);
    var ix = indexed(svg, n, function (i) { var p = pt(i, R * 0.6); return { x: p[0], y: p[1] }; }, function (i, px, py) {
      var p = pt(i, R);
      spoke.setAttribute('x2', p[0]); spoke.setAttribute('y2', p[1]); spoke.setAttribute('visibility', 'visible');
      dots.textContent = '';
      c.series.forEach(function (s) { var q = pt(i, rr(s.values[i])); mark(dots, 'circle', q[0], q[1], 3.6, s.color, {}); });
      tipShow(px, py, c.axes[i] + (i < c.nHi ? ' · high-resolution' : ''), c.series.map(function (s) {
        return { item: Object.assign({ line: true }, s), name: s.name, value: spct(s.values[i]) };
      }), 'relative to the direct-VQA model');
    }, function () { spoke.setAttribute('visibility', 'hidden'); dots.textContent = ''; });
    hit.addEventListener('pointermove', function (e) {
      var r = svg.getBoundingClientRect(), dx = e.clientX - r.left - cx, dy = cy - (e.clientY - r.top);
      var a = Math.atan2(dy, dx), k = Math.round((Math.PI / 2 - a) / (2 * Math.PI / n) + 1.5);
      ix.show(((k % n) + n) % n, e.clientX, e.clientY);
    });
    hit.addEventListener('pointerleave', ix.hide);
  }

  // ---------------------------------------------------- labelled scatter
  function scatter(host, c) {
    var W = Math.max(host.clientWidth, 200), Hh = c.height || 260, narrow = W < (c.narrowAt || 460);
    var m = { l: 44, r: 14, t: c.vline ? 24 : 12, b: 42 };
    var svg = S('svg', { width: W, height: Hh, viewBox: '0 0 ' + W + ' ' + Hh, role: 'img', 'aria-label': c.aria }, host);
    var pw = W - m.l - m.r, ph = Hh - m.t - m.b;
    var x = function (v) { return m.l + pw * (v - c.x[0]) / (c.x[1] - c.x[0]); };
    var y = function (v) { return m.t + ph * (1 - (v - c.y[0]) / (c.y[1] - c.y[0])); };
    S('rect', { class: 'bandfill', x: x(c.x[0]), y: m.t, width: x(1) - x(c.x[0]), height: ph, rx: 3 }, svg);
    T(svg, x(c.x[0]) + 8, m.t + ph - 15, 'less grounding', { class: 't-muted t-halo on-band' });
    c.yticks.forEach(function (t) {
      S('line', { class: t === 0 ? 'zeroline' : 'gridline', x1: m.l, x2: W - m.r, y1: y(t), y2: y(t) }, svg);
      T(svg, m.l - 6, y(t) + 3.5, tick(t), { 'text-anchor': 'end' });
    });
    c.xticks.forEach(function (t) { T(svg, x(t), Hh - m.b + 16, t + '×', { 'text-anchor': 'middle' }); });
    S('line', { class: 'axisline', x1: x(1), x2: x(1), y1: m.t, y2: m.t + ph }, svg);
    T(svg, m.l + pw / 2, Hh - 6, c.xLabel, { 'text-anchor': 'middle', class: 't-muted' });
    if (c.vline) {
      S('line', { class: 'refline', x1: x(c.vline.x), x2: x(c.vline.x), y1: m.t, y2: m.t + ph, 'stroke-dasharray': '5 4' }, svg);
      T(svg, x(c.vline.x), m.t - 7, c.vline.label, { 'text-anchor': 'middle', class: 't-muted' });
    }
    mark(svg, 'plus', x(1), y(0), 5, INK, {});
    // the reference is named, so that a point above it is read as better than that recipe and nothing more
    c.ref.forEach(function (ln, k) {
      T(svg, x(1) + 9, y(0) - 9 - (c.ref.length - 1 - k) * 13, ln, { class: k ? 't-muted' : 't-strong' });
    });
    c.pts.forEach(function (p, i) {
      var px = x(p.x), py = y(p.y);
      mark(svg, p.shape, px, py, 5.2, INK, { hollow: p.hollow });
      var lines = (narrow && p.short ? p.short : p.label).split('\n');
      lines.forEach(function (ln, k) {
        // a halo in the colour of the background, so that the dashed line runs behind the label
        T(svg, px + p.dx, py + p.dy + k * 13, ln, { 'text-anchor': p.anchor, class: 't-strong t-halo' + (p.x < 1 ? ' on-band' : '') });
      });
      var hb = S('circle', { class: 'hitbox', cx: px, cy: py, r: 20 }, svg);
      hb.addEventListener('pointermove', function (e) { ix.show(i, e.clientX, e.clientY); });
      hb.addEventListener('pointerleave', function () { ix.hide(); });
    });
    var ix = indexed(svg, c.pts.length, function (i) { return { x: x(c.pts[i].x), y: y(c.pts[i].y) }; }, function (i, cx, cy) {
      var p = c.pts[i];
      tipShow(cx, cy, p.label.replace('\n', ' '), [
        { name: 'Grounding', value: num(p.x) + '× the ' + c.refName },
        { name: 'Accuracy against the ' + c.refName, value: spct(p.y) }
      ], p.detail);
    });
  }

  // ====================================================== chart definitions
  var fwSeries = function (keys, values, extra) {
    return keys.map(function (k) {
      return Object.assign({ name: FW[k].name, color: FW[k].color, shape: FW[k].shape, line: true, values: values[k] }, extra || {});
    });
  };
  var MEAN = { name: 'Mean', color: INK, width: 2.75, line: true };
  var GROUPS = [['general', 'General benchmarks (9)'], ['hires', 'High-resolution benchmarks (4)']];
  var B = {};

  function levelsChart(rethink) {
    var fws = D.levels.frameworks.filter(function (f) { return !rethink || f.general.rethink != null; });
    var key = [{ name: 'Direct VQA', shape: 'circle', hollow: true, color: INK2 }];
    if (rethink) key.push({ name: 'VQA + multi-turn re-think, no TWI', shape: 'circle', small: true, color: INK2 });
    key.push({ name: 'Full TWI', shape: 'diamond', color: INK2 });
    var dk = rethink ? 'rethink_minus_direct' : 'full_minus_direct';
    return {
      legend: key,
      render: function (plot) {
        var wrap = H('div', { class: 'panels cols-2 roomy' }, plot);
        // every panel exists before the first is measured, so that each is drawn at its final width
        var cells = GROUPS.map(function () { return H('div', {}, wrap); });
        GROUPS.forEach(function (g, gi) {
          var all = [];
          fws.forEach(function (f) { ['direct', 'full', 'rethink'].forEach(function (k) { if (f[g[0]][k] != null) all.push(f[g[0]][k]); }); });
          var lo = Math.floor(Math.min.apply(null, all) - 0.6), hi = Math.ceil(Math.max.apply(null, all) + 0.6);
          var p = cells[gi];
          H('div', { class: 'panel-title' }, p, g[1]);
          rowChart(p, {
            aria: 'Mean accuracy on ' + g[1] + ' for each framework under each condition.',
            x: [lo, hi], ticks: niceTicks(lo, hi, 4), connect: true, rowH: 28,
            endTitle: rethink ? 're-think − direct' : 'TWI − direct', mr: 78,
            tipTitle: function (r) { return r.label + ' · ' + g[1]; },
            rows: fws.map(function (f) {
              var v = f[g[0]], c = FW[f.key].color;
              var pts = [{ name: 'Direct VQA', value: v.direct, shape: 'circle', hollow: true, color: c }];
              if (rethink) pts.push({ name: 'Re-think, no TWI', value: v.rethink, shape: 'circle', small: true, color: c });
              pts.push({ name: 'Full TWI', value: v.full, shape: 'diamond', color: c });
              return { label: FW[f.key].name, pts: pts, end: spct(v[dk]) };
            })
          });
        });
      },
      table: {
        head: ['Framework', 'Benchmarks', 'Direct VQA'].concat(rethink ? ['Re-think, no TWI'] : [], ['Full TWI']),
        rows: [].concat.apply([], GROUPS.map(function (g) {
          return fws.map(function (f) {
            var v = f[g[0]];
            return [FW[f.key].name, g[1], pct(v.direct)].concat(rethink ? [pct(v.rethink)] : [], [pct(v.full)]);
          });
        }))
      }
    };
  }
  B.levels = function () { return levelsChart(false); };
  B.rounds = function () { return levelsChart(true); };

  function stagesChart(key, what) {
    var st = D.stages[key], names = Object.keys(st.series), n = D.stages.benchmarks.length;
    var series = fwSeries(names, st.series).concat([Object.assign({ values: st.mean }, MEAN)]);
    return {
      legend: series,
      render: function (plot) {
        lineChart(plot, {
          aria: 'Accuracy lost on each of thirteen benchmarks when ' + what + ', per framework and on average.',
          cats: D.stages.benchmarks, series: series, y: [-14, 10.5], ticks: [-10, -5, 0, 5, 10], rotate: true, height: 236,
          band: [n - D.stages.n_hires, n - 1, 'high resolution'], fmt: spct,
          title: function (c) { return c + ' · accuracy lost'; }
        });
      },
      table: {
        head: ['Benchmark'].concat(series.map(function (s) { return s.name; })),
        rows: D.stages.benchmarks.map(function (b, i) { return [b].concat(series.map(function (s) { return spct(s.values[i]); })); })
      }
    };
  }
  B.stagesSwap = function () { return stagesChart('swap', 'focus is replaced'); };
  B.stagesGround = function () { return stagesChart('ground', 'no image is returned'); };

  B.retained = function () {
    var keys = Object.keys(D.retained);
    return {
      legend: [{ name: 'Full TWI', bar: true, color: INK2 }, { name: 'Grounding only', bar: true, color: INK2, opacity: 0.4 }],
      render: function (plot) {
        barChart(plot, {
          aria: 'Gain over direct VQA on high-resolution benchmarks for the full pipeline and for grounding only.',
          y: [0, 15], ticks: [0, 5, 10, 15], height: 170,
          groups: keys.map(function (k) {
            return { label: FW[k].name, bars: [
              { name: 'Full TWI', value: D.retained[k].full_gain, color: FW[k].color },
              { name: 'Grounding only', value: D.retained[k].grounding_only_gain, color: FW[k].color, opacity: 0.4 }] };
          }), fmt: spct
        });
      },
      table: { head: ['Framework', 'Full TWI', 'Grounding only'], rows: keys.map(function (k) { return [FW[k].name, spct(D.retained[k].full_gain), spct(D.retained[k].grounding_only_gain)]; }) }
    };
  };

  B.groundTrain = function () {
    var fw = D.training.frameworks, keys = Object.keys(fw);
    return {
      legend: [{ name: 'High-resolution benchmarks', bar: true, color: INK2 }, { name: 'General benchmarks', bar: true, color: INK2, opacity: 0.4 }],
      render: function (plot) {
        barChart(plot, {
          aria: 'Full-pipeline model relative to the direct-VQA model, on high-resolution and general benchmarks.',
          y: [-4, 7], ticks: [-4, -2, 0, 2, 4, 6], height: 180, fmt: spct,
          groups: keys.map(function (k) {
            return { label: FW[k].name, bars: [
              { name: 'High-resolution', value: fw[k].hires.full, color: FW[k].color },
              { name: 'General', value: fw[k].general.full, color: FW[k].color, opacity: 0.4 }] };
          })
        });
      },
      table: { head: ['Framework', 'High-resolution', 'General'], rows: keys.map(function (k) { return [FW[k].name, spct(fw[k].hires.full), spct(fw[k].general.full)]; }) }
    };
  };

  B.referTrain = function () {
    var fw = D.training.frameworks, keys = Object.keys(fw).filter(function (k) { return fw[k].ground; });
    return {
      legend: [{ name: 'Full-pipeline model', bar: true, color: INK2 }, { name: 'Grounding-only model', bar: true, color: INK2, opacity: 0.4 }],
      render: function (plot) {
        barChart(plot, {
          aria: 'Full-pipeline and grounding-only models relative to the direct-VQA model on high-resolution benchmarks.',
          y: [0, 6], ticks: [0, 2, 4, 6], height: 170, fmt: spct,
          groups: keys.map(function (k) {
            return { label: FW[k].name, bars: [
              { name: 'Full-pipeline model', value: fw[k].hires.full, color: FW[k].color },
              { name: 'Grounding-only model', value: fw[k].hires.ground, color: FW[k].color, opacity: 0.4 }] };
          })
        });
      },
      table: { head: ['Framework', 'Full pipeline', 'Grounding only'], rows: keys.map(function (k) { return [FW[k].name, spct(fw[k].hires.full), spct(fw[k].hires.ground)]; }) }
    };
  };

  B.timing = function () {
    return {
      legend: [{ name: 'Replaced at test time', shape: 'circle', hollow: true, color: INK2 }, { name: 'Replaced in training', shape: 'circle', color: INK2 },
        { name: 'Direct-VQA model', shape: 'diamond', color: INK }],
      render: function (plot) {
        var wrap = H('div', { class: 'panels cols-2' }, plot);
        var cells = GROUPS.map(function () { return H('div', {}, wrap); });
        var stacked = cells[1].offsetLeft === cells[0].offsetLeft;   // one above the other: keep each short
        GROUPS.forEach(function (g, gi) {
          var p = cells[gi];
          H('div', { class: 'panel-title' }, p, g[1].replace(' benchmarks', ''));
          dotCols(p, {
            aria: 'Change in accuracy when focus is replaced at test time or in training, ' + g[1] + '.',
            y: [-6.2, 3.2], ticks: [-6, -4, -2, 0, 2], height: stacked ? 156 : 196, tipGroup: g[1],
            groups: D.timing[g[0]].frameworks.map(function (f) {
              return { label: FW[f.key].name.replace(' SFT', ''), color: FW[f.key].color, diamond: f.direct_retrain,
                cols: [{ name: 'Test time', hollow: true, pts: f.test }, { name: 'Training', pts: f.train }] };
            })
          });
        });
      },
      table: {
        head: ['Framework', 'Benchmarks', 'When', 'Replacement', 'Change'],
        rows: [].concat.apply([], GROUPS.map(function (g) {
          return [].concat.apply([], D.timing[g[0]].frameworks.map(function (f) {
            return f.test.map(function (p) { return [FW[f.key].name, g[1], 'test time', p.kind, spct(p.v)]; })
              .concat(f.train.map(function (p) { return [FW[f.key].name, g[1], 'training', p.kind, spct(p.v)]; }),
                [[FW[f.key].name, g[1], 'training', 'direct-VQA model', spct(f.direct_retrain)]]);
          }));
        }))
      }
    };
  };

  B.sweepGain = function () {
    var s = D.sweep;
    var series = fwSeries(['Thyme', 'DeepEyes', 'CoF'], s.gain).concat([Object.assign({ values: s.gain_mean }, MEAN)]);
    return {
      legend: series,
      render: function (plot) {
        H('div', { class: 'panel-title' }, plot, 'Crop from the input, no gap');
        lineChart(plot, { aria: 'TWI gain at five input sizes for three frameworks.', cats: s.rungs, series: series,
          y: [-3, 12], ticks: [0, 5, 10], xLabel: 'Input long side (px)', height: 214, fmt: spct,
          title: function (c) { return 'Input ' + c + ' px · TWI gain'; } });
      },
      table: { head: ['Input (px)'].concat(series.map(function (x) { return x.name; })),
        rows: s.rungs.map(function (r, i) { return [r].concat(series.map(function (x) { return x.values[i] == null ? null : spct(x.values[i]); })); }) }
    };
  };

  B.sweepAcc = function () {
    var s = D.sweep, A = s.acc_crops_8k;
    var offOf = function (k) { return { name: FW[k].name + ', without TWI', color: FW[k].color, shape: FW[k].shape, hollow: true, dash: '2 4', line: true }; };
    var left = fwSeries(['Thyme'], A)
      .concat(fwSeries(['CoF'], A), [Object.assign({ values: A.CoF_off }, offOf('CoF'))])
      .concat(fwSeries(['DeepEyes'], A), [Object.assign({ values: A.DeepEyes_off }, offOf('DeepEyes'))]);
    var right = fwSeries(['Thyme', 'CoF'], s.acc_by_source);
    return {
      legend: left,
      render: function (plot) {
        var wrap = H('div', { class: 'panels cols-2' }, plot);
        var a = H('div', {}, wrap), b = H('div', {}, wrap);
        var hh = b.offsetLeft === a.offsetLeft ? 164 : 200;   // one above the other: keep each short
        H('div', { class: 'panel-title' }, a, 'Crop from 7,680 px, gap 2–30×');
        lineChart(a, { aria: 'Accuracy by input size with focus cutting every region from the 7,680-pixel original.', cats: s.sizes, series: left,
          y: [35, 78], ticks: [40, 50, 60, 70], xLabel: 'Input long side (px)', height: hh,
          title: function (c) { return 'Input ' + c + ' px · accuracy'; } });
        H('div', { class: 'panel-title' }, b, 'Input at 512 px, gap 0.5–15×');
        lineChart(b, { aria: 'Accuracy at a 512-pixel input by the resolution of the crop source.', cats: s.sources, series: right,
          y: [35, 78], ticks: [40, 50, 60, 70], xLabel: 'Crop source at a 512-px input (px)', height: hh,
          refs: [{ value: s.acc_by_source.CoF_off, name: 'CoF, without TWI', color: FW.CoF.color, dash: '2 4' }],
          title: function (c) { return 'Crop source ' + c + ' px · accuracy'; } });
      },
      table: {
        head: ['Setting', 'Size (px)'].concat(left.map(function (x) { return x.name; })),
        rows: s.sizes.map(function (r, i) { return ['Input size, crop source 7,680 px', r].concat(left.map(function (x) { return pct(x.values[i]); })); })
          .concat(s.sources.map(function (r, i) { return ['Crop source, 512-px input', r, pct(s.acc_by_source.Thyme[i]), pct(s.acc_by_source.CoF[i]), pct(s.acc_by_source.CoF_off), null, null]; }))
      }
    };
  };

  B.callRate = function () {
    var s = D.sweep, names = Object.keys(s.call_rate);
    var series = names.map(function (k, i) {
      return { name: k, values: s.call_rate[k], line: true, shape: 'circle', color: i === 0 ? FW.CoF.color : INK3, width: i === 0 ? 2.75 : 1.75, strong: i === 0 };
    });
    return {
      render: function (plot) {
        lineChart(plot, { aria: 'Percentage of questions on which CoF uses grounding at five input sizes, for four benchmarks.', cats: s.rungs, series: series,
          y: [0, 105], ticks: [0, 25, 50, 75, 100], xLabel: 'Input long side (px)', height: 214, endLabels: true,
          title: function (c) { return 'Input ' + c + ' px · grounding rate'; } });
      },
      table: { head: ['Input (px)'].concat(names), rows: s.rungs.map(function (r, i) { return [r].concat(names.map(function (k) { return pct(s.call_rate[k][i]); })); }) }
    };
  };

  B.unnecessary = function () {
    return {
      render: function (plot) {
        if (plot.firstChild) return;
        var t = H('table', { class: 'meter-table' }, plot), hr = H('tr', {}, H('thead', {}, t));
        ['Framework', 'Grounded questions', 'Already correct without TWI, same model', 'Already correct without TWI, base model'].forEach(function (h) { H('th', { scope: 'col' }, hr, h); });
        var tb = H('tbody', {}, t);
        D.unnecessary.forEach(function (u) {
          var tr = H('tr', {}, tb), td = H('td', {}, tr);
          var dot = H('span', { class: 'dot' }, td); dot.style.background = FW[u.key].color;
          td.appendChild(document.createTextNode(FW[u.key].name));
          [['tool_questions', 2, ''], ['same_model', u.prec, ' is-key'], ['base_model', u.prec, '']].forEach(function (c) {
            var m = H('div', { class: 'meter' + c[2] }, H('td', {}, tr));
            H('span', {}, m, pct(u[c[0]], c[1]));
            H('i', {}, m).style.setProperty('--w', u[c[0]] + '%');
          });
        });
      },
      static: true
    };
  };

  B.radars = function () {
    var tr = D.training, keys = Object.keys(tr.frameworks);
    return {
      legend: [{ name: 'Full TWI', line: true, color: INK2, width: 2.75 }, { name: 'Focus replaced', line: true, color: INK2, width: 1.75, opacity: 0.6 },
        { name: 'Grounding only', line: true, color: INK2, width: 1.75, dash: '4 3' }, { name: 'Direct-VQA model (0)', line: true, color: INK2, width: 1 }],
      render: function (plot) {
        var wrap = H('div', { class: 'panels cols-3' }, plot);
        var cells = keys.map(function () { return H('div', {}, wrap); });
        keys.forEach(function (k, ki) {
          var f = tr.frameworks[k], p = cells[ki], c = FW[k].color;
          var ttl = H('div', { class: 'panel-title' }, p);
          var dot = H('span', { class: 'dot' }, ttl); dot.style.background = c;
          ttl.appendChild(document.createTextNode(FW[k].name));
          var series = [{ name: 'Full TWI', color: c, width: 2.75, values: f.full }, { name: 'Focus replaced', color: c, width: 1.75, opacity: 0.6, values: f.swap }];
          if (f.ground) series.push({ name: 'Grounding only', color: c, width: 1.75, dash: '4 3', values: f.ground });
          radar(p, { aria: FW[k].name + ': accuracy of trained variants relative to the direct-VQA model on thirteen benchmarks.',
            axes: tr.benchmarks, nHi: tr.n_hires, series: series, lo: -12, hi: 13, rings: [-10, -5, 0, 5, 10] });
        });
      },
      table: {
        head: ['Framework', 'Variant'].concat(tr.benchmarks),
        rows: [].concat.apply([], keys.map(function (k) {
          var f = tr.frameworks[k];
          return [['Full TWI', f.full], ['Focus replaced', f.swap], ['Grounding only', f.ground]].filter(function (r) { return r[1]; })
            .map(function (r) { return [FW[k].name, r[0]].concat(r[1].map(function (v) { return spct(v); })); });
        }))
      }
    };
  };

  B.sr = function () {
    var g = D.sr.groups;
    var who = { DeepEyes: { name: 'DeepEyes (TWI)', color: FW.DeepEyes.color, shape: 'square' }, CoF: { name: 'CoF (TWI)', color: FW.CoF.color, shape: 'triangle' },
      Base: { name: 'Base model, without TWI', color: INK, shape: 'circle', hollow: true } };
    var rows = [['crop', 'Crops upscaled\n(Swin2SR)'], ['input', 'Input upscaled\n(Swin2SR)'], ['bicubic', 'Input upscaled\n(bicubic resize)']];
    return {
      legend: g.map(function (x) { return who[x.key]; }),
      render: function (plot) {
        rowChart(plot, { aria: 'Accuracy gain on V*Bench from upscaling the crops or the input, for two TWI models and the base model.',
          x: [-5, 20], ticks: [-5, 0, 5, 10, 15, 20], zero: true, ml: 122, mr: 14, rowH: 44, fmt: spct,
          rows: rows.map(function (r) {
            return { label: r[1], pts: g.filter(function (x) { return x[r[0]] != null; }).map(function (x) { return Object.assign({ value: x[r[0]] }, who[x.key]); }) };
          }) });
      },
      table: { head: ['Treatment'].concat(g.map(function (x) { return who[x.key].name; })),
        rows: rows.map(function (r) { return [r[1].replace('\n', ' ')].concat(g.map(function (x) { return x[r[0]] == null ? null : spct(x[r[0]]); })); }) }
    };
  };

  B.selective = function () {
    // the Thyme SFT runs only, all against the original recipe of the same framework
    var P = D.selective.points;
    var lay = [
      { label: 'Reduced input:\nall questions', short: 'All questions', dx: 0, dy: 20, anchor: 'middle', shape: 'circle', hollow: true },
      { label: 'Reduced input:\ngrounded questions', short: 'Grounded questions', dx: -11, dy: -2, anchor: 'end', shape: 'circle' },
      { label: 'Grounded questions,\npaired', short: 'Paired', dx: -2, dy: 21, anchor: 'middle', shape: 'circle' }
    ];
    var pts = P.map(function (p, i) { return Object.assign({ x: p.tool_use, y: p.acc_change, detail: p.detail }, lay[i]); });
    return {
      render: function (plot) {
        scatter(plot, { aria: 'Thyme SFT: grounding against accuracy change for three training recipes, both relative to the original recipe.',
          x: [0, 1.9], y: [-3.2, 1.8], xticks: [0, 0.5, 1, 1.5], yticks: [-3, -2, -1, 0, 1], xLabel: 'Grounding relative to the original recipe',
          ref: ['Original recipe'], refName: 'original recipe', pts: pts, height: 262,
          vline: { x: D.selective.rl_call_rate, label: 'Optimal grounding rate (RL, HART)' } });
      },
      table: { head: ['Recipe', 'Grounding', 'Accuracy change', 'Grounding steps per question'],
        rows: P.map(function (p) { return [p.label, num(p.tool_use) + '×', spct(p.acc_change), p.detail.replace(' grounding steps per question', '')]; }) }
    };
  };

  B.selGround = function () {
    var g = D.selective.grounding;
    var runs = [['Baseline', 'Original recipe', { color: INK3 }], ['Reduced-tool', 'Reduced input: grounded questions', { color: INK }], ['All-reduced', 'Reduced input: all questions', { color: INK, hollow: true }]];
    return {
      legend: runs.map(function (r) { return Object.assign({ name: r[1], bar: true }, r[2]); }),
      render: function (plot) {
        barChart(plot, { aria: 'Grounding accuracy on V*Bench for three Thyme SFT training recipes.', y: [0, 80], ticks: [0, 20, 40, 60, 80], height: 190,
          groups: [['cover', 'Target covered'], ['centre', 'Centre in region']].map(function (m) {
            return { label: m[1], bars: runs.map(function (r) { return Object.assign({ name: r[1], value: g[r[0]][m[0]] }, r[2]); }) };
          }) });
      },
      table: { head: ['Recipe', 'Target covered', 'Centre in region'], rows: runs.map(function (r) { return [r[1], pct(g[r[0]].cover), pct(g[r[0]].centre)]; }) }
    };
  };

  // mount every chart; each redraws when its width changes (also when a hidden pane opens)
  $$('.chart[data-chart]').forEach(function (host) {
    var make = B[host.dataset.chart];
    if (!make) return;
    var spec = make();
    if (spec.legend) legend(host, spec.legend);
    var plot = H('div', { class: 'plot' }, host);
    if (spec.table) dataTable(host, spec.table.head, spec.table.rows);
    var last = 0;
    var draw = function () {
      var w = plot.clientWidth;
      if (!w || (spec.static && last) || Math.abs(w - last) < 2) return;
      last = w;
      if (!spec.static) plot.textContent = '';
      spec.render(plot);
    };
    if (window.ResizeObserver) new ResizeObserver(draw).observe(plot);
    else window.addEventListener('resize', draw);
    draw();
  });

  // ============================================================ the pipeline
  var flow = $('#flow'), card = $('#card'), wires = $('#wires');
  var state = { step: 'overview', variant: 'whole', pinned: false };
  var VARIANT = { whole: 'whole image', blackout: 'background blacked out', black: 'black image' };
  var LABEL = {
    overview: 'Full TWI', input: 'Input image', grounding: 'Direct VQA', referring: 'Grounding only',
    rounds: 'VQA + multi-turn re-think, no TWI', call: 'Unnecessary grounding'
  };
  // what each ablated state switches off or highlights in the drawing
  var OFF = {
    grounding: { nodes: ['.n-ground', '.n-focus'], parts: ['.n-refer .io-think', '.bbox', '#chip-call', '#chip-loop'], wires: ['qg', 'ig', 'if', 'gf', 'fr', 'gr', 'rg'] },
    referring: { nodes: ['.n-focus'], parts: ['.n-refer .io-think'], wires: ['if', 'fr'] },
    rounds: { nodes: ['.n-focus'], parts: ['.io-call', '.bbox', '#chip-call'], wires: ['if', 'gf', 'fr'] }
  };
  var HOT = { input: ['ig', 'if'], grounding: ['qa'], focus: ['fr'], rounds: ['rg', 'gr'], call: ['gf'] };

  // also applied when a wire is created, so that a redraw does not flash hidden wires
  function wireState(e) {
    var w = e.dataset.w, off = OFF[state.step], hot = HOT[state.step] || [];
    e.classList.toggle('is-off', !!off && off.wires.indexOf(w) >= 0);
    e.classList.toggle('is-hot', hot.indexOf(w) >= 0);
    e.classList.toggle('is-hidden', w === 'qa' && state.step !== 'grounding');
  }
  function paint() {
    var off = OFF[state.step] || { nodes: [], parts: [], wires: [] };
    flow.dataset.step = state.step;
    flow.dataset.variant = state.variant;
    $$('.is-off', flow).forEach(function (e) { e.classList.remove('is-off'); });
    off.nodes.concat(off.parts).forEach(function (s) { $$(s, flow).forEach(function (e) { e.classList.add('is-off'); }); });
    $$('[data-w]', wires).forEach(wireState);
    $('.io-call', flow).classList.toggle('is-hot', state.step === 'call');
    // what the crop tile holds
    var show = state.step === 'focus' ? state.variant : (OFF[state.step] ? 'none' : 'crop');
    $$('.crop-tile .v', flow).forEach(function (v) { v.classList.toggle('is-on', v.classList.contains('v-' + show)); });
    $('#crop-cap').textContent = state.step === 'focus' ? VARIANT[state.variant]
      : (show === 'none' ? ' ' : 'crop C');
    // selection marks
    $$('.hot').forEach(function (e) {
      var on = e.dataset.step === state.step && (!e.dataset.variant || e.dataset.variant === state.variant);
      e.classList.toggle('is-active', on);
      if (e.matches('.node, .chip')) e.setAttribute('aria-pressed', on ? 'true' : 'false');
    });
    $$('.variant', card).forEach(function (b) { b.setAttribute('aria-pressed', b.dataset.variant === state.variant ? 'true' : 'false'); });
    $('#card-state').textContent = state.step === 'focus' ? 'Crop → ' + VARIANT[state.variant] : LABEL[state.step];
    $('#pin').hidden = !state.pinned;
    drawLink();
  }

  // the fan that spreads from the selected component down to the card that it updates
  var link = $('#lab-link'), linkSvg = $('#link-svg'), linkKey = '';
  function drawLink() {
    var L = link.getBoundingClientRect();
    if (!L.width) return;
    var act = $('.node.is-active, .chip.is-active', flow), F = flow.getBoundingClientRect(), C = card.getBoundingClientRect();
    var a = act ? act.getBoundingClientRect() : F, H = L.height;
    // its top edge is as wide as the component, or as the whole pipeline when nothing is ablated
    var t0 = clamp(a.left, F.left + 14, F.right - 14) - L.left, t1 = clamp(a.right, F.left + 14, F.right - 14) - L.left;
    if (t1 - t0 < 130) { var tm = (t0 + t1) / 2; t0 = tm - 65; t1 = tm + 65; }   // a chip is narrow
    var b0 = C.left - L.left, b1 = C.right - L.left;
    var key = [act ? state.step : '', t0, t1, b0, b1, H].map(function (v) { return typeof v === 'number' ? Math.round(v) : v; }).join('|');
    if (key === linkKey) return;   // redrawn, and so replayed, only when the selection or the layout changes
    linkKey = key;
    linkSvg.setAttribute('viewBox', '0 0 ' + L.width + ' ' + H);
    linkSvg.textContent = '';
    var grad = S('linearGradient', { id: 'fan-grad', x1: 0, y1: 0, x2: 0, y2: 1 }, S('defs', {}, linkSvg));
    S('stop', { class: 'fan-a', offset: 0 }, grad);
    S('stop', { class: 'fan-b', offset: 1 }, grad);
    var k = H * 0.58, n = function (v) { return v.toFixed(1); };
    S('path', { class: 'fan', fill: 'url(#fan-grad)', d: 'M' + n(t0) + ',0L' + n(t1) + ',0C' + n(t1) + ',' + n(k) + ' ' + n(b1) + ',' + n(H - k) + ' ' + n(b1) + ',' + n(H) +
      'L' + n(b0) + ',' + n(H) + 'C' + n(b0) + ',' + n(H - k) + ' ' + n(t0) + ',' + n(k) + ' ' + n(t0) + ',0Z' }, linkSvg);
    S('line', { class: 'fan-edge', x1: t0 + 2, x2: t1 - 2, y1: 0, y2: 0 }, linkSvg);
    link.classList.toggle('is-on', !!act);
  }
  function select(step, variant) {
    var changed = step !== state.step;
    state.step = step;
    if (variant) state.variant = variant;
    if (changed) {
      $$('.pane', card).forEach(function (p) { p.hidden = p.dataset.pane !== step; });
      card.scrollTop = 0;
    }
    paint();
  }

  var restTimer = null, dwellTimer = null;
  function disarm() { clearTimeout(restTimer); clearTimeout(dwellTimer); restTimer = dwellTimer = null; }
  $$('.hot').forEach(function (el) {
    var go = function () { if (!state.pinned) select(el.dataset.step, el.dataset.variant); };
    el.addEventListener('pointerenter', function (e) {
      if (e.pointerType !== 'mouse') return;
      disarm();
      restTimer = setTimeout(go, 110);
      dwellTimer = setTimeout(go, 420);
    });
    // a pointer that is only passing over on its way to the card never comes to rest
    el.addEventListener('pointermove', function (e) {
      if (e.pointerType !== 'mouse' || restTimer == null) return;
      clearTimeout(restTimer);
      restTimer = setTimeout(go, 110);
    });
    el.addEventListener('pointerleave', disarm);
    el.addEventListener('click', function () {
      disarm();
      var same = el.classList.contains('is-active');
      state.pinned = !(same && state.pinned);
      select(el.dataset.step, el.dataset.variant);
      if (window.matchMedia('(max-width: 1020px)').matches) {
        card.scrollIntoView({ block: 'start', behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
      }
    });
    el.addEventListener('keydown', function (e) {
      if (el.tagName === 'BUTTON' || (e.key !== 'Enter' && e.key !== ' ')) return;
      e.preventDefault();
      el.click();
    });
    el.addEventListener('focus', function () { if (el.matches(':focus-visible')) go(); });
  });
  $$('.variant', card).forEach(function (b) {
    b.addEventListener('click', function () { select('focus', b.dataset.variant); });
    b.addEventListener('pointerenter', function (e) { if (e.pointerType === 'mouse') select('focus', b.dataset.variant); });
  });
  $('#pin').addEventListener('click', function () { state.pinned = false; paint(); });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && state.pinned) { state.pinned = false; paint(); } });

  // ------------------------------------------------- wires between the nodes
  function drawWires() {
    var Fr = flow.getBoundingClientRect();
    if (!Fr.width) return;
    var box = function (sel) {
      var r = $(sel, flow).getBoundingClientRect();
      return { l: r.left - Fr.left, r: r.right - Fr.left, t: r.top - Fr.top, b: r.bottom - Fr.top, w: r.width, h: r.height,
        cx: (r.left + r.right) / 2 - Fr.left, cy: (r.top + r.bottom) / 2 - Fr.top };
    };
    var I = box('.n-input'), Q = box('#n-question'), G = box('.n-ground'), Fo = box('.n-focus'), R = box('.n-refer'),
      A = box('#n-answer'), CT = box('#crop-tile');
    wires.setAttribute('viewBox', '0 0 ' + Fr.width + ' ' + Fr.height);
    wires.textContent = '';
    function wire(id, pts, o) {
      o = o || {};
      var a = pts[pts.length - 2], b = pts[pts.length - 1], an = Math.atan2(b[1] - a[1], b[0] - a[0]), s = 12;
      // the line stops inside its arrowhead, so that a thick stroke does not blunt the tip
      var line = pts.slice(0, -1).concat([[b[0] - (s - 4) * Math.cos(an), b[1] - (s - 4) * Math.sin(an)]]);
      var d = line.map(function (p, i) { return (i ? 'L' : 'M') + p[0].toFixed(1) + ',' + p[1].toFixed(1); }).join('');
      wireState(S('path', { class: 'wire' + (o.thin ? ' is-thin' : ''), d: d, 'data-w': id }, wires));
      var p1 = [b[0] - s * Math.cos(an - 0.44), b[1] - s * Math.sin(an - 0.44)], p2 = [b[0] - s * Math.cos(an + 0.44), b[1] - s * Math.sin(an + 0.44)];
      wireState(S('path', { class: 'wire-head', d: 'M' + b[0] + ',' + b[1] + 'L' + p1[0] + ',' + p1[1] + 'L' + p2[0] + ',' + p2[1] + 'Z', 'data-w': id }, wires));
      if (o.dot) wireState(S('circle', { class: 'wire-head', cx: pts[0][0], cy: pts[0][1], r: 4.5, 'data-w': id }, wires));
      if (o.tag) wireState(T(wires, o.tag[1], o.tag[2], o.tag[0], { class: 'wire-tag', 'data-w': id, 'text-anchor': o.tag[3] || 'start' }));
    }
    var place = function (el, x, y) { el.style.left = x + 'px'; el.style.top = y + 'px'; };
    if (Fo.l > G.r) {
      // landscape: input | 1 grounding | 2 focus | 3 referring, long wires in lanes above and below
      var yi = clamp(I.t + I.h * 0.42, G.t + 16, G.b - 16);
      wire('ig', [[I.r, yi], [G.l - 1, yi]]);
      wire('qg', [[Q.r, Q.cy], [G.l - 1, Q.cy]]);
      // the image also goes to focus: a branch over the top of grounding
      var xb = (I.r + G.l) / 2 - 1, yt = G.t - 22;
      wire('if', [[xb, yi], [xb, yt], [Fo.cx, yt], [Fo.cx, Fo.t - 1]], { tag: ['I', xb + 8, yt - 7], dot: true });
      var yc = CT.cy, xc = (G.r + Fo.l) / 2;
      wire('gf', [[G.r, yc], [Fo.l - 1, yc]], { tag: ['b', xc, yc - 21, 'middle'] });
      wire('fr', [[Fo.r, yc], [R.l - 1, yc]], { tag: ['C', (Fo.r + R.l) / 2 - 1, yc - 8, 'middle'] });
      // text alone passes under the focus node
      var yu = Math.min(G.b, R.b) - 24;
      wire('gr', [[G.r, yu], [R.l - 1, yu]], { thin: true });
      var yb = Math.max(G.b, R.b, Q.b), y1 = yb + 24, y2 = yb + 48;
      var xr1 = R.l + R.w * 0.3, xg1 = G.cx;
      wire('rg', [[xr1, R.b], [xr1, y1], [xg1, y1], [xg1, G.b + 1]]);
      var xa = R.l + R.w * 0.7;
      wire('qa', [[Q.cx, Q.b], [Q.cx, y2], [xa, y2], [xa, R.b + 1]]);
      place($('#chip-call'), xc, yc);
      place($('#chip-loop'), (xr1 + xg1) / 2, y1);
      place($('#lab-direct'), (Q.cx + xa) / 2, y2);
    } else {
      // portrait: input and focus on the left, question, grounding and referring on the right
      var xq = G.l + Math.min(40, G.w * 0.16);
      wire('qg', [[xq, Q.b], [xq, G.t - 1]]);
      var yig = clamp(G.t + 24, I.t + 12, I.b - 12);
      wire('ig', [[I.r, yig], [G.l - 1, yig]]);
      var xif = Fo.l + Fo.w * 0.26;
      wire('if', [[xif, I.b], [xif, Fo.t - 1]], { tag: ['I', xif + 7, (I.b + Fo.t) / 2 + 4] });
      var xg = G.l + Math.min(G.w * 0.36, 130), xf = Fo.l + Fo.w * 0.76, ym = Fo.t - 30;
      wire('gf', [[xg, G.b], [xg, ym], [xf, ym], [xf, Fo.t - 1]], { tag: ['b', xg + 7, ym - 8] });
      var yfr = clamp(CT.cy, R.t + 16, R.b - 16);
      wire('fr', [[Fo.r, yfr], [R.l - 1, yfr]], { tag: ['C', (Fo.r + R.l) / 2, yfr - 7, 'middle'] });
      var xh = G.l + G.w * 0.5;
      wire('gr', [[xh, G.b], [xh, R.t - 1]], { thin: true });
      var xl = G.r - Math.min(46, G.w * 0.16);
      wire('rg', [[xl, R.t], [xl, G.b + 1]]);
      var xr = Fr.width - 17;
      wire('qa', [[Q.r, Q.cy], [xr, Q.cy], [xr, A.cy], [A.r + 1, A.cy]]);
      place($('#chip-call'), (xf + xg) / 2, ym);
      place($('#chip-loop'), Math.min(xl, Fr.width - $('#chip-loop').offsetWidth / 2 - 4), (G.b + R.t) / 2);
      place($('#lab-direct'), xr, (Q.cy + A.cy) / 2);
    }
    paint();
  }
  if (window.ResizeObserver) new ResizeObserver(drawWires).observe(flow);
  window.addEventListener('resize', drawWires);
  $$('img', flow).forEach(function (im) { if (!im.complete) im.addEventListener('load', drawWires); });
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(drawWires);
  drawWires();

  // ------------------------------------------------------------- copy BibTeX
  var copy = $('#copy-bib');
  if (copy) copy.addEventListener('click', function () {
    var text = $('#bibtex').textContent, done = function (ok) {
      copy.textContent = ok ? 'Copied' : 'Select the text to copy';
      setTimeout(function () { copy.textContent = 'Copy'; }, 1800);
    };
    try { navigator.clipboard.writeText(text).then(function () { done(true); }, function () { done(false); }); }
    catch (e) { done(false); }
  });
})();
