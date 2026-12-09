/* Teachers — CRUD, class assignment and (admin) login-account creation. */
App.start({ page: 'teachers', title: 'Teachers', subtitle: 'Staff records, class assignments and login accounts', roles: ['admin', 'principal'] }, async ({ page, user, actions }) => {
  const { $, $$, esc, icon } = App;
  const admin = user.role === 'admin';
  const classes = await App.loadClasses();
  const q0 = new URLSearchParams(location.search).get('q') || '';
  let q = q0, rows = [];
  if (admin) actions(`<button class="btn btn-primary" id="btnAdd">${icon('plus')} Add teacher</button>`);
  page.innerHTML = `<div class="card"><div class="filters"><div class="search-wrap grow">${icon('search')}<input class="input" id="q" type="search" value="${esc(q0)}" placeholder="Search by name, ID or subject…" aria-label="Search teachers"></div></div><div id="list"></div></div>`;

  async function load() {
    $('#list').innerHTML = App.loadingRows(5);
    try { rows = (await App.get('/teachers', { q })).rows; } catch (e) { $('#list').innerHTML = App.emptyState('alert', 'Could not load teachers', e.message); return; }
    if (!rows.length) { $('#list').innerHTML = App.emptyState('user', q ? 'No teachers match' : 'No teachers yet', q ? 'Try a different search.' : 'Add your first teacher.', admin && !q ? '<button class="btn btn-primary" id="emptyAdd">Add teacher</button>' : ''); const b = $('#emptyAdd'); if (b) b.onclick = () => form(); return; }
    $('#list').innerHTML = App.table([
      { label: 'Teacher', main: true, render: (t) => `<div class="person">${App.avatarHtml(t.full_name, t.photo_url)}<div><b>${esc(t.full_name)}</b><small>${esc(t.teacher_code)}</small></div></div>` },
      { label: 'Subject', render: (t) => esc(t.subject || '—') },
      { label: 'Classes', render: (t) => t.classes.length ? t.classes.map((c) => `<span class="badge b-neutral">${esc(c.label)}</span>`).join(' ') : '<span class="muted">None</span>' },
      { label: 'Contact', render: (t) => `${esc(t.phone || '—')}<div class="small muted">${esc(t.email || '')}</div>` },
      { label: 'Joined', render: (t) => App.fmtDate(t.joining_date) },
      { label: 'Login', render: (t) => t.login_email ? `<span class="badge b-approved">Active</span>` : '<span class="badge b-neutral">No login</span>' },
      ...(admin ? [{ label: 'Actions', actions: true, render: (t) => `<div class="row-actions">${t.login_email ? '' : `<button class="btn btn-sm" data-login="${t.id}">${icon('shield')} Create login</button>`}<button class="btn btn-sm" data-edit="${t.id}" aria-label="Edit">${icon('edit')}</button><button class="btn btn-sm" data-del="${t.id}" aria-label="Delete">${icon('trash')}</button></div>` }] : []),
    ], rows);
    $$('[data-edit]').forEach((b) => b.onclick = () => form(rows.find((r) => r.id === b.dataset.edit)));
    $$('[data-del]').forEach((b) => b.onclick = () => remove(rows.find((r) => r.id === b.dataset.del)));
    $$('[data-login]').forEach((b) => b.onclick = () => loginForm(rows.find((r) => r.id === b.dataset.login)));
  }

  function form(t) {
    const e = !!t; t = t || {}; const sel = new Set(t.class_ids || []);
    App.openForm({
      title: e ? 'Edit teacher' : 'Add teacher', size: 'wide', submitText: e ? 'Save changes' : 'Add teacher',
      html: `<div class="form-grid">${App.photoFieldHtml('photo_url', t.photo_url)}
        ${App.fieldHtml({ name: 'full_name', label: 'Full name', value: t.full_name, required: true })}
        ${App.fieldHtml({ name: 'teacher_code', label: 'Teacher ID', value: t.teacher_code, placeholder: e ? '' : 'Auto-generated if blank' })}
        ${App.fieldHtml({ name: 'subject', label: 'Subject', value: t.subject })}
        ${App.fieldHtml({ name: 'phone', label: 'Phone', type: 'tel', value: t.phone })}
        ${App.fieldHtml({ name: 'email', label: 'Email', type: 'email', value: t.email })}
        ${App.fieldHtml({ name: 'joining_date', label: 'Joining date', type: 'date', value: t.joining_date })}
        <div class="field full"><label>Assigned classes <span class="muted">(teacher can take attendance for these)</span></label>
          <div class="chips" id="clsChips">${classes.length ? classes.map((c) => `<label class="chip b-neutral" style="cursor:pointer"><input type="checkbox" value="${c.id}" ${sel.has(c.id) || c.class_teacher_id === t.id ? 'checked' : ''}> ${esc(App.classLabel(c))}</label>`).join('') : '<span class="muted">Create classes first.</span>'}</div></div></div>`,
      onMount: (f) => App.mountPhotoField(f, 'photo_url'),
      onSubmit: async (d, f) => {
        d.class_ids = $$('#clsChips input:checked', f).map((i) => i.value);
        if (e) await App.put('/teachers/' + t.id, d); else await App.post('/teachers', d);
        App.toast(e ? 'Teacher updated' : 'Teacher added', 'success'); await load();
      },
    });
  }
  function loginForm(t) {
    App.openForm({
      title: `Create login for ${t.full_name}`, size: 'sm', submitText: 'Create account',
      html: `<p class="muted" style="margin-bottom:12px">The teacher will sign in with this email and password and can only access their assigned classes.</p>
        ${App.fieldHtml({ name: 'email', label: 'Login email', type: 'email', value: t.email, required: true })}
        ${App.fieldHtml({ name: 'password', label: 'Temporary password', type: 'password', required: true, attrs: 'minlength="8" autocomplete="new-password"', hint: 'At least 8 characters. Ask them to change it from their profile.' })}`,
      onSubmit: async (d) => { await App.post('/users', { ...d, full_name: t.full_name, role: 'teacher', teacher_id: t.id }); App.toast('Login account created', 'success'); await load(); },
    });
  }
  async function remove(t) {
    if (!(await App.confirmDialog({ title: 'Delete teacher?', danger: true, confirmText: 'Delete teacher', message: `Delete <b>${esc(t.full_name)}</b>? Their class assignments are removed. Any linked login must be removed from Settings → Users.` }))) return;
    try { await App.del('/teachers/' + t.id); App.toast('Teacher deleted', 'success'); await load(); } catch (e) { App.toast(e.message, 'error', 6500); }
  }
  if (admin) $('#btnAdd').onclick = () => form();
  $('#q').oninput = App.debounce((e) => { q = e.target.value.trim(); load(); });
  await load();
});
