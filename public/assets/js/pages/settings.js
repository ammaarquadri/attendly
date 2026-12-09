/* Settings (admin): school info, branding, logo, academic year, attendance rules, working days/timings, user accounts. */
App.start({ page: 'settings', title: 'School Settings', subtitle: 'Branding, academic calendar, attendance rules and user accounts', roles: ['admin'] }, async ({ page, user }) => {
  const { $, $$, esc, icon, DAYS } = App;
  const S = App.school; const att = App.state.settings.attendance || {};
  const wd = new Set(App.workingDays());
  page.innerHTML = `<div class="tabs" id="tabs" style="margin-bottom:16px"><button data-t="school" class="active">School &amp; branding</button><button data-t="rules">Attendance &amp; calendar</button><button data-t="users">User accounts</button></div>
  <div id="p-school">
    <form class="card card-pad" id="fSchool" novalidate><h3 style="margin-bottom:14px">School information</h3><div class="form-grid">
      ${App.fieldHtml({ name: 'name', label: 'School name', value: S.name, required: true })}${App.fieldHtml({ name: 'shortName', label: 'Short name (sidebar)', value: S.shortName })}
      ${App.fieldHtml({ name: 'tagline', label: 'Tagline', value: S.tagline, full: true })}${App.fieldHtml({ name: 'address', label: 'Address', value: S.address, full: true })}
      ${App.fieldHtml({ name: 'phone', label: 'Phone', value: S.phone })}${App.fieldHtml({ name: 'email', label: 'Email', type: 'email', value: S.email })}
      ${App.fieldHtml({ name: 'website', label: 'Website', value: S.website })}${App.fieldHtml({ name: 'principal', label: 'Principal', value: S.principal })}
      ${App.fieldHtml({ name: 'academicYear', label: 'Academic year', value: S.academicYear, placeholder: '2026-2027' })}</div>
      <h3 style="margin:10px 0 14px">Branding</h3><div class="form-grid">
        <div class="field"><label for="f_primaryColor">Primary color</label><input class="input" style="padding:4px" type="color" id="f_primaryColor" name="primaryColor" value="${esc(S.primaryColor || '#0B1F4B')}"></div>
        <div class="field"><label for="f_secondaryColor">Accent color</label><input class="input" style="padding:4px" type="color" id="f_secondaryColor" name="secondaryColor" value="${esc(S.secondaryColor || '#C9A24B')}"></div>
        ${App.photoFieldHtml('logo', String(S.logo || '').startsWith('data:') ? S.logo : '', 'School logo (PNG/JPG, resized automatically)')}</div>
      <div class="actions" style="margin-top:8px"><button class="btn btn-primary" type="submit">Save school settings</button></div></form></div>
  <div id="p-rules" class="hidden"><form class="card card-pad" id="fRules" novalidate><h3 style="margin-bottom:14px">Attendance rules</h3><div class="form-grid">
      ${App.fieldHtml({ name: 'lowAttendanceThreshold', label: 'Low-attendance alert threshold (%)', type: 'number', value: att.lowAttendanceThreshold ?? 75, required: true, attrs: 'min="1" max="100"' })}
      ${App.fieldHtml({ name: 'teacherEditDays', label: 'Days a teacher may edit past attendance', type: 'number', value: att.teacherEditDays ?? 7, required: true, attrs: 'min="0" max="365"', hint: '0 = same day only. Principals and admins are never limited.' })}</div>
      <h3 style="margin:10px 0 14px">Working days &amp; timings</h3>
      <div class="chips" id="days" style="margin-bottom:16px">${[1, 2, 3, 4, 5, 6, 7].map((d) => `<label class="chip b-neutral" style="cursor:pointer"><input type="checkbox" value="${d}" ${wd.has(d) ? 'checked' : ''}> ${DAYS[d]}</label>`).join('')}</div>
      <div class="form-grid">${App.fieldHtml({ name: 'start', label: 'School starts', type: 'time', value: (S.timings || {}).start || '08:00', required: true })}${App.fieldHtml({ name: 'end', label: 'School ends', type: 'time', value: (S.timings || {}).end || '15:00', required: true })}
      ${App.fieldHtml({ name: 'periods', label: 'Periods per day (timetable)', type: 'number', value: S.periods || 8, required: true, attrs: 'min="1" max="12"' })}</div>
      <div class="actions"><button class="btn btn-primary" type="submit">Save rules</button></div></form></div>
  <div id="p-users" class="hidden"><div class="card"><div class="card-head"><h3>User accounts</h3><button class="btn btn-primary btn-sm" id="addUser">${icon('plus')} Add user</button></div><div id="users"></div></div></div>`;

  const resetButton=document.createElement('button'); resetButton.className='btn btn-danger';resetButton.textContent='Reset demo data';page.append(resetButton);resetButton.onclick=()=>{if(confirm('Reset all local demo data and passwords?')){Demo.reset();location.href='login.html';}};
  $('#tabs').onclick = (e) => { const b = e.target.closest('[data-t]'); if (!b) return; $$('#tabs button').forEach((x) => x.classList.toggle('active', x === b)); ['school', 'rules', 'users'].forEach((k) => $('#p-' + k).classList.toggle('hidden', k !== b.dataset.t)); if (b.dataset.t === 'users') loadUsers(); };
  App.mountPhotoField($('#fSchool'), 'logo', 400);

  const submit = (formSel, build, path, ok) => $(formSel).addEventListener('submit', async (e) => {
    e.preventDefault(); const f = e.target; App.showFieldErrors(f, null); if (!f.checkValidity()) { f.reportValidity(); return; }
    const btn = $('button[type=submit]', f); btn.disabled = true;
    try { const r = await App.put(path, build(App.formData(f), f)); App.toast('Settings saved', 'success'); if (ok) ok(r.value); }
    catch (err) { if (!App.showFieldErrors(f, err.details)) App.toast(err.message, 'error'); else App.toast(err.message, 'error'); } finally { btn.disabled = false; }
  });
  submit('#fSchool', (d) => { const o = { ...d }; if (!o.logo) o.logo = null; return o; }, '/settings/school', (v) => { App.mergeSchool(v); setTimeout(() => location.reload(), 500); });
  // rules form posts to two endpoints
  $('#fRules').addEventListener('submit', async (e) => {
    e.preventDefault(); const f = e.target; if (!f.checkValidity()) { f.reportValidity(); return; }
    const d = App.formData(f); const btn = $('button[type=submit]', f); btn.disabled = true;
    try {
      await App.put('/settings/attendance', { lowAttendanceThreshold: d.lowAttendanceThreshold, teacherEditDays: d.teacherEditDays });
      const r = await App.put('/settings/school', { workingDays: $$('#days input:checked').map((i) => Number(i.value)), timings: { start: d.start, end: d.end }, periods: d.periods });
      App.mergeSchool({ ...(JSON.parse(localStorage.getItem('att_school') || '{}')), ...r.value }); App.toast('Settings saved', 'success');
    } catch (err) { App.toast(err.message, 'error'); } finally { btn.disabled = false; }
  });

  /* ----- users ----- */
  let teachers = [];
  async function loadUsers() {
    $('#users').innerHTML = App.loadingRows(3);
    try { teachers = (await App.get('/teachers/options')).rows; const { rows } = await App.get('/users');
      $('#users').innerHTML = App.table([
        { label: 'User', main: true, render: (u) => `<div class="person">${App.avatarHtml(u.full_name)}<div><b>${esc(u.full_name)}</b><small>${esc(u.email)}</small></div></div>` },
        { label: 'Role', render: (u) => `<span class="badge b-neutral">${esc(App.roleLabel(u.role))}</span>${u.teacher_name ? `<div class="small muted">${esc(u.teacher_name)}</div>` : ''}` },
        { label: 'Status', render: (u) => u.is_active ? '<span class="badge b-approved">Active</span>' : '<span class="badge b-rejected">Deactivated</span>' },
        { label: 'Actions', actions: true, render: (u) => `<div class="row-actions"><button class="btn btn-sm" data-ue="${u.id}">${icon('edit')} Edit</button>${u.id === user.id ? '' : `<button class="btn btn-sm" data-ud="${u.id}" aria-label="Delete user">${icon('trash')}</button>`}</div>` },
      ], rows);
      $$('[data-ue]').forEach((b) => b.onclick = () => userForm(rows.find((r) => r.id === b.dataset.ue)));
      $$('[data-ud]').forEach((b) => b.onclick = async () => { const u = rows.find((r) => r.id === b.dataset.ud); if (!(await App.confirmDialog({ title: 'Delete user?', danger: true, confirmText: 'Delete user', message: `Permanently remove the login for <b>${esc(u.full_name)}</b>? Attendance they recorded is kept.` }))) return; try { await App.del('/users/' + u.id); App.toast('User deleted', 'success'); loadUsers(); } catch (e) { App.toast(e.message, 'error', 6000); } });
    } catch (e) { $('#users').innerHTML = App.emptyState('alert', 'Could not load users', e.message); }
  }
  function userForm(u) {
    const e = !!u; u = u || { role: 'teacher', is_active: true };
    App.openForm({ title: e ? 'Edit user' : 'Add user', submitText: e ? 'Save changes' : 'Create user',
      html: `${App.fieldHtml({ name: 'full_name', label: 'Full name', value: u.full_name, required: true })}
        ${e ? `<div class="field"><label>Email</label><div class="input" style="display:flex;align-items:center">${esc(u.email)}</div></div>` : App.fieldHtml({ name: 'email', label: 'Email', type: 'email', required: true })}
        ${App.fieldHtml({ name: 'role', label: 'Role', value: u.role, options: [{ value: 'admin', label: 'Administrator' }, { value: 'principal', label: 'Principal' }, { value: 'teacher', label: 'Teacher' }] })}
        <div id="tWrap">${App.fieldHtml({ name: 'teacher_id', label: 'Linked teacher record', value: u.teacher_id || '', options: [{ value: '', label: 'Select teacher…' }, ...teachers.map((t) => ({ value: t.id, label: t.full_name }))], hint: 'Determines which classes this teacher can access' })}</div>
        ${App.fieldHtml({ name: 'password', label: e ? 'New password (leave blank to keep)' : 'Password', type: 'password', required: !e, attrs: 'minlength="8" autocomplete="new-password"' })}
        ${e ? App.fieldHtml({ name: 'is_active', label: 'Account status', value: u.is_active ? 'true' : 'false', options: [{ value: 'true', label: 'Active' }, { value: 'false', label: 'Deactivated (cannot sign in)' }] }) : ''}`,
      onMount: (f) => { const r = $('[name=role]', f), w = $('#tWrap', f); const sync = () => w.classList.toggle('hidden', r.value !== 'teacher'); r.onchange = sync; sync(); },
      onSubmit: async (d) => {
        const body = { ...d }; if (body.role !== 'teacher') delete body.teacher_id; if (!body.password) delete body.password;
        if (e) { delete body.email; await App.put('/users/' + u.id, body); } else await App.post('/users', body);
        App.toast(e ? 'User updated' : 'User created', 'success'); loadUsers();
      } });
  }
  $('#addUser').onclick = () => userForm();
});
