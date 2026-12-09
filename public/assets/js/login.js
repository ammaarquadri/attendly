/* Login, forgot-password and reset-password flows (talks to /api/auth/*). */
(function () {
  'use strict';
  const CFG = window.SCHOOL_CONFIG || {};
  const $ = (s) => document.querySelector(s);
  const esc = (v) => String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  let school = Object.assign({}, CFG);
  try { Object.assign(school, JSON.parse(localStorage.getItem('att_school') || '{}')); } catch (_) { /* ignore */ }
  try { const t = localStorage.getItem('att_theme'); if (t) document.documentElement.dataset.theme = t; } catch (_) { /* ignore */ }
  document.documentElement.style.setProperty('--brand', school.primaryColor || '#0B1F4B');
  document.documentElement.style.setProperty('--accent', school.secondaryColor || '#C9A24B');
  document.title = 'Sign in · ' + school.name;
  $('#lgLogo').src = school.logo || 'assets/images/logo.svg';
  $('#lgName').textContent = school.name; $('#lgTag').textContent = school.tagline || '';
  $('#lgFoot').textContent = [school.address, school.phone].filter(Boolean).join(' · ');
  const params = new URLSearchParams(location.search);
  const show = (id) => ['fLogin', 'fForgot', 'fReset'].forEach((f) => $('#' + f).classList.toggle('hidden', f !== id));
  const msg = (type, text) => { $('#lgMsg').innerHTML = text ? `<div class="alert ${type}"><div>${esc(text)}</div></div>` : ''; };
  function toast(text, type) { const el = document.createElement('div'); el.className = 'toast ' + (type || 'info'); el.textContent = text; $('#toasts').appendChild(el); setTimeout(() => el.remove(), 5000); }
  async function call(path,body) { return Demo.login(body.email,body.password); }
  function busy(btn, on, text) { btn.disabled = on; if (on) { btn.dataset.l = btn.innerHTML; btn.innerHTML = '<span class="spin"></span> ' + text; } else btn.innerHTML = btn.dataset.l || btn.innerHTML; }

  if (params.get('msg')) msg('warn', params.get('msg'));
  // Already signed in? go straight to the app.
  try { const s = JSON.parse(localStorage.getItem('att_session') || 'null'); if (s && s.user_id && !location.hash.includes('access_token')) location.replace('dashboard.html'); } catch (_) { /* ignore */ }

  $('#toForgot').onclick = (e) => { e.preventDefault(); msg('', ''); show('fForgot'); $('#fe').value = $('#email').value; };
  document.querySelectorAll('.toLogin').forEach((a) => a.onclick = (e) => { e.preventDefault(); show('fLogin'); });

  $('#fLogin').addEventListener('submit', async (e) => {
    e.preventDefault(); msg('', '');
    const f = e.target; if (!f.checkValidity()) { f.reportValidity(); return; }
    const btn = $('#btnLogin'); busy(btn, true, 'Signing in…');
    try {
      const s = await call('/auth/login', { email: f.email.value.trim(), password: f.password.value });
      localStorage.setItem('att_session', JSON.stringify(s));
      const next = params.get('next');
      location.replace(next && /^[a-z0-9_-]+\.html(\?[^#]*)?$/i.test(next) ? next : 'dashboard.html');
    } catch (err) { msg('danger', err.message); busy(btn, false); }
  });
  $('#fForgot').addEventListener('submit', e=>{e.preventDefault();show('fLogin');msg('info','Use the published demo credentials or reset demo data. No email is sent.');});
  $('#resetDemo').onclick=()=>{if(confirm('Reset all local demo records and passwords?')){Demo.reset();location.reload();}};
})();
