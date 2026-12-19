/* R2Y Global — "Send us a message" form. Posts to /api/contact. */
(function () {
  'use strict';
  const form = document.getElementById('contact-form');
  if (!form) return;
  const R = () => window.R2Y;
  const btn = document.getElementById('f-submit');
  const alertBox = document.getElementById('f-alert');
  const F = (k) => form.elements.namedItem(k);
  const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

  // Pre-select a service from ?service=shipping
  const pre = new URLSearchParams(location.search).get('service');
  if (pre && F('service').querySelector(`option[value="${CSS.escape(pre)}"]`)) F('service').value = pre;

  function setErr(name, key) {
    const field = F(name).closest('.field');
    const el = document.getElementById('e-' + name);
    field.classList.toggle('has-error', Boolean(key));
    F(name).setAttribute('aria-invalid', key ? 'true' : 'false');
    if (el) { el.textContent = key ? R().t(key) : ''; el.dataset.key = key || ''; }
    if (key) F(name).setAttribute('aria-describedby', 'e-' + name); else F(name).removeAttribute('aria-describedby');
  }

  function validate() {
    const errs = {};
    if (F('name').value.trim().length < 2) errs.name = 'form.err.name';
    if (!EMAIL_RE.test(F('email').value.trim())) errs.email = 'form.err.email';
    if (F('message').value.trim().length < 10) errs.message = 'form.err.message';
    ['name', 'email', 'message'].forEach((k) => setErr(k, errs[k]));
    return errs;
  }

  ['name', 'email', 'message'].forEach((k) => F(k).addEventListener('blur', () => {
    if (F(k).closest('.field').classList.contains('has-error')) validate();
  }));

  function showAlert(key) {
    alertBox.hidden = !key;
    alertBox.textContent = key ? R().t(key) : '';
    alertBox.dataset.key = key || '';
  }

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    showAlert(null);
    const errs = validate();
    const firstBad = ['name', 'email', 'message'].find((k) => errs[k]);
    if (firstBad) { F(firstBad).focus(); return; }

    const data = Object.fromEntries(new FormData(form).entries());
    data.lang = R().lang;
    btn.disabled = true;
    const label = btn.querySelector('[data-i18n]');
    label.dataset.i18n = 'form.sending';
    label.textContent = R().t('form.sending');
    try {
      const res = await fetch('/api/contact', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) });
      const out = await res.json().catch(() => ({}));
      if (res.ok && out.ok) {
        document.getElementById('form-wrap').hidden = true;
        const ok = document.getElementById('form-success');
        ok.hidden = false;
        ok.focus();
        form.reset();
      } else if (out.error === 'validation' && out.fields) {
        Object.keys(out.fields).forEach((k) => setErr(k, 'form.err.' + k));
      } else {
        showAlert(res.status === 429 ? 'form.err.rate' : 'form.err.server');
      }
    } catch (_) {
      showAlert('form.err.server');
    } finally {
      btn.disabled = false;
      label.dataset.i18n = 'form.submit';
      label.textContent = R().t('form.submit');
    }
  });

  document.getElementById('f-again').addEventListener('click', () => {
    document.getElementById('form-success').hidden = true;
    document.getElementById('form-wrap').hidden = false;
    F('name').focus();
  });

  // Keep visible errors in the current language
  document.addEventListener('r2y:lang', () => {
    document.querySelectorAll('.err[data-key], #f-alert[data-key]').forEach((el) => {
      if (el.dataset.key) el.textContent = R().t(el.dataset.key);
    });
  });
})();
