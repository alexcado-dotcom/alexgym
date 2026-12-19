// AlexGym · Etapa 1. Todo se guarda en el celular (localStorage), nada sale de él
// salvo lo que tú decidas compartir.
const APP_VERSION = 9;
const KEY = 'alexgym.v1';
const PREF = 'alexgym.prefs';
const db = load();
const prefs = JSON.parse(localStorage.getItem(PREF) || '{}');
const $view = document.getElementById('view');
const $title = document.getElementById('title');
const $back = document.getElementById('back');
const $clock = document.getElementById('clock');
const $lightbox = document.getElementById('lightbox');

function load() {
  try {
    const d = JSON.parse(localStorage.getItem(KEY));
    if (d && Array.isArray(d.sessions)) return d;
  } catch (e) { /* datos dañados: empezamos limpio pero no borramos nada */ }
  return { version: 1, sessions: [], currentId: null };
}
// Rutinas editables: la primera vez se copia la rutina del coach.
if (!Array.isArray(db.routines) || !db.routines.length) { db.routines = [defaultRoutine()]; db.activeRoutine = db.routines[0].id; }
if (!db.customEx) db.customEx = {};
if (!db.routines.some(r => r.id === db.activeRoutine)) db.activeRoutine = db.routines[0].id;
localStorage.setItem(KEY, JSON.stringify(db));
function save() { localStorage.setItem(KEY, JSON.stringify(db)); }
function savePrefs() { localStorage.setItem(PREF, JSON.stringify(prefs)); }
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const num = v => { const n = parseFloat(String(v).replace(',', '.')); return isNaN(n) ? null : n; };
const fmtDate = t => new Date(t).toLocaleDateString('es-MX', { weekday: 'short', day: 'numeric', month: 'short' });
const fmtNum = n => (Math.round(n * 10) / 10).toLocaleString('es-MX');
const unitShort = u => ({ reps: '', seg: 's', m: 'm', min: 'min' })[u];
const byId = id => db.sessions.find(s => s.id === id);
const current = () => (db.currentId ? byId(db.currentId) : null);
const imgSrc = (it, i = 0) => `img/${it.img}-${i}.jpg`;
const routine = () => db.routines.find(r => r.id === db.activeRoutine);
const exInfo = id => EXERCISES[id] || db.customEx[id] || { n: id, g: 'Otro', w: true };
const weeksOf = r => Object.keys(r.weeks).map(Number).sort((a, b) => a - b);
const daysOf = (r, w) => ALL_DAYS.filter(d => ((r.weeks[w] || {})[d] || []).length);
// Arma los bloques de un día con los datos completos de cada ejercicio.
function getSession(week, day, r = routine()) {
  const blocks = [];
  ((r.weeks[week] || {})[day] || []).forEach((it, k) => {
    const ex = exInfo(it.ex);
    const full = { id: it.ex, name: ex.n, group: ex.g, weighted: ex.w, img: ex.img || null, wLabel: ex.wLabel || 'peso',
      sets: it.sets, min: Math.min(it.min, it.max), max: Math.max(it.min, it.max), unit: it.unit, perSide: it.perSide, note: it.note || ex.note || '' };
    if (it.join && k > 0 && blocks.length) blocks[blocks.length - 1].push(full); else blocks.push([full]);
  });
  return blocks;
}
const thumbHtml = it => it.img ? `<img src="${imgSrc(it)}" alt="" loading="lazy">`
  : `<span class="noimg">${esc(it.group.slice(0, 3))}</span>`;
function toast(msg) {
  const t = document.createElement('div'); t.className = 'toast'; t.textContent = msg;
  document.body.appendChild(t); setTimeout(() => t.remove(), 2200);
}

/* ---------- Historial y recomendaciones ---------- */
function finishedSessions() { return db.sessions.filter(s => s.end).sort((a, b) => b.start - a.start); }

// Última vez que hiciste este ejercicio (sin contar la sesión indicada).
function lastPerformance(exId, excludeId, before = Infinity) {
  for (const s of db.sessions.filter(s => s.id !== excludeId && s.start < before).sort((a, b) => b.start - a.start)) {
    const it = s.items.find(i => i.id === exId && i.sets.some(x => x.st));
    if (it) return { item: it, date: s.start };
  }
  return null;
}

function roundTo(v, step) { return Math.round(v / step) * step; }

// Recomendación simple basada en la última vez: subir, mantener o bajar.
function recommend(it, last) {
  if (!last) {
    return it.weighted
      ? { cls: '', text: 'Primera vez: elige un peso con el que termines cerca del fallo (RPE 8-9).' }
      : null;
  }
  const L = last.item;
  const marked = L.sets.filter(s => s.st);
  const lastLine = 'Última vez (' + fmtDate(last.date) + '): ' + L.sets.filter(s => s.st).map(s => setText(L, s, true)).join(' · ');
  if (!it.weighted || !marked.length) return { cls: '', text: lastLine };

  const weights = marked.map(s => num(s.w)).filter(v => v != null);
  if (!weights.length) return { cls: '', text: lastLine };
  const lw = Math.max(...weights);
  const reps = marked.map(s => num(s.r) ?? 0);
  const allOk = marked.length === L.sets.length && marked.every(s => s.st === 'ok');
  const failed = L.sets.filter(s => s.st === 'no').length;
  const rpes = marked.map(s => s.rpe).filter(v => v != null);
  const rpeAvg = rpes.length ? rpes.reduce((a, b) => a + b, 0) / rpes.length : null;
  const topHit = reps.every(r => r >= Math.max(it.max, 1));
  const farBelow = reps.some(r => r < L.min - 2);
  const assisted = it.wLabel === 'asistencia'; // en dominadas asistidas, menos peso = más difícil
  const step = ['Pierna', 'Espalda', 'Pecho'].includes(it.group) ? 2.5 : 1;

  let cls, w, why;
  if (allOk && topHit && (rpeAvg == null || rpeAvg <= 9)) {
    cls = 'up'; w = assisted ? lw - step : lw + step; why = 'completaste todo con margen';
  } else if (failed >= 2 || farBelow || (rpeAvg != null && rpeAvg >= 9.8 && !allOk)) {
    cls = 'down'; w = assisted ? lw + roundTo(lw * 0.1, 0.5) : lw - Math.max(step, roundTo(lw * 0.1, 0.5)); why = 'te costó terminar las series';
  } else {
    cls = 'keep'; w = lw; why = `busca ${it.max} ${it.unit === 'reps' ? 'reps' : it.unit} en todas las series`;
  }
  w = Math.max(0, Math.round(w * 10) / 10);
  const verb = cls === 'up' ? (assisted ? 'Baja la asistencia a' : 'Sube a')
    : cls === 'down' ? (assisted ? 'Sube la asistencia a' : 'Baja a') : 'Mantén';
  return { cls, w, text: `<b>${verb} ${fmtNum(w)} kg</b>: ${why}.<br><span class="muted">${esc(lastLine)}</span>`, html: true };
}

function setText(it, s, short) {
  const v = s.r === '' || s.r == null ? '?' : s.r;
  let t = it.weighted && s.w !== '' && s.w != null ? `${s.w}kg×${v}` : `${v}${unitShort(it.unit)}`;
  if (short) return t + (s.st === 'no' ? '✗' : '');
  t += s.st === 'ok' ? ' ✓' : s.st === 'no' ? ' ✗' : ' –';
  const extra = [];
  if (s.rpe != null) extra.push('RPE ' + s.rpe);
  if (s.rir != null) extra.push('RIR ' + (s.rir >= 5 ? '5+' : s.rir));
  if (extra.length) t += ' (' + extra.join(', ') + ')';
  return t;
}

/* ---------- Navegación (usa # para que funcione el botón Atrás de Android) ---------- */
function go(hash) { if (location.hash === hash) render(); else location.hash = hash; }
window.addEventListener('hashchange', render);
$back.addEventListener('click', () => history.length > 1 ? history.back() : go('#/'));

let clockTimer = null;
function setHeader(title, back, startTime) {
  $title.textContent = title;
  $back.hidden = !back;
  clearInterval(clockTimer); $clock.textContent = '';
  if (startTime) {
    const tick = () => {
      const m = Math.floor((Date.now() - startTime) / 60000);
      $clock.textContent = `${Math.floor(m / 60)}:${String(m % 60).padStart(2, '0')}`;
    };
    tick(); clockTimer = setInterval(tick, 15000);
  }
}

function render() {
  const [, r, id] = (location.hash || '#/').split('/');
  window.scrollTo(0, 0);
  if (r === 'a') return renderFreeForm(id && isFree(byId(id)) ? byId(id) : null);
  if (r === 's' && byId(id) && isFree(byId(id))) return renderFreeForm(byId(id));
  if (r === 's' && byId(id)) return renderSession(byId(id));
  if (r === 'r' && byId(id) && isFree(byId(id))) return renderFreeSummary(byId(id));
  if (r === 'r' && byId(id)) return renderSummary(byId(id));
  if (r === 'h') return renderHistory();
  if (r === 'e') return renderEditor();
  if (r === 'd') return renderDashboard();
  renderHome();
}

/* ---------- Inicio: elegir semana y día ---------- */
function doneFor(week, day) {
  const rid = db.activeRoutine;
  return finishedSessions().find(s => s.week === week && s.day === day && (s.routineId || 'coach-4s') === rid);
}
function suggestedWeek() {
  const r = routine(), ws = weeksOf(r);
  for (const w of ws) if (daysOf(r, w).some(d => !doneFor(w, d))) return w;
  return ws[ws.length - 1] || 1;
}
function homeWeek() {
  const ws = weeksOf(routine());
  return ws.includes(prefs.week) ? prefs.week : suggestedWeek();
}

function renderHome() {
  const r = routine();
  const week = homeWeek();
  const cur = current();
  setHeader('AlexGym', false);
  let h = '';
  if (cur) {
    h += `<div class="card"><div class="muted small">Entrenamiento en curso</div>
      <div class="ex-name" style="margin:4px 0 10px">Semana ${cur.week} · ${esc(cur.day)}</div>
      <button class="btn primary" data-go="#/s/${cur.id}">Continuar</button></div>`;
  }
  h += `<div class="routine-bar"><div class="grow"><div class="muted small">Rutina</div><div class="ex-name">${esc(r.name)}</div></div>
    <button class="chip" data-go="#/e">✎ Editar</button></div>
    <button class="btn ghost sm" data-go="#/a" style="margin-top:10px">＋ Actividad libre (correr, pádel…)</button>`;
  h += `<h2>Semana</h2><div class="chips">` +
    weeksOf(r).map(w => `<button class="chip ${w === week ? 'on' : ''}" data-week="${w}">${w}</button>`).join('') +
    `</div><div class="phase">${esc(r.phases[week] || '')}</div><h2>¿Qué día vas a hacer?</h2>`;
  const days = daysOf(r, week);
  if (!days.length) h += '<p class="muted">Esta semana no tiene ejercicios. Agrégalos con ✎ Editar.</p>';
  for (const d of days) {
    const items = getSession(week, d).flat();
    const groups = [...new Set(items.map(i => i.group))].slice(0, 4).join(' · ');
    const done = doneFor(week, d);
    const live = cur && cur.week === week && cur.day === d;
    const badge = live ? '<span class="badge live">En curso</span>'
      : done ? `<span class="badge ok">✓ ${fmtDate(done.start)}</span>` : '';
    h += `<button class="day" data-day="${esc(d)}"><div class="grow"><div class="dname">${esc(d)}</div>
      <div class="dsub">${items.length} ejercicios · ${esc(groups)}</div></div>${badge}</button>`;
  }
  h += `<h2>Indicaciones del coach</h2><div class="card small muted">${GENERAL_NOTES.map(esc).join('<br>')}</div>`;
  h += `<div class="bottom"><div class="row-btns"><button class="btn primary" data-go="#/d">Mi evolución</button><button class="btn ghost" data-go="#/h">Historial</button></div></div>`;
  $view.innerHTML = h;
}

function startSession(week, day) {
  const cur = current();
  if (cur) {
    if (cur.week === week && (cur.routineId || 'coach-4s') === db.activeRoutine && cur.day === day) return go('#/s/' + cur.id);
    toast('Primero termina o descarta el entrenamiento en curso.');
    return;
  }
  const done = doneFor(week, day);
  if (done && !confirm(`Ya hiciste Semana ${week} · ${day} el ${fmtDate(done.start)}. ¿Hacerlo otra vez?`)) return;
  const id = 's' + Date.now().toString(36);
  const items = [];
  getSession(week, day).forEach((block, b) => block.forEach(it => {
    const rec = recommend(it, lastPerformance(it.id, id));
    items.push({
      ...it, nSets: it.sets, block: b, blockSize: block.length,
      sets: Array.from({ length: it.sets }, () => ({ w: rec && rec.w != null ? String(rec.w) : '', r: '', st: null, rpe: null, rir: null })),
    });
  }));
  db.sessions.push({ id, week, day, routineId: db.activeRoutine, phase: routine().phases[week] || '', start: Date.now(), end: null, items, note: '' });
  db.currentId = id; save();
  go('#/s/' + id);
}

/* ---------- Sesión: captura por serie ---------- */
function renderSession(s) {
  const live = !s.end;
  setHeader(`S${s.week} · ${s.day}`, true, live ? s.start : null);
  let h = `<div class="phase" style="margin-top:0">${esc(s.phase ?? PHASES[s.week] ?? '')}</div>`;
  if (!live) {
    const d = new Date(s.start); const iso = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    h += `<div class="card"><div class="ex-name" style="font-size:15px">✎ Editando un entrenamiento guardado</div>
      <div class="muted small">Los cambios se guardan solos. Puedes corregir pesos, repeticiones, series marcadas, esfuerzo y la fecha.</div>
      <label class="lbl-sm">Fecha</label><input class="inp" type="date" data-sdate value="${iso}"></div>`;
  }
  let lastBlock = -1;
  s.items.forEach((it, i) => {
    if (it.block !== lastBlock) {
      if (lastBlock !== -1) h += '</div>';
      const multi = it.blockSize > 1;
      h += `<div class="block ${multi ? 'multi' : ''}">` + (multi ? `<div class="block-label">Bloque de ${it.blockSize} ejercicios</div>` : '');
      lastBlock = it.block;
    }
    h += `<div id="card-${i}">${cardHtml(s, i)}</div>`;
  });
  h += '</div>';
  if (live) {
    h += `<button class="add-set" data-discard style="display:block;margin:20px auto">Descartar este entrenamiento</button>`;
    h += `<div class="bottom"><div><button class="btn primary" data-finish>Terminar entrenamiento</button></div></div>`;
  } else {
    h += `<button class="add-set danger" data-delsession style="display:block;margin:20px auto">Eliminar este entrenamiento</button>`;
    h += `<div class="bottom"><div><button class="btn primary" data-go="#/r/${s.id}">Guardar y ver resumen</button></div></div>`;
  }
  $view.innerHTML = h;
  $view.dataset.sid = s.id;
}

function cardHtml(s, i) {
  const it = s.items[i];
  const allMarked = it.sets.every(x => x.st);
  const rec = recommend(it, lastPerformance(it.id, s.id, s.start));
  let h = `<div class="card ${allMarked ? 'done' : ''}"><div class="ex-head">
    <button class="thumb" data-img="${i}" aria-label="Ver imagen">${thumbHtml(it)}</button>
    <div><div class="ex-name">${esc(it.name)}</div><div class="ex-target">${esc(targetLabel(it))}</div></div></div>`;
  if (it.note) h += `<div class="ex-note">${esc(it.note)}</div>`;
  if (rec) h += `<div class="hint ${rec.cls}">${rec.html ? rec.text : esc(rec.text)}</div>`;
  h += '<div class="sets">';
  it.sets.forEach((x, j) => {
    const ph = it.max;
    const ul = it.unit === 'reps' ? 'reps' : it.unit;
    h += `<div class="set"><div class="set-main"><div class="set-n">${j + 1}</div>`;
    if (it.weighted) {
      h += `<label class="field"><input inputmode="decimal" data-i="${i}" data-s="${j}" data-k="w" value="${esc(x.w)}" placeholder="0"><span>kg${it.wLabel === 'asistencia' ? ' asist.' : ''}</span></label>`;
    }
    h += `<label class="field"><input inputmode="numeric" data-i="${i}" data-s="${j}" data-k="r" value="${esc(x.r)}" placeholder="${ph}"><span>${ul}</span></label>
      <button class="mark ${x.st === 'ok' ? 'ok' : ''}" data-mark="ok" data-i="${i}" data-s="${j}" aria-label="Serie completada">✓</button>
      <button class="mark ${x.st === 'no' ? 'no' : ''}" data-mark="no" data-i="${i}" data-s="${j}" aria-label="No pude completarla">✗</button></div>`;
    if (x.st) {
      h += `<div class="set-extra"><div class="lbl">Esfuerzo percibido (RPE): 10 = no podía ni una más</div><div class="mini">` +
        [5, 6, 7, 8, 9, 10].map(v => `<button class="${x.rpe === v ? 'on' : ''}" data-rpe="${v}" data-i="${i}" data-s="${j}">${v}</button>`).join('') + '</div>';
      if (x.st === 'ok' && it.unit === 'reps') {
        h += `<div class="lbl">¿Cuántas repeticiones más podías hacer? (RIR)</div><div class="mini rir">` +
          [0, 1, 2, 3, 4, 5].map(v => `<button class="${x.rir === v ? 'on' : ''}" data-rir="${v}" data-i="${i}" data-s="${j}">${v === 5 ? '5+' : v}</button>`).join('') + '</div>';
      }
      h += '</div>';
    }
    h += '</div>';
  });
  h += `</div><div class="set-actions"><button class="add-set" data-addset="${i}">+ serie extra</button>` +
    (it.sets.length > 1 ? `<button class="add-set" data-delset="${i}">− quitar última serie</button>` : '') + `</div></div>`;
  return h;
}

function refreshCard(s, i) {
  const el = document.getElementById('card-' + i);
  if (el) el.innerHTML = cardHtml(s, i);
}

/* ---------- Resumen y compartir ---------- */
function stats(s) {
  const sets = s.items.flatMap(i => i.sets);
  const marked = sets.filter(x => x.st);
  const rpes = marked.map(x => x.rpe).filter(v => v != null);
  let volume = 0;
  s.items.forEach(it => it.weighted && it.unit === 'reps' && it.wLabel !== 'asistencia' && it.sets.forEach(x => {
    if (x.st === 'ok' || x.st === 'no') volume += (num(x.w) || 0) * (num(x.r) || 0) * (it.perSide ? 2 : 1);
  }));
  return {
    minutes: Math.round(((s.end || Date.now()) - s.start) / 60000),
    ok: sets.filter(x => x.st === 'ok').length, failed: sets.filter(x => x.st === 'no').length,
    total: sets.length, rpe: rpes.length ? rpes.reduce((a, b) => a + b, 0) / rpes.length : null, volume,
  };
}

function shareText(s) {
  const st = stats(s);
  const lines = [
    `🏋️ *Entrenamiento · Semana ${s.week} · ${s.day}*`,
    `📅 ${fmtDate(s.start)} · ⏱️ ${st.minutes} min`,
    `✅ Series completadas: ${st.ok}/${st.total}` + (st.failed ? ` (${st.failed} sin terminar)` : '') +
      (st.rpe != null ? ` · RPE medio: ${fmtNum(st.rpe)}` : '') + (st.volume ? ` · Volumen: ${fmtNum(st.volume)} kg` : ''),
    '',
  ];
  s.items.forEach(it => {
    const marked = it.sets.filter(x => x.st);
    if (!marked.length) { lines.push(`*${it.name}* (${targetLabel(it)}): no realizado`); return; }
    lines.push(`*${it.name}* (${targetLabel(it)})`);
    lines.push('  ' + it.sets.filter(x => x.st).map(x => setText(it, x)).join(' · '));
  });
  if (s.note && s.note.trim()) lines.push('', `📝 ${s.note.trim()}`);
  return lines.join('\n');
}

function renderSummary(s) {
  setHeader('Resumen', true);
  const st = stats(s);
  let h = `<div class="ex-name" style="font-size:20px">Semana ${s.week} · ${esc(s.day)}</div>
    <div class="muted small" style="margin-bottom:12px">${fmtDate(s.start)}${s.phase ?? PHASES[s.week] ? ' · ' + esc(s.phase ?? PHASES[s.week]) : ''}</div>
    <div class="stat-grid">
      <div class="stat"><div class="v">${st.minutes}</div><div class="k">minutos</div></div>
      <div class="stat"><div class="v">${st.ok}/${st.total}</div><div class="k">series hechas</div></div>
      <div class="stat"><div class="v">${st.rpe != null ? fmtNum(st.rpe) : '–'}</div><div class="k">RPE medio</div></div>
    </div>
    ${s.end ? `<div class="row-btns" style="margin-top:10px"><button class="btn ghost sm" data-go="#/s/${s.id}">✎ Editar</button><button class="btn ghost sm danger" data-delsession>🗑 Eliminar</button></div>` : ''}
    <h2>Nota para tu coach</h2>
    <textarea id="note" placeholder="Ej. Me dolió un poco el hombro en press militar…">${esc(s.note)}</textarea>
    <h2>Para la próxima vez</h2><div class="card">`;
  s.items.forEach(it => {
    if (!it.sets.some(x => x.st)) return;
    const rec = it.weighted ? recommend(it, { item: it, date: s.start }) : null;
    h += `<div class="sum-ex"><div class="ex-name" style="font-size:15px">${esc(it.name)}</div>
      <div class="small muted">${esc(it.sets.filter(x => x.st).map(x => setText(it, x)).join(' · '))}</div>
      ${rec && rec.cls ? `<div class="hint ${rec.cls}">${rec.text.split('<br>')[0]}</div>` : ''}</div>`;
  });
  h += `</div><h2>Mensaje que se enviará</h2><pre class="share" id="preview">${esc(shareText(s))}</pre>
    <div class="row-btns" style="margin-top:12px"><button class="btn ghost" data-copy>Copiar</button><button class="btn ghost" data-shareos>Otras apps</button></div>
    <div class="bottom"><div><button class="btn wa" data-wa>Compartir por WhatsApp</button></div></div>`;
  $view.innerHTML = h;
  $view.dataset.sid = s.id;
  document.getElementById('note').addEventListener('input', e => {
    s.note = e.target.value; save();
    document.getElementById('preview').textContent = shareText(s);
  });
}

/* ---------- Historial y respaldo ---------- */
function renderHistory() {
  setHeader('Historial', true);
  const list = finishedSessions();
  let h = '<h2>Entrenamientos terminados</h2>';
  if (!list.length) h += '<p class="muted">Todavía no hay entrenamientos terminados.</p>';
  list.forEach(s => {
    if (isFree(s)) {
      h += `<button class="day" data-go="#/r/${s.id}"><div class="grow"><div class="dname">${esc(freeTitle(s))}</div>
        <div class="dsub">${fmtDate(s.start)} · ${s.minutes} min${s.distance ? ' · ' + esc(s.distance) + ' km' : ''}${s.rpe != null ? ' · esfuerzo ' + s.rpe : ''}</div></div>
        <span class="badge">Ver · editar</span></button>`;
      return;
    }
    const st = stats(s);
    h += `<button class="day" data-go="#/r/${s.id}"><div class="grow"><div class="dname">Semana ${s.week} · ${esc(s.day)}</div>
      <div class="dsub">${fmtDate(s.start)} · ${st.minutes} min · ${st.ok}/${st.total} series${st.rpe != null ? ' · RPE ' + fmtNum(st.rpe) : ''}</div></div>
      <span class="badge">Ver · editar</span></button>`;
  });
  h += `<p class="muted small">Toca un entrenamiento para verlo, editarlo o eliminarlo.</p>`;
  h += `<h2>Respaldo</h2><p class="muted small">Tus datos viven solo en este celular. Descarga un respaldo de vez en cuando para no perderlos si borras el navegador o cambias de teléfono.</p>
    <div class="row-btns"><button class="btn ghost" data-export>Descargar respaldo</button>
    <label class="btn ghost" style="text-align:center">Restaurar<input type="file" accept="application/json" data-import hidden></label></div>
    <p class="muted small" style="text-align:center;margin-top:24px">Versión ${APP_VERSION}</p>`;
  $view.innerHTML = h;
}

function exportBackup() {
  const blob = new Blob([JSON.stringify(db, null, 1)], { type: 'application/json' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = `alexgym-respaldo-${new Date().toISOString().slice(0, 10)}.json`;
  a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000);
}
function importBackup(file) {
  const rd = new FileReader();
  rd.onload = () => {
    try {
      const d = JSON.parse(rd.result);
      if (!Array.isArray(d.sessions)) throw new Error();
      let added = 0;
      d.sessions.forEach(s => { if (s && s.id && Array.isArray(s.items) && !byId(s.id)) { db.sessions.push(s); added++; } });
      save(); toast(`Restaurados ${added} entrenamientos (los que ya tenías no se tocan).`); render();
    } catch (e) { toast('Ese archivo no parece un respaldo de AlexGym.'); }
  };
  rd.readAsText(file);
}

/* ---------- Eventos ---------- */
$view.addEventListener('click', e => {
  const t = e.target.closest('button, [data-go]');
  if (!t) return;
  const s = byId($view.dataset.sid);
  const i = +t.dataset.i, j = +t.dataset.s;
  if (t.dataset.go) return go(t.dataset.go);
  if (t.dataset.week) { prefs.week = +t.dataset.week; savePrefs(); return renderHome(); }
  if (t.dataset.day) return startSession(homeWeek(), t.dataset.day);
  if (t.dataset.mark && s) {
    const x = s.items[i].sets[j];
    x.st = x.st === t.dataset.mark ? null : t.dataset.mark;
    if (x.st === 'ok' && x.r === '') x.r = String(s.items[i].max);
    if (x.st !== 'ok') x.rir = null;
    save(); return refreshCard(s, i);
  }
  if (t.dataset.rpe && s) { const x = s.items[i].sets[j]; x.rpe = x.rpe === +t.dataset.rpe ? null : +t.dataset.rpe; save(); return refreshCard(s, i); }
  if (t.dataset.rir && s) { const x = s.items[i].sets[j]; x.rir = x.rir === +t.dataset.rir ? null : +t.dataset.rir; save(); return refreshCard(s, i); }
  if (t.dataset.addset && s) {
    const it = s.items[+t.dataset.addset]; const prev = it.sets[it.sets.length - 1];
    it.sets.push({ w: prev ? prev.w : '', r: '', st: null, rpe: null, rir: null });
    save(); return refreshCard(s, +t.dataset.addset);
  }
  if (t.dataset.delset && s) {
    const it = s.items[+t.dataset.delset]; const last = it.sets[it.sets.length - 1];
    if (it.sets.length < 2) return;
    const hasData = last.st || last.r !== '' || last.rpe != null;
    if (hasData && !confirm(`¿Quitar la serie ${it.sets.length} de ${it.name}? Se borra lo que capturaste en ella.`)) return;
    it.sets.pop(); save(); return refreshCard(s, +t.dataset.delset);
  }
  if (t.dataset.img && s) { const it = s.items[+t.dataset.img]; return it.img ? openLightbox(it) : null; }
  if (t.hasAttribute('data-finish') && s) {
    const st = stats(s); const left = st.total - st.ok - st.failed;
    if (left && !confirm(`Te faltan ${left} series por marcar. ¿Terminar de todos modos?`)) return;
    s.end = Date.now(); db.currentId = null; save();
    return go('#/r/' + s.id);
  }
  if (t.hasAttribute('data-delsession') && s) {
    if (!confirm(`¿Eliminar ${isFree(s) ? 'la actividad ' + freeName(s) : 'el entrenamiento de Semana ' + s.week + ' · ' + s.day} del ${fmtDate(s.start)}? No se puede deshacer (salvo que tengas un respaldo).`)) return;
    db.sessions = db.sessions.filter(x => x.id !== s.id); if (db.currentId === s.id) db.currentId = null; save();
    toast('Entrenamiento eliminado.'); return go('#/h');
  }
  if (t.hasAttribute('data-discard') && s) {
    if (!confirm('¿Descartar este entrenamiento? Se borrará lo que capturaste hoy en esta sesión.')) return;
    db.sessions = db.sessions.filter(x => x.id !== s.id); db.currentId = null; save();
    return go('#/');
  }
  const txt = () => isFree(s) ? freeShareText(s) : shareText(s);
  if (t.hasAttribute('data-wa') && s) return window.open('https://wa.me/?text=' + encodeURIComponent(txt()), '_blank');
  if (t.hasAttribute('data-shareos') && s) {
    if (navigator.share) navigator.share({ text: txt() }).catch(() => {});
    else toast('Tu navegador no permite compartir así; usa Copiar.');
    return;
  }
  if (t.hasAttribute('data-copy') && s) {
    navigator.clipboard.writeText(txt()).then(() => toast('Copiado'), () => toast('No se pudo copiar'));
    return;
  }
  if (t.hasAttribute('data-export')) return exportBackup();
});
$view.addEventListener('input', e => {
  const el = e.target;
  if (el.dataset.sdate !== undefined && el.value) {
    const s = byId($view.dataset.sid); if (!s) return;
    const [y, m, d] = el.value.split('-').map(Number); const old = new Date(s.start);
    const dur = (s.end || s.start) - s.start;
    s.start = new Date(y, m - 1, d, old.getHours(), old.getMinutes()).getTime(); if (s.end) s.end = s.start + dur;
    return save();
  }
  if (!el.dataset.k) return;
  const s = byId($view.dataset.sid); if (!s) return;
  s.items[+el.dataset.i].sets[+el.dataset.s][el.dataset.k] = el.value.trim();
  save();
});
$view.addEventListener('change', e => { if (e.target.dataset.import !== undefined && e.target.files[0]) importBackup(e.target.files[0]); });

let lbTimer = null;
function openLightbox(it) {
  let f = 0;
  $lightbox.innerHTML = `<img src="${imgSrc(it, 0)}" alt=""><div class="cap">${esc(it.name)}</div>
    <div class="muted small">${esc(it.note)}</div><div class="muted small">Imagen genérica de referencia · toca para cerrar</div>`;
  $lightbox.hidden = false;
  const img = $lightbox.querySelector('img');
  lbTimer = setInterval(() => { f = 1 - f; img.src = imgSrc(it, f); }, 900);
}
$lightbox.addEventListener('click', () => { clearInterval(lbTimer); $lightbox.hidden = true; });

if ('serviceWorker' in navigator) {
  // Cuando llega una versión nueva, recarga una vez para mostrarla.
  const hadController = !!navigator.serviceWorker.controller;
  let reloaded = false;
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (hadController && !reloaded) { reloaded = true; location.reload(); }
  });
  navigator.serviceWorker.register('sw.js', { updateViaCache: 'none' }).then(r => r.update()).catch(() => {});
}
render();
