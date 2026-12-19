/*
 * Password gate for case studies. Pairs with scripts/gate.mjs, which writes the payload.
 *
 *   1. Crypto: PBKDF2-SHA256 key, AES-256-GCM decryption
 *   2. Remembered keys
 *   3. Links into locked chapters
 *   4. Unlocking
 *
 * Sets window.caseStudyGate, a promise that resolves once the content is on the page,
 * so the page script can start after it. Loaded with `defer`, before the page script.
 */

(() => {
  const payloadElement = document.getElementById('gate-payload');
  if (!payloadElement) return;

  const gate = document.getElementById('unlock');
  const form = gate.querySelector('.gate-form');
  const input = form.elements.password;
  const remember = form.elements.remember;
  const message = gate.querySelector('.gate-msg');
  const payload = JSON.parse(payloadElement.textContent);
  const pageId = location.pathname.replace(/\.html$/, '').replace(/\/$/, '/index');
  const storageKey = `gate:${pageId}`;

  let resolveGate;
  window.caseStudyGate = new Promise((resolve) => {
    resolveGate = resolve;
  });

  /* ---------- 1. Crypto ---------- */

  const fromBase64 = (text) => Uint8Array.from(atob(text), (char) => char.charCodeAt(0));
  const toBase64 = (bytes) => btoa(String.fromCharCode(...bytes));

  async function deriveKey(password) {
    const material = await crypto.subtle.importKey(
      'raw',
      new TextEncoder().encode(password.normalize('NFC')),
      'PBKDF2',
      false,
      ['deriveBits'],
    );
    const bits = await crypto.subtle.deriveBits(
      { name: 'PBKDF2', hash: 'SHA-256', salt: fromBase64(payload.salt), iterations: payload.iter },
      material,
      256,
    );
    return new Uint8Array(bits);
  }

  /** Resolves to the HTML, or rejects when the key is wrong or the payload was changed. */
  async function decrypt(rawKey) {
    const key = await crypto.subtle.importKey('raw', rawKey, 'AES-GCM', false, ['decrypt']);
    const plain = await crypto.subtle.decrypt(
      { name: 'AES-GCM', iv: fromBase64(payload.iv) },
      key,
      fromBase64(payload.ct),
    );
    return new TextDecoder().decode(plain);
  }

  /* ---------- 2. Remembered keys ---------- */
  // Stores the derived key, never the password. Session storage always, local storage when asked.

  function readSaved() {
    for (const store of [sessionStorage, localStorage]) {
      try {
        const saved = JSON.parse(store.getItem(storageKey));
        if (saved && saved.salt === payload.salt) return fromBase64(saved.key);
      } catch {
        // Blocked or broken storage: ask for the password instead.
      }
    }
    return null;
  }

  function save(rawKey, keep) {
    const value = JSON.stringify({ salt: payload.salt, key: toBase64(rawKey) });
    try {
      sessionStorage.setItem(storageKey, value);
      if (keep) localStorage.setItem(storageKey, value);
    } catch {
      // Storage can be blocked. Unlocking still works for this visit.
    }
  }

  function forget() {
    try {
      sessionStorage.removeItem(storageKey);
      localStorage.removeItem(storageKey);
    } catch {
      // Nothing to forget.
    }
  }

  /* ---------- 3. Links into locked chapters ---------- */
  // While locked, links to a chapter behind the gate lead to the gate instead.

  const isLockedTarget = (hash) => hash.length > 1 && !document.getElementById(decodeURIComponent(hash.slice(1)));
  let pendingHash = isLockedTarget(location.hash) ? location.hash : '';

  document.querySelectorAll('.snav a[href^="#"]').forEach((link) => {
    if (isLockedTarget(link.getAttribute('href'))) link.parentElement.classList.add('is-locked');
  });

  function onLockedLinkClick(event) {
    const link = event.target.closest('a[href^="#"]');
    if (!link || !isLockedTarget(link.getAttribute('href'))) return;
    event.preventDefault();
    pendingHash = link.getAttribute('href');
    const behavior = matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth';
    gate.scrollIntoView({ behavior, block: 'center' });
    input.focus({ preventScroll: true });
    nudge();
  }
  document.addEventListener('click', onLockedLinkClick);

  function nudge() {
    gate.classList.remove('is-nudged');
    void gate.offsetWidth; // restart the animation
    gate.classList.add('is-nudged');
  }

  if (pendingHash) requestAnimationFrame(() => gate.scrollIntoView({ block: 'center' }));

  /* ---------- 4. Unlocking ---------- */

  function reveal(html, { animate }) {
    const template = document.createElement('template');
    template.innerHTML = html;
    const firstHeading = template.content.querySelector('h2');
    const blocks = [...template.content.children];

    document.removeEventListener('click', onLockedLinkClick);
    document.querySelectorAll('.snav .is-locked').forEach((item) => item.classList.remove('is-locked'));
    gate.replaceWith(template.content);

    if (animate) {
      blocks.forEach((block, index) => {
        block.classList.add('gate-in');
        block.style.setProperty('--i', index);
      });
    }
    if (firstHeading && animate) {
      firstHeading.tabIndex = -1;
      firstHeading.focus({ preventScroll: true });
    }
    if (pendingHash) {
      const target = document.getElementById(decodeURIComponent(pendingHash.slice(1)));
      if (target) requestAnimationFrame(() => target.scrollIntoView());
      history.replaceState(null, '', pendingHash);
    }
    resolveGate();
  }

  function setBusy(isBusy) {
    gate.classList.toggle('is-busy', isBusy);
    form.querySelector('.gate-go').disabled = isBusy;
  }

  function showError(text) {
    message.textContent = text;
    message.classList.add('is-error');
    gate.classList.remove('is-wrong');
    void gate.offsetWidth;
    gate.classList.add('is-wrong');
    input.select();
  }

  if (!window.crypto || !crypto.subtle) {
    showError('This browser cannot unlock the page here. Open it over https in a current browser.');
    form.querySelector('.gate-go').disabled = true;
    return;
  }

  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    const password = input.value.trim();
    if (!password) {
      showError('The password field is empty. Bold strategy, but no.');
      return;
    }
    setBusy(true);
    message.textContent = '';
    message.classList.remove('is-error');
    try {
      const rawKey = await deriveKey(password);
      const html = await decrypt(rawKey);
      save(rawKey, remember.checked);
      message.textContent = 'Unlocked. Enjoy the long version.';
      gate.classList.add('is-open');
      // Let the lock open before the content replaces it.
      const delay = matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 420;
      setTimeout(() => reveal(html, { animate: true }), delay);
    } catch {
      setBusy(false);
      showError('Not quite. Passwords are case sensitive, so check for a typo, or ask me for the current one.');
    }
  });

  input.addEventListener('input', () => {
    if (!message.classList.contains('is-error')) return;
    message.textContent = '';
    message.classList.remove('is-error');
    gate.classList.remove('is-wrong');
  });

  const peek = gate.querySelector('.gate-peek');
  peek.addEventListener('click', () => {
    const isShown = input.type === 'text';
    input.type = isShown ? 'password' : 'text';
    peek.setAttribute('aria-pressed', String(!isShown));
    peek.setAttribute('aria-label', isShown ? 'Show password' : 'Hide password');
    input.focus();
  });

  // Returning visitor: unlock without asking. A stale key is dropped and the gate stays.
  const savedKey = readSaved();
  if (savedKey) {
    gate.classList.add('is-busy');
    decrypt(savedKey)
      .then((html) => reveal(html, { animate: false }))
      .catch(() => {
        forget();
        gate.classList.remove('is-busy');
      });
  }
})();
