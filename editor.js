// Editor de rutinas: cambiar ejercicios, series, repeticiones, semanas y rutinas completas.
// Los entrenamientos ya capturados no cambian: cada sesión guarda su propia copia de la rutina.

function edState() {
  const r = routine();
  const ws = weeksOf(r);
  if (!ws.includes(prefs.ew)) prefs.ew = ws[0] || 1;
  if (!ALL_DAYS.includes(prefs.ed)) prefs.ed = daysOf(r, prefs.ew)[0] || 'Lunes';
  return { r, w: prefs.ew, d: prefs.ed };
}
function dayList(r, w, d) {
  r.weeks[w] = r.weeks[w] || {};
  r.weeks[w][d] = r.weeks[w][d] || [];
  return r.weeks[w][d];
}
function exOptions() {
  const all = [
    ...Object.entries(EXERCISES).map(([id, e]) => ({ id, ...e })),
    ...Object.entries(db.customEx).map(([id, e]) => ({ id, ...e })),
  ];
  return GROUPS.map(g => {
    const list = all.filter(e => e.g === g).sort((a, b) => a.n.localeCompare(b.n, 'es'));
    return list.length ? `<optgroup label="${esc(g)}">${list.map(e => `<option value="${esc(e.id)}">${esc(e.n)}</option>`).join('')}</optgroup>` : '';
  }).join('');
}

function renderEditor(keepScroll) {
  const y = window.scrollY;
  const { r, w, d } = edState();
  setHeader('Editar rutina', true);
  const list = dayList(r, w, d);
  let h = `<h2>Rutina</h2><div class="card">
    <label class="lbl-sm">Rutina que estás usando</label>
    <select class="inp" data-ed-pick>${db.routines.map(x => `<option value="${esc(x.id)}" ${x.id === r.id ? 'selected' : ''}>${esc(x.name)}</option>`).join('')}</select>
    <label class="lbl-sm">Nombre</label>
    <input class="inp" data-ed-rname value="${esc(r.name)}">
    <div class="row-btns tight"><button class="btn ghost sm" data-ed="dup">Duplicar</button><button class="btn ghost sm" data-ed="new">Nueva vacía</button>
    <button class="btn ghost sm danger" data-ed="delr" ${db.routines.length < 2 ? 'disabled' : ''}>Eliminar</button></div>
    <p class="muted small" style="margin:8px 0 0">Tip: antes de un cambio grande, usa “Duplicar” para conservar la versión anterior.</p></div>`;

  h += `<h2>Semana</h2><div class="chips">` +
    weeksOf(r).map(x => `<button class="chip ${x === w ? 'on' : ''}" data-ew="${x}">${x}</button>`).join('') +
    `<button class="chip" data-ed="addw">+ semana</button></div>
    <label class="lbl-sm">Fase / indicación de la semana ${w}</label>
    <input class="inp" data-ed-phase value="${esc(r.phases[w] || '')}" placeholder="Ej. Hipertrofia · 70-75%">
    ${weeksOf(r).length > 1 ? `<button class="add-set danger" data-ed="delw">Quitar la semana ${w}</button>` : ''}`;

  h += `<h2>Día</h2><div class="chips">` + ALL_DAYS.map(x => {
    const n = ((r.weeks[w] || {})[x] || []).length;
    return `<button class="chip ${x === d ? 'on' : ''}" data-edd="${esc(x)}">${esc(x.slice(0, 3))}${n ? ` <small>${n}</small>` : ''}</button>`;
  }).join('') + '</div>';

  h += `<h2>${esc(d)} · semana ${w}</h2>`;
  if (!list.length) h += '<p class="muted">Día de descanso. Agrega ejercicios abajo.</p>';
  list.forEach((it, k) => {
    const ex = exInfo(it.ex);
    h += `<div class="card ed-card ${it.join && k > 0 ? 'joined' : ''}">
      <div class="ed-top"><div class="grow"><div class="ex-name">${esc(ex.n)}</div><div class="muted small">${esc(ex.g)}</div></div>
        <button class="ib" data-ed="up" data-x="${k}" ${k === 0 ? 'disabled' : ''} aria-label="Subir">↑</button>
        <button class="ib" data-ed="down" data-x="${k}" ${k === list.length - 1 ? 'disabled' : ''} aria-label="Bajar">↓</button>
        <button class="ib danger" data-ed="del" data-x="${k}" aria-label="Quitar">✕</button></div>
      <div class="ed-grid">
        <label>Series<input class="inp" inputmode="numeric" data-f="sets" data-x="${k}" value="${it.sets}"></label>
        <label>Mín.<input class="inp" inputmode="numeric" data-f="min" data-x="${k}" value="${it.min}"></label>
        <label>Máx.<input class="inp" inputmode="numeric" data-f="max" data-x="${k}" value="${it.max}"></label>
        <label>Unidad<select class="inp" data-f="unit" data-x="${k}">${Object.entries(UNITS).map(([u, n]) => `<option value="${u}" ${u === it.unit ? 'selected' : ''}>${n}</option>`).join('')}</select></label>
      </div>
      <div class="ed-checks"><label><input type="checkbox" data-f="perSide" data-x="${k}" ${it.perSide ? 'checked' : ''}> Por lado</label>
        ${k > 0 ? `<label><input type="checkbox" data-f="join" data-x="${k}" ${it.join ? 'checked' : ''}> Mismo bloque que el anterior</label>` : ''}</div>
      <input class="inp" data-f="note" data-x="${k}" value="${esc(it.note)}" placeholder="${esc(ex.note || 'Nota técnica (opcional)')}">
    </div>`;
  });

  h += `<h2>Agregar ejercicio</h2><div class="card">
    <select class="inp" data-ed-add><option value="">Elige un ejercicio…</option>${exOptions()}</select>
    <button class="btn primary sm" data-ed="add" style="margin-top:8px">Agregar a ${esc(d)}</button>
    <details style="margin-top:12px"><summary class="muted">¿No está en la lista? Crear ejercicio nuevo</summary>
      <input class="inp" data-new-name placeholder="Nombre del ejercicio" style="margin-top:8px">
      <select class="inp" data-new-group>${GROUPS.map(g => `<option>${esc(g)}</option>`).join('')}</select>
      <label class="ed-checks"><input type="checkbox" data-new-w checked> Lleva peso (kg)</label>
      <button class="btn ghost sm" data-ed="create">Crear y agregar a ${esc(d)}</button>
    </details></div>`;

  h += `<h2>Copiar</h2><div class="card"><p class="muted small" style="margin-top:0">Copia este día tal como está a las demás semanas (reemplaza lo que tengan ese día).</p>
    <button class="btn ghost sm" data-ed="copyday">Copiar ${esc(d)} a todas las semanas</button></div>`;
  h += `<div class="bottom"><div><button class="btn primary" data-go="#/">Listo</button></div></div>`;
  $view.innerHTML = h;
  $view.dataset.sid = '';
  if (keepScroll) window.scrollTo(0, y);
}

function newRoutineId() { return 'r' + Date.now().toString(36); }

document.getElementById('view').addEventListener('click', e => {
  const t = e.target.closest('[data-ed], [data-ew], [data-edd]');
  if (!t || !location.hash.startsWith('#/e')) return;
  const { r, w, d } = edState();
  const list = dayList(r, w, d);
  const k = +t.dataset.x;
  if (t.dataset.ew) { prefs.ew = +t.dataset.ew; savePrefs(); return renderEditor(true); }
  if (t.dataset.edd) { prefs.ed = t.dataset.edd; savePrefs(); return renderEditor(true); }
  switch (t.dataset.ed) {
    case 'up': [list[k - 1], list[k]] = [list[k], list[k - 1]]; break;
    case 'down': [list[k + 1], list[k]] = [list[k], list[k + 1]]; break;
    case 'del':
      if (!confirm(`¿Quitar "${exInfo(list[k].ex).n}" de ${d}, semana ${w}?`)) return;
      list.splice(k, 1); break;
    case 'add': {
      const id = $view.querySelector('[data-ed-add]').value;
      if (!id) return toast('Elige un ejercicio de la lista.');
      list.push({ ex: id, sets: 3, min: 8, max: 10, unit: exInfo(id).g === 'Cardio' ? 'min' : 'reps', perSide: false, note: '', join: false });
      toast('Agregado al final del día.'); break;
    }
    case 'create': {
      const name = $view.querySelector('[data-new-name]').value.trim();
      if (!name) return toast('Escribe el nombre del ejercicio.');
      const id = 'c' + Date.now().toString(36);
      db.customEx[id] = { n: name, g: $view.querySelector('[data-new-group]').value, w: $view.querySelector('[data-new-w]').checked };
      list.push({ ex: id, sets: 3, min: 8, max: 10, unit: 'reps', perSide: false, note: '', join: false });
      toast('Ejercicio creado y agregado.'); break;
    }
    case 'addw': {
      const ws = weeksOf(r); const last = ws[ws.length - 1]; const nw = (last || 0) + 1;
      r.weeks[nw] = JSON.parse(JSON.stringify(r.weeks[last] || {}));
      r.phases[nw] = r.phases[last] || '';
      prefs.ew = nw; savePrefs(); toast(`Semana ${nw} creada como copia de la ${last}.`); break;
    }
    case 'delw': {
      if (!confirm(`¿Quitar la semana ${w} de esta rutina? Tus entrenamientos ya registrados no se borran.`)) return;
      delete r.weeks[w]; delete r.phases[w];
      // Renumera para que no queden huecos (1, 2, 3…).
      const ws = Object.keys(r.weeks).map(Number).sort((a, b) => a - b);
      const nwk = {}, nph = {};
      ws.forEach((x, i) => { nwk[i + 1] = r.weeks[x]; nph[i + 1] = r.phases[x] || ''; });
      r.weeks = nwk; r.phases = nph; prefs.ew = 1; savePrefs(); break;
    }
    case 'copyday': {
      if (!confirm(`¿Copiar ${d} de la semana ${w} a todas las demás semanas? Se reemplaza lo que tengan ese día.`)) return;
      weeksOf(r).forEach(x => { if (x !== w) { r.weeks[x][d] = JSON.parse(JSON.stringify(list)); } });
      toast('Copiado.'); break;
    }
    case 'dup': {
      const c = JSON.parse(JSON.stringify(r)); c.id = newRoutineId(); c.name = r.name + ' (copia)';
      db.routines.push(c); db.activeRoutine = c.id; toast('Rutina duplicada. Ahora estás editando la copia.'); break;
    }
    case 'new': {
      const c = { id: newRoutineId(), name: 'Nueva rutina', phases: { 1: '' }, weeks: { 1: {} } };
      db.routines.push(c); db.activeRoutine = c.id; prefs.ew = 1; prefs.ed = 'Lunes'; savePrefs(); break;
    }
    case 'delr': {
      if (db.routines.length < 2) return;
      if (!confirm(`¿Eliminar la rutina "${r.name}"? Tus entrenamientos ya registrados no se borran.`)) return;
      db.routines = db.routines.filter(x => x.id !== r.id); db.activeRoutine = db.routines[0].id; break;
    }
    default: return;
  }
  save(); renderEditor(true);
});

document.getElementById('view').addEventListener('input', e => {
  if (!location.hash.startsWith('#/e')) return;
  const el = e.target; const { r, w, d } = edState();
  if (el.dataset.edRname !== undefined) { r.name = el.value; return save(); }
  if (el.dataset.edPhase !== undefined) { r.phases[w] = el.value; return save(); }
  const f = el.dataset.f; if (!f) return;
  const it = dayList(r, w, d)[+el.dataset.x];
  if (f === 'perSide' || f === 'join') it[f] = el.checked;
  else if (f === 'note' || f === 'unit') it[f] = el.value;
  else {
    const n = parseInt(el.value, 10);
    if (isNaN(n) || n < 1) return;
    it[f] = n;
  }
  save();
  if (f === 'join') renderEditor(true);
});

document.getElementById('view').addEventListener('change', e => {
  if (!location.hash.startsWith('#/e') || e.target.dataset.edPick === undefined) return;
  db.activeRoutine = e.target.value; prefs.week = null; save(); savePrefs(); renderEditor();
});
