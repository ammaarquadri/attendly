/* Attendance history — browse, filter and paginate every saved record. */
App.start({ page: 'history', title: 'Attendance History', subtitle: 'Search and review every saved attendance record' }, async ({ page, actions }) => {
  const { $, $$, esc, icon, STATUS } = App;
  const classes = await App.loadClasses();
  const st = { page: 1, pageSize: 25, from: App.addDays(App.todayStr(), -29), to: App.todayStr(), class_id: '', status: '', q: '' };
  actions(`<button class="btn" id="btnCsv">${icon('download')} Export CSV</button><button class="btn" id="btnPrint">${icon('printer')} Print</button>`);
  page.innerHTML = `<div class="stat-row" id="sumRow"></div><div class="card"><div class="filters">
    <div class="search-wrap grow">${icon('search')}<input class="input" id="q" type="search" placeholder="Search student name or ID…" aria-label="Search student"></div>
    <label class="sr-only" for="from">From</label><input class="input" type="date" id="from" value="${st.from}"><label class="sr-only" for="to">To</label><input class="input" type="date" id="to" value="${st.to}">
    <select class="input" id="cls" aria-label="Class">${App.classOptions(classes, 'All classes').map((o) => `<option value="${o.value}">${esc(o.label)}</option>`).join('')}</select>
    <select class="input" id="status" aria-label="Status"><option value="">All statuses</option>${Object.entries(STATUS).map(([k, v]) => `<option value="${k}">${v.label}</option>`).join('')}</select>
  </div><div id="list"></div><div class="pager" id="pager"></div></div>`;
  let last = { rows: [], total: 0 };
  const query = () => ({ from: st.from, to: st.to, class_id: st.class_id, status: st.status, q: st.q });

  async function load() {
    if (st.from > st.to) { $('#list').innerHTML = App.emptyState('calendar', 'Check your dates', 'The start date must be on or before the end date.'); return; }
    $('#list').innerHTML = App.loadingRows(6);
    try { last = await App.get('/attendance/history', { ...query(), page: st.page, pageSize: st.pageSize }); }
    catch (e) { $('#list').innerHTML = App.emptyState('alert', 'Could not load history', e.message); return; }
    const s = last.summary;
    $('#sumRow').innerHTML = [['Records', s.total, '', 'clock'], ['Present', s.present, 's-present', 'check-square'], ['Absent', s.absent, 's-absent', 'alert'], ['Attendance %', s.pct === null ? '—' : s.pct + '%', '', 'trend']]
      .map(([l, v, c, i]) => `<div class="card stat ${c}"><div class="label">${l}</div><div class="value">${v}</div><div class="sub">${App.fmtDate(last.from)} – ${App.fmtDate(last.to)}</div><div class="ico">${App.icon(i)}</div></div>`).join('');
    $('#list').innerHTML = last.rows.length ? App.table([
      { label: 'Date', render: (r) => `<span class="nowrap">${App.fmtDate(r.date)}</span>` },
      { label: 'Student', main: true, render: (r) => `<div class="person">${App.avatarHtml(r.full_name)}<div><b><a href="student.html?id=${r.student_id}">${esc(r.full_name)}</a></b><small>${esc(r.student_code)}</small></div></div>` },
      { label: 'Class', render: (r) => `${esc(r.class_name)} – ${esc(r.section)}` },
      { label: 'Status', render: (r) => App.statusBadge(r.status) },
      { label: 'Remarks', render: (r) => esc(r.remarks || '—') },
      { label: 'Edit', actions: true, render: (r) => `<a class="btn btn-sm no-print" href="attendance.html?class=${r.class_id}&date=${r.date}">${icon('edit')} Edit day</a>` },
    ], last.rows) : App.emptyState('clock', 'No records found', 'No attendance matches these filters. Try widening the date range.');
    App.renderPager($('#pager'), last, (p) => { st.page = p; load(); });
  }
  const refresh = () => { st.page = 1; load(); };
  $('#q').oninput = App.debounce((e) => { st.q = e.target.value.trim(); refresh(); });
  $('#from').onchange = (e) => { st.from = e.target.value; refresh(); }; $('#to').onchange = (e) => { st.to = e.target.value; refresh(); };
  $('#cls').onchange = (e) => { st.class_id = e.target.value; refresh(); }; $('#status').onchange = (e) => { st.status = e.target.value; refresh(); };
  $('#btnPrint').onclick = () => window.print();
  $('#btnCsv').onclick = async () => {
    try {
      const all = await App.get('/attendance/history', { ...query(), page: 1, pageSize: 200 }); let rows = all.rows;
      for (let p = 2; p <= Math.ceil(all.total / 200) && p <= 25; p++) rows = rows.concat((await App.get('/attendance/history', { ...query(), page: p, pageSize: 200 })).rows);
      if (!rows.length) return App.toast('Nothing to export', 'warn');
      App.downloadFile(`attendance-${st.from}_to_${st.to}.csv`, App.toCSV([{ label: 'Date', get: (r) => r.date }, { label: 'Student ID', get: (r) => r.student_code }, { label: 'Student', get: (r) => r.full_name }, { label: 'Class', get: (r) => r.class_name }, { label: 'Section', get: (r) => r.section }, { label: 'Status', get: (r) => STATUS[r.status].label }, { label: 'Remarks', get: (r) => r.remarks }], rows));
      App.toast(`Exported ${rows.length} records`, 'success');
    } catch (e) { App.toast(e.message, 'error'); }
  };
  await load();
});
