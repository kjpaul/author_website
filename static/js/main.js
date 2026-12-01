// Site navigation: mobile toggle + Series dropdown.
(function () {
  'use strict';

  const navToggle = document.querySelector('.nav-toggle');
  const navLinks = document.getElementById('nav-menu');
  if (navToggle && navLinks) {
    navToggle.addEventListener('click', () => {
      const open = navLinks.classList.toggle('is-open');
      navToggle.setAttribute('aria-expanded', String(open));
    });
  }

  const dropdowns = document.querySelectorAll('.nav-dropdown');
  dropdowns.forEach((dropdown) => {
    const toggle = dropdown.querySelector('.nav-dropdown-toggle');
    const menu = dropdown.querySelector('.nav-dropdown-menu');
    if (!toggle || !menu) return;

    toggle.addEventListener('click', (e) => {
      e.stopPropagation();
      const open = dropdown.classList.toggle('is-open');
      toggle.setAttribute('aria-expanded', String(open));
    });

    document.addEventListener('click', (e) => {
      if (!dropdown.contains(e.target)) {
        dropdown.classList.remove('is-open');
        toggle.setAttribute('aria-expanded', 'false');
      }
    });

    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        dropdown.classList.remove('is-open');
        toggle.setAttribute('aria-expanded', 'false');
      }
    });
  });

  document.querySelectorAll('[data-notify-form]').forEach((form) => {
    const status = form.querySelector('[data-notify-status]');
    const submit = form.querySelector('button[type="submit"]');
    const input = form.querySelector('input[type="email"]');
    if (!submit || !input) return;

    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      const email = input.value.trim();
      if (!email) return;
      // The lists the reader ticked. A form without tick boxes joins Book releases.
      const boxes = form.querySelectorAll('input[name="lists"]');
      const groups = boxes.length
        ? Array.from(boxes).filter((b) => b.checked).map((b) => b.value)
        : ['vol1'];
      if (groups.length === 0) {
        if (status) {
          status.textContent = 'Tick at least one list.';
          status.className = 'notify-form-status is-error';
        }
        return;
      }
      submit.disabled = true;
      if (status) {
        status.textContent = 'Submitting…';
        status.className = 'notify-form-status is-pending';
      }
      try {
        const r = await fetch('/api/subscribe', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            email,
            groups,
            website: form.querySelector('[name="website"]')?.value || '',
            turnstileToken: form.querySelector('[name="cf-turnstile-response"]')?.value || '',
          }),
        });
        if (r.ok) {
          if (status) {
            status.textContent = `An email from "Paul G. de Jong" is on its way to ${email}. You are not on the list yet. Click the confirmation button in that email to join.`;
            status.className = 'notify-form-status is-success';
          }
          form.reset();
        } else {
          const data = await r.json().catch(() => ({}));
          if (status) {
            status.textContent =
              data.error === 'invalid_email'
                ? 'That email address looks invalid.'
                : (data.error === 'captcha_missing' || data.error === 'captcha_failed')
                  ? 'Please complete the verification box and try again.'
                  : 'Something went wrong. Please try again.';
            status.className = 'notify-form-status is-error';
          }
        }
      } catch (_err) {
        if (status) {
          status.textContent = 'Network error. Please try again.';
          status.className = 'notify-form-status is-error';
        }
      } finally {
        submit.disabled = false;
        if (window.turnstile) window.turnstile.reset();
      }
    });
  });
})();
