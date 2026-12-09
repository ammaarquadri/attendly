/* Dashboard — every figure comes from GET /api/dashboard (real database records). */
App.start({ page: 'dashboard', title: 'Dashboard' }, async ({ page, user, actions }) => {
  const { $, esc, icon, STATUS } = App;
  const staff = App.isStaff();
  actions(`<a class="btn btn-primary" href="attendance.html">${icon('check-square')} Take attendance</a>
    ${staff ? `<a class="btn" href="students.html?add=1">${icon('plus')} Add student</a>` : ''}
    <a class="btn" href="reports.html">${icon('bar-chart')} Reports</a>
    ${user.role !== 'admin' ? `<a class="btn" href="leaves.html?new=1">${icon('file-text')} Request leave</a>` : ''}`);
  page.innerHTML = App.loadingRows(6);
  const d = await App.get('/dashboard');
  const hour = new Date().getHours();
  const greet = hour < 12 ? 'Good morning' : hour < 17 ? 'Good afternoon' : 'Good evening';
  const todayLong = new Date(d.today + 'T00:00:00Z').toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });
  const t = d.todayStats; const marked = t.total > 0;
  const num = (v) => (marked ? v : '—');

  const stat = (label, value, sub, ic, cls = '') => `<div class="card stat ${cls}"><div class="label">${esc(label)}</div><div class="value">${value}</div><div class="sub">${sub}</div><div class="ico">${icon(ic)}</div></div>`;
  page.innerHTML = `
    <div class="card card-pad" style="margin-bottom:18px;display:flex;justify-content:space-between;gap:16px;flex-wrap:wrap;align-items:center">
      <div><h2 style="font-family:var(--font-display);font-size:22px">${greet}, ${esc(user.full_name.split(' ')[0])} 👋</h2>
      <p class="muted">${esc(todayLong)} · ${esc(App.school.name)} · Academic year ${esc(App.school.academicYear || '')}</p></div>
      ${d.totals.pending_leaves && staff ? `<a class="badge b-pending" href="leaves.html?status=pending">${d.totals.pending_leaves} leave request(s) pending</a>` : ''}
    </div>
    ${!marked ? `<div class="alert warn">${icon('alert')}<div><b>No attendance has been recorded today yet.</b> Today's figures will appear as soon as a teacher saves attendance.</div></div>` : ''}
    <div class="stat-row">
      ${stat('Total Students', d.totals.students, 'Active enrolments', 'users')}
      ${stat('Present Today', num(t.present), marked ? `${t.notMarked} not yet marked` : 'Awaiting attendance', 'check-square', 's-present')}
      ${stat('Absent Today', num(t.absent), marked ? `${t.leave} on leave` : 'Awaiting attendance', 'alert', 's-absent')}
      ${stat('Late Arrivals', num(t.late), marked ? `${t.half_day} half day` : 'Awaiting attendance', 'clock', 's-late')}
    </div>
    <div class="grid cols-3" style="margin-bottom:18px">
      ${stat('Attendance Today', marked && t.pct !== null ? t.pct + '%' : '—', `Low-attendance alert below ${d.threshold}%`, 'trend')}
      ${stat('Total Teachers', d.totals.teachers, 'On staff', 'user')}
      ${stat('Total Classes', d.totals.classes, user.role === 'teacher' ? 'Assigned to you' : 'Classes & sections', 'book')}
    </div>
    <div class="grid split" style="margin-bottom:18px">
      <div class="card"><div class="card-head"><h3>Weekly attendance</h3><span class="small muted">Last 7 days</span></div><div class="card-body"><div class="chart-box"><canvas id="cWeek" aria-label="Weekly attendance chart" role="img"></canvas></div></div></div>
      <div class="card"><div class="card-head"><h3>Today's overview</h3><span class="small muted">${marked ? t.total + ' marked' : 'No data'}</span></div><div class="card-body"><div class="chart-box" id="overviewBox"><canvas id="cToday" aria-label="Today's attendance breakdown" role="img"></canvas></div></div></div>
    </div>
    <div class="grid cols-2" style="margin-bottom:18px">
      <div class="card"><div class="card-head"><h3>Monthly attendance trend</h3><span class="small muted">Last 6 months</span></div><div class="card-body"><div class="chart-box"><canvas id="cMonth" aria-label="Monthly attendance trend" role="img"></canvas></div></div></div>
      <div class="card"><div class="card-head"><h3>Class-wise attendance today</h3></div><div class="card-body" id="classWise"></div></div>
    </div>
    <div class="grid cols-2">
      <div class="card"><div class="card-head"><h3>Recent attendance activity</h3></div><div class="card-body" id="recent"></div></div>
      <div class="card"><div class="card-head"><h3>Frequent absences</h3><span class="small muted">Last 30 days</span></div><div class="card-body" id="frequent"></div></div>
    </div>`;

  // Class-wise
  $('#classWise').innerHTML = d.byClass.length ? d.byClass.map((c) => `
    <div class="list-item"><div style="flex:1;min-width:0"><div style="display:flex;justify-content:space-between;gap:8px"><b>${esc(c.name)} ${esc(c.section)}</b>
      <span class="small muted">${c.marked ? `${c.present} P · ${c.absent} A · ${c.late} L` : `Not marked · ${c.strength} students`}</span></div>
      <div class="bar" style="margin-top:7px"><i style="width:${c.pct || 0}%;background:${c.pct === null ? 'transparent' : c.pct >= d.threshold ? 'var(--present)' : 'var(--absent)'}"></i></div></div>
      <div style="width:52px;text-align:right">${App.pctHtml(c.pct)}</div></div>`).join('') : App.emptyState('book', 'No classes yet', 'Create classes to see a breakdown here.');

  // Recent activity
  $('#recent').innerHTML = d.recent.length ? d.recent.map((r) => `
    <div class="list-item"><div><b>${esc(r.class_name)} ${esc(r.section)}</b> <span class="muted">· ${App.fmtDate(r.date)}</span>
      <div class="small muted">${r.students} students · ${r.absent} absent · by ${esc(r.by_name || 'system')}</div></div><span class="small muted nowrap">${App.fmtDateTime(r.at)}</span></div>`).join('')
    : App.emptyState('clock', 'No activity yet', 'Saved attendance will be listed here.');

  // Frequent absentees
  $('#frequent').innerHTML = d.frequent.length ? d.frequent.map((s) => `
    <div class="list-item"><div class="person">${App.avatarHtml(s.full_name)}<div><b><a href="student.html?id=${s.id}">${esc(s.full_name)}</a></b><small>${esc(s.class_name || '')} ${esc(s.section || '')} · ${esc(s.student_code)}</small></div></div>
      <div style="text-align:right"><span class="badge b-absent">${s.absences} absences</span><div class="small">${App.pctHtml(s.pct)}</div></div></div>`).join('')
    : App.emptyState('check-square', 'No concerns', 'No student has 2 or more absences in the last 30 days.');

  // Charts
  const wd = d.weekly.map((w) => new Date(w.date + 'T00:00:00Z').toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', timeZone: 'UTC' }));
  const series = ['present', 'absent', 'late', 'half_day', 'leave'];
  const draw = () => {
    App.drawChart($('#cWeek'), { type: 'bar', data: { labels: wd, datasets: series.map((s) => ({ label: STATUS[s].label, data: d.weekly.map((w) => w[s]), backgroundColor: STATUS[s].color, borderRadius: 4, stack: 's' })) },
      options: { plugins: { legend: { position: 'bottom', labels: { boxWidth: 10, usePointStyle: true } } }, scales: { x: { stacked: true, grid: { display: false } }, y: { stacked: true, beginAtZero: true, ticks: { precision: 0 } } } } });
    App.drawChart($('#cMonth'), { type: 'line', data: { labels: d.monthly.map((m) => new Date(m.month + '-01T00:00:00Z').toLocaleDateString('en-GB', { month: 'short', year: '2-digit', timeZone: 'UTC' })),
      datasets: [{ label: 'Attendance %', data: d.monthly.map((m) => m.pct), borderColor: getComputedStyle(document.documentElement).getPropertyValue('--accent').trim() || '#C9A24B', backgroundColor: 'rgba(201,162,75,.15)', fill: true, tension: .35, pointRadius: 4, spanGaps: false }] },
      options: { plugins: { legend: { display: false } }, scales: { y: { min: 0, max: 100, ticks: { callback: (v) => v + '%' } }, x: { grid: { display: false } } } } });
    if (marked) App.drawChart($('#cToday'), { type: 'doughnut', data: { labels: series.map((s) => STATUS[s].label), datasets: [{ data: series.map((s) => t[s]), backgroundColor: series.map((s) => STATUS[s].color), borderWidth: 0 }] },
      options: { cutout: '68%', plugins: { legend: { position: 'bottom', labels: { boxWidth: 10, usePointStyle: true } } } } });
    else $('#overviewBox').innerHTML = App.emptyState('check-square', 'Nothing marked yet', 'The breakdown appears once attendance is saved today.');
  };
  draw();
});
