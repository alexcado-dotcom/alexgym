// Actividad libre: correr, pádel, bici, etc. fuera de la rutina.
// Se guarda como una sesión con kind 'free' y sin ejercicios (items vacío),
// así el historial y el dashboard la incluyen sin afectar el cumplimiento del plan.
const FREE_TYPES = [
  { id: 'correr', n: 'Correr', e: '🏃', dist: true },
  { id: 'padel', n: 'Pádel', e: '🎾', dist: false },
  { id: 'bici', n: 'Bici', e: '🚴', dist: true },
  { id: 'natacion', n: 'Natación', e: '🏊', dist: true },
  { id: 'caminar', n: 'Caminar', e: '🚶', dist: true },
  { id: 'otro', n: 'Otro', e: '⚡', dist: true },
];
const freeType = id => FREE_TYPES.find(t => t.id === id) || FREE_TYPES[FREE_TYPES.length - 1];
const isFree = s => s && s.kind === 'free';
const freeName = s => s.type === 'otro' && s.customName ? s.customName : freeType(s.type).n;
const freeTitle = s => `${freeType(s.type).e} ${freeName(s)}`;

function pace(s) {
  const km = num(s.distance); if (!km || !s.minutes) return '';
  const p = s.minutes / km; const mm = Math.floor(p); const ss = Math.round((p - mm) * 60);
  return `${mm}:${String(ss).padStart(2, '0')} min/km`;
}

let freeDraft = null;
function renderFreeForm(existing) {
  if (!freeDraft || freeDraft.id !== (existing ? existing.id : null)) {
    freeDraft = existing ? { ...existing } : { id: null, type: 'correr', customName: '', date: isoDateLocal(Date.now()), minutes: '', distance: '', rpe: null, hr: '', note: '' };
    if (existing) freeDraft.date = isoDateLocal(existing.start);
  }
  const d = freeDraft; const t = freeType(d.type);
  setHeader(existing ? 'Editar actividad' : 'Actividad libre', true);
  let h = `<h2>¿Qué hiciste?</h2><div class="chips">` + FREE_TYPES.map(x =>
    `<button class="chip ${x.id === d.type ? 'on' : ''}" data-ftype="${x.id}">${x.e} ${x.n}</button>`).join('') + '</div>';
  if (d.type === 'otro') h += `<input class="inp" data-ff="customName" value="${esc(d.customName)}" placeholder="Nombre de la actividad (ej. Yoga)">`;
  h += `<div class="card" style="margin-top:16px">
    <label class="lbl-sm">Fecha</label><input class="inp" type="date" data-ff="date" value="${esc(d.date)}">
    <div class="range-row">
      <label>Duración (min)<input class="inp" inputmode="numeric" data-ff="minutes" value="${esc(d.minutes)}" placeholder="45"></label>
      ${t.dist ? `<label>Distancia (km)<input class="inp" inputmode="decimal" data-ff="distance" value="${esc(d.distance)}" placeholder="opcional"></label>` : ''}
    </div>
    <label class="lbl-sm">Frecuencia cardiaca promedio (opcional)</label>
    <input class="inp" inputmode="numeric" data-ff="hr" value="${esc(d.hr)}" placeholder="lpm">
    <label class="lbl-sm">Esfuerzo (1 = muy fácil, 10 = al máximo)</label>
    <div class="mini" style="margin-top:6px">${[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map(v => `<button class="${d.rpe === v ? 'on' : ''}" data-frpe="${v}">${v}</button>`).join('')}</div>
    <label class="lbl-sm">Nota (opcional)</label>
    <textarea data-ff="note" placeholder="Ej. 2 sets de pádel, buen ritmo">${esc(d.note)}</textarea>
  </div>`;
  h += `<div class="bottom"><div><button class="btn primary" data-fsave>${existing ? 'Guardar cambios' : 'Guardar actividad'}</button></div></div>`;
  $view.innerHTML = h;
  $view.dataset.sid = '';
}
function isoDateLocal(t) { const d = new Date(t); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; }

function saveFree() {
  const d = freeDraft; const minutes = parseInt(d.minutes, 10);
  if (!minutes || minutes < 1) return toast('Escribe cuántos minutos duró.');
  const [y, m, dd] = d.date.split('-').map(Number);
  const now = new Date();
  const start = new Date(y, m - 1, dd, now.getHours(), now.getMinutes()).getTime() - minutes * 60000;
  const t = freeType(d.type);
  const rec = {
    kind: 'free', type: d.type, customName: d.type === 'otro' ? (d.customName || '').trim() : '',
    minutes, distance: t.dist ? (d.distance || '').trim() : '', rpe: d.rpe, hr: (d.hr || '').trim(), note: d.note || '',
    week: null, day: freeName({ type: d.type, customName: d.customName }), items: [],
  };
  let s;
  if (d.id && byId(d.id)) {
    s = byId(d.id);
    const keepTime = isoDateLocal(s.start) === d.date;
    Object.assign(s, rec);
    if (!keepTime) s.start = start;
    s.end = s.start + minutes * 60000;
  } else {
    s = { id: 'a' + Date.now().toString(36), ...rec, start, end: start + minutes * 60000, note: rec.note };
    db.sessions.push(s);
  }
  save(); freeDraft = null;
  go('#/r/' + s.id);
}

function freeShareText(s) {
  const lines = [`${freeType(s.type).e} *Actividad libre · ${freeName(s)}*`,
    `📅 ${fmtDate(s.start)} · ⏱️ ${s.minutes} min` + (s.distance ? ` · ${s.distance} km` + (pace(s) ? ` (${pace(s)})` : '') : '')];
  const extra = [];
  if (s.rpe != null) extra.push(`💪 Esfuerzo: ${s.rpe}/10`);
  if (s.hr) extra.push(`❤️ FC prom.: ${s.hr} lpm`);
  if (extra.length) lines.push(extra.join(' · '));
  if (s.note && s.note.trim()) lines.push('', `📝 ${s.note.trim()}`);
  return lines.join('\n');
}

function renderFreeSummary(s) {
  setHeader('Resumen', true);
  let h = `<div class="ex-name" style="font-size:20px">${esc(freeTitle(s))}</div>
    <div class="muted small" style="margin-bottom:12px">${fmtDate(s.start)} · Actividad libre</div>
    <div class="stat-grid">
      <div class="stat"><div class="v">${s.minutes}</div><div class="k">minutos</div></div>
      <div class="stat"><div class="v">${s.distance ? esc(s.distance) : '–'}</div><div class="k">km</div></div>
      <div class="stat"><div class="v">${s.rpe ?? '–'}</div><div class="k">esfuerzo</div></div>
    </div>
    ${pace(s) ? `<div class="muted small" style="margin-top:8px">Ritmo promedio: ${pace(s)}</div>` : ''}
    <div class="row-btns" style="margin-top:10px"><button class="btn ghost sm" data-go="#/a/${s.id}">✎ Editar</button><button class="btn ghost sm danger" data-delsession>🗑 Eliminar</button></div>
    <h2>Mensaje que se enviará</h2><pre class="share" id="preview">${esc(freeShareText(s))}</pre>
    <div class="row-btns" style="margin-top:12px"><button class="btn ghost" data-copy>Copiar</button><button class="btn ghost" data-shareos>Otras apps</button></div>
    <div class="bottom"><div><button class="btn wa" data-wa>Compartir por WhatsApp</button></div></div>`;
  $view.innerHTML = h;
  $view.dataset.sid = s.id;
}

document.getElementById('view').addEventListener('click', e => {
  if (!location.hash.startsWith('#/a')) return;
  const t = e.target.closest('[data-ftype], [data-frpe], [data-fsave]');
  if (!t || !freeDraft) return;
  if (t.dataset.ftype) { freeDraft.type = t.dataset.ftype; return renderFreeForm(freeDraft.id ? byId(freeDraft.id) : null); }
  if (t.dataset.frpe) { freeDraft.rpe = freeDraft.rpe === +t.dataset.frpe ? null : +t.dataset.frpe; return renderFreeForm(freeDraft.id ? byId(freeDraft.id) : null); }
  if (t.hasAttribute('data-fsave')) return saveFree();
});
document.getElementById('view').addEventListener('input', e => {
  if (!location.hash.startsWith('#/a') || !freeDraft) return;
  const f = e.target.dataset.ff; if (f) freeDraft[f] = e.target.value;
});
