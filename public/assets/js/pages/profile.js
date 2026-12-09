/* Profile — update name, change password, theme. */
App.start({ page: 'profile', title: 'My Profile', subtitle: 'Your account details and password' }, async ({ page, user }) => {
  const { $, esc } = App;
  page.innerHTML = `<div class="grid cols-2">
    <form class="card card-pad" id="fProf" novalidate><h3 style="margin-bottom:14px">Account</h3>
      <div class="person" style="margin-bottom:16px">${App.avatarHtml(user.full_name, null, 56)}<div><b>${esc(user.full_name)}</b><small>${esc(App.roleLabel(user.role))}${user.teacher_name ? ' · ' + esc(user.teacher_name) : ''}</small></div></div>
      ${App.fieldHtml({ name: 'full_name', label: 'Full name', value: user.full_name, required: true, attrs: 'maxlength="120"' })}
      <div class="field"><label>Email</label><div class="input" style="display:flex;align-items:center">${esc(user.email)}</div></div>
      <button class="btn btn-primary" type="submit">Save profile</button></form>
    <form class="card card-pad" id="fPw" novalidate><h3 style="margin-bottom:14px">Change password</h3>
      ${App.fieldHtml({ name: 'password', label: 'New password', type: 'password', required: true, attrs: 'minlength="8" autocomplete="new-password"' })}
      ${App.fieldHtml({ name: 'confirm', label: 'Confirm new password', type: 'password', required: true, attrs: 'minlength="8" autocomplete="new-password"' })}
      <button class="btn btn-primary" type="submit">Update password</button></form></div>`;
  const wire = (sel, fn) => $(sel).addEventListener('submit', async (e) => {
    e.preventDefault(); const f = e.target; App.showFieldErrors(f, null); if (!f.checkValidity()) { f.reportValidity(); return; }
    const b = $('button[type=submit]', f); b.disabled = true; try { await fn(App.formData(f), f); } catch (err) { if (!App.showFieldErrors(f, err.details)) App.toast(err.message, 'error'); } finally { b.disabled = false; }
  });
  wire('#fProf', async (d) => { await App.put('/me', { full_name: d.full_name }); App.toast('Profile updated', 'success'); setTimeout(() => location.reload(), 600); });
  wire('#fPw', async (d, f) => {
    if (d.password !== d.confirm) { App.showFieldErrors(f, { confirm: 'Passwords do not match' }); return; }
    await App.post('/me/password', { password: d.password }); f.reset(); App.toast('Password changed', 'success');
  });
});
