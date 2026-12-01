// Manage email lists (/lists/). Opened from a personal link (?e=<address>&t=<token>)
// it shows the reader's lists and saves changes. Opened without one, or with a
// link that does not work, it offers to email the link. The server side is
// handleLists in functions/index.js.
(function () {
  'use strict';

  const page = document.querySelector('.lists-page');
  if (!page) return;
  const $ = (id) => document.getElementById(id);
  const loading = $('lists-loading');
  const requestSection = $('lists-request');
  const manageSection = $('lists-manage');
  const params = new URLSearchParams(location.search);
  const email = (params.get('e') || '').trim().toLowerCase();
  const token = (params.get('t') || '').trim();

  async function post(body) {
    const resp = await fetch('/api/subscribe', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });
    const json = await resp.json().catch(() => ({}));
    return { ok: resp.ok && json.ok === true, status: resp.status, json };
  }

  function say(el, kind, text) {
    el.textContent = '';
    if (!text) return;
    const span = document.createElement('span');
    span.className = kind;
    span.textContent = text;
    el.appendChild(span);
  }

  // --- Ask for the link ---
  function showRequest(note) {
    loading.hidden = true;
    manageSection.hidden = true;
    requestSection.hidden = false;
    const noteEl = $('lists-request-note');
    noteEl.hidden = !note;
    noteEl.textContent = note || '';
    if (email) $('lists-request-email').value = email;
  }

  const requestForm = $('lists-request-form');
  requestForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    const statusEl = $('lists-request-status');
    const btn = requestForm.querySelector('button[type="submit"]');
    const address = $('lists-request-email').value.trim();
    if (!address) return;
    btn.disabled = true;
    say(statusEl, '', '');
    try {
      const r = await post({
        kind: 'lists_request',
        email: address,
        website: requestForm.querySelector('[name="website"]').value,
        turnstileToken: requestForm.querySelector('[name="cf-turnstile-response"]')?.value || '',
      });
      if (r.ok) {
        say(statusEl, 'success', `If ${address} is on any of my lists, an email from "Paul G. de Jong" with your link is on its way.`);
        requestForm.reset();
      } else if (r.json.error === 'captcha_missing' || r.json.error === 'captcha_failed') {
        say(statusEl, 'error', 'Please complete the verification box and try again.');
      } else if (r.json.error === 'invalid_email') {
        say(statusEl, 'error', 'That email address does not look right.');
      } else {
        say(statusEl, 'error', 'Something went wrong. Please try again.');
      }
    } catch (_err) {
      say(statusEl, 'error', 'Network error. Please try again.');
    } finally {
      btn.disabled = false;
      if (window.turnstile) window.turnstile.reset();
    }
  });

  // --- Show and change the lists ---
  const listsForm = $('lists-form');
  const boxes = () => Array.from(listsForm.querySelectorAll('input[name="lists"]'));
  const arcBox = listsForm.querySelector('input[name="arc"]');

  function render(state) {
    loading.hidden = true;
    requestSection.hidden = true;
    manageSection.hidden = false;
    $('lists-email').textContent = email;
    boxes().forEach((b) => { b.checked = !!(state.lists && state.lists[b.value]); });

    // Advance copies
    const arcRow = $('lists-arc-row');
    const arcOpen = page.dataset.arcOpen === '1';
    $('lists-arc-reader').hidden = state.arc !== 'reader';
    if (state.arc === 'applied') {
      arcRow.hidden = false;
      arcBox.checked = true;
      $('lists-arc-text').innerHTML = '<strong>Advance copy.</strong> You have applied for a free advance copy of <em>Orbital Ring Engineering, Volume I</em>. Untick to withdraw.';
    } else if (state.arc === 'none' && arcOpen) {
      arcRow.hidden = false;
      arcBox.checked = false;
      $('lists-arc-text').innerHTML = '<strong>Advance copy.</strong> Apply for a free advance copy of <em>Orbital Ring Engineering, Volume I</em>. I read every application.';
    } else {
      arcRow.hidden = true;
      arcBox.checked = false;
    }

    // Addresses that cannot get email yet, or any more
    const note = $('lists-note');
    const off = state.status === 'unsubscribed';
    if (off) {
      note.textContent = 'This address is unsubscribed from everything. To join a list again, use a sign-up form on this site.';
    } else if (state.status === 'unconfirmed') {
      note.textContent = 'This address is not confirmed yet. Look for the email from "Paul G. de Jong" and click its button. Until then no email is sent to you.';
    } else if (state.status && state.status !== 'active') {
      note.textContent = 'Email to this address is switched off at the moment (' + state.status + ').';
    }
    note.hidden = !note.textContent;
    listsForm.querySelectorAll('input, button').forEach((el) => { el.disabled = off; });
    // Unsubscribed: nothing left to change here, so no advance-copy row and
    // no buttons. The note above says how to join again.
    if (off) { arcRow.hidden = true; arcBox.checked = false; $('lists-arc-reader').hidden = true; }
    const actions = $('lists-actions');
    if (actions) actions.hidden = off;
  }

  async function save(body, doneText) {
    const statusEl = $('lists-status');
    const buttons = listsForm.querySelectorAll('button');
    buttons.forEach((b) => { b.disabled = true; });
    say(statusEl, '', '');
    try {
      const r = await post(Object.assign({ kind: 'lists_save', email, t: token }, body));
      if (r.json && r.json.lists) render(r.json);
      else buttons.forEach((b) => { b.disabled = false; });
      if (r.ok) say(statusEl, 'success', doneText);
      else say(statusEl, 'error', 'Not everything was saved. Please try again.');
    } catch (_err) {
      buttons.forEach((b) => { b.disabled = false; });
      say(statusEl, 'error', 'Network error. Please try again.');
    }
  }

  listsForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const body = { lists: boxes().filter((b) => b.checked).map((b) => b.value) };
    if (!$('lists-arc-row').hidden) body.arc = arcBox.checked;
    save(body, 'Saved.');
  });

  $('lists-unsubscribe').addEventListener('click', () => {
    if (!window.confirm('Unsubscribe this address from every list?')) return;
    save({ unsubscribe: true }, 'You are unsubscribed from everything.');
  });

  // --- Start ---
  (async function start() {
    if (!email || !token) { showRequest(''); return; }
    try {
      const r = await post({ kind: 'lists_get', email, t: token });
      if (r.ok) render(r.json);
      else showRequest('That link did not open your lists. Ask for a new one here.');
    } catch (_err) {
      showRequest('The page could not reach the server. Try again in a moment, or ask for a new link here.');
    }
  })();
})();
