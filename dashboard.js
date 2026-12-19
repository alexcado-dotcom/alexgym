// Dashboard de evolución: periodo (día, semana, mes, rango), plan vs real,
// comparación contra otras semanas y evolución por ejercicio.
const C_REAL = '#257de0';   // serie principal (validada sobre blanco)
const C_SOFT = '#cce3fd';   // misma familia, tono claro para el resto de semanas
const C_PLAN = '#d6d6d6';   // referencia del plan
const DAY_MS = 86400000;

function dashState() {
  prefs.dash = prefs.dash || {};
  const d = prefs.dash;
  if (!['day', 'week', 'month', 'range'].includes(d.mode)) d.mode = 'week';
  if (!d.anchor) d.anchor = Date.now();
  if (!d.to) d.to = isoDate(Date.now());
  if (!d.from) d.from = isoDate(Date.now() - 27 * DAY_MS);
  return d;
}
function isoDate(t) { const d = new Date(t); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; }
function parseIso(s) { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d).getTime(); }
function startOfDay(t) { const d = new Date(t); d.setHours(0, 0, 0, 0); return d.getTime(); }
function startOfWeek(t) { const d = new Date(startOfDay(t)); const wd = (d.getDay() + 6) % 7; d.setDate(d.getDate() - wd); return d.getTime(); }
function addDays(t, n) { const d = new Date(t); d.setDate(d.getDate() + n); return d.getTime(); }
const fmtShort = t => new Date(t).toLocaleDateString('es-MX', { day: 'numeric', month: 'short' });

// Rango [inicio, fin) del periodo elegido, su etiqueta y el periodo con el que se compara.
function periodRange(st) {
  const a = st.anchor;
  if (st.mode === 'day') {
    const s = startOfDay(a);
    return { s, e: addDays(s, 1), label: new Date(s).toLocaleDateString('es-MX', { weekday: 'long', day: 'numeric', month: 'long' }) };
  }
  if (st.mode === 'week') {
    const s = startOfWeek(a);
    return { s, e: addDays(s, 7), label: `Semana del ${fmtShort(s)} al ${fmtShort(addDays(s, 6))}` };
  }
  if (st.mode === 'month') {
    const d = new Date(a); const s = new Date(d.getFullYear(), d.getMonth(), 1).getTime();
    const e = new Date(d.getFullYear(), d.getMonth() + 1, 1).getTime();
    const label = new Date(s).toLocaleDateString('es-MX', { month: 'long', year: 'numeric' });
    return { s, e, label: label[0].toUpperCase() + label.slice(1) };
  }
  let s = parseIso(st.from), e = addDays(parseIso(st.to), 1);
  if (e <= s) [s, e] = [addDays(e, -1), addDays(s, 1)];
  return { s, e, label: `Del ${fmtShort(s)} al ${fmtShort(addDays(e, -1))}` };
}
function previousRange(st, cur) {
  if (st.mode === 'month') {
    const d = new Date(cur.s); const s = new Date(d.getFullYear(), d.getMonth() - 1, 1).getTime();
    return { s, e: cur.s, label: 'mes anterior' };
  }
  const len = cur.e - cur.s;
  return { s: cur.s - len, e: cur.s, label: st.mode === 'week' ? 'semana anterior' : st.mode === 'day' ? 'día anterior' : 'periodo anterior' };
}
function shiftAnchor(st, dir) {
  if (st.mode === 'day') st.anchor = addDays(st.anchor, dir);
  if (st.mode === 'week') st.anchor = addDays(st.anchor, 7 * dir);
  if (st.mode === 'month') { const d = new Date(st.anchor); st.anchor = new Date(d.getFullYear(), d.getMonth() + dir, 15).getTime(); }
}

function sessionsBetween(s, e) { return db.sessions.filter(x => x.end && x.start >= s && x.start < e).sort((a, b) => a.start - b.start); }

// En la vista de día, se compara contra la última vez que hiciste ese mismo día de la rutina.
function dayComparison(cur) {
  const today = sessionsBetween(cur.s, cur.e);
  if (!today.length) return null;
  const ref = today.filter(x => !isFree(x)).pop();
  if (!ref) return null;
  const prev = db.sessions.filter(x => x.end && !isFree(x) && x.start < cur.s && x.day === ref.day && (x.routineId || 'coach-4s') === (ref.routineId || 'coach-4s'))
    .sort((a, b) => b.start - a.start)[0];
  return prev ? { list: [prev], label: `${ref.day} anterior (${fmtShort(prev.start)})` } : null;
}

function metrics(list) {
  const m = { count: list.filter(s => !isFree(s)).length, free: 0, freeMin: 0, planned: 0, ok: 0, failed: 0, volume: 0, repsDone: 0, repsTarget: 0, rpeSum: 0, rpeN: 0, minutes: 0 };
  list.forEach(s => {
    m.minutes += Math.round((s.end - s.start) / 60000);
    if (isFree(s)) { m.free++; m.freeMin += s.minutes || 0; if (s.rpe != null) { m.rpeSum += s.rpe; m.rpeN++; } return; }
    s.items.forEach(it => {
      const nPlan = it.nSets ?? it.sets.length;
      m.planned += nPlan;
      if (it.unit === 'reps') m.repsTarget += nPlan * it.max;
      it.sets.forEach(x => {
        if (x.st === 'ok') m.ok++;
        if (x.st === 'no') m.failed++;
        if (x.st && it.unit === 'reps') {
          const r = num(x.r) || 0; m.repsDone += r;
          if (it.weighted && it.wLabel !== 'asistencia') m.volume += (num(x.w) || 0) * r * (it.perSide ? 2 : 1);
        }
        if (x.st && x.rpe != null) { m.rpeSum += x.rpe; m.rpeN++; }
      });
    });
  });
  m.compliance = m.planned ? m.ok / m.planned : null;
  m.rpe = m.rpeN ? m.rpeSum / m.rpeN : null;
  return m;
}

function deltaHtml(cur, prev, fmt = v => fmtNum(v), neutral = false) {
  if (prev == null || cur == null) return '<div class="k">sin comparación</div>';
  const diff = cur - prev;
  if (Math.abs(diff) < 1e-9) return '<div class="k">= igual</div>';
  const up = diff > 0;
  return `<div class="k delta ${neutral ? '' : up ? 'good' : 'bad'}">${up ? '▲' : '▼'} ${fmt(Math.abs(diff))}</div>`;
}

/* ---------- Gráficas SVG ---------- */
const W = 340, H = 170, PADL = 34, PADR = 8, PADT = 14, PADB = 26;

function niceMax(v) {
  if (!v || v <= 0) return 1;
  const p = Math.pow(10, Math.floor(Math.log10(v))); const n = v / p;
  return (n <= 1 ? 1 : n <= 2 ? 2 : n <= 5 ? 5 : 10) * p;
}
function axisHtml(max, fmtY) {
  let h = '';
  [0, 0.5, 1].forEach(f => {
    const y = PADT + (H - PADT - PADB) * (1 - f);
    h += `<line x1="${PADL}" x2="${W - PADR}" y1="${y}" y2="${y}" stroke="#ececec" stroke-width="1"/>`;
    h += `<text x="${PADL - 6}" y="${y + 4}" text-anchor="end" class="ax">${esc(fmtY(max * f))}</text>`;
  });
  return h;
}

// Barras: points = [{label, value, hi, tip}]
function barChart(id, points, fmtY) {
  const max = niceMax(Math.max(...points.map(p => p.value || 0)));
  const iw = W - PADL - PADR, ih = H - PADT - PADB;
  const bw = Math.min(28, iw / points.length - 6);
  let h = `<svg viewBox="0 0 ${W} ${H}" class="chart" data-chart="${id}" role="img">` + axisHtml(max, fmtY);
  points.forEach((p, i) => {
    const cx = PADL + iw * (i + 0.5) / points.length;
    const bh = (p.value || 0) / max * ih;
    const y = PADT + ih - bh;
    if (bh > 0) {
      const r = Math.min(4, bh);
      h += `<path d="M${cx - bw / 2},${PADT + ih} V${y + r} q0,-${r} ${r},-${r} H${cx + bw / 2 - r} q${r},0 ${r},${r} V${PADT + ih} Z" fill="${p.hi ? C_REAL : C_SOFT}"/>`;
    }
    h += `<text x="${cx}" y="${H - 8}" text-anchor="middle" class="ax ${p.hi ? 'hi' : ''}">${esc(p.label)}</text>`;
    h += `<rect x="${cx - iw / points.length / 2}" y="${PADT}" width="${iw / points.length}" height="${ih + PADB}" fill="transparent" data-tip="${esc(p.tip)}"/>`;
  });
  return h + '</svg>';
}

// Línea con puntos y, opcionalmente, una línea de referencia del plan (punteada).
function lineChart(id, points, fmtY, planValues) {
  const vals = points.map(p => p.value).concat(planValues || []).filter(v => v != null);
  const max = niceMax(Math.max(...vals, 0));
  const iw = W - PADL - PADR, ih = H - PADT - PADB;
  const x = i => PADL + (points.length === 1 ? iw / 2 : iw * i / (points.length - 1));
  const y = v => PADT + ih - v / max * ih;
  let h = `<svg viewBox="0 0 ${W} ${H}" class="chart" data-chart="${id}" role="img">` + axisHtml(max, fmtY);
  if (planValues) {
    const d = planValues.map((v, i) => `${i ? 'L' : 'M'}${x(i)},${y(v)}`).join(' ');
    h += `<path d="${d}" fill="none" stroke="#8a8a8a" stroke-width="2" stroke-dasharray="5 4"/>`;
  }
  const d = points.map((p, i) => `${i ? 'L' : 'M'}${x(i)},${y(p.value)}`).join(' ');
  h += `<path d="${d}" fill="none" stroke="${C_REAL}" stroke-width="2" stroke-linejoin="round"/>`;
  points.forEach((p, i) => { h += `<circle cx="${x(i)}" cy="${y(p.value)}" r="4" fill="${C_REAL}" stroke="#fff" stroke-width="2"/>`; });
  const step = Math.max(1, Math.ceil(points.length / 6));
  points.forEach((p, i) => {
    const anchor = points.length > 1 && i === 0 ? 'start' : points.length > 1 && i === points.length - 1 ? 'end' : 'middle';
    if (i % step === 0 || i === points.length - 1) h += `<text x="${x(i)}" y="${H - 8}" text-anchor="${anchor}" class="ax">${esc(p.label)}</text>`;
    const hw = points.length === 1 ? iw / 2 : iw / (points.length - 1) / 2;
    h += `<rect x="${x(i) - hw}" y="${PADT}" width="${hw * 2}" height="${ih + PADB}" fill="transparent" data-tip="${esc(p.tip)}" data-cx="${x(i)}"/>`;
  });
  return h + `<line class="xhair" x1="0" x2="0" y1="${PADT}" y2="${PADT + ih}" stroke="#000" stroke-width="1" opacity="0"/></svg>`;
}

function tableHtml(head, rows) {
  return `<details class="tbl"><summary>Ver como tabla</summary><table><thead><tr>${head.map(h => `<th>${esc(h)}</th>`).join('')}</tr></thead>
    <tbody>${rows.map(r => `<tr>${r.map(c => `<td>${esc(c)}</td>`).join('')}</tr>`).join('')}</tbody></table></details>`;
}

/* ---------- Pantalla ---------- */
function renderDashboard() {
  const st = dashState();
  setHeader('Mi evolución', true);
  const cur = periodRange(st);
  const list = sessionsBetween(cur.s, cur.e);
  const routineList = list.filter(x => !isFree(x));
  let cmp;
  if (st.mode === 'day') cmp = dayComparison(cur);
  else { const p = previousRange(st, cur); cmp = { list: sessionsBetween(p.s, p.e), label: p.label }; }
  const m = metrics(list);
  const pm = cmp ? metrics(cmp.list) : null;

  let h = `<div class="dash-filters"><div class="chips">` +
    [['day', 'Día'], ['week', 'Semana'], ['month', 'Mes'], ['range', 'Rango']].map(([k, l]) =>
      `<button class="chip ${st.mode === k ? 'on' : ''}" data-dmode="${k}">${l}</button>`).join('') + '</div>';
  if (st.mode === 'range') {
    h += `<div class="range-row"><label>Desde<input class="inp" type="date" data-dfrom value="${esc(st.from)}"></label>
      <label>Hasta<input class="inp" type="date" data-dto value="${esc(st.to)}"></label></div>
      <div class="chips" style="margin-top:8px">${[[7, '7 días'], [30, '30 días'], [90, '90 días']].map(([n, l]) =>
        `<button class="chip" data-dpreset="${n}">${l}</button>`).join('')}</div>`;
  } else {
    h += `<div class="period-nav"><button class="ib" data-dshift="-1" aria-label="Anterior">‹</button>
      <div class="period-label">${esc(cur.label)}</div>
      <button class="ib" data-dshift="1" aria-label="Siguiente">›</button></div>`;
  }
  h += '</div>';

  if (!db.sessions.some(x => x.end)) {
    h += '<p class="muted" style="margin-top:24px">Todavía no hay entrenamientos terminados. Cuando registres algunos, aquí verás tu evolución.</p>';
    $view.innerHTML = h; return;
  }

  // 1. Números principales
  const cmpLabel = cmp ? `vs ${cmp.label}` : 'sin periodo para comparar';
  h += `<h2>Resumen</h2><div class="muted small" style="margin:-6px 0 10px">${esc(cmpLabel)}</div><div class="stat-grid two">
    <div class="stat"><div class="v">${m.count}</div><div class="k">entrenamientos de rutina</div>${deltaHtml(m.count, pm && pm.count)}</div>
    <div class="stat"><div class="v">${m.compliance != null ? Math.round(m.compliance * 100) + '%' : '–'}</div><div class="k">cumplimiento del plan</div>
      ${deltaHtml(m.compliance != null ? m.compliance * 100 : null, pm && pm.compliance != null ? pm.compliance * 100 : null, v => Math.round(v) + ' pts')}</div>
    <div class="stat"><div class="v">${fmtNum(Math.round(m.volume))}</div><div class="k">kg de volumen</div>${deltaHtml(m.volume, pm && pm.count ? pm.volume : null, v => fmtNum(Math.round(v)) + ' kg')}</div>
    <div class="stat"><div class="v">${m.rpe != null ? fmtNum(m.rpe) : '–'}</div><div class="k">esfuerzo medio (RPE)</div>${deltaHtml(m.rpe, pm && pm.rpe, v => fmtNum(v), true)}</div>
  </div>
  <div class="stat free-stat"><div class="grow"><div class="k">Actividad libre (correr, pádel…)</div>
    <div class="v">${m.free} ${m.free === 1 ? 'sesión' : 'sesiones'} · ${m.freeMin} min</div></div>${deltaHtml(m.freeMin, pm && pm.freeMin, v => Math.round(v) + ' min')}</div>`;

  // 2. Plan vs real
  h += `<h2>Plan vs real</h2><div class="card">`;
  if (!routineList.length) h += '<p class="muted" style="margin:0">No hay entrenamientos de rutina en este periodo.</p>';
  else {
    const bar = (label, done, plan, unit) => {
      const pct = plan ? Math.min(100, done / plan * 100) : 0;
      return `<div class="pv"><div class="pv-top"><span>${label}</span><b>${fmtNum(done)} <span class="muted">de ${fmtNum(plan)} ${unit}</span></b></div>
        <div class="pv-track"><div class="pv-fill" style="width:${pct}%"></div></div><div class="muted small">${plan ? Math.round(done / plan * 100) : 0}% de lo que pedía la rutina</div></div>`;
    };
    h += bar('Series completadas', m.ok, m.planned, 'series');
    h += bar('Repeticiones', m.repsDone, m.repsTarget, 'reps');
    if (m.failed) h += `<div class="muted small" style="margin-top:6px">${m.failed} series empezadas sin terminar.</div>`;
  }
  h += '</div>';

  // Detalle por ejercicio en el periodo
  const byEx = {};
  list.forEach(s => s.items.forEach(it => {
    const e = byEx[it.id] = byEx[it.id] || { name: it.name, unit: it.unit, weighted: it.weighted, plan: targetLabel(it), max: it.max, done: 0, planned: 0, reps: [], topW: null, rpe: [] };
    e.planned += it.nSets ?? it.sets.length; e.plan = targetLabel(it); e.max = it.max;
    it.sets.forEach(x => {
      if (x.st === 'ok') e.done++;
      if (x.st) { const r = num(x.r); if (r != null) e.reps.push(r); const w = num(x.w); if (it.weighted && w != null) e.topW = Math.max(e.topW ?? 0, w); if (x.rpe != null) e.rpe.push(x.rpe); }
    });
  }));
  const exRows = Object.values(byEx).filter(e => e.reps.length || e.done);
  if (exRows.length) {
    h += `<h2>Por ejercicio</h2><div class="card ex-list">`;
    exRows.forEach((e, idx) => {
      if (idx === 6) h += `<details class="more"><summary>Ver los ${exRows.length - 6} ejercicios restantes</summary>`;
      const avg = e.reps.length ? e.reps.reduce((a, b) => a + b, 0) / e.reps.length : 0;
      const ratio = e.max ? avg / e.max : 1;
      const [icon, txt] = e.done >= e.planned && ratio >= 1 ? ['✓', 'Cumpliste'] : ratio >= 0.85 ? ['≈', 'Cerca'] : ['✗', 'Por debajo'];
      h += `<div class="ex-row"><div class="grow"><div class="ex-name" style="font-size:15px">${esc(e.name)}</div>
        <div class="muted small">Plan ${esc(e.plan)} · Real ${e.done}/${e.planned} series, ${fmtNum(avg)} ${e.unit === 'reps' ? 'reps' : e.unit} prom.${e.topW != null ? ` · ${fmtNum(e.topW)} kg máx.` : ''}</div></div>
        <span class="badge ${icon === '✓' ? 'ok' : ''}">${icon} ${txt}</span></div>`;
    });
    if (exRows.length > 6) h += '</details>';
    h += '</div>';
  }

  // 3. Comparación contra otras semanas (8 semanas del calendario)
  const endWeek = startOfWeek(st.mode === 'range' ? cur.e - 1 : cur.s);
  const weeks = [];
  for (let i = 7; i >= 0; i--) {
    const s = addDays(endWeek, -7 * i); const wm = metrics(sessionsBetween(s, addDays(s, 7)));
    weeks.push({ s, m: wm, label: fmtShort(s).replace('.', '') });
  }
  const hiWeek = st.mode === 'week' ? startOfWeek(cur.s) : st.mode === 'day' ? startOfWeek(cur.s) : endWeek;
  h += `<h2>Contra otras semanas</h2><div class="card"><div class="chart-title">Volumen por semana (kg)</div>
    ${barChart('wvol', weeks.map(w => ({ label: w.label, value: Math.round(w.m.volume), hi: w.s === hiWeek,
      tip: `Semana del ${fmtShort(w.s)}|${fmtNum(Math.round(w.m.volume))} kg · ${w.m.count} ${w.m.count === 1 ? 'entrenamiento' : 'entrenamientos'}` })), v => v >= 1000 ? fmtNum(Math.round(v / 100) / 10) + 'k' : fmtNum(Math.round(v)))}
    <div class="chart-title" style="margin-top:14px">Cumplimiento del plan por semana (%)</div>
    ${barChart('wcomp', weeks.map(w => ({ label: w.label, value: w.m.compliance != null ? Math.round(w.m.compliance * 100) : 0, hi: w.s === hiWeek,
      tip: `Semana del ${fmtShort(w.s)}|${w.m.compliance != null ? Math.round(w.m.compliance * 100) + '%' : 'sin entrenamientos'} · ${w.m.ok} de ${w.m.planned} series` })), v => Math.round(v) + '%')}
    <div class="muted small">Toca una barra para ver el detalle. La barra oscura es el periodo seleccionado.</div>
    ${tableHtml(['Semana', 'Entrenos', 'Volumen (kg)', 'Cumplimiento', 'RPE'], weeks.map(w => [fmtShort(w.s), w.m.count, fmtNum(Math.round(w.m.volume)),
      w.m.compliance != null ? Math.round(w.m.compliance * 100) + '%' : '–', w.m.rpe != null ? fmtNum(w.m.rpe) : '–']))}</div>`;

  // 4. Evolución por ejercicio
  const exIds = {};
  db.sessions.filter(x => x.end).forEach(s => s.items.forEach(it => { if (it.weighted && it.unit === 'reps' && it.sets.some(x => x.st && num(x.w) != null)) exIds[it.id] = it.name; }));
  const ids = Object.keys(exIds);
  if (ids.length) {
    if (!ids.includes(st.ex)) st.ex = ids[0];
    const until = st.mode === 'range' ? cur.e : cur.e;
    const from = st.mode === 'range' ? cur.s : -Infinity;
    const pts = [];
    db.sessions.filter(x => x.end && x.start < until && x.start >= from).sort((a, b) => a.start - b.start).forEach(s => {
      const it = s.items.find(i => i.id === st.ex); if (!it) return;
      const done = it.sets.filter(x => x.st && num(x.w) != null);
      if (!done.length) return;
      const top = Math.max(...done.map(x => num(x.w)));
      const reps = done.map(x => num(x.r) || 0);
      pts.push({ t: s.start, top, avgReps: reps.reduce((a, b) => a + b, 0) / reps.length, target: it.max,
        rpe: done.filter(x => x.rpe != null).map(x => x.rpe), wk: s.week, day: s.day });
    });
    const last = pts.slice(-12);
    h += `<h2>Evolución por ejercicio</h2><div class="card">
      <select class="inp" data-dex>${ids.sort((a, b) => exIds[a].localeCompare(exIds[b], 'es')).map(id => `<option value="${esc(id)}" ${id === st.ex ? 'selected' : ''}>${esc(exIds[id])}</option>`).join('')}</select>
      <div class="muted small" style="margin:6px 0 10px">${st.mode === 'range' ? 'Sesiones dentro del rango' : 'Últimas 12 sesiones hasta el periodo seleccionado'}</div>`;
    if (!last.length) h += '<p class="muted">Sin registros de este ejercicio en ese periodo.</p>';
    else {
      const tipOf = p => `${fmtShort(p.t)} · S${p.wk} ${p.day}|${fmtNum(p.top)} kg máx. · ${fmtNum(p.avgReps)} reps prom. (objetivo ${p.target})${p.rpe.length ? ' · RPE ' + fmtNum(p.rpe.reduce((a, b) => a + b, 0) / p.rpe.length) : ''}`;
      h += `<div class="chart-title">Peso máximo (kg)</div>
        ${lineChart('exw', last.map(p => ({ label: fmtShort(p.t), value: p.top, tip: tipOf(p) })), v => fmtNum(Math.round(v * 10) / 10))}
        <div class="chart-title" style="margin-top:14px">Repeticiones promedio vs objetivo</div>
        ${lineChart('exr', last.map(p => ({ label: fmtShort(p.t), value: p.avgReps, tip: tipOf(p) })), v => fmtNum(Math.round(v)), last.map(p => p.target))}
        <div class="legend"><span><i style="background:${C_REAL}"></i>Real</span><span><i class="dash"></i>Objetivo de la rutina</span></div>
        ${tableHtml(['Fecha', 'Peso máx.', 'Reps prom.', 'Objetivo'], last.map(p => [fmtShort(p.t), fmtNum(p.top) + ' kg', fmtNum(p.avgReps), p.target]))}`;
    }
    h += '</div>';
  }
  $view.innerHTML = h;
  $view.dataset.sid = '';
  const f = $view.querySelector('.dash-filters');
  if (f) f.style.top = document.querySelector('.topbar').offsetHeight + 'px';
}

/* ---------- Eventos ---------- */
const $tip = document.createElement('div');
$tip.className = 'chart-tip'; $tip.hidden = true;
document.body.appendChild($tip);

function showTip(target, evt) {
  const [a, b] = (target.dataset.tip || '').split('|');
  $tip.replaceChildren();
  const strong = document.createElement('b'); strong.textContent = b || a;
  const small = document.createElement('div'); small.textContent = b ? a : '';
  $tip.append(strong, small); $tip.hidden = false;
  const r = target.closest('svg').getBoundingClientRect();
  const x = Math.min(Math.max(evt.clientX, 90), window.innerWidth - 90);
  $tip.style.left = x + 'px'; $tip.style.top = (r.top + window.scrollY - 8) + 'px';
  const svg = target.closest('svg'); const xh = svg.querySelector('.xhair');
  if (xh && target.dataset.cx) { xh.setAttribute('x1', target.dataset.cx); xh.setAttribute('x2', target.dataset.cx); xh.setAttribute('opacity', '0.4'); }
}
function hideTip() { $tip.hidden = true; document.querySelectorAll('.xhair').forEach(x => x.setAttribute('opacity', '0')); }

document.getElementById('view').addEventListener('pointermove', e => {
  if (!location.hash.startsWith('#/d')) return;
  const t = e.target.closest('[data-tip]');
  if (t) showTip(t, e); else hideTip();
});
document.getElementById('view').addEventListener('pointerleave', hideTip);

document.getElementById('view').addEventListener('click', e => {
  if (!location.hash.startsWith('#/d')) return;
  const tipT = e.target.closest('[data-tip]');
  if (tipT) return showTip(tipT, e);
  hideTip();
  const t = e.target.closest('[data-dmode], [data-dshift], [data-dpreset]');
  if (!t) return;
  const st = dashState();
  if (t.dataset.dmode) { st.mode = t.dataset.dmode; if (st.mode !== 'range') st.anchor = Date.now(); }
  if (t.dataset.dshift) shiftAnchor(st, +t.dataset.dshift);
  if (t.dataset.dpreset) { st.to = isoDate(Date.now()); st.from = isoDate(Date.now() - (+t.dataset.dpreset - 1) * DAY_MS); }
  savePrefs(); renderDashboard();
});
document.getElementById('view').addEventListener('change', e => {
  if (!location.hash.startsWith('#/d')) return;
  const st = dashState(); const el = e.target;
  if (el.dataset.dfrom !== undefined && el.value) st.from = el.value;
  else if (el.dataset.dto !== undefined && el.value) st.to = el.value;
  else if (el.dataset.dex !== undefined) st.ex = el.value;
  else return;
  savePrefs(); renderDashboard();
});
