/* Classes — create/edit/delete classes and sections, view roster and statistics. */
App.start({ page: 'classes', title: 'Classes', subtitle: 'Classes, sections, class teachers and attendance statistics' }, async ({ page, user, actions }) => {
  const { $, $$, esc, icon } = App;
  const admin = user.role === 'admin';
  let teachers = [];
  if (admin) teachers = (await App.get('/teachers/options')).rows;
  const tOpts = [{ value: '', label: 'Not assigned' }].concat(teachers.map((t) => ({ value: t.id, label: t.full_name + (t.subject ? ` (${t.subject})` : '') })));
  let rows = [];

  if (admin) actions(`<button class="btn btn-primary" id="btnAdd">${icon('plus')} Add class</button>`);
  page.innerHTML = '<div id="grid"></div>';

  async function load() {
    $('#grid').innerHTML = App.loadingRows(4);
    try { rows = (await App.get('/classes')).rows; } catch (e) { $('#grid').innerHTML = App.emptyState('alert', 'Could not load classes', e.message); return; }
    if (!rows.length) { $('#grid').innerHTML = `<div class="card">${App.emptyState('book', user.role === 'teacher' ? 'No classes assigned to you' : 'No classes yet', admin ? 'Create your first class and sections.' : 'Ask the administrator to assign you to a class.', admin ? '<button class="btn btn-primary" id="emptyAdd">Add class</button>' : '')}</div>`; const b = $('#emptyAdd'); if (b) b.onclick = () => form(); return; }
    $('#grid').innerHTML = `<div class="grid cols-3">${rows.map((c) => `
      <div class="card class-card"><div style="display:flex;justify-content:space-between;align-items:flex-start;gap:8px"><div><h3>${esc(c.name)} – ${esc(c.section)}</h3><div class="muted small">${c.class_teacher_name ? 'Class teacher: ' + esc(c.class_teacher_name) : 'No class teacher assigned'}</div></div>${App.pctHtml(c.pct30)}</div>
        <div class="grid cols-2" style="gap:10px"><div><div class="small muted">Strength</div><b style="font-size:20px">${c.strength}</b></div><div><div class="small muted">Today</div><b>${c.marked_today ? `${c.present_today} P / ${c.absent_today} A` : 'Not marked'}</b></div></div>
        <div class="small muted">30-day attendance</div><div class="bar"><i style="width:${c.pct30 || 0}%"></i></div>
        <div class="actions" style="margin-top:4px"><button class="btn btn-sm" data-view="${c.id}">${icon('users')} Students</button><a class="btn btn-sm" href="attendance.html?class=${c.id}">${icon('check-square')} Attendance</a>
        ${admin ? `<button class="btn btn-sm" data-edit="${c.id}" aria-label="Edit class">${icon('edit')}</button><button class="btn btn-sm" data-del="${c.id}" aria-label="Delete class">${icon('trash')}</button>` : ''}</div></div>`).join('')}</div>`;
    $$('[data-view]').forEach((b) => b.onclick = () => view(b.dataset.view));
    $$('[data-edit]').forEach((b) => b.onclick = () => form(rows.find((r) => r.id === b.dataset.edit)));
    $$('[data-del]').forEach((b) => b.onclick = () => remove(rows.find((r) => r.id === b.dataset.del)));
  }

  async function view(id) {
    const m = App.modal({ title: 'Class roster', size: 'wide', body: App.loadingRows(4) });
    try {
      const { class: c, students } = await App.get('/classes/' + id);
      $('.modal-head h3', m.el).textContent = `${c.name} – ${c.section} · ${students.length} students`;
      m.body.innerHTML = `<p class="muted" style="margin-bottom:12px">Class teacher: ${esc(c.class_teacher_name || 'not assigned')}</p>` + (students.length ? App.table([
        { label: 'Roll', render: (s) => esc(s.roll_number || '–') },
        { label: 'Student', main: true, render: (s) => `<a href="student.html?id=${s.id}"><b>${esc(s.full_name)}</b></a><div class="small muted">${esc(s.student_code)}</div>` },
        { label: 'Guardian', render: (s) => esc(s.guardian_name || '—') }], students) : App.emptyState('users', 'No students', 'No students are enrolled in this class yet.'));
    } catch (e) { m.body.innerHTML = App.emptyState('alert', 'Error', e.message); }
  }

  function form(c) {
    const e = !!c; c = c || {};
    App.openForm({
      title: e ? 'Edit class' : 'Add class', submitText: e ? 'Save changes' : 'Create class',
      html: `<div class="form-grid">${App.fieldHtml({ name: 'name', label: 'Class name', value: c.name, required: true, placeholder: 'e.g. Grade 5', attrs: 'maxlength="40"' })}
        ${e ? App.fieldHtml({ name: 'section', label: 'Section', value: c.section, required: true, attrs: 'maxlength="10"' })
            : App.fieldHtml({ name: 'sections', label: 'Sections', value: 'A', required: true, hint: 'Comma-separated, e.g. A, B, C — one class is created per section' })}
        ${App.fieldHtml({ name: 'class_teacher_id', label: 'Class teacher', value: c.class_teacher_id || '', options: tOpts, hint: e ? '' : 'Applied when you create a single section' })}
        ${App.fieldHtml({ name: 'academic_year', label: 'Academic year', value: c.academic_year || App.school.academicYear })}</div>`,
      onSubmit: async (d) => {
        if (e) { await App.put('/classes/' + c.id, d); App.toast('Class updated', 'success'); }
        else { d.sections = d.sections.split(',').map((x) => x.trim()).filter(Boolean); const r = await App.post('/classes', d); App.toast(`${r.ids.length} class section(s) created`, 'success'); }
        await load();
      },
    });
  }
  async function remove(c) {
    if (!(await App.confirmDialog({ title: 'Delete class?', danger: true, confirmText: 'Delete class', message: `Delete <b>${esc(c.name)} – ${esc(c.section)}</b>? A class that still has students or attendance history cannot be deleted.` }))) return;
    try { await App.del('/classes/' + c.id); App.toast('Class deleted', 'success'); await load(); } catch (e) { App.toast(e.message, 'error', 6500); }
  }
  if (admin) $('#btnAdd').onclick = () => form();
  await load();
  const open = new URLSearchParams(location.search).get('open'); if (open) view(open);
});
