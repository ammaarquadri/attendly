/* Student profile — details, attendance summary, calendar, printable report. */
App.start({ page: 'students', title: 'Student profile' }, async ({ page, actions }) => {
  const { $, $$, esc, icon, STATUS } = App;
  const id = new URLSearchParams(location.search).get('id');
  if (!id) { page.innerHTML = App.emptyState('users', 'No student selected', 'Open a student from the students list.', '<a class="btn btn-primary" href="students.html">Go to students</a>'); return; }
  let data;
  try { data = await App.get('/students/' + id); }
  catch (e) { page.innerHTML = `<div class="card">${App.emptyState('alert', 'Student not found', e.message, '<a class="btn btn-primary" href="students.html">Back to students</a>')}</div>`; return; }
  const { student: s, summary: sm, records } = data;
  document.title = `${s.full_name} · ${App.school.name}`;
  actions(`<a class="btn" href="students.html">${icon('chevron-left')} Students</a><button class="btn" id="btnPrint">${icon('printer')} Print report</button>
    ${s.class_id ? `<a class="btn btn-primary" href="attendance.html?class=${s.class_id}">${icon('check-square')} Take attendance</a>` : ''}`);
  $('#btnPrint').onclick = () => window.print();

  const byDate = Object.fromEntries(records.map((r) => [r.date, r]));
  const cnt = (k) => sm[k] || 0;
  page.innerHTML = `
    <div class="card hero-card" style="margin-bottom:18px">${App.avatarHtml(s.full_name, s.photo_url, 92)}
      <div style="flex:1;min-width:220px"><h2>${esc(s.full_name)}</h2><p>${esc(s.student_code)} · ${s.class_name ? `${esc(s.class_name)} – ${esc(s.section)}` : 'No class assigned'}${s.roll_number ? ` · Roll ${esc(s.roll_number)}` : ''}</p></div>
      <div style="text-align:right"><div style="font-family:var(--font-display);font-size:40px;line-height:1">${sm.pct === null ? '—' : sm.pct + '%'}</div><div style="opacity:.8">attendance · last 12 months</div></div></div>
    <div class="stat-row">
      <div class="card stat s-present"><div class="label">Present</div><div class="value">${cnt('present')}</div><div class="sub">days</div></div>
      <div class="card stat s-absent"><div class="label">Absent</div><div class="value">${cnt('absent')}</div><div class="sub">days</div></div>
      <div class="card stat s-late"><div class="label">Late</div><div class="value">${cnt('late')}</div><div class="sub">${cnt('half_day')} half day</div></div>
      <div class="card stat"><div class="label">On leave</div><div class="value">${cnt('leave')}</div><div class="sub">${cnt('total')} days recorded</div></div>
    </div>
    ${sm.pct !== null && sm.pct < App.lowThreshold() ? `<div class="alert danger">${icon('alert')}<div><b>Low attendance.</b> This student is below the ${App.lowThreshold()}% threshold.</div></div>` : ''}
    <div class="grid split">
      <div class="card"><div class="card-head"><h3>Attendance calendar</h3><div class="actions no-print"><button class="icon-btn" id="prevM" aria-label="Previous month">${icon('chevron-left')}</button><b id="monLabel" style="min-width:130px;text-align:center"></b><button class="icon-btn" id="nextM" aria-label="Next month">${icon('chevron-right')}</button></div></div>
        <div class="card-body"><div class="cal" id="cal"></div>
        <div class="legend" style="margin-top:16px">${Object.entries(STATUS).map(([k, v]) => `<span><i style="background:${v.color}"></i>${v.label}</span>`).join('')}</div></div></div>
      <div class="card"><div class="card-head"><h3>Details</h3></div><div class="card-body"><dl class="kv">
        <dt>Gender</dt><dd>${esc(s.gender ? s.gender[0].toUpperCase() + s.gender.slice(1) : '—')}</dd>
        <dt>Date of birth</dt><dd>${App.fmtDate(s.date_of_birth)}</dd>
        <dt>Admission date</dt><dd>${App.fmtDate(s.admission_date)}</dd>
        <dt>Class teacher</dt><dd>${esc(s.class_teacher || '—')}</dd>
        <dt>Guardian</dt><dd>${esc(s.guardian_name || '—')}</dd>
        <dt>Guardian phone</dt><dd>${s.guardian_phone ? `<a href="tel:${esc(s.guardian_phone)}">${esc(s.guardian_phone)}</a>` : '—'}</dd>
        <dt>Email</dt><dd>${s.email ? `<a href="mailto:${esc(s.email)}">${esc(s.email)}</a>` : '—'}</dd>
        <dt>Address</dt><dd>${esc(s.address || '—')}</dd></dl></div></div>
    </div>
    <div class="card" style="margin-top:18px"><div class="card-head"><h3>Recent attendance records</h3></div><div id="recent"></div></div>`;

  let cur = new Date(); cur = new Date(Date.UTC(cur.getFullYear(), cur.getMonth(), 1));
  function paintCal() {
    const y = cur.getUTCFullYear(), m = cur.getUTCMonth();
    $('#monLabel').textContent = cur.toLocaleDateString('en-GB', { month: 'long', year: 'numeric', timeZone: 'UTC' });
    const first = (new Date(Date.UTC(y, m, 1)).getUTCDay() + 6) % 7; // Monday-first
    const days = new Date(Date.UTC(y, m + 1, 0)).getUTCDate();
    let h = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map((d) => `<div class="dow">${d}</div>`).join('');
    for (let i = 0; i < first; i++) h += '<div class="day empty-cell"></div>';
    for (let d = 1; d <= days; d++) {
      const key = `${y}-${String(m + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`; const r = byDate[key];
      h += `<div class="day ${r ? 'c-' + r.status : ''} ${key === App.todayStr() ? 'today' : ''}" title="${r ? esc(STATUS[r.status].label + (r.remarks ? ' — ' + r.remarks : '')) : 'No record'}">${d}</div>`;
    }
    $('#cal').innerHTML = h;
  }
  $('#prevM').onclick = () => { cur = new Date(Date.UTC(cur.getUTCFullYear(), cur.getUTCMonth() - 1, 1)); paintCal(); };
  $('#nextM').onclick = () => { cur = new Date(Date.UTC(cur.getUTCFullYear(), cur.getUTCMonth() + 1, 1)); paintCal(); };
  paintCal();

  const recent = records.slice(-20).reverse();
  $('#recent').innerHTML = recent.length ? App.table([{ label: 'Date', render: (r) => App.fmtDate(r.date) }, { label: 'Status', render: (r) => App.statusBadge(r.status) }, { label: 'Remarks', render: (r) => esc(r.remarks || '—') }], recent)
    : App.emptyState('clock', 'No attendance recorded', 'Records will appear after attendance is marked for this student.');
});
