/* =====================================================================
   core.js — shared frontend runtime: API client, auth, app shell, UI kit
   Exposes a single global: App
   ===================================================================== */
(function (global) {
  'use strict';
  const CFG = global.SCHOOL_CONFIG || {};
  const SESSION_KEY = 'att_session', SCHOOL_KEY = 'att_school', THEME_KEY = 'att_theme';
  const root = document.documentElement;

  /* ---------- tiny helpers ---------- */
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
  const esc = (v) => String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const pad = (n) => String(n).padStart(2, '0');
  const todayStr = () => { const d = new Date(); return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`; };
  const addDays = (s, n) => { const d = new Date(s + 'T00:00:00Z'); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); };
  const fmtDate = (s) => (s ? new Date(String(s).slice(0, 10) + 'T00:00:00Z').toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric', timeZone: 'UTC' }) : '—');
  const fmtDateTime = (s) => (s ? new Date(s).toLocaleString('en-GB', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' }) : '—');
  const initials = (n) => String(n || '?').split(/\s+/).filter(Boolean).slice(0, 2).map((x) => x[0]).join('').toUpperCase();
  const DAYS = ['', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
  const debounce = (fn, ms = 300) => { let t; return (...a) => { clearTimeout(t); t = setTimeout(() => fn(...a), ms); }; };
  const pctClass = (p) => (p === null || p === undefined ? '' : p >= 90 ? 'good' : p >= 75 ? 'mid' : 'low');
  const pctHtml = (p) => (p === null || p === undefined ? '<span class="muted">—</span>' : `<span class="pct ${pctClass(p)}">${p}%</span>`);

  /* ---------- icons ---------- */
  const ICONS = {
    grid: '<rect x="3" y="3" width="7" height="7"/><rect x="14" y="3" width="7" height="7"/><rect x="14" y="14" width="7" height="7"/><rect x="3" y="14" width="7" height="7"/>',
    users: '<path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/>',
    user: '<path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/>',
    book: '<path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"/><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"/>',
    'check-square': '<polyline points="9 11 12 14 22 4"/><path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11"/>',
    clock: '<circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/>',
    'bar-chart': '<line x1="12" y1="20" x2="12" y2="10"/><line x1="18" y1="20" x2="18" y2="4"/><line x1="6" y1="20" x2="6" y2="16"/>',
    calendar: '<rect x="3" y="4" width="18" height="18" rx="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/>',
    'file-text': '<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="16" y1="13" x2="8" y2="13"/><line x1="16" y1="17" x2="8" y2="17"/>',
    settings: '<line x1="4" y1="21" x2="4" y2="14"/><line x1="4" y1="10" x2="4" y2="3"/><line x1="12" y1="21" x2="12" y2="12"/><line x1="12" y1="8" x2="12" y2="3"/><line x1="20" y1="21" x2="20" y2="16"/><line x1="20" y1="12" x2="20" y2="3"/><line x1="1" y1="14" x2="7" y2="14"/><line x1="9" y1="8" x2="15" y2="8"/><line x1="17" y1="16" x2="23" y2="16"/>',
    search: '<circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/>',
    bell: '<path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9"/><path d="M13.73 21a2 2 0 0 1-3.46 0"/>',
    menu: '<line x1="3" y1="12" x2="21" y2="12"/><line x1="3" y1="6" x2="21" y2="6"/><line x1="3" y1="18" x2="21" y2="18"/>',
    sun: '<circle cx="12" cy="12" r="5"/><line x1="12" y1="1" x2="12" y2="3"/><line x1="12" y1="21" x2="12" y2="23"/><line x1="4.22" y1="4.22" x2="5.64" y2="5.64"/><line x1="18.36" y1="18.36" x2="19.78" y2="19.78"/><line x1="1" y1="12" x2="3" y2="12"/><line x1="21" y1="12" x2="23" y2="12"/><line x1="4.22" y1="19.78" x2="5.64" y2="18.36"/><line x1="18.36" y1="5.64" x2="19.78" y2="4.22"/>',
    moon: '<path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/>',
    plus: '<line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/>',
    edit: '<path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/>',
    trash: '<polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/><path d="M10 11v6"/><path d="M14 11v6"/><path d="M9 6V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2"/>',
    download: '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/>',
    upload: '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="17 8 12 3 7 8"/><line x1="12" y1="3" x2="12" y2="15"/>',
    printer: '<polyline points="6 9 6 2 18 2 18 9"/><path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2"/><rect x="6" y="14" width="12" height="8"/>',
    x: '<line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/>',
    check: '<polyline points="20 6 9 17 4 12"/>',
    logout: '<path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><polyline points="16 17 21 12 16 7"/><line x1="21" y1="12" x2="9" y2="12"/>',
    'chevron-left': '<polyline points="15 18 9 12 15 6"/>',
    'chevron-right': '<polyline points="9 18 15 12 9 6"/>',
    alert: '<path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/>',
    info: '<circle cx="12" cy="12" r="10"/><line x1="12" y1="16" x2="12" y2="12"/><line x1="12" y1="8" x2="12.01" y2="8"/>',
    eye: '<path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/>',
    camera: '<path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z"/><circle cx="12" cy="13" r="4"/>',
    mail: '<path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z"/><polyline points="22,6 12,13 2,6"/>',
    phone: '<path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72c.127.96.361 1.903.7 2.81a2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45c.907.339 1.85.573 2.81.7A2 2 0 0 1 22 16.92z"/>',
    shield: '<path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/>',
    layers: '<polygon points="12 2 2 7 12 12 22 7 12 2"/><polyline points="2 17 12 22 22 17"/><polyline points="2 12 12 17 22 12"/>',
    pin: '<path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"/><circle cx="12" cy="10" r="3"/>',
    trend: '<polyline points="23 6 13.5 15.5 8.5 10.5 1 18"/><polyline points="17 6 23 6 23 12"/>',
  };
  const icon = (name, cls = '') => `<svg class="icon ${cls}" viewBox="0 0 24 24" aria-hidden="true">${ICONS[name] || ''}</svg>`;

  /* ---------- status metadata ---------- */
  const STATUS = {
    present: { label: 'Present', short: 'P', color: '#16A34A' }, absent: { label: 'Absent', short: 'A', color: '#DC2626' },
    late: { label: 'Late', short: 'L', color: '#EA580C' }, half_day: { label: 'Half Day', short: 'H', color: '#CA8A04' },
    leave: { label: 'Leave', short: 'Lv', color: '#2563EB' },
  };
  const statusBadge = (s) => (STATUS[s] ? `<span class="badge b-${s}">${STATUS[s].label}</span>` : '<span class="muted">—</span>');

  /* ---------- theme & branding ---------- */
  function setTheme(t) { root.dataset.theme = t; try { localStorage.setItem(THEME_KEY, t); } catch (_) { /* ignore */ } }
  setTheme((() => { try { return localStorage.getItem(THEME_KEY); } catch (_) { return null; } })() || (matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'));

  let school = Object.assign({}, CFG);
  try { Object.assign(school, JSON.parse(localStorage.getItem(SCHOOL_KEY) || '{}')); } catch (_) { /* ignore */ }
  function applyBrand() {
    root.style.setProperty('--brand', school.primaryColor || '#0B1F4B');
    root.style.setProperty('--accent', school.secondaryColor || '#C9A24B');
    const fav = $('link[rel="icon"]'); if (fav && school.logo && String(school.logo).startsWith('data:')) fav.href = school.logo;
  }
  function mergeSchool(dbSchool) {
    school = Object.assign({}, CFG, dbSchool || {});
    try { localStorage.setItem(SCHOOL_KEY, JSON.stringify(dbSchool || {})); } catch (_) { /* quota */ }
    applyBrand();
  }
  applyBrand();

  /* ---------- session & API ---------- */
  const getSession = () => { try { return JSON.parse(localStorage.getItem(SESSION_KEY) || 'null'); } catch (_) { return null; } };
  const setSession = (s) => localStorage.setItem(SESSION_KEY, JSON.stringify(s));
  const clearSession = () => { localStorage.removeItem(SESSION_KEY); };
  class ApiError extends Error { constructor(status, message, details) { super(message); this.status = status; this.details = details; } }

  function logout(reason) {
    clearSession();
    const next = encodeURIComponent(location.pathname.split('/').pop() + location.search);
    location.href = 'login.html' + (reason ? '?msg=' + encodeURIComponent(reason) : '') + (reason ? '&' : '?') + 'next=' + next;
  }

  async function api(method,path,{query,body}={}) {
    try { return Demo.request(method,path,{today:todayStr(),...query},body); }
    catch(e) { if(e.status===401) logout(); throw new ApiError(e.status||400,e.message,e.details); }
  }
  const get = (p, query) => api('GET', p, { query });
  const post = (p, body, query) => api('POST', p, { body: body || {}, query });
  const put = (p, body) => api('PUT', p, { body: body || {} });
  const del = (p) => api('DELETE', p);

  /* ---------- toasts, modals ---------- */
  function toast(message, type = 'info', ms = 4200) {
    let box = $('.toasts'); if (!box) { box = document.createElement('div'); box.className = 'toasts'; box.setAttribute('role', 'status'); box.setAttribute('aria-live', 'polite'); document.body.appendChild(box); }
    const el = document.createElement('div'); el.className = `toast ${type}`;
    el.innerHTML = `${icon(type === 'success' ? 'check' : type === 'error' ? 'alert' : type === 'warn' ? 'alert' : 'info')}<div>${esc(message)}</div>`;
    box.appendChild(el); setTimeout(() => el.remove(), ms);
  }

  function modal({ title, body = '', footer = '', size = '', onClose } = {}) {
    const ov = document.createElement('div'); ov.className = 'overlay';
    ov.innerHTML = `<div class="modal ${size}" role="dialog" aria-modal="true" aria-label="${esc(title)}">
      <div class="modal-head"><h3>${esc(title)}</h3><button class="icon-btn" data-close aria-label="Close">${icon('x')}</button></div>
      <div class="modal-body">${body}</div>${footer ? `<div class="modal-foot">${footer}</div>` : ''}</div>`;
    document.body.appendChild(ov);
    const close = () => { document.removeEventListener('keydown', onKey); ov.remove(); if (onClose) onClose(); };
    const onKey = (e) => { if (e.key === 'Escape') close(); };
    document.addEventListener('keydown', onKey);
    ov.addEventListener('click', (e) => { if (e.target.closest('[data-close]')) close(); });
    const first = $('input:not([type=hidden]):not([type=file]), select, textarea', ov); if (first) setTimeout(() => first.focus(), 30);
    return { el: ov, body: $('.modal-body', ov), foot: $('.modal-foot', ov), close };
  }

  function confirmDialog({ title = 'Are you sure?', message = '', confirmText = 'Confirm', danger = false } = {}) {
    return new Promise((resolve) => {
      const m = modal({ title, size: 'sm', body: `<p>${message}</p>`,
        footer: `<button class="btn" data-close>Cancel</button><button class="btn ${danger ? 'btn-danger' : 'btn-primary'}" data-ok>${esc(confirmText)}</button>`, onClose: () => resolve(false) });
      $('[data-ok]', m.el).addEventListener('click', () => { resolve(true); m.el.querySelector('.modal-head [data-close]').dispatchEvent(new Event('click', { bubbles: true })); });
    });
  }

  /* ---------- forms ---------- */
  function fieldHtml({ name, label, type = 'text', value = '', required = false, options, full = false, attrs = '', placeholder = '', hint = '' }) {
    const id = 'f_' + name; const req = required ? ' required' : ''; const v = value ?? '';
    let control;
    if (options) {
      control = `<select class="input" id="${id}" name="${name}"${req} ${attrs}>${options.map((o) => { const ov = typeof o === 'object' ? o.value : o; const ol = typeof o === 'object' ? o.label : o; return `<option value="${esc(ov)}"${String(ov) === String(v) ? ' selected' : ''}>${esc(ol)}</option>`; }).join('')}</select>`;
    } else if (type === 'textarea') {
      control = `<textarea class="input" id="${id}" name="${name}"${req} ${attrs} placeholder="${esc(placeholder)}">${esc(v)}</textarea>`;
    } else {
      control = `<input class="input" id="${id}" name="${name}" type="${type}" value="${esc(v)}"${req} ${attrs} placeholder="${esc(placeholder)}">`;
    }
    return `<div class="field${full ? ' full' : ''}" data-field="${name}"><label for="${id}">${esc(label)}${required ? ' *' : ''}</label>${control}${hint ? `<span class="small muted">${hint}</span>` : ''}<span class="err" role="alert"></span></div>`;
  }
  function showFieldErrors(form, details) {
    $$('.field.error', form).forEach((f) => { f.classList.remove('error'); $('.err', f).textContent = ''; });
    if (!details) return false;
    let any = false;
    for (const [k, msg] of Object.entries(details)) { const f = $(`[data-field="${k}"]`, form); if (f) { f.classList.add('error'); $('.err', f).textContent = msg; any = true; } }
    if (any) { const el = $('.field.error .input', form); if (el) el.focus(); }
    return any;
  }
  const formData = (form) => { const o = {}; new FormData(form).forEach((v, k) => { if (!(v instanceof File)) o[k] = v; }); return o; };

  /** Opens a modal containing a form. onSubmit(data, form) must return a promise; modal closes on success. */
  function openForm({ title, html, size = '', submitText = 'Save', onSubmit, onMount }) {
    const fid = 'form_' + Math.random().toString(36).slice(2, 8);
    const m = modal({ title, size, body: `<form id="${fid}" novalidate>${html}</form>`,
      footer: `<button class="btn" type="button" data-close>Cancel</button><button class="btn btn-primary" type="submit" form="${fid}">${esc(submitText)}</button>` });
    const form = $('#' + fid, m.el); const btn = $('button[type=submit]', m.el);
    if (onMount) onMount(form, m);
    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      showFieldErrors(form, null);
      if (!form.checkValidity()) { form.reportValidity(); return; }
      const label = btn.innerHTML; btn.disabled = true; btn.innerHTML = '<span class="spin"></span> Saving…';
      try { await onSubmit(formData(form), form); m.close(); }
      catch (err) {
        if (!(err instanceof ApiError && showFieldErrors(form, err.details))) toast(err.message || 'Something went wrong', 'error');
        else toast(err.message, 'error');
        btn.disabled = false; btn.innerHTML = label;
      }
    });
    return m;
  }

  /* ---------- photos ---------- */
  function resizeImage(file, max = 256, quality = 0.82) {
    return new Promise((resolve, reject) => {
      if (!/^image\//.test(file.type)) return reject(new Error('Please choose an image file'));
      const fr = new FileReader();
      fr.onerror = () => reject(new Error('Could not read the file'));
      fr.onload = () => {
        const img = new Image();
        img.onerror = () => reject(new Error('That image could not be opened'));
        img.onload = () => {
          const k = Math.min(1, max / Math.max(img.width, img.height));
          const c = document.createElement('canvas'); c.width = Math.round(img.width * k); c.height = Math.round(img.height * k);
          c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
          resolve(c.toDataURL(file.type === 'image/png' ? 'image/png' : 'image/jpeg', quality));
        };
        img.src = fr.result;
      };
      fr.readAsDataURL(file);
    });
  }
  function photoFieldHtml(name, current, label = 'Profile photo') {
    return `<div class="field full" data-field="${name}" data-photo><label>${esc(label)}</label>
      <div class="person"><span class="avatar" style="width:64px;height:64px" data-preview>${current ? `<img src="${esc(current)}" alt="" style="width:100%;height:100%;object-fit:cover">` : icon('camera')}</span>
      <div><input type="hidden" name="${name}" value="${esc(current || '')}"><input type="file" accept="image/*" class="small" data-file>
      <div class="small muted" style="margin-top:4px">Resized automatically. <button type="button" class="btn btn-ghost btn-sm" data-clear>Remove</button></div></div></div><span class="err"></span></div>`;
  }
  function mountPhotoField(form, name, max = 256) {
    const wrap = $(`[data-photo][data-field="${name}"]`, form); if (!wrap) return;
    const hidden = $(`input[name="${name}"]`, wrap), prev = $('[data-preview]', wrap);
    $('[data-file]', wrap).addEventListener('change', async (e) => {
      const f = e.target.files[0]; if (!f) return;
      try { const url = await resizeImage(f, max); hidden.value = url; prev.innerHTML = `<img src="${url}" alt="" style="width:100%;height:100%;object-fit:${max > 256 ? 'contain' : 'cover'}">`; } catch (err) { toast(err.message, 'error'); }
    });
    $('[data-clear]', wrap).addEventListener('click', () => { hidden.value = ''; prev.innerHTML = icon('camera'); $('[data-file]', wrap).value = ''; });
  }
  const avatarHtml = (name, photo, size) => photo ? `<img class="avatar" src="${esc(photo)}" alt=""${size ? ` style="width:${size}px;height:${size}px"` : ''}>` : `<span class="avatar"${size ? ` style="width:${size}px;height:${size}px"` : ''}>${esc(initials(name))}</span>`;

  /* ---------- tables, pager, states ---------- */
  function table(cols, rows, { stack = true, cls = '' } = {}) {
    return `<div class="table-wrap"><table class="table ${stack ? 'stack' : ''} ${cls}"><thead><tr>${cols.map((c) => `<th class="${c.num ? 'num' : ''}">${esc(c.label)}</th>`).join('')}</tr></thead><tbody>${rows.map((r) =>
      `<tr>${cols.map((c) => `<td data-label="${esc(c.label)}" class="${[c.num ? 'num' : '', c.main ? 'cell-main' : '', c.actions ? 'cell-actions' : ''].join(' ')}">${c.render(r)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
  }
  function renderPager(el, { page, pageSize, total }, go) {
    const pages = Math.max(1, Math.ceil(total / pageSize));
    if (total <= pageSize) { el.innerHTML = `<span>${total} record${total === 1 ? '' : 's'}</span><span></span>`; return; }
    const from = (page - 1) * pageSize + 1, to = Math.min(total, page * pageSize);
    el.innerHTML = `<span>Showing ${from}–${to} of ${total}</span><div class="pages"><button class="btn btn-sm" data-p="${page - 1}" ${page <= 1 ? 'disabled' : ''}>${icon('chevron-left')} Prev</button><span style="align-self:center">Page ${page} / ${pages}</span><button class="btn btn-sm" data-p="${page + 1}" ${page >= pages ? 'disabled' : ''}>Next ${icon('chevron-right')}</button></div>`;
    $$('[data-p]', el).forEach((b) => b.addEventListener('click', () => go(Number(b.dataset.p))));
  }
  const emptyState = (ic, title, text, actionHtml = '') => `<div class="empty"><div class="ico">${icon(ic)}</div><h4>${esc(title)}</h4><p>${esc(text)}</p>${actionHtml ? `<div style="margin-top:14px">${actionHtml}</div>` : ''}</div>`;
  const loadingRows = (n = 5) => `<div class="loading-rows">${'<div class="skeleton"></div>'.repeat(n)}</div>`;

  /* ---------- CSV ---------- */
  function toCSV(columns, rows) {
    const cell = (v) => { let s = v === null || v === undefined ? '' : String(v); if (/^[=+\-@\t\r]/.test(s) && isNaN(Number(s))) s = "'" + s; return /[",\n\r]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s; };
    return '﻿' + [columns.map((c) => cell(c.label)).join(',')].concat(rows.map((r) => columns.map((c) => cell(c.get(r))).join(','))).join('\r\n');
  }
  function downloadFile(name, text, mime = 'text/csv;charset=utf-8') {
    const url = URL.createObjectURL(new Blob([text], { type: mime }));
    const a = document.createElement('a'); a.href = url; a.download = name; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
  function parseCSV(text) {
    text = text.replace(/^﻿/, '');
    const rows = []; let row = [], cur = '', q = false;
    for (let i = 0; i < text.length; i++) {
      const c = text[i];
      if (q) { if (c === '"') { if (text[i + 1] === '"') { cur += '"'; i++; } else q = false; } else cur += c; }
      else if (c === '"') q = true;
      else if (c === ',') { row.push(cur); cur = ''; }
      else if (c === '\n' || c === '\r') { if (c === '\r' && text[i + 1] === '\n') i++; row.push(cur); cur = ''; if (row.some((x) => x.trim() !== '')) rows.push(row); row = []; }
      else cur += c;
    }
    row.push(cur); if (row.some((x) => x.trim() !== '')) rows.push(row);
    if (!rows.length) return [];
    const head = rows[0].map((h) => h.trim().toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, ''));
    return rows.slice(1).map((r) => Object.fromEntries(head.map((h, i) => [h, (r[i] || '').trim()])));
  }

  /* ---------- charts (Chart.js, lazy loaded from CDN) ---------- */
  let chartPromise;
  function loadChartJs() {
    if (global.Chart) return Promise.resolve(global.Chart);
    if (!chartPromise) chartPromise = new Promise((res, rej) => {
      const s = document.createElement('script'); s.src = 'assets/js/vendor/chart.umd.js';
      s.onload = () => res(global.Chart); s.onerror = () => { chartPromise = null; rej(new Error('Chart library failed to load')); }; document.head.appendChild(s);
    });
    return chartPromise;
  }
  const charts = new Map();
  async function drawChart(canvas, config) {
    try {
      const Chart = await loadChartJs();
      const css = getComputedStyle(root);
      Chart.defaults.font.family = css.getPropertyValue('--font') || 'sans-serif';
      Chart.defaults.color = css.getPropertyValue('--text-3').trim();
      Chart.defaults.borderColor = css.getPropertyValue('--border').trim();
      if (charts.has(canvas)) charts.get(canvas).destroy();
      config.options = Object.assign({ responsive: true, maintainAspectRatio: false }, config.options || {});
      charts.set(canvas, new Chart(canvas, config));
    } catch (e) {
      canvas.parentElement.innerHTML = `<div class="empty small">${esc(e.message)}. The chart library could not be loaded.</div>`;
    }
  }

  /* ---------- app shell ---------- */
  const NAV = [
    { h: 'Overview' },
    { key: 'dashboard', href: 'dashboard.html', label: 'Dashboard', icon: 'grid' },
    { h: 'Attendance' },
    { key: 'attendance', href: 'attendance.html', label: 'Take Attendance', icon: 'check-square' },
    { key: 'history', href: 'history.html', label: 'Attendance History', icon: 'clock' },
    { key: 'reports', href: 'reports.html', label: 'Reports & Analytics', icon: 'bar-chart' },
    { h: 'School' },
    { key: 'students', href: 'students.html', label: 'Students', icon: 'users' },
    { key: 'classes', href: 'classes.html', label: 'Classes', icon: 'book' },
    { key: 'teachers', href: 'teachers.html', label: 'Teachers', icon: 'user', roles: ['admin', 'principal'] },
    { key: 'timetable', href: 'timetable.html', label: 'Timetable', icon: 'calendar' },
    { key: 'leaves', href: 'leaves.html', label: 'Leave Management', icon: 'file-text' },
    { h: 'Administration', roles: ['admin'] },
    { key: 'settings', href: 'settings.html', label: 'Settings', icon: 'settings', roles: ['admin'] },
  ];
  const state = { user: null, settings: {}, notes: [] };
  const logoSrc = () => school.logo || 'assets/images/logo.svg';
  const isStaff = () => state.user && (state.user.role === 'admin' || state.user.role === 'principal');
  const roleLabel = (r) => ({ admin: 'Administrator', principal: 'Principal', teacher: 'Teacher' }[r] || r);

  function renderShell(opts) {
    const u = state.user;
    const navHtml = NAV.filter((n) => !n.roles || n.roles.includes(u.role)).map((n) => n.h ? `<h6>${n.h}</h6>` :
      `<a href="${n.href}" class="${n.key === opts.page ? 'active' : ''}" ${n.key === opts.page ? 'aria-current="page"' : ''}>${icon(n.icon)}<span>${n.label}</span></a>`).join('');
    document.title = `${opts.title} · ${school.name}`;
    document.body.innerHTML = `
    <a class="sr-only" href="#view">Skip to content</a>
    <div class="app">
      <aside class="sidebar" id="sidebar" aria-label="Main navigation">
        <div class="brand"><img src="${esc(logoSrc())}" alt=""><div><b>${esc(school.shortName || school.name)}</b><span>${esc(school.academicYear || '')}</span></div></div>
        <nav class="nav">${navHtml}</nav>
        <div class="sidebar-foot">${esc(school.name)}<br>${esc(school.phone || '')}<br><a href="https://www.linkedin.com/in/ammaarquadri/" target="_blank" rel="noopener">Created by M.A.Q.</a><br>Public demo only</div>
      </aside>
      <div class="scrim" id="scrim"></div>
      <div class="main">
        <header class="topbar">
          <button class="icon-btn menu-btn" id="menuBtn" aria-label="Open menu">${icon('menu')}</button>
          <div class="gsearch no-print">${icon('search')}<input id="gs" type="search" placeholder="Search students, classes, teachers…" autocomplete="off" aria-label="Global search"><div class="dropdown hidden" id="gsRes"></div></div>
          <div class="spacer"></div>
          <button class="icon-btn" id="themeBtn" aria-label="Toggle dark mode"></button>
          <div class="tb-item"><button class="icon-btn" id="bellBtn" aria-label="Notifications">${icon('bell')}<span class="dot hidden" id="bellDot"></span></button><div class="dropdown hidden" id="bellMenu"></div></div>
          <div class="tb-item"><button class="avatar-btn" id="userBtn" aria-label="Account menu">${avatarHtml(u.full_name)}<span class="uname">${esc(u.full_name)}</span></button>
            <div class="dropdown hidden" id="userMenu"><div class="item"><b>${esc(u.full_name)}</b><div class="small muted">${esc(roleLabel(u.role))} · ${esc(u.email)}</div></div><a href="profile.html">My profile</a><a href="#" id="logoutBtn">Sign out</a></div></div>
        </header>
        <main class="content" id="view" tabindex="-1">
          <div class="print-head"><img src="${esc(logoSrc())}" alt=""><div><h2>${esc(school.name)}</h2><p>${esc(school.address || '')} · ${esc(school.phone || '')} · Printed ${fmtDate(todayStr())}</p></div></div>
          <div class="page-head"><div><h1>${esc(opts.title)}</h1>${opts.subtitle ? `<p>${esc(opts.subtitle)}</p>` : ''}</div><div class="actions" id="pageActions"></div></div>
          <div id="page"></div>
        </main>
      </div>
    </div>`;
    const close = () => document.body.classList.remove('nav-open');
    $('#menuBtn').onclick = () => document.body.classList.toggle('nav-open');
    $('#scrim').onclick = close;
    $$('.nav a').forEach((a) => a.addEventListener('click', close));
    const themeBtn = $('#themeBtn');
    const paintTheme = () => { themeBtn.innerHTML = icon(root.dataset.theme === 'dark' ? 'sun' : 'moon'); };
    paintTheme(); themeBtn.onclick = () => { setTheme(root.dataset.theme === 'dark' ? 'light' : 'dark'); paintTheme(); if (opts.onTheme) opts.onTheme(); };
    $('#logoutBtn').onclick = (e) => { e.preventDefault(); logout(); };
    const menus = { userBtn: 'userMenu', bellBtn: 'bellMenu' };
    Object.entries(menus).forEach(([b, m]) => { $('#' + b).onclick = (e) => { e.stopPropagation(); Object.values(menus).forEach((x) => x !== m && $('#' + x).classList.add('hidden')); $('#' + m).classList.toggle('hidden'); }; });
    document.addEventListener('click', (e) => { Object.values(menus).forEach((m) => $('#' + m).classList.add('hidden')); if (!e.target.closest('.gsearch')) $('#gsRes').classList.add('hidden'); });
    setupSearch(); loadNotifications();
  }

  function setupSearch() {
    const input = $('#gs'), res = $('#gsRes');
    const run = debounce(async () => {
      const q = input.value.trim(); if (q.length < 2) { res.classList.add('hidden'); return; }
      try {
        const r = await get('/search', { q });
        const sec = (t, items, link, label) => items.length ? `<h6>${t}</h6>` + items.map((x) => `<a href="${link(x)}">${label(x)}</a>`).join('') : '';
        const html = sec('Students', r.students, (x) => `student.html?id=${x.id}`, (x) => `${esc(x.full_name)} <span class="small muted">${esc(x.student_code)} · ${esc(x.class_name || 'No class')} ${esc(x.section || '')}</span>`)
          + sec('Classes', r.classes, (x) => `classes.html?open=${x.id}`, (x) => `${esc(x.name)} ${esc(x.section)}`)
          + sec('Teachers', r.teachers, (x) => `teachers.html?q=${encodeURIComponent(x.full_name)}`, (x) => `${esc(x.full_name)} <span class="small muted">${esc(x.subject || '')}</span>`);
        res.innerHTML = html || '<div class="item muted">No matches</div>'; res.classList.remove('hidden');
      } catch (e) { /* ignore transient search errors */ }
    }, 250);
    input.addEventListener('input', run);
    input.addEventListener('keydown', (e) => { if (e.key === 'Escape') res.classList.add('hidden'); });
  }
  async function loadNotifications() {
    try {
      const { rows } = await get('/notifications'); state.notes = rows;
      const dot = $('#bellDot'); if (rows.length) { dot.textContent = rows.length; dot.classList.remove('hidden'); }
      $('#bellMenu').innerHTML = rows.length ? rows.map((n) => `<a href="${n.href}"><b>${esc(n.title)}</b>${n.body ? `<div class="small muted">${esc(n.body)}</div>` : ''}</a>`).join('') : '<div class="item muted">You\'re all caught up 🎉</div>';
    } catch (_) { /* non-critical */ }
  }

  /**
   * Boots a protected page. render(ctx) receives {page: HTMLElement, user, actions(html)}.
   */
  async function start(opts, render) {
    try {
      if (!getSession()) { logout(); return; }
      document.body.innerHTML = '<div style="padding:40px;max-width:900px;margin:auto">' + loadingRows(6) + '</div>';
      const me = await get('/me');
      state.user = me.user; state.settings = me.settings; mergeSchool(me.settings.school);
      renderShell(opts);
      if (opts.roles && !opts.roles.includes(state.user.role)) {
        $('#page').innerHTML = `<div class="card">${emptyState('shield', 'Access restricted', 'Your role does not have access to this page.', '<a class="btn btn-primary" href="dashboard.html">Back to dashboard</a>')}</div>`;
        return;
      }
      const ctx = { page: $('#page'), user: state.user, actions: (html) => { $('#pageActions').innerHTML = html; return $('#pageActions'); }, settings: state.settings };
      await render(ctx);
    } catch (e) {
      if (e instanceof ApiError && e.status === 401) return;
      const msg = e instanceof ApiError && e.status === 403 ? e.message : (e.message || 'Unexpected error');
      if ($('#page')) $('#page').innerHTML = `<div class="card">${emptyState('alert', 'Something went wrong', msg, '<button class="btn" onclick="location.reload()">Try again</button>')}</div>`;
      else document.body.innerHTML = `<div style="padding:60px 20px;text-align:center"><h2>Cannot load the application</h2><p class="muted" style="margin:12px 0">${esc(msg)}</p><p><a class="btn" href="login.html">Back to sign in</a></p></div>`;
      if (!(e instanceof ApiError)) console.error(e);
    }
  }

  /* shared select option builders */
  async function loadClasses() { const { rows } = await get('/classes'); return rows; }
  const classLabel = (c) => `${c.name} – ${c.section}`;
  const classOptions = (classes, withAll) => (withAll ? [{ value: '', label: withAll }] : []).concat(classes.map((c) => ({ value: c.id, label: classLabel(c) })));
  const workingDays = () => (state.settings.school && state.settings.school.workingDays) || CFG.workingDays || [1, 2, 3, 4, 5];
  const lowThreshold = () => Number((state.settings.attendance || {}).lowAttendanceThreshold || 75);

  global.App = {
    CFG, $, $$, esc, icon, DAYS, STATUS, statusBadge, todayStr, addDays, fmtDate, fmtDateTime, initials, debounce, pctHtml, pctClass,
    api, get, post, put, del, ApiError, getSession, setSession, clearSession, logout, toast, modal, confirmDialog,
    fieldHtml, formData, showFieldErrors, openForm, photoFieldHtml, mountPhotoField, avatarHtml, resizeImage,
    table, renderPager, emptyState, loadingRows, toCSV, downloadFile, parseCSV, drawChart, loadChartJs,
    start, state, mergeSchool, applyBrand, get school() { return school; }, logoSrc, isStaff, roleLabel, loadClasses, classLabel, classOptions, workingDays, lowThreshold, setTheme,
  };
})(window);
