/* Leave management — student & teacher requests, approve/reject, history. */
App.start({ page: 'leaves', title: 'Leave Management', subtitle: 'Student and teacher leave requests' }, async ({ page, user, actions }) => {
  const { $, $$, esc, icon } = App;
  const staff = App.isStaff();
  const qp = new URLSearchParams(location.search);
  const st = { status: ['pending', 'approved', 'rejected'].includes(qp.get('status')) ? qp.get('status') : '', kind: '', page: 1, pageSize: 15 };
  actions(`<button class="btn btn-primary" id="btnNew">${icon('plus')} New request</button>`);
  page.innerHTML = `<div class="tabs" id="tabs" style="margin-bottom:16px"></div><div class="card"><div class="filters"><select class="input" id="kind" aria-label="Type"><option value="">Students &amp; teachers</option><option value="student">Student leave</option><option value="teacher">Teacher leave</option></select></div><div id="list"></div><div class="pager" id="pager"></div></div>`;
  let last = { rows: [], counts: {} };

  async function load() {
    $('#list').innerHTML = App.loadingRows(4);
    try { last = await App.get('/leaves', { status: st.status, kind: st.kind, page: st.page, pageSize: st.pageSize }); } catch (e) { $('#list').innerHTML = App.emptyState('alert', 'Could not load requests', e.message); return; }
    const c = last.counts; const total = (c.pending || 0) + (c.approved || 0) + (c.rejected || 0);
    $('#tabs').innerHTML = [['', 'All history', total], ['pending', 'Pending', c.pending || 0], ['approved', 'Approved', c.approved || 0], ['rejected', 'Rejected', c.rejected || 0]]
      .map(([k, l, n]) => `<button data-st="${k}" class="${st.status === k ? 'active' : ''}">${l}<span class="count">${n}</span></button>`).join('');
    $$('#tabs [data-st]').forEach((b) => b.onclick = () => { st.status = b.dataset.st; st.page = 1; load(); });
    if (!last.rows.length) $('#list').innerHTML = App.emptyState('file-text', 'No leave requests', st.status ? `There are no ${st.status} requests.` : 'Leave requests will appear here.');
    else {
      $('#list').innerHTML = App.table([
        { label: 'Person', main: true, render: (l) => `<div class="person">${App.avatarHtml(l.person_name)}<div><b>${esc(l.person_name)}</b><small>${l.kind === 'student' ? `Student · ${esc(l.class_name || '')} ${esc(l.section || '')}` : 'Teacher'}</small></div></div>` },
        { label: 'Dates', render: (l) => `<span class="nowrap">${App.fmtDate(l.start_date)}${l.end_date !== l.start_date ? ' – ' + App.fmtDate(l.end_date) : ''}</span>` },
        { label: 'Reason', render: (l) => `${esc(l.reason)}${l.review_note ? `<div class="small muted">Note: ${esc(l.review_note)}</div>` : ''}` },
        { label: 'Status', render: (l) => `<span class="badge b-${l.status}">${l.status[0].toUpperCase() + l.status.slice(1)}</span>${l.reviewed_by_name ? `<div class="small muted">by ${esc(l.reviewed_by_name)}</div>` : ''}` },
        { label: 'Actions', actions: true, render: (l) => l.status === 'pending' ? `<div class="row-actions">${staff ? `<button class="btn btn-sm btn-primary" data-ap="${l.id}">${icon('check')} Approve</button><button class="btn btn-sm" data-rj="${l.id}">${icon('x')} Reject</button>` : ''}${(user.role === 'admin' || l.requested_by === user.id) ? `<button class="btn btn-sm" data-wd="${l.id}" aria-label="Withdraw request">${icon('trash')}</button>` : ''}</div>` : '<span class="muted small">—</span>' },
      ], last.rows);
      $$('[data-ap]').forEach((b) => b.onclick = () => review(b.dataset.ap, 'approved'));
      $$('[data-rj]').forEach((b) => b.onclick = () => review(b.dataset.rj, 'rejected'));
      $$('[data-wd]').forEach((b) => b.onclick = () => withdraw(b.dataset.wd));
    }
    App.renderPager($('#pager'), last, (p) => { st.page = p; load(); });
  }

  function review(id, status) {
    App.openForm({ title: status === 'approved' ? 'Approve leave request' : 'Reject leave request', size: 'sm', submitText: status === 'approved' ? 'Approve' : 'Reject',
      html: App.fieldHtml({ name: 'review_note', label: 'Note (optional)', type: 'textarea', attrs: 'maxlength="300"' }),
      onSubmit: async (d) => { await App.post(`/leaves/${id}/review`, { status, review_note: d.review_note }); App.toast(`Request ${status}`, 'success'); await load(); } });
  }
  async function withdraw(id) {
    if (!(await App.confirmDialog({ title: 'Withdraw request?', danger: true, confirmText: 'Withdraw', message: 'This pending request will be deleted.' }))) return;
    try { await App.del('/leaves/' + id); App.toast('Request withdrawn', 'success'); await load(); } catch (e) { App.toast(e.message, 'error'); }
  }

  async function newRequest() {
    let students = [], teachers = [];
    try { students = (await App.get('/students', { pageSize: 5000 })).rows; if (staff) teachers = (await App.get('/teachers/options')).rows; } catch (e) { return App.toast(e.message, 'error'); }
    const today = App.todayStr();
    App.openForm({
      title: 'New leave request', submitText: 'Submit request',
      html: `<div class="form-grid">${App.fieldHtml({ name: 'kind', label: 'Leave for', value: 'student', options: [{ value: 'student', label: 'A student' }, ...(staff || user.teacher_id ? [{ value: 'teacher', label: staff ? 'A teacher' : 'Myself (teacher)' }] : [])] })}
        <div id="whoWrap" class="full">${App.fieldHtml({ name: 'student_id', label: 'Student', value: '', required: true, options: [{ value: '', label: students.length ? 'Select student…' : 'No students available' }, ...students.map((s) => ({ value: s.id, label: `${s.full_name} (${s.class_name || '—'} ${s.section || ''})` }))] })}</div>
        ${App.fieldHtml({ name: 'start_date', label: 'From', type: 'date', value: today, required: true })}${App.fieldHtml({ name: 'end_date', label: 'To', type: 'date', value: today, required: true })}
        ${App.fieldHtml({ name: 'reason', label: 'Reason', type: 'textarea', required: true, full: true, attrs: 'minlength="3" maxlength="1000"' })}</div>`,
      onMount: (f) => {
        const kind = $('[name=kind]', f), wrap = $('#whoWrap', f);
        kind.onchange = () => {
          if (kind.value === 'student') wrap.innerHTML = App.fieldHtml({ name: 'student_id', label: 'Student', required: true, options: [{ value: '', label: 'Select student…' }, ...students.map((s) => ({ value: s.id, label: `${s.full_name} (${s.class_name || '—'} ${s.section || ''})` }))] });
          else if (staff) wrap.innerHTML = App.fieldHtml({ name: 'teacher_id', label: 'Teacher', required: true, options: [{ value: '', label: 'Select teacher…' }, ...teachers.map((t) => ({ value: t.id, label: t.full_name }))] });
          else wrap.innerHTML = '<div class="muted small">This request will be filed under your own teacher record.</div>';
        };
      },
      onSubmit: async (d) => {
        if (d.end_date < d.start_date) { const e = new App.ApiError(400, 'End date cannot be before start date', { end_date: 'Must be on or after the start date' }); throw e; }
        await App.post('/leaves', d); App.toast('Leave request submitted', 'success'); await load();
      },
    });
  }
  $('#btnNew').onclick = newRequest;
  $('#kind').onchange = (e) => { st.kind = e.target.value; st.page = 1; load(); };
  await load();
  if (qp.get('new')) newRequest();
});
