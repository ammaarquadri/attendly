/* Students — list, filters, pagination, add/edit/delete, CSV import/export. */
App.start({ page: 'students', title: 'Students', subtitle: 'Manage enrolments, profiles and guardians' }, async ({ page, user, actions }) => {
  const { $, $$, esc, icon } = App;
  const staff = App.isStaff();
  const classes = await App.loadClasses();
  const names = [...new Set(classes.map((c) => c.name))];
  const sections = [...new Set(classes.map((c) => c.section))].sort();
  const params = new URLSearchParams(location.search);
  const st = { page: 1, pageSize: 15, q: '', class_name: '', section: '' };
  let last = { rows: [], total: 0 };

  actions(`<button class="btn" id="btnExport">${icon('download')} Export CSV</button>
    ${staff ? `<button class="btn" id="btnImport">${icon('upload')} Import CSV</button><button class="btn btn-primary" id="btnAdd">${icon('plus')} Add student</button>` : ''}`);

  page.innerHTML = `<div class="card">
    <div class="filters">
      <div class="search-wrap grow">${icon('search')}<input class="input" id="q" type="search" placeholder="Search by name, ID, roll number or guardian…" aria-label="Search students"></div>
      <select class="input" id="fClass" aria-label="Filter by class"><option value="">All classes</option>${names.map((n) => `<option>${esc(n)}</option>`).join('')}</select>
      <select class="input" id="fSection" aria-label="Filter by section"><option value="">All sections</option>${sections.map((n) => `<option>${esc(n)}</option>`).join('')}</select>
    </div><div id="list"></div><div class="pager" id="pager"></div></div>`;

  const classSelectOptions = () => [{ value: '', label: 'No class assigned' }].concat(App.classOptions(classes));

  async function load() {
    $('#list').innerHTML = App.loadingRows(6);
    try {
      last = await App.get('/students', { page: st.page, pageSize: st.pageSize, q: st.q, class_name: st.class_name, section: st.section });
    } catch (e) { $('#list').innerHTML = App.emptyState('alert', 'Could not load students', e.message); return; }
    if (!last.rows.length) {
      $('#list').innerHTML = App.emptyState('users', st.q || st.class_name || st.section ? 'No students match your filters' : 'No students yet',
        st.q || st.class_name || st.section ? 'Try clearing the search or filters.' : (staff ? 'Add your first student or import a CSV file.' : 'No students are assigned to your classes.'),
        staff && !(st.q || st.class_name || st.section) ? '<button class="btn btn-primary" id="emptyAdd">Add student</button>' : '');
      const ea = $('#emptyAdd'); if (ea) ea.onclick = () => openStudentForm();
    } else {
      $('#list').innerHTML = App.table([
        { label: 'Student', main: true, render: (s) => `<div class="person">${App.avatarHtml(s.full_name, s.photo_url)}<div><b><a href="student.html?id=${s.id}">${esc(s.full_name)}</a></b><small>${esc(s.student_code)}</small></div></div>` },
        { label: 'Roll no.', render: (s) => esc(s.roll_number || '—') },
        { label: 'Class', render: (s) => s.class_name ? `${esc(s.class_name)} – ${esc(s.section)}` : '<span class="muted">Unassigned</span>' },
        { label: 'Gender', render: (s) => esc(s.gender ? s.gender[0].toUpperCase() + s.gender.slice(1) : '—') },
        { label: 'Guardian', render: (s) => `${esc(s.guardian_name || '—')}<div class="small muted">${esc(s.guardian_phone || '')}</div>` },
        { label: 'Actions', actions: true, render: (s) => `<div class="row-actions"><a class="btn btn-sm" href="student.html?id=${s.id}">${icon('eye')} View</a>${staff ? `<button class="btn btn-sm" data-edit="${s.id}" aria-label="Edit ${esc(s.full_name)}">${icon('edit')}</button><button class="btn btn-sm" data-del="${s.id}" aria-label="Delete ${esc(s.full_name)}">${icon('trash')}</button>` : ''}</div>` },
      ], last.rows);
      $$('[data-edit]').forEach((b) => b.onclick = () => openStudentForm(last.rows.find((r) => r.id === b.dataset.edit)));
      $$('[data-del]').forEach((b) => b.onclick = () => removeStudent(last.rows.find((r) => r.id === b.dataset.del)));
    }
    App.renderPager($('#pager'), last, (p) => { st.page = p; load(); });
  }

  function openStudentForm(s) {
    const e = !!s; s = s || {};
    App.openForm({
      title: e ? 'Edit student' : 'Add student', size: 'wide', submitText: e ? 'Save changes' : 'Add student',
      html: `<div class="form-grid">
        ${App.photoFieldHtml('photo_url', s.photo_url)}
        ${App.fieldHtml({ name: 'full_name', label: 'Full name', value: s.full_name, required: true, attrs: 'maxlength="120"' })}
        ${App.fieldHtml({ name: 'student_code', label: 'Student ID', value: s.student_code, placeholder: e ? '' : 'Auto-generated if blank', attrs: 'maxlength="30"' })}
        ${App.fieldHtml({ name: 'class_id', label: 'Class & section', value: s.class_id || '', options: classSelectOptions() })}
        ${App.fieldHtml({ name: 'roll_number', label: 'Roll number', value: s.roll_number, attrs: 'maxlength="20"' })}
        ${App.fieldHtml({ name: 'gender', label: 'Gender', value: s.gender || '', options: [{ value: '', label: 'Select…' }, { value: 'male', label: 'Male' }, { value: 'female', label: 'Female' }, { value: 'other', label: 'Other' }] })}
        ${App.fieldHtml({ name: 'date_of_birth', label: 'Date of birth', type: 'date', value: s.date_of_birth, attrs: `max="${App.todayStr()}"` })}
        ${App.fieldHtml({ name: 'guardian_name', label: 'Parent / guardian name', value: s.guardian_name, attrs: 'maxlength="120"' })}
        ${App.fieldHtml({ name: 'guardian_phone', label: 'Parent phone', type: 'tel', value: s.guardian_phone, placeholder: '+91 98765 43210' })}
        ${App.fieldHtml({ name: 'email', label: 'Email', type: 'email', value: s.email })}
        ${App.fieldHtml({ name: 'admission_date', label: 'Admission date', type: 'date', value: s.admission_date })}
        ${App.fieldHtml({ name: 'address', label: 'Address', type: 'textarea', value: s.address, full: true, attrs: 'maxlength="500"' })}
      </div>`,
      onMount: (form) => App.mountPhotoField(form, 'photo_url'),
      onSubmit: async (data) => {
        if (e) await App.put('/students/' + s.id, data); else await App.post('/students', data);
        App.toast(e ? 'Student updated' : 'Student added', 'success'); await load();
      },
    });
  }

  async function removeStudent(s) {
    const ok = await App.confirmDialog({ title: 'Delete student?', danger: true, confirmText: 'Delete permanently',
      message: `<b>${esc(s.full_name)}</b> and <b>all of their attendance records</b> will be permanently deleted. This cannot be undone.` });
    if (!ok) return;
    try { await App.del('/students/' + s.id); App.toast('Student deleted', 'success'); if (last.rows.length === 1 && st.page > 1) st.page--; await load(); }
    catch (e) { App.toast(e.message, 'error'); }
  }

  /* ----- CSV export (respects current filters) ----- */
  $('#btnExport').onclick = async () => {
    try {
      const r = await App.get('/students', { pageSize: 5000, q: st.q, class_name: st.class_name, section: st.section });
      if (!r.rows.length) return App.toast('Nothing to export', 'warn');
      const cols = [['student_code', 'Student ID'], ['full_name', 'Name'], ['class_name', 'Class'], ['section', 'Section'], ['roll_number', 'Roll number'], ['gender', 'Gender'], ['date_of_birth', 'Date of birth'],
        ['guardian_name', 'Guardian'], ['guardian_phone', 'Guardian phone'], ['email', 'Email'], ['address', 'Address'], ['admission_date', 'Admission date']];
      App.downloadFile(`students-${App.todayStr()}.csv`, App.toCSV(cols.map(([k, l]) => ({ label: l, get: (x) => x[k] })), r.rows));
      App.toast(`Exported ${r.rows.length} students`, 'success');
    } catch (e) { App.toast(e.message, 'error'); }
  };

  /* ----- CSV import ----- */
  const ALIASES = { name: 'full_name', student_name: 'full_name', fullname: 'full_name', id: 'student_code', student_id: 'student_code', roll: 'roll_number', roll_no: 'roll_number', grade: 'class', class_name: 'class',
    parent_name: 'guardian_name', guardian: 'guardian_name', parent_phone: 'guardian_phone', phone: 'guardian_phone', dob: 'date_of_birth', birth_date: 'date_of_birth', admission: 'admission_date' };
  if (staff) $('#btnImport').onclick = () => {
    let parsed = [];
    const m = App.openForm({
      title: 'Import students from CSV', size: 'wide', submitText: 'Import students',
      html: `<p class="muted" style="margin-bottom:12px">Required column: <b>full_name</b>. Optional: class, section, roll_number, gender, date_of_birth (YYYY-MM-DD), guardian_name, guardian_phone, email, address, admission_date, student_code.
        <br>Class and section must already exist (e.g. <code>Grade 5</code> / <code>A</code>). <a href="#" id="tpl">Download template</a></p>
        <div class="field"><label for="csvfile">CSV file</label><input class="input" type="file" id="csvfile" accept=".csv,text/csv" style="padding-top:7px"></div><div id="csvInfo"></div>`,
      onMount: (form) => {
        $('#tpl', form).onclick = (ev) => { ev.preventDefault(); App.downloadFile('students-template.csv', '﻿full_name,class,section,roll_number,gender,date_of_birth,guardian_name,guardian_phone,email,address,admission_date\r\nAarav Sharma,Grade 5,A,1,male,2016-04-12,Rakesh Sharma,+91 98765 43210,,"12 Main Road, Hyderabad",2026-06-10\r\n'); };
        $('#csvfile', form).onchange = async (ev) => {
          const f = ev.target.files[0]; if (!f) return;
          if (f.size > 2 * 1024 * 1024) { $('#csvInfo', form).innerHTML = '<div class="alert danger">File is larger than 2 MB.</div>'; parsed = []; return; }
          parsed = App.parseCSV(await f.text()).map((r) => Object.fromEntries(Object.entries(r).map(([k, v]) => [ALIASES[k] || k, v])));
          $('#csvInfo', form).innerHTML = parsed.length ? `<div class="alert info">${icon('info')}<div><b>${parsed.length} row(s)</b> ready to import. Invalid rows will be skipped and reported.</div></div>` : '<div class="alert danger">No data rows found in the file.</div>';
        };
      },
      onSubmit: async () => {
        if (!parsed.length) throw new Error('Choose a CSV file with at least one row');
        const r = await App.post('/students/import', { rows: parsed });
        App.toast(`Imported ${r.created} student(s)${r.failed ? `, ${r.failed} skipped` : ''}`, r.failed ? 'warn' : 'success', 6000);
        if (r.failed) App.modal({ title: 'Rows that were skipped', body: `<p class="muted" style="margin-bottom:10px">Fix these rows in your file and import them again.</p>${App.table([{ label: 'CSV line', render: (x) => x.line }, { label: 'Problem', render: (x) => esc(x.error) }], r.errors, { stack: false })}` });
        await load();
      },
    });
  };

  if (staff) $('#btnAdd').onclick = () => openStudentForm();
  const run = App.debounce(() => { st.q = $('#q').value.trim(); st.page = 1; load(); }, 300);
  $('#q').oninput = run;
  $('#fClass').onchange = (e) => { st.class_name = e.target.value; st.page = 1; load(); };
  $('#fSection').onchange = (e) => { st.section = e.target.value; st.page = 1; load(); };
  await load();
  if (staff && params.get('add')) openStudentForm();
});
