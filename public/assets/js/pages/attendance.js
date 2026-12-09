/* Attendance — the quick-marking interface. Saves via POST /api/attendance (upsert, no duplicates). */
App.start({ page: 'attendance', title: 'Take Attendance', subtitle: 'Select a class and date, mark each student, then save' }, async ({ page, user, actions }) => {
  const { $, $$, esc, icon, STATUS } = App;
  const classes = await App.loadClasses();
  const params = new URLSearchParams(location.search);
  if (!classes.length) {
    page.innerHTML = `<div class="card">${App.emptyState('book', user.role === 'teacher' ? 'No classes assigned to you' : 'No classes yet', user.role === 'teacher' ? 'Ask the administrator to assign you to a class.' : 'Create a class and add students before taking attendance.', user.role === 'admin' ? '<a class="btn btn-primary" href="classes.html">Create a class</a>' : '')}</div>`; return;
  }
  const ORDER = ['present', 'absent', 'late', 'half_day', 'leave'];
  const st = { class_id: classes.find((c) => c.id === params.get('class'))?.id || classes[0].id, date: params.get('date') || App.todayStr(), data: null, marks: {}, remarks: {}, dirty: false, q: '' };

  page.innerHTML = `<div class="card">
    <div class="sheet-bar no-print">
      <div class="field" style="margin:0"><label class="sr-only" for="selClass">Class</label><select class="input" id="selClass">${classes.map((c) => `<option value="${c.id}" ${c.id === st.class_id ? 'selected' : ''}>${esc(App.classLabel(c))}</option>`).join('')}</select></div>
      <div class="field" style="margin:0"><label class="sr-only" for="selDate">Date</label><input class="input" type="date" id="selDate" value="${st.date}" max="${App.todayStr()}"></div>
      <div class="search-wrap grow">${icon('search')}<input class="input" id="sq" type="search" placeholder="Find a student…" aria-label="Find a student"></div>
      <button class="btn" id="allPresent">${icon('check')} Mark all present</button>
    </div>
    <div id="banner"></div><div id="sheet"></div></div>`;

  const isWorkingDay = (date) => App.workingDays().includes(((new Date(date + 'T00:00:00Z').getUTCDay() + 6) % 7) + 1);

  async function load() {
    if (st.dirty && !(await App.confirmDialog({ title: 'Discard unsaved changes?', message: 'You have unsaved attendance marks. Switching class or date will discard them.', confirmText: 'Discard' }))) {
      $('#selClass').value = st.class_id; $('#selDate').value = st.date; return;
    }
    st.class_id = $('#selClass').value; st.date = $('#selDate').value; st.dirty = false;
    if (!st.date) return;
    $('#sheet').innerHTML = App.loadingRows(6); $('#banner').innerHTML = '';
    try { st.data = await App.get('/attendance/sheet', { class_id: st.class_id, date: st.date }); }
    catch (e) { $('#sheet').innerHTML = App.emptyState('alert', 'Could not load the class', e.message); return; }
    st.marks = {}; st.remarks = {};
    st.data.students.forEach((s) => { if (s.status) st.marks[s.id] = s.status; if (s.remarks) st.remarks[s.id] = s.remarks; });
    render();
  }

  function banner() {
    const d = st.data; const b = [];
    if (!isWorkingDay(st.date)) b.push(`<div class="alert warn" style="margin:14px 16px 0">${icon('alert')}<div>${App.fmtDate(st.date)} is not a working day in your school calendar. You can still record attendance if needed.</div></div>`);
    if (d.existing) b.push(`<div class="alert info" style="margin:14px 16px 0">${icon('info')}<div>Attendance for this class and date was <b>already saved</b>. Saving again will update the existing records — no duplicates are created.</div></div>`);
    if (!d.editable) b.push(`<div class="alert danger" style="margin:14px 16px 0">${icon('alert')}<div>This date is more than ${d.teacherEditDays} day(s) old. Only the principal or an administrator can change it. You are viewing it read-only.</div></div>`);
    $('#banner').innerHTML = b.join('');
  }

  function summary() {
    const c = { present: 0, absent: 0, late: 0, half_day: 0, leave: 0 }; let marked = 0;
    st.data.students.forEach((s) => { const m = st.marks[s.id]; if (m) { c[m]++; marked++; } });
    const total = st.data.students.length; const denom = marked - c.leave;
    const pct = denom > 0 ? Math.round(((c.present + c.late + 0.5 * c.half_day) / denom) * 1000) / 10 : null;
    return { c, marked, total, pct };
  }

  function render() {
    banner(); const d = st.data;
    if (!d.students.length) { $('#sheet').innerHTML = App.emptyState('users', 'No students in this class', 'Add students to this class first.', App.isStaff() ? '<a class="btn btn-primary" href="students.html?add=1">Add students</a>' : ''); return; }
    const ro = !d.editable;
    $('#allPresent').disabled = ro;
    const rows = d.students.filter((s) => !st.q || s.full_name.toLowerCase().includes(st.q) || (s.roll_number || '').toLowerCase().includes(st.q));
    $('#sheet').innerHTML = `
      <div id="sumbar" class="sheet-bar" style="background:var(--surface-2)"></div>
      <div id="rows">${rows.map((s) => `
        <div class="att-row st-${st.marks[s.id] || ''}" data-id="${s.id}">
          <div class="roll">${esc(s.roll_number || '–')}</div>
          <div class="person">${App.avatarHtml(s.full_name, s.photo_url)}<div><b>${esc(s.full_name)}</b><small>${esc(s.student_code)}${s.on_leave ? ' · <span class="badge b-leave">Approved leave</span>' : ''}</small></div></div>
          <div class="seg" role="group" aria-label="Attendance for ${esc(s.full_name)}">${ORDER.map((k) => `<button type="button" data-s="${k}" class="${st.marks[s.id] === k ? 'on' : ''}" ${ro ? 'disabled' : ''} title="${STATUS[k].label}" aria-pressed="${st.marks[s.id] === k}">${STATUS[k].label.replace(' Day', '')}</button>`).join('')}</div>
          ${st.marks[s.id] && st.marks[s.id] !== 'present' ? `<input class="input remark-input" data-remark placeholder="Remarks (optional)" maxlength="200" value="${esc(st.remarks[s.id] || '')}" ${ro ? 'disabled' : ''}>` : ''}
        </div>`).join('') || App.emptyState('search', 'No match', 'No student matches your search.')}</div>
      <div class="savebar"><div class="legend">${ORDER.map((k) => `<span><i style="background:${STATUS[k].color}"></i>${STATUS[k].label}</span>`).join('')}</div>
        <div class="actions"><span class="small muted" id="dirtyNote"></span><button class="btn btn-primary" id="save" ${ro ? 'disabled' : ''}>${icon('check')} ${d.existing ? 'Update attendance' : 'Save attendance'}</button></div></div>`;
    paintSummary();
    $$('.att-row').forEach((row) => {
      const sid = row.dataset.id;
      $$('.seg button', row).forEach((b) => b.onclick = () => { setMark(sid, b.dataset.s); });
      const ri = $('[data-remark]', row); if (ri) ri.oninput = () => { st.remarks[sid] = ri.value; st.dirty = true; $('#dirtyNote').textContent = 'Unsaved changes'; };
    });
    $('#save').onclick = save;
  }

  function paintSummary() {
    const s = summary();
    $('#sumbar').innerHTML = `<div class="chips">${ORDER.map((k) => `<span class="chip b-${k}">${STATUS[k].label}: ${s.c[k]}</span>`).join('')}<span class="chip b-neutral">Unmarked: ${s.total - s.marked}</span></div>
      <div style="margin-left:auto"><b>${s.pct === null ? '—' : s.pct + '%'}</b> <span class="muted small">attendance · ${s.marked}/${s.total} marked</span></div>`;
  }

  function setMark(sid, status) {
    st.marks[sid] = st.marks[sid] === status && status !== 'present' ? st.marks[sid] : status; // always one status per student
    st.dirty = true;
    const row = $(`.att-row[data-id="${sid}"]`);
    row.className = `att-row st-${st.marks[sid]}`;
    $$('.seg button', row).forEach((b) => { const on = b.dataset.s === st.marks[sid]; b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); });
    const ri = $('[data-remark]', row);
    if (st.marks[sid] === 'present') { if (ri) ri.remove(); delete st.remarks[sid]; }
    else if (!ri) { const inp = document.createElement('input'); inp.className = 'input remark-input'; inp.dataset.remark = ''; inp.placeholder = 'Remarks (optional)'; inp.maxLength = 200; inp.value = st.remarks[sid] || ''; inp.oninput = () => { st.remarks[sid] = inp.value; st.dirty = true; }; row.appendChild(inp); }
    $('#dirtyNote').textContent = 'Unsaved changes'; paintSummary();
  }

  async function save() {
    const unmarked = st.data.students.filter((s) => !st.marks[s.id]);
    if (unmarked.length) {
      App.toast(`${unmarked.length} student(s) still unmarked. Mark everyone (or use “Mark all present”) before saving.`, 'warn', 5500);
      const first = $(`.att-row[data-id="${unmarked[0].id}"]`); if (first) first.scrollIntoView({ behavior: 'smooth', block: 'center' });
      $$('.att-row').forEach((r) => { if (!st.marks[r.dataset.id]) r.style.outline = '2px solid var(--late)'; }); return;
    }
    const btn = $('#save'); const label = btn.innerHTML; btn.disabled = true; btn.innerHTML = '<span class="spin"></span> Saving…';
    try {
      const r = await App.post('/attendance', { class_id: st.class_id, date: st.date, records: st.data.students.map((s) => ({ student_id: s.id, status: st.marks[s.id], remarks: st.remarks[s.id] || null })) });
      st.dirty = false; App.toast(r.updated && !r.created ? `Attendance updated for ${r.saved} students` : `Attendance saved for ${r.saved} students`, 'success');
      const keep = st.dirty; await load(); void keep;
    } catch (e) { App.toast(e.message, 'error', 6000); btn.disabled = false; btn.innerHTML = label; }
  }

  $('#allPresent').onclick = () => { st.data.students.forEach((s) => { if (!st.marks[s.id] || st.marks[s.id] === 'present') st.marks[s.id] = 'present'; else st.marks[s.id] = 'present'; }); st.dirty = true; render(); $('#dirtyNote').textContent = 'Unsaved changes'; };
  $('#selClass').onchange = load; $('#selDate').onchange = load;
  $('#sq').oninput = App.debounce((e) => { st.q = e.target.value.trim().toLowerCase(); if (st.data) render(); }, 150);
  window.addEventListener('beforeunload', (e) => { if (st.dirty) { e.preventDefault(); e.returnValue = ''; } });
  await load();
});
