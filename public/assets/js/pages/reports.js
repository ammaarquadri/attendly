/* Reports & analytics — all figures from saved attendance. CSV, print and PDF (client-side) export. */
App.start({ page: 'reports', title: 'Reports & Analytics', subtitle: 'Daily, weekly, monthly, student-wise, class-wise and exception reports' }, async ({ page, actions }) => {
  const { $, $$, esc, icon, STATUS } = App;
  const classes = await App.loadClasses();
  const TABS = [['daily', 'Daily'], ['weekly', 'Weekly'], ['monthly', 'Monthly'], ['student', 'Student-wise'], ['class', 'Class-wise'], ['absent', 'Absent students'], ['late', 'Late arrivals'], ['low', 'Low attendance']];
  const wanted = new URLSearchParams(location.search).get('tab');
  const st = { tab: TABS.some((t) => t[0] === wanted) ? wanted : 'daily', from: App.addDays(App.todayStr(), -29), to: App.todayStr(), class_id: '', q: '' };
  let cur = { cols: [], rows: [], title: '' };

  actions(`<button class="btn" id="btnCsv">${icon('download')} CSV</button><button class="btn" id="btnPdf">${icon('file-text')} PDF</button><button class="btn" id="btnPrint">${icon('printer')} Print</button>`);
  page.innerHTML = `<div class="tabs" id="tabs" role="tablist" style="margin-bottom:16px">${TABS.map(([k, l]) => `<button role="tab" data-tab="${k}">${l}</button>`).join('')}</div>
    <div class="card"><div class="filters"><label class="sr-only" for="from">From</label><input class="input" type="date" id="from" value="${st.from}"><label class="sr-only" for="to">To</label><input class="input" type="date" id="to" value="${st.to}">
      <select class="input" id="cls" aria-label="Class">${App.classOptions(classes, 'All classes').map((o) => `<option value="${o.value}">${esc(o.label)}</option>`).join('')}</select>
      <div class="search-wrap grow" id="qWrap">${icon('search')}<input class="input" id="q" type="search" placeholder="Search student…" aria-label="Search"></div></div>
      <div id="chartWrap" class="card-body hidden"><div class="chart-box"><canvas id="rc" role="img" aria-label="Report chart"></canvas></div></div><div id="out"></div></div>`;

  const pctCell = (r) => App.pctHtml(r.pct);
  const countCols = [['present', 'Present'], ['absent', 'Absent'], ['late', 'Late'], ['half_day', 'Half day'], ['leave', 'Leave']];
  const numCols = () => countCols.map(([k, l]) => ({ label: l, num: true, render: (r) => r[k], get: (r) => r[k] }));
  const pctCol = { label: 'Attendance %', num: true, render: pctCell, get: (r) => (r.pct === null ? '' : r.pct) };
  const personCols = [
    { label: 'Student ID', get: (r) => r.student_code, render: (r) => esc(r.student_code) },
    { label: 'Student', main: true, get: (r) => r.full_name, render: (r) => `<a href="student.html?id=${r.id || r.student_id}"><b>${esc(r.full_name)}</b></a>` },
    { label: 'Class', get: (r) => `${r.class_name || ''} ${r.section || ''}`.trim(), render: (r) => `${esc(r.class_name || '—')} ${esc(r.section || '')}` },
  ];
  const periodLabel = (r) => st.tab === 'monthly' ? new Date(r.period + 'T00:00:00Z').toLocaleDateString('en-GB', { month: 'long', year: 'numeric', timeZone: 'UTC' }) : st.tab === 'weekly' ? 'Week of ' + App.fmtDate(r.period) : App.fmtDate(r.period);

  async function load() {
    const t = st.tab; $$('#tabs button').forEach((b) => { b.classList.toggle('active', b.dataset.tab === t); b.setAttribute('aria-selected', b.dataset.tab === t); });
    $('#qWrap').classList.toggle('hidden', !['student', 'absent', 'late', 'low'].includes(t));
    if (st.from > st.to) { $('#out').innerHTML = App.emptyState('calendar', 'Check your dates', 'The start date must be on or before the end date.'); $('#chartWrap').classList.add('hidden'); return; }
    $('#out').innerHTML = App.loadingRows(5);
    const base = { from: st.from, to: st.to, class_id: st.class_id };
    try {
      let r; let cols; let title = (TABS.find((x) => x[0] === t) || [])[1] + ' report'; let chart = null;
      if (['daily', 'weekly', 'monthly'].includes(t)) {
        r = await App.get('/reports/summary', { ...base, group: { daily: 'day', weekly: 'week', monthly: 'month' }[t] });
        cols = [{ label: t === 'daily' ? 'Date' : 'Period', get: periodLabel, render: periodLabel }, ...numCols(), { label: 'Records', num: true, get: (x) => x.total, render: (x) => x.total }, pctCol];
        chart = { type: 'line', data: { labels: r.rows.map(periodLabel), datasets: [{ label: 'Attendance %', data: r.rows.map((x) => x.pct), borderColor: '#C9A24B', backgroundColor: 'rgba(201,162,75,.18)', fill: true, tension: .3 }] }, options: { plugins: { legend: { display: false } }, scales: { y: { min: 0, max: 100 } } } };
      } else if (t === 'student' || t === 'low') {
        r = await App.get('/reports/student', { ...base, q: st.q, below: t === 'low' ? App.lowThreshold() : '' });
        cols = [...personCols, ...numCols(), pctCol];
        if (t === 'low') title = `Students below ${App.lowThreshold()}% attendance`;
      } else if (t === 'class') {
        r = await App.get('/reports/class', base);
        cols = [{ label: 'Class', main: true, get: (x) => `${x.class_name} ${x.section}`, render: (x) => `<b>${esc(x.class_name)} – ${esc(x.section)}</b>` }, { label: 'Class teacher', get: (x) => x.class_teacher, render: (x) => esc(x.class_teacher || '—') }, { label: 'Strength', num: true, get: (x) => x.strength, render: (x) => x.strength }, ...numCols(), pctCol];
        chart = { type: 'bar', data: { labels: r.rows.map((x) => `${x.class_name} ${x.section}`), datasets: [{ label: 'Attendance %', data: r.rows.map((x) => x.pct), backgroundColor: '#0B1F4B', borderRadius: 5 }] }, options: { plugins: { legend: { display: false } }, scales: { y: { min: 0, max: 100 } } } };
      } else {
        const status = t === 'absent' ? 'absent' : 'late';
        r = await App.get('/reports/records', { ...base, status, q: st.q });
        cols = [{ label: 'Date', get: (x) => x.date, render: (x) => App.fmtDate(x.date) }, ...personCols.map((c) => ({ ...c, render: c.label === 'Student' ? (x) => `<a href="student.html?id=${x.student_id}"><b>${esc(x.full_name)}</b></a>` : c.render })), { label: 'Remarks', get: (x) => x.remarks, render: (x) => esc(x.remarks || '—') }];
      }
      cur = { cols, rows: r.rows, title: `${title} (${r.from} to ${r.to})` };
      if (!r.rows.length) { $('#out').innerHTML = App.emptyState('bar-chart', 'No data for this report', 'No attendance has been recorded for these filters.'); $('#chartWrap').classList.add('hidden'); return; }
      $('#out').innerHTML = `<div class="table-wrap-note small muted" style="padding:12px 16px">${r.rows.length} row(s)${r.rows.length >= 5000 ? ' (limited to 5000)' : ''} · ${App.fmtDate(r.from)} – ${App.fmtDate(r.to)}</div>` + App.table(cols, r.rows);
      if (chart && r.rows.length) { $('#chartWrap').classList.remove('hidden'); App.drawChart($('#rc'), chart); } else $('#chartWrap').classList.add('hidden');
    } catch (e) { $('#chartWrap').classList.add('hidden'); $('#out').innerHTML = App.emptyState('alert', 'Could not generate report', e.message); cur = { cols: [], rows: [], title: '' }; }
  }

  $('#tabs').onclick = (e) => { const b = e.target.closest('[data-tab]'); if (b) { st.tab = b.dataset.tab; load(); } };
  $('#from').onchange = (e) => { st.from = e.target.value; load(); }; $('#to').onchange = (e) => { st.to = e.target.value; load(); };
  $('#cls').onchange = (e) => { st.class_id = e.target.value; load(); };
  $('#q').oninput = App.debounce((e) => { st.q = e.target.value.trim(); load(); });
  $('#btnPrint').onclick = () => window.print();
  $('#btnCsv').onclick = () => {
    if (!cur.rows.length) return App.toast('There is no data to export', 'warn');
    App.downloadFile(`${st.tab}-report-${st.from}_to_${st.to}.csv`, App.toCSV(cur.cols, cur.rows)); App.toast('CSV downloaded', 'success');
  };
  $('#btnPdf').onclick = async () => {
    if (!cur.rows.length) return App.toast('There is no data to export', 'warn');
    const btn = $('#btnPdf'); btn.disabled = true;
    try {
      await new Promise((res, rej) => { if (window.jspdf) return res(); const s = document.createElement('script'); s.src = 'assets/js/vendor/jspdf.umd.min.js'; s.onload = res; s.onerror = () => rej(new Error('PDF library could not be loaded. Use Print → Save as PDF instead.')); document.head.appendChild(s); });
      await new Promise((res, rej) => { if (window.jspdf.jsPDF.API.autoTable) return res(); const s = document.createElement('script'); s.src = 'assets/js/vendor/jspdf.plugin.autotable.min.js'; s.onload = res; s.onerror = () => rej(new Error('PDF library could not be loaded. Use Print → Save as PDF instead.')); document.head.appendChild(s); });
      const doc = new window.jspdf.jsPDF({ orientation: cur.cols.length > 6 ? 'landscape' : 'portrait', unit: 'pt', format: 'a4' });
      doc.setFontSize(15); doc.text(App.school.name, 40, 40); doc.setFontSize(11); doc.setTextColor(90); doc.text(cur.title, 40, 58);
      doc.autoTable({ startY: 74, head: [cur.cols.map((c) => c.label)], body: cur.rows.map((r) => cur.cols.map((c) => { const v = c.get(r); return v === null || v === undefined ? '' : String(v); })), styles: { fontSize: 8.5 }, headStyles: { fillColor: [11, 31, 75] } });
      doc.save(`${st.tab}-report-${st.from}_to_${st.to}.pdf`); App.toast('PDF downloaded', 'success');
    } catch (e) { App.toast(e.message, 'error', 7000); } finally { btn.disabled = false; }
  };
  await load();
});
