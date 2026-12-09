/* Timetable — weekly grid per class (admin edits) or "my timetable" for a teacher. */
App.start({ page: 'timetable', title: 'Timetable', subtitle: 'Weekly class schedule by period' }, async ({ page, user, actions }) => {
  const { $, $$, esc, icon, DAYS } = App;
  const admin = user.role === 'admin';
  const classes = await App.loadClasses();
  let teachers = [];
  if (admin) teachers = (await App.get('/teachers/options')).rows;
  const days = App.workingDays().slice().sort((a, b) => a - b);
  const st = { mode: classes.length || !user.teacher_id ? 'class' : 'mine', class_id: classes[0] ? classes[0].id : '', entries: [], periods: 8, edit: false };
  if (!classes.length && !user.teacher_id) { page.innerHTML = `<div class="card">${App.emptyState('calendar', 'No classes yet', 'Create classes first, then build their timetable.', admin ? '<a class="btn btn-primary" href="classes.html">Go to classes</a>' : '')}</div>`; return; }

  page.innerHTML = `<div class="card"><div class="filters">
    ${user.teacher_id ? `<div class="tabs" id="mode"><button data-m="class">Class timetable</button><button data-m="mine">My timetable</button></div>` : ''}
    <select class="input" id="cls" aria-label="Class">${App.classOptions(classes).map((o) => `<option value="${o.value}">${esc(o.label)}</option>`).join('')}</select>
    <span class="grow"></span><span class="actions" id="tools"></span></div><div class="card-body"><div class="table-wrap"><div id="tt"></div></div></div></div>`;

  async function load() {
    $('#cls').classList.toggle('hidden', st.mode === 'mine');
    if (user.teacher_id) $$('#mode button').forEach((b) => b.classList.toggle('active', b.dataset.m === st.mode));
    $('#tt').innerHTML = App.loadingRows(5);
    try { const r = await App.get('/timetable', st.mode === 'mine' ? { mine: 1 } : { class_id: st.class_id }); st.entries = r.entries; st.periods = r.periods; }
    catch (e) { $('#tt').innerHTML = App.emptyState('alert', 'Could not load timetable', e.message); return; }
    paint();
  }

  function cellFor(d, p) { return st.entries.find((e) => e.day_of_week === d && e.period === p); }
  function paint() {
    const canEdit = admin && st.mode === 'class' && st.class_id;
    $('#tools').innerHTML = canEdit ? (st.edit ? `<button class="btn" id="cancelEd">Cancel</button><button class="btn btn-primary" id="saveEd">${icon('check')} Save timetable</button>` : `<button class="btn" id="editEd">${icon('edit')} Edit timetable</button>`) : `<button class="btn" id="printTt">${icon('printer')} Print</button>`;
    if (!st.entries.length && !st.edit) {
      $('#tt').innerHTML = App.emptyState('calendar', st.mode === 'mine' ? 'No periods assigned to you' : 'No timetable yet', st.mode === 'mine' ? 'Periods appear when the administrator assigns you in a class timetable.' : (canEdit ? 'Click “Edit timetable” to build this class\'s schedule.' : 'The timetable for this class has not been created yet.'));
    } else {
      let h = `<div class="tt" style="grid-template-columns:70px repeat(${days.length},minmax(110px,1fr))"><div></div>${days.map((d) => `<div class="th">${DAYS[d]}</div>`).join('')}`;
      for (let p = 1; p <= st.periods; p++) {
        h += `<div class="pl">P${p}</div>`;
        for (const d of days) {
          const e = cellFor(d, p);
          if (st.edit) h += `<button type="button" class="cell editable ${e ? 'filled' : ''}" data-d="${d}" data-p="${p}">${e ? `<b>${esc(e.subject)}</b><small>${esc(e.teacher_name || '')}</small>` : '<small>+ Add</small>'}</button>`;
          else h += `<div class="cell ${e ? 'filled' : ''}">${e ? `<b>${esc(e.subject)}</b><small>${st.mode === 'mine' ? esc(e.class_name + ' ' + e.section) : esc(e.teacher_name || '')}</small>` : ''}</div>`;
        }
      }
      $('#tt').innerHTML = h + '</div>';
    }
    const pt = $('#printTt'); if (pt) pt.onclick = () => window.print();
    const ed = $('#editEd'); if (ed) ed.onclick = () => { st.edit = true; paint(); };
    const ce = $('#cancelEd'); if (ce) ce.onclick = () => { st.edit = false; load(); };
    const sv = $('#saveEd'); if (sv) sv.onclick = save;
    $$('.cell.editable').forEach((c) => c.onclick = () => editCell(Number(c.dataset.d), Number(c.dataset.p)));
  }

  function editCell(d, p) {
    const e = cellFor(d, p);
    const m = App.openForm({ title: `${DAYS[d]} · Period ${p}`, size: 'sm', submitText: 'Apply',
      html: App.fieldHtml({ name: 'subject', label: 'Subject', value: e ? e.subject : '', attrs: 'maxlength="60"', hint: 'Leave blank and apply to clear this period' }) + App.fieldHtml({ name: 'teacher_id', label: 'Teacher', value: e ? e.teacher_id || '' : '', options: [{ value: '', label: 'Not assigned' }, ...teachers.map((t) => ({ value: t.id, label: t.full_name }))] }),
      onSubmit: async (f) => {
        st.entries = st.entries.filter((x) => !(x.day_of_week === d && x.period === p));
        if (f.subject) st.entries.push({ day_of_week: d, period: p, subject: f.subject, teacher_id: f.teacher_id || null, teacher_name: (teachers.find((t) => t.id === f.teacher_id) || {}).full_name || '' });
        paint();
      } });
    return m;
  }
  async function save() {
    const btn = $('#saveEd'); btn.disabled = true;
    try { const r = await App.put('/timetable/' + st.class_id, { entries: st.entries.map((e) => ({ day_of_week: e.day_of_week, period: e.period, subject: e.subject, teacher_id: e.teacher_id || null })) }); App.toast(`Timetable saved (${r.saved} periods)`, 'success'); st.edit = false; await load(); }
    catch (e) { App.toast(e.message, 'error'); btn.disabled = false; }
  }
  $('#cls').onchange = (e) => { st.class_id = e.target.value; st.edit = false; load(); };
  if (user.teacher_id) $('#mode').onclick = (e) => { const b = e.target.closest('[data-m]'); if (b) { st.mode = b.dataset.m; st.edit = false; load(); } };
  await load();
});
