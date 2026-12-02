import { CONFIG, submitForm } from '../js/config.js';

/* ---------- The working sheet in the hero ---------- */
const SPEC = { cols: 2, rows: 5, w: 4, h: 2, left: 0.17, top: 0.5, hPitch: 4.16, vPitch: 2, pageW: 8.5, pageH: 11 };
const QUEUE = [
  ['SAM RIVERA', '12 MAPLE ST', 'DURHAM NC 27701'],
  ['PRIYA SHAH', '40 OAK RIDGE RD', 'CARY NC 27513'],
];
const used = new Set([0, 1, 2]);
const sheet = document.getElementById('sheet');
const status = document.getElementById('demo-status');
const pct = (v, t) => `${(v / t) * 100}%`;

function nextFree() {
  const out = [];
  for (let i = 0; i < SPEC.cols * SPEC.rows && out.length < QUEUE.length; i++) if (!used.has(i)) out.push(i);
  return out;
}

function render() {
  const next = nextFree();
  sheet.innerHTML = '<span class="sid">Sheet A, Avery 18163</span>';
  for (let i = 0; i < SPEC.cols * SPEC.rows; i++) {
    const r = Math.floor(i / SPEC.cols), c = i % SPEC.cols;
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'cell' + (used.has(i) ? ' used' : '') + (next.includes(i) ? ' next' : '');
    b.style.left = pct(SPEC.left + c * SPEC.hPitch, SPEC.pageW);
    b.style.top = pct(SPEC.top + r * SPEC.vPitch, SPEC.pageH);
    b.style.width = pct(SPEC.w, SPEC.pageW);
    b.style.height = pct(SPEC.h, SPEC.pageH);
    const q = next.indexOf(i);
    b.setAttribute('aria-label', used.has(i) ? `Label ${i + 1}, peeled off. Tap to put it back.`
      : q >= 0 ? `Label ${i + 1}, next print goes here. Tap to peel it.` : `Label ${i + 1}, free. Tap to peel it.`);
    b.setAttribute('aria-pressed', String(used.has(i)));
    if (q >= 0) b.innerHTML = `<span class="addr">${QUEUE[q].join('<br>')}</span>`;
    b.addEventListener('click', () => toggle(i));
    sheet.appendChild(b);
  }
}

function toggle(i) {
  const peeling = !used.has(i);
  if (peeling) used.add(i); else used.delete(i);
  render();
  const left = SPEC.cols * SPEC.rows - used.size;
  if (peeling) sheet.children[i + 1].classList.add('peeling');
  status.textContent = left === 0
    ? 'That sheet is used up. Peel would start Sheet B.'
    : `${left} of 10 labels left. The next print moved with you.`;
  const sheetFocus = sheet.children[i + 1];
  if (sheetFocus) sheetFocus.focus({ preventScroll: true });
}

render();

/* ---------- Waitlist ---------- */
document.getElementById('early-price').textContent = CONFIG.earlyProPrice;
document.getElementById('reserve-link').addEventListener('click', () => {
  document.getElementById('reserve-box').checked = true;
});

const form = document.getElementById('waitlist-form');
const msg = document.getElementById('join-msg');
const btn = document.getElementById('join-btn');

/* Optional 15-minute chat: show the meeting options only when asked for. */
const chatBox = document.getElementById('chat-box');
const chatDetails = document.getElementById('chat-details');
const chatContactWrap = document.getElementById('chat-contact-wrap');
const chatContactLabel = document.getElementById('chat-contact-label');
const chatContact = document.getElementById('chat-contact');
const CONTACT_PROMPTS = {
  phone: { label: 'Phone number', type: 'tel', autocomplete: 'tel', placeholder: '' },
  other: { label: 'What works for you?', type: 'text', autocomplete: 'off', placeholder: 'e.g. FaceTime, WhatsApp, Slack huddle' },
};

function updateChat() {
  chatDetails.hidden = !chatBox.checked;
  chatBox.setAttribute('aria-expanded', String(chatBox.checked));
  const method = (form.querySelector('input[name="chatMethod"]:checked') || {}).value;
  const prompt = CONTACT_PROMPTS[method];
  chatContactWrap.hidden = !prompt;
  if (prompt) {
    chatContactLabel.textContent = prompt.label;
    chatContact.type = prompt.type;
    chatContact.autocomplete = prompt.autocomplete;
    chatContact.placeholder = prompt.placeholder;
  }
}
chatBox.addEventListener('change', updateChat);
form.querySelectorAll('input[name="chatMethod"]').forEach((r) => r.addEventListener('change', updateChat));
updateChat();

form.addEventListener('submit', async (e) => {
  e.preventDefault();
  const fd = new FormData(form);
  const email = String(fd.get('email') || '').trim();
  msg.className = 'msg';
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) {
    msg.textContent = 'Enter an email address, like name@example.com.';
    msg.classList.add('err');
    form.email.focus();
    return;
  }
  if (chatBox.checked && !chatContactWrap.hidden && !chatContact.value.trim()) {
    msg.textContent = chatContact.type === 'tel'
      ? 'Add a phone number for the chat, or pick another way to meet.'
      : 'Say how you would like to meet, or pick one of the options.';
    msg.classList.add('err');
    chatContact.focus();
    return;
  }
  const data = {
    email,
    uses: fd.getAll('uses').join(', '),
    partialSheet: fd.get('partialSheet') || '',
    devices: fd.getAll('devices').join(', '),
    printer: String(fd.get('printer') || '').trim(),
    beta: fd.get('beta') === 'yes',
    reservePro: fd.get('reservePro') === 'yes',
    chat: fd.get('chat') === 'yes',
    chatMethod: fd.get('chat') === 'yes' ? fd.get('chatMethod') || 'zoom' : '',
    chatContact: fd.get('chat') === 'yes' && CONTACT_PROMPTS[fd.get('chatMethod')] ? String(fd.get('chatContact') || '').trim() : '',
    source: document.referrer ? new URL(document.referrer).hostname : 'direct',
    campaign: new URLSearchParams(location.search).get('utm_source') || '',
    _subject: fd.get('chat') === 'yes' ? 'Peel waitlist signup (open to a chat)' : 'Peel waitlist signup',
  };
  btn.disabled = true;
  btn.textContent = 'Joining…';
  try {
    await submitForm(CONFIG.waitlistFormId, data);
    form.querySelectorAll('input, button').forEach((el) => { el.disabled = true; });
    msg.textContent = (data.beta
      ? "You're on the list. Watch for a beta invite in early December."
      : "You're on the list. We'll email you when Peel launches.")
      + (data.chat ? ' Thanks for offering to chat. Look for an email with a link to pick a time.' : '');
    msg.classList.add('ok');
    btn.textContent = 'Joined';
  } catch (err) {
    btn.disabled = false;
    btn.textContent = 'Join the waitlist';
    msg.classList.add('err');
    msg.textContent = err.message === 'not-configured'
      ? 'Sign-ups open soon. The waitlist form is not switched on yet.'
      : 'Your sign-up did not go through. Check your connection and try again.';
  }
});

/* ---------- Cookieless visit counting (only if configured) ---------- */
if (CONFIG.goatcounterCode) {
  const s = document.createElement('script');
  s.async = true;
  s.src = '//gc.zgo.at/count.js';
  s.dataset.goatcounter = `https://${CONFIG.goatcounterCode}.goatcounter.com/count`;
  document.head.appendChild(s);
}
