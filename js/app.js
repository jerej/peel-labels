import { SPECS, PRINTERS } from './specs.js';
import { addressLines, parseAddressText, parseVCard, fromContactPicker, firstPickedAddress, ADDRESS_FIELDS, emptyAddress } from './address.js';
import { loadState, saveState, importState, logAction, newSheet, activeSheet, freeCount } from './store.js';
import { CONFIG, submitForm } from './config.js';

export const VERSION = '0.4.3';
const EMOJI_PICKER_URL = 'https://cdn.jsdelivr.net/npm/emoji-picker-element@^1/index.js';
const ISSUES_URL = 'https://github.com/jerej/peel-labels/issues/new';

const $ = (sel) => document.querySelector(sel);
const localDate = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
const $$ = (sel) => Array.from(document.querySelectorAll(sel));
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

let state = loadState();
const ui = {
  tapMode: 'mark',     // 'mark' | 'pick'
  picked: new Set(),   // cell indexes chosen for the next print
  kind: 'address',     // 'address' | 'return' | 'text'
  fbKind: 'bug',
  lastPrint: null,     // { sheetId, cells:[...], itemIds:[...] }
};

function openDlg(sel) { const d = $(sel); d.returnValue = ''; d.showModal(); }
function persist() { saveState(state); }
function spec() { return SPECS[state.settings.specId]; }
function profile() { return state.profiles[state.settings.printerId] || { offsetX: 0, offsetY: 0, scale: 100 }; }
// Large labels (like 2" x 4") can hold the return address and the To address together.
function comboSupported(sp = spec()) { return sp.w >= 3.5 && sp.h >= 1.5; }
function useCombo() { return state.settings.combineFromTo && comboSupported(); }
function returnLines() { return addressLines(state.settings.returnAddress, state.settings.usps); }

function specLabel(id) {
  const nick = state.settings.nicknames[id];
  return nick ? `${nick} · Avery ${id}` : `Avery ${id} — ${SPECS[id].name}`;
}

function toast(msg, ms = 2600) {
  const t = $('#toast');
  t.textContent = msg;
  t.hidden = false;
  clearTimeout(toast._t);
  toast._t = setTimeout(() => { t.hidden = true; }, ms);
}

/* ---------- Planning: which queued label goes in which cell ---------- */
function plan(sheet) {
  const assignments = []; // { cell, item }
  const order = [...ui.picked].filter((i) => sheet.cells[i] === 'free').sort((a, b) => a - b);
  for (let i = 0; i < sheet.cells.length; i++) {
    if (sheet.cells[i] === 'free' && !order.includes(i)) order.push(i);
  }
  // If the user picked cells, only use the picked ones.
  const slots = ui.picked.size ? order.slice(0, [...ui.picked].filter((i) => sheet.cells[i] === 'free').length) : order;
  state.queue.forEach((item, idx) => {
    if (idx < slots.length) assignments.push({ cell: slots[idx], item });
  });
  return { assignments, overflow: Math.max(0, state.queue.length - slots.length) };
}

/* ---------- Rendering ---------- */
function renderSpecSelect() {
  const sel = $('#spec-select');
  sel.innerHTML = Object.keys(SPECS).map((id) =>
    `<option value="${id}" ${id === state.settings.specId ? 'selected' : ''}>${esc(specLabel(id))}</option>`).join('');
}

function renderSheetSelect() {
  const specId = state.settings.specId;
  const sheet = activeSheet(state);
  const sheets = state.sheets.filter((s) => s.specId === specId);
  $('#sheet-select').innerHTML = sheets.map((s) =>
    `<option value="${s.id}" ${s.id === sheet.id ? 'selected' : ''}>Sheet ${esc(s.letter)} — ${freeCount(s)} of ${s.cells.length} left</option>`).join('');
}

function renderMap() {
  const sp = spec();
  const sheet = activeSheet(state);
  const map = $('#sheet-map');
  map.style.aspectRatio = `${sp.page.w} / ${sp.page.h}`;
  const { assignments, overflow } = plan(sheet);
  const byCell = new Map(assignments.map((a) => [a.cell, a.item]));
  const pct = (v, total) => `${(v / total) * 100}%`;
  let html = `<div class="sheet-id">Sheet ${esc(sheet.letter)} · ${sp.id}</div>`;
  sheet.cells.forEach((st, i) => {
    const r = Math.floor(i / sp.cols), c = i % sp.cols;
    const x = sp.left + c * sp.hPitch, y = sp.top + r * sp.vPitch;
    const item = byCell.get(i);
    const combo = Boolean(item && item.fromLines && item.fromLines.length);
    const cls = ['cell', st === 'used' ? 'used' : '', item ? 'planned' : '', ui.picked.has(i) ? 'picked' : '', combo ? 'combo' : ''].join(' ');
    // A label with the return address on it shows both, laid out like the print:
    // return address small at top left, To address below and indented.
    const mini = !item ? '' : combo
      ? `<div class="mini-from">${item.fromLines.map((l) => `<div class="mini">${esc(l)}</div>`).join('')}</div>
        <div class="mini-to">${item.lines.map((l) => `<div class="mini">${esc(l)}</div>`).join('')}</div>`
      : item.lines.slice(0, sp.h >= 1 ? 2 : 1).map((l) => `<div class="mini">${esc(l)}</div>`).join('');
    const label = `Label ${i + 1}, ${st === 'used' ? 'used' : item ? 'will print: ' + item.lines[0] + (combo ? ', with your return address' : '') : 'free'}`;
    html += `<button type="button" class="${cls}" data-cell="${i}" aria-label="${esc(label)}"
      style="left:${pct(x, sp.page.w)};top:${pct(y, sp.page.h)};width:${pct(sp.w, sp.page.w)};height:${pct(sp.h, sp.page.h)}">
      ${sp.cols * sp.rows <= 30 ? `<span class="num">${i + 1}</span>` : ''}${mini}</button>`;
  });
  map.innerHTML = html;
  const free = freeCount(sheet);
  let status = `${free} of ${sheet.cells.length} labels free on Sheet ${sheet.letter}.`;
  if (state.queue.length) status += ` ${assignments.length} ready to print (outlined in blue).`;
  if (overflow) status += ` ${overflow} won't fit; they'll wait for the next sheet.`;
  if (ui.picked.size) status += ` You chose ${ui.picked.size} spot${ui.picked.size > 1 ? 's' : ''} (orange).`;
  $('#sheet-status').textContent = status;
  $$('.seg-btn[data-mode]').forEach((b) => b.setAttribute('aria-checked', String(b.dataset.mode === ui.tapMode)));
}

function renderQueue() {
  const list = $('#queue-list');
  list.innerHTML = state.queue.map((q, i) =>
    `<li><span>${q.emoji ? esc(q.emoji) + ' ' : ''}${esc(q.lines.join(', '))}${q.kind === 'return' ? ' (return)' : ''}${q.fromLines && q.fromLines.length ? ' (with return address)' : ''}</span>
      <button type="button" class="small ghost" data-remove="${i}" aria-label="Remove">Remove</button></li>`).join('');
  $('#queue-empty').hidden = state.queue.length > 0;
  const n = Math.min(state.queue.length, freeCount(activeSheet(state)));
  $('#btn-print').textContent = n ? `Print ${n} label${n > 1 ? 's' : ''}` : 'Print';
}

function renderTabs() {
  $$('.tab').forEach((t) => t.setAttribute('aria-selected', String(t.dataset.kind === ui.kind)));
  $('#panel-address').hidden = ui.kind !== 'address';
  $('#panel-return').hidden = ui.kind !== 'return';
  $('#panel-text').hidden = ui.kind !== 'text';
  const ra = returnLines();
  $('#return-preview').textContent = ra.length ? ra.join(' · ') : 'No return address saved yet.';
  // Return-address options on the Address tab
  $('#combo-wrap').hidden = !comboSupported();
  $('#a-combo').checked = state.settings.combineFromTo;
  $('#a-autoreturn').checked = state.settings.autoReturn;
  const combo = useCombo();
  $('#a-autoreturn').disabled = combo;
  $('#autoreturn-wrap').style.opacity = combo ? '0.5' : '1';
  $('#return-hint').hidden = ra.length > 0 || !(combo || state.settings.autoReturn);
}

function currentLines() {
  if (ui.kind === 'address') return addressLines(readAddressForm(), state.settings.usps);
  if (ui.kind === 'return') return addressLines(state.settings.returnAddress, state.settings.usps);
  return $('#t-text').value.split('\n').map((l) => l.trim()).filter(Boolean);
}

function renderPreview() {
  const lines = currentLines();
  const emoji = $('#emoji').value.trim();
  const mode = $('#emoji-mode').value;
  const sp = spec();
  const box = $('#live-preview');
  box.style.aspectRatio = `${sp.w} / ${sp.h}`;
  const from = ui.kind === 'address' && useCombo() ? returnLines() : [];
  box.classList.toggle('combo', from.length > 0);
  if (from.length) {
    box.innerHTML = `<div class="lp-from">${from.map((l) => `<div>${esc(l)}</div>`).join('')}</div>
      <div class="lp-to">${lines.map((l) => `<div>${esc(l)}</div>`).join('') || '<span class="muted">To address</span>'}</div>
      ${emoji ? `<span class="lp-corner ${mode === 'color' ? 'emoji-color' : 'emoji-silhouette'}">${esc(emoji)}</span>` : ''}`;
    return;
  }
  box.innerHTML = `${emoji ? `<span class="${mode === 'color' ? 'emoji-color' : 'emoji-silhouette'}" style="font-size:28px">${esc(emoji)}</span>` : ''}
    <div class="lp-lines">${lines.map((l) => `<div>${esc(l)}</div>`).join('') || '<span class="muted">Preview</span>'}</div>`;
}

function renderAll() {
  renderSpecSelect();
  renderSheetSelect();
  renderMap();
  renderQueue();
  renderTabs();
  renderPreview();
}

/* ---------- Forms ---------- */
function readAddressForm() {
  return {
    name: $('#a-name').value.trim(), line1: $('#a-line1').value.trim(), line2: $('#a-line2').value.trim(),
    city: $('#a-city').value.trim(), state: $('#a-state').value.trim(), zip: $('#a-zip').value.trim(),
  };
}
function fillAddressForm(a) {
  $('#a-name').value = a.name || ''; $('#a-line1').value = a.line1 || ''; $('#a-line2').value = a.line2 || '';
  $('#a-city').value = a.city || ''; $('#a-state').value = a.state || ''; $('#a-zip').value = a.zip || '';
  ui.kind = 'address';
  renderTabs(); renderPreview();
}
function clearAddressForm() { fillAddressForm(emptyAddress()); }

function addToQueue(kind, lines, copies = 1, extra = {}) {
  const emoji = $('#emoji').value.trim();
  const emojiMode = $('#emoji-mode').value;
  for (let i = 0; i < copies; i++) {
    state.queue.push({ id: `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`, kind, lines, emoji, emojiMode, ...extra });
  }
  logAction(state, 'add-label', { kind, copies, emoji: Boolean(emoji) });
  persist();
}

/* ---------- Printing ---------- */
const IN = (v) => `${v.toFixed(4)}in`;

function geometry(sp, prof, i) {
  const s = (prof.scale || 100) / 100;
  const r = Math.floor(i / sp.cols), c = i % sp.cols;
  return {
    x: (sp.left + c * sp.hPitch) * s + (prof.offsetX || 0) / 25.4,
    y: (sp.top + r * sp.vPitch) * s + (prof.offsetY || 0) / 25.4,
    w: sp.w * s,
    h: sp.h * s,
  };
}

function comboHTML(sp, g, item) {
  const padY = 0.14, padX = 0.18;
  const toPt = sp.fontPt * 0.9;
  const fromPt = Math.max(7, sp.fontPt * 0.6);
  const indent = g.w * 0.3;
  const emojiSize = Math.min(g.h * 0.28, 0.55);
  const emoji = item.emoji
    ? `<span class="pemoji-corner ${item.emojiMode === 'color' ? 'emoji-color' : 'emoji-silhouette'}" style="top:${IN(padY)};right:${IN(padX)};font-size:${IN(emojiSize)}">${esc(item.emoji)}</span>`
    : '';
  const fromStyle = `font-size:${fromPt}pt${item.emoji ? `;margin-right:${IN(emojiSize + 0.15)}` : ''}`;
  return `<div class="plabel combo" style="left:${IN(g.x)};top:${IN(g.y)};width:${IN(g.w)};height:${IN(g.h)};padding:${IN(padY)} ${IN(padX)}">
    <div class="pcombo">
      <div class="pfrom" data-pt="${fromPt}" style="${fromStyle}">${item.fromLines.map((l) => `<div>${esc(l)}</div>`).join('')}</div>
      <div class="pto" data-pt="${toPt}" style="font-size:${toPt}pt;margin-left:${IN(indent)}">${item.lines.map((l) => `<div>${esc(l)}</div>`).join('')}</div>
    </div>${emoji}</div>`;
}

function labelHTML(sp, g, item) {
  if (item.fromLines && item.fromLines.length) return comboHTML(sp, g, item);
  const padX = sp.w >= 3 ? 0.3 : 0.08;
  const padY = sp.h >= 1.5 ? 0.15 : 0.05;
  const emojiSize = Math.min(g.h * 0.45, 0.9);
  const isReturn = item.kind === 'return';
  const pt = sp.fontPt * (isReturn && sp.h >= 1 ? 0.85 : 1);
  const emoji = item.emoji
    ? `<span class="pemoji ${item.emojiMode === 'color' ? 'emoji-color' : 'emoji-silhouette'}" style="font-size:${IN(emojiSize)};width:${IN(emojiSize * 1.2)};margin-right:${IN(0.12)}">${esc(item.emoji)}</span>`
    : '';
  return `<div class="plabel" style="left:${IN(g.x)};top:${IN(g.y)};width:${IN(g.w)};height:${IN(g.h)};padding:${IN(padY)} ${IN(padX)}">
    ${emoji}<div class="ptext" data-pt="${pt}" style="font-size:${pt}pt">${item.lines.map((l) => `<div>${esc(l)}</div>`).join('')}</div></div>`;
}

function fitCombos(root) {
  root.querySelectorAll('.pcombo').forEach((c) => {
    const from = c.querySelector('.pfrom');
    const to = c.querySelector('.pto');
    const f0 = parseFloat(from.dataset.pt);
    const t0 = parseFloat(to.dataset.pt);
    const fits = () => c.scrollHeight <= c.clientHeight + 1
      && from.scrollWidth <= from.clientWidth + 1 && to.scrollWidth <= to.clientWidth + 1;
    let k = 1;
    while (!fits() && k > 0.5) {
      k -= 0.05;
      from.style.fontSize = `${Math.max(6, f0 * k)}pt`;
      to.style.fontSize = `${t0 * k}pt`;
    }
  });
}

function fitText(root) {
  fitCombos(root);
  root.querySelectorAll('.ptext').forEach((el) => {
    let pt = parseFloat(el.dataset.pt);
    const box = el.parentElement;
    const avail = () => box.clientHeight - parseFloat(getComputedStyle(box).paddingTop) * 2;
    const availW = () => box.clientWidth - parseFloat(getComputedStyle(box).paddingLeft) * 2 - (el.previousElementSibling ? el.previousElementSibling.offsetWidth + 10 : 0);
    el.style.whiteSpace = 'nowrap';
    while (pt > 5 && (el.scrollHeight > avail() + 1 || el.scrollWidth > availW() + 1)) {
      pt -= 0.5;
      el.style.fontSize = `${pt}pt`;
    }
  });
}

function sheetMark(sp, sheet, prof) {
  if (!state.settings.printSheetId) return '';
  const y = Math.max(0.2, sp.top * 0.45) + (prof.offsetY || 0) / 25.4;
  return `<div class="pmark" style="left:0.5in;top:${IN(y)}">Peel · Sheet ${esc(sheet.letter)} · Avery ${sp.id} · ${localDate()}</div>`;
}

function buildPrint(assignments, sheet) {
  const sp = spec();
  const prof = profile();
  const root = $('#print-root');
  root.innerHTML = `<div class="page">${sheetMark(sp, sheet, prof)}${assignments.map((a) => labelHTML(sp, geometry(sp, prof, a.cell), a.item)).join('')}</div>`;
  fitText(root);
}

function buildCalibration() {
  const sp = spec();
  const prof = profile();
  const root = $('#print-root');
  let cells = '';
  for (let i = 0; i < sp.cols * sp.rows; i++) {
    const g = geometry(sp, prof, i);
    cells += `<div class="calib" style="left:${IN(g.x)};top:${IN(g.y)};width:${IN(g.w)};height:${IN(g.h)}">
      <div class="cross-h"></div><div class="cross-v"></div><div class="cnum">${i + 1}</div></div>`;
  }
  const s = (prof.scale || 100) / 100;
  root.innerHTML = `<div class="page">
    <div class="pmark" style="left:0.5in;top:0.2in;font-size:8pt;color:#000">TOP EDGE: feed this edge first. Brother manual slot: printed side UP. Avery ${sp.id} calibration · offsets ${prof.offsetX} mm right, ${prof.offsetY} mm down, scale ${prof.scale}%</div>
    <div class="ruler" style="left:5.5in;top:0.36in;width:${IN(2 * s)}"></div>
    <div class="pmark" style="left:5.5in;top:0.38in">This line should measure exactly 2.00 in</div>
    ${cells}</div>`;
}

async function doPrint() {
  const sheet = activeSheet(state);
  const { assignments } = plan(sheet);
  if (!assignments.length) {
    toast(state.queue.length ? 'No free labels on this sheet. Start a new sheet.' : 'Add a label first.');
    return;
  }
  buildPrint(assignments, sheet);
  ui.lastPrint = { sheetId: sheet.id, cells: assignments.map((a) => a.cell), itemIds: assignments.map((a) => a.item.id) };
  logAction(state, 'print', { spec: sheet.specId, count: assignments.length, cells: ui.lastPrint.cells });
  persist();
  await document.fonts.ready;
  window.print();
  setTimeout(() => openDlg('#dlg-after'), 300);
}

function afterPrint(result) {
  const lp = ui.lastPrint;
  if (!lp) return;
  const sheet = state.sheets.find((s) => s.id === lp.sheetId);
  if (result === 'yes' && sheet) {
    lp.cells.forEach((c) => { sheet.cells[c] = 'used'; });
    state.queue = state.queue.filter((q) => !lp.itemIds.includes(q.id));
    ui.picked.clear();
    logAction(state, 'print-ok', { count: lp.cells.length });
    toast(`Marked ${lp.cells.length} used. ${freeCount(sheet)} left on Sheet ${sheet.letter}.`);
  } else if (result === 'no') {
    logAction(state, 'print-off', { count: lp.cells.length });
    openFeedback('bug', 'Labels printed in the wrong place', 'Describe what was off (too high/low/left/right, by about how much). Tip: Settings > Print calibration page helps fix offsets.');
    $('#fb-diag').checked = true;
    $('#fb-history').checked = true;
    updateFeedbackPreview();
  } else {
    logAction(state, 'print-skip', {});
  }
  ui.lastPrint = null;
  persist();
  renderAll();
}

/* ---------- Feedback (GitHub issue, opt-in data) ---------- */
function diagnostics() {
  const sp = spec();
  const prof = profile();
  const sheet = activeSheet(state);
  return {
    app: `Peel ${VERSION}`,
    browser: navigator.userAgent,
    installed: window.matchMedia('(display-mode: standalone)').matches,
    screen: `${window.screen.width}x${window.screen.height} @${window.devicePixelRatio}`,
    label: `Avery ${sp.id}`,
    printer: state.settings.printerId,
    offsets: `${prof.offsetX} mm right, ${prof.offsetY} mm down, scale ${prof.scale}%`,
    sheet: `${freeCount(sheet)} of ${sheet.cells.length} free`,
    contactPicker: 'contacts' in navigator && 'ContactsManager' in window,
  };
}

function feedbackBody() {
  const parts = [$('#fb-body').value.trim() || '(no description)'];
  if ($('#fb-diag').checked) {
    parts.push('\n### Diagnostics\n' + Object.entries(diagnostics()).map(([k, v]) => `- ${k}: ${v}`).join('\n'));
  }
  if ($('#fb-history').checked) {
    parts.push('\n### Recent actions\n```\n' + state.history.slice(-50).map((h) => JSON.stringify(h)).join('\n') + '\n```');
  }
  return parts.join('\n');
}

// Feedback goes to the developer through a form (no account) when one is configured,
// or as a GitHub issue. Reply email is included only if the person asks for follow-up.
function fbDest() {
  if (!CONFIG.feedbackFormId) return 'github';
  const r = document.querySelector('input[name="fb-dest"]:checked');
  return r ? r.value : 'form';
}
function replyEmail() {
  return fbDest() === 'form' && $('#fb-notify').checked ? $('#fb-email').value.trim() : '';
}

function updateFeedbackPreview() {
  const dest = fbDest();
  const email = replyEmail();
  $('#fb-dest-wrap').hidden = !CONFIG.feedbackFormId;
  $('#fb-reply-wrap').hidden = dest !== 'form';
  $('#fb-email-wrap').hidden = !$('#fb-notify').checked;
  $('#btn-fb-send').textContent = dest === 'form' ? 'Send' : 'Open in GitHub';
  $('#fb-note').textContent = dest === 'form'
    ? 'Sent privately to Peel\'s developer. Your email is shared only if you ask for a reply.'
    : "This opens a GitHub issue you can edit before submitting. Add photos or screenshots there. GitHub notifies you when it's updated or closed.";
  $('#fb-preview').textContent = `Title: ${$('#fb-title').value}\n\n${feedbackBody()}${email ? `\n\nReply to: ${email}` : ''}`;
  $$('.seg-btn[data-fb]').forEach((b) => b.setAttribute('aria-checked', String(b.dataset.fb === ui.fbKind)));
}

function openFeedback(kind = 'bug', title = '', body = '') {
  ui.fbKind = kind;
  $('#fb-title').value = title;
  $('#fb-body').value = body;
  $('#fb-diag').checked = kind === 'bug';
  $('#fb-history').checked = false;
  updateFeedbackPreview();
  openDlg('#dlg-feedback');
}

async function sendFeedback() {
  const title = $('#fb-title').value.trim() || (ui.fbKind === 'bug' ? 'Problem report' : 'Feature idea');
  let body = feedbackBody();
  if (body.length > 6000) body = body.slice(0, 6000) + '\n…(trimmed)';
  if (fbDest() === 'form') {
    const email = replyEmail();
    try {
      await submitForm(CONFIG.feedbackFormId, {
        _subject: `Peel ${ui.fbKind === 'bug' ? 'problem' : 'idea'}: ${title}`,
        kind: ui.fbKind,
        title,
        message: body,
        app: `Peel ${VERSION}`,
        wantsReply: Boolean(email),
        ...(email ? { email } : {}),
      });
      logAction(state, 'feedback', { kind: ui.fbKind, via: 'form', reply: Boolean(email) });
      persist();
      showInfo('Sent', email
        ? "<p>Thanks. Peel's developer will email you when it's fixed or if more information is needed.</p>"
        : "<p>Thanks. Your report went straight to Peel's developer.</p>");
    } catch (err) {
      logAction(state, 'feedback-failed', { via: 'form', error: err.message });
      persist();
      showInfo('Not sent', '<p>Your feedback did not go through. Check your connection and try again, or send it as a GitHub issue.</p>', {
        label: 'Open in GitHub',
        run: () => window.open(`${ISSUES_URL}?${new URLSearchParams({ title, body, labels: ui.fbKind === 'bug' ? 'bug' : 'enhancement' })}`, '_blank', 'noopener'),
      });
    }
    return;
  }
  const url = `${ISSUES_URL}?${new URLSearchParams({ title, body, labels: ui.fbKind === 'bug' ? 'bug' : 'enhancement' })}`;
  logAction(state, 'feedback', { kind: ui.fbKind });
  persist();
  window.open(url, '_blank', 'noopener');
}

/* ---------- Settings ---------- */
function openSettings() {
  const prof = profile();
  $('#s-printer').innerHTML = Object.values(PRINTERS).map((p) =>
    `<option value="${p.id}" ${p.id === state.settings.printerId ? 'selected' : ''}>${esc(p.name)}</option>`).join('');
  $('#s-offx').value = prof.offsetX;
  $('#s-offy').value = prof.offsetY;
  $('#s-scale').value = prof.scale;
  $('#s-nick').value = state.settings.nicknames[state.settings.specId] || '';
  $('#s-usps').checked = state.settings.usps;
  $('#s-sheetid').checked = state.settings.printSheetId;
  const r = state.settings.returnAddress;
  $('#r-name').value = r.name; $('#r-line1').value = r.line1; $('#r-line2').value = r.line2;
  $('#r-city').value = r.city; $('#r-state').value = r.state; $('#r-zip').value = r.zip;
  $('#app-version').textContent = VERSION;
  openDlg('#dlg-settings');
}

function saveSettings() {
  state.settings.printerId = $('#s-printer').value;
  if (!state.profiles[state.settings.printerId]) state.profiles[state.settings.printerId] = { offsetX: 0, offsetY: 0, scale: 100 };
  const prof = profile();
  const num = (v, d) => (Number.isFinite(parseFloat(v)) ? parseFloat(v) : d);
  prof.offsetX = num($('#s-offx').value, 0);
  prof.offsetY = num($('#s-offy').value, 0);
  prof.scale = Math.min(110, Math.max(90, num($('#s-scale').value, 100)));
  const nick = $('#s-nick').value.trim();
  if (nick) state.settings.nicknames[state.settings.specId] = nick; else delete state.settings.nicknames[state.settings.specId];
  state.settings.usps = $('#s-usps').checked;
  state.settings.printSheetId = $('#s-sheetid').checked;
  state.settings.returnAddress = {
    name: $('#r-name').value.trim(), line1: $('#r-line1').value.trim(), line2: $('#r-line2').value.trim(),
    city: $('#r-city').value.trim(), state: $('#r-state').value.trim(), zip: $('#r-zip').value.trim(),
  };
  logAction(state, 'settings', { printer: state.settings.printerId, offsetX: prof.offsetX, offsetY: prof.offsetY, scale: prof.scale });
  persist();
  renderAll();
}

function exportBackup() {
  const blob = new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = `peel-backup-${localDate()}.json`;
  document.body.appendChild(a);
  a.click();
  setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1000);
}

/* ---------- Contacts & sharing ---------- */
/* ---------- Emoji picker (emoji-picker-element, loaded on first use) ---------- */
let pickerModule = null;

function setEmoji(u) {
  $('#emoji').value = u || '';
  $('#btn-emoji').textContent = u || 'Choose…';
  $('#btn-emoji').setAttribute('aria-label', u ? `Emoji ${u}. Change` : 'Choose an emoji');
  $('#btn-emoji-clear').hidden = !u;
  if ($('#dlg-emoji').open) $('#dlg-emoji').close();
  renderPreview();
}

async function openEmojiPicker() {
  openDlg('#dlg-emoji');
  const host = $('#emoji-host');
  const existing = host.querySelector('emoji-picker');
  if (existing) {
    const search = existing.shadowRoot && existing.shadowRoot.querySelector('input[type="search"]');
    if (search) { search.value = ''; search.dispatchEvent(new Event('input')); setTimeout(() => search.focus(), 50); }
    return;
  }
  $('#emoji-fallback').hidden = true;
  try {
    if (!pickerModule) pickerModule = import(EMOJI_PICKER_URL);
    await pickerModule;
    const picker = document.createElement('emoji-picker');
    picker.addEventListener('emoji-click', (e) => {
      setEmoji(e.detail.unicode || (e.detail.emoji && e.detail.emoji.unicode) || '');
      logAction(state, 'emoji-picked', {});
      persist();
    });
    host.innerHTML = '';
    host.appendChild(picker);
    setTimeout(() => {
      const search = picker.shadowRoot && picker.shadowRoot.querySelector('input[type="search"]');
      if (search) search.focus();
    }, 150);
  } catch (err) {
    pickerModule = null;
    $('#emoji-loading').hidden = true;
    $('#emoji-fallback').hidden = false;
    logAction(state, 'emoji-picker-error', { error: err.name });
    persist();
  }
}

const PICK_FLAG = 'peel.picking';
const chromeMajor = () => ((navigator.userAgent.match(/Chrome\/(\d+)/) || [])[1] || '');

// A message that stays until dismissed (toasts can hide behind the picker).
function showInfo(title, html, alt = null) {
  $('#info-h').textContent = title;
  $('#info-body').innerHTML = html;
  const altBtn = $('#btn-info-alt');
  altBtn.hidden = !alt;
  if (alt) altBtn.textContent = alt.label;
  showInfo.onAlt = alt ? alt.run : null;
  openDlg('#dlg-info');
}

const SHARE_STEPS = `<ol>
  <li>Open the <strong>Contacts</strong> app and tap the person.</li>
  <li>Tap <strong>Share</strong>.</li>
  <li>Choose <strong>Peel</strong>. If asked for a format, choose <strong>vCard file</strong>; text works too.</li>
</ol>
<p class="muted">Peel opens with the address filled in. Check it, then Add to sheet.</p>`;

function pickerKnownBroken() {
  const b = state.settings.pickerBroken;
  return Boolean(b && b.chrome === chromeMajor());
}

function renderContactButton() {
  const btn = $('#btn-contact');
  btn.textContent = pickerKnownBroken() ? 'From Contacts…' : 'Pick a contact';
}

function showShareHelp(reason) {
  const intro = reason === 'broken'
    ? "<p>Chrome's contact picker on this phone isn't sending contacts back to Peel. It answers before you finish choosing. Use Share instead:</p>"
    : '<p>To fill an address from your contacts:</p>';
  showInfo('Add an address from Contacts', intro + SHARE_STEPS, {
    label: 'Try the picker anyway',
    run: () => pickContact(true),
  });
}

function onContactButton() {
  if (pickerKnownBroken()) showShareHelp('known');
  else pickContact();
}

// Field names (never values) that came back from the picker, for troubleshooting.
function describePick(c) {
  const ad = firstPickedAddress(c);
  const names = c && c.name;
  return {
    nameType: Array.isArray(names) ? `array(${names.length})` : typeof names,
    addressType: c && c.address ? (Array.isArray(c.address) ? `array(${c.address.length})` : typeof c.address) : 'none',
    addressFields: ad ? ADDRESS_FIELDS.filter((k) => { try { const v = ad[k]; return v && (!Array.isArray(v) || v.length); } catch (e) { return false; } }) : [],
  };
}

async function pickContact(force = false) {
  const t0 = Date.now();
  let props = ['name', 'address'];
  try {
    const supported = await navigator.contacts.getProperties();
    props = props.filter((p) => supported.includes(p));
    if (!props.includes('address')) toast("This phone's contact picker can't share addresses; only the name will fill in.", 4000);
  } catch (e) { /* use defaults */ }
  try { localStorage.setItem(PICK_FLAG, String(Date.now())); } catch (e) { /* ignore */ }
  logAction(state, 'contact-pick-start', { props, installed: window.matchMedia('(display-mode: standalone)').matches });
  persist();
  ui.pickPending = Date.now();
  let contacts;
  try {
    contacts = await navigator.contacts.select(props, { multiple: false });
    ui.pickPending = 0;
  } catch (e) {
    ui.pickPending = 0;
    localStorage.removeItem(PICK_FLAG);
    logAction(state, 'contact-error', { error: e.name, message: String(e.message).slice(0, 120) });
    persist();
    showInfo('The contact picker failed', `<p>Chrome reported: ${esc(e.name)}.</p><p>Use Share instead:</p>${SHARE_STEPS}`);
    return;
  }
  localStorage.removeItem(PICK_FLAG);
  if (!contacts || !contacts.length) {
    const ms = Date.now() - t0;
    logAction(state, 'contact-empty-result', { type: Array.isArray(contacts) ? 'array' : typeof contacts, length: contacts ? contacts.length : null, ms, force });
    if (ms < 2500) {
      // Answered before a person could choose: Chrome's picker is broken on this device.
      state.settings.pickerBroken = { chrome: chromeMajor(), at: localDate() };
      persist();
      renderContactButton();
      showShareHelp('broken');
    } else {
      persist();
      toast('No contact chosen.');
    }
    return;
  }
  const c = contacts[0];
  const a = fromContactPicker(c);
  const filled = Object.keys(a).filter((k) => a[k]);
  logAction(state, 'contact-picked', { ...describePick(c), filled });
  persist();
  fillAddressForm(a);
  if (!filled.length) {
    showInfo('The contact came back empty', `<p>Use Share instead:</p>${SHARE_STEPS}`);
  } else if (!a.line1) {
    toast('Got the name but no street address from that contact.', 4000);
  } else {
    toast('Filled in from your contact. Check it, then Add to sheet.');
  }
}

// If the picker closes but its promise never settles, record it.
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState !== 'visible' || !ui.pickPending) return;
  const started = ui.pickPending;
  setTimeout(() => {
    if (ui.pickPending === started) {
      logAction(state, 'contact-pick-hung', { waitedMs: Date.now() - started });
      persist();
      showInfo('The contact picker closed without sending anything back', `<p>Use Share instead:</p>${SHARE_STEPS}`);
    }
  }, 4000);
});

// If Android restarted Peel while the picker was open, the result is lost. Say so.
function checkLostPick() {
  let t = 0;
  try { t = Number(localStorage.getItem(PICK_FLAG) || 0); localStorage.removeItem(PICK_FLAG); } catch (e) { /* ignore */ }
  if (t && Date.now() - t < 5 * 60 * 1000) {
    logAction(state, 'contact-lost-reload', {});
    persist();
    showInfo('The contact was lost', `<p>Android restarted Peel while the contact picker was open. Use Share instead:</p>${SHARE_STEPS}`);
  }
}

async function pasteAddress() {
  let text = '';
  try { text = await navigator.clipboard.readText(); } catch (e) { /* permission denied */ }
  if (!text) text = prompt('Paste the address here:') || '';
  if (!text.trim()) return;
  fillAddressForm(/BEGIN:VCARD/i.test(text) ? parseVCard(text) : parseAddressText(text));
}

async function consumeShare() {
  const params = new URLSearchParams(location.search);
  let text = '';
  if (params.has('shared')) {
    try {
      const cache = await caches.open('peel-share');
      const res = await cache.match('shared');
      if (res) {
        const data = await res.json();
        text = data.vcard || [data.title, data.text].filter(Boolean).join('\n');
        await cache.delete('shared');
      }
    } catch (e) { console.warn(e); }
  } else if (params.has('text') || params.has('title')) {
    text = [params.get('title'), params.get('text')].filter(Boolean).join('\n');
  }
  if (text) {
    fillAddressForm(/BEGIN:VCARD/i.test(text) ? parseVCard(text) : parseAddressText(text));
    toast('Address filled in from what you shared. Check it, then Add to sheet.');
    logAction(state, 'share-received', {});
    persist();
  }
  if ([...params.keys()].length) history.replaceState(null, '', location.pathname);
}

/* ---------- Events ---------- */
function bind() {
  $('#spec-select').addEventListener('change', (e) => {
    state.settings.specId = e.target.value;
    ui.picked.clear();
    logAction(state, 'spec', { spec: e.target.value });
    persist(); renderAll();
  });
  $('#sheet-select').addEventListener('change', (e) => {
    state.activeSheet[state.settings.specId] = e.target.value;
    ui.picked.clear();
    persist(); renderAll();
  });
  $('#btn-new-sheet').addEventListener('click', () => {
    const s = newSheet(state, state.settings.specId);
    ui.picked.clear();
    logAction(state, 'new-sheet', { spec: s.specId });
    persist(); renderAll();
    toast(`Started Sheet ${s.letter}.`);
  });
  $$('.seg-btn[data-mode]').forEach((b) => b.addEventListener('click', () => { ui.tapMode = b.dataset.mode; renderMap(); }));
  $('#sheet-map').addEventListener('click', (e) => {
    const btn = e.target.closest('[data-cell]');
    if (!btn) return;
    const i = Number(btn.dataset.cell);
    const sheet = activeSheet(state);
    if (ui.tapMode === 'mark') {
      sheet.cells[i] = sheet.cells[i] === 'used' ? 'free' : 'used';
      ui.picked.delete(i);
      logAction(state, 'cell-toggle', { cell: i, to: sheet.cells[i] });
      persist();
    } else if (sheet.cells[i] === 'free') {
      if (ui.picked.has(i)) ui.picked.delete(i); else ui.picked.add(i);
    } else {
      toast('That label is marked used. Switch to "mark used / free" to change it.');
    }
    renderSheetSelect(); renderMap(); renderQueue();
  });

  $$('.tab').forEach((t) => t.addEventListener('click', () => { ui.kind = t.dataset.kind; renderTabs(); renderPreview(); }));
  ['#a-name', '#a-line1', '#a-line2', '#a-city', '#a-state', '#a-zip', '#t-text', '#emoji-mode']
    .forEach((s) => $(s).addEventListener('input', renderPreview));
  $('#emoji-mode').value = state.settings.emojiMode;
  $('#emoji-mode').addEventListener('change', (e) => { state.settings.emojiMode = e.target.value; persist(); renderPreview(); });

  $('#btn-add').addEventListener('click', () => {
    const lines = currentLines();
    if (!lines.length) { toast(ui.kind === 'return' ? 'Save a return address in Settings first.' : 'Type something first.'); return; }
    const copies = Math.max(1, Math.min(80, parseInt($('#copies').value, 10) || 1));
    const ret = returnLines();
    let msg = `Added ${copies > 1 ? copies + ' labels' : 'label'}.`;
    if (ui.kind === 'address' && useCombo() && ret.length) {
      addToQueue('address', lines, copies, { fromLines: ret });
      msg = `Added ${copies > 1 ? copies + ' labels' : 'label'} with your return address on it.`;
    } else {
      addToQueue(ui.kind, lines, copies);
      if (ui.kind === 'address' && state.settings.autoReturn && ret.length) {
        addToQueue('return', ret, copies);
        msg = `Added ${copies > 1 ? copies + ' address and ' + copies + ' return labels' : 'address and return labels'}.`;
      }
    }
    if (ui.kind === 'address' && (useCombo() || state.settings.autoReturn) && !ret.length) {
      msg = 'Added. Save your return address in Settings to include it automatically.';
    }
    if (ui.kind === 'address') clearAddressForm();
    if (ui.kind === 'text') $('#t-text').value = '';
    $('#copies').value = 1;
    renderAll();
    toast(msg, 3500);
  });
  $('#a-autoreturn').addEventListener('change', (e) => {
    state.settings.autoReturn = e.target.checked;
    logAction(state, 'auto-return', { on: e.target.checked });
    persist(); renderTabs();
  });
  $('#a-combo').addEventListener('change', (e) => {
    state.settings.combineFromTo = e.target.checked;
    logAction(state, 'combine-from-to', { on: e.target.checked });
    persist(); renderTabs(); renderPreview();
  });
  $('#btn-return-setup').addEventListener('click', openSettings);

  $('#queue-list').addEventListener('click', (e) => {
    const b = e.target.closest('[data-remove]');
    if (!b) return;
    state.queue.splice(Number(b.dataset.remove), 1);
    persist(); renderAll();
  });
  $('#btn-clear-queue').addEventListener('click', () => { state.queue = []; persist(); renderAll(); });

  // Print flow: show loading steps first, then print.
  const showLoad = (forPrint) => {
    const p = PRINTERS[state.settings.printerId] || PRINTERS.generic;
    $('#load-printer').textContent = `${p.name} · ${specLabel(state.settings.specId)}`;
    $('#load-steps').innerHTML = p.steps.map((s) => `<li>${esc(s)}</li>`).join('');
    $('#load-note').textContent = p.note;
    $('#btn-load-print').hidden = !forPrint;
    $('#btn-load-close').textContent = forPrint ? 'Cancel' : 'Close';
    openDlg('#dlg-load');
  };
  $('#btn-print').addEventListener('click', () => {
    if (!state.queue.length) { toast('Add a label first.'); return; }
    showLoad(true);
  });
  $('#btn-howto').addEventListener('click', () => showLoad(false));
  $('#dlg-load').addEventListener('close', () => { if ($('#dlg-load').returnValue === 'print') doPrint(); });
  $('#dlg-after').addEventListener('close', () => afterPrint($('#dlg-after').returnValue));

  $('#btn-settings').addEventListener('click', openSettings);
  $('#dlg-settings').addEventListener('close', () => { if ($('#dlg-settings').returnValue !== 'restored') saveSettings(); });
  $('#btn-edit-return').addEventListener('click', openSettings);
  $('#btn-calibrate').addEventListener('click', async () => {
    saveSettings();
    buildCalibration();
    logAction(state, 'calibration-print', {});
    persist();
    await document.fonts.ready;
    window.print();
  });
  $('#btn-export').addEventListener('click', exportBackup);
  $('#file-import').addEventListener('change', async (e) => {
    const f = e.target.files[0];
    if (!f) return;
    try {
      const next = importState(await f.text());
      if (!confirm('Replace the sheets and settings on this device with the backup?')) return;
      state = next;
      persist();
      $('#dlg-settings').close('restored');
      renderAll();
      toast('Backup restored.');
    } catch (err) {
      toast('That file is not a Peel backup.');
    }
    e.target.value = '';
  });

  $('#btn-feedback').addEventListener('click', () => openFeedback('bug'));
  $$('.seg-btn[data-fb]').forEach((b) => b.addEventListener('click', () => { ui.fbKind = b.dataset.fb; updateFeedbackPreview(); }));
  ['#fb-title', '#fb-body', '#fb-diag', '#fb-history', '#fb-email'].forEach((s) => $(s).addEventListener('input', updateFeedbackPreview));
  ['#fb-diag', '#fb-history', '#fb-notify'].forEach((s) => $(s).addEventListener('change', updateFeedbackPreview));
  $$('input[name="fb-dest"]').forEach((r) => r.addEventListener('change', updateFeedbackPreview));
  $('#feedback-form').addEventListener('submit', (e) => {
    // Asking for a reply needs a valid email before the dialog closes.
    if (e.submitter && e.submitter.value === 'send' && fbDest() === 'form' && $('#fb-notify').checked
      && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test($('#fb-email').value.trim())) {
      e.preventDefault();
      $('#fb-email').setCustomValidity('Enter an email address so we can reply, or untick the box.');
      $('#fb-email').reportValidity();
    }
  });
  $('#fb-email').addEventListener('input', () => $('#fb-email').setCustomValidity(''));
  $('#dlg-feedback').addEventListener('close', () => { if ($('#dlg-feedback').returnValue === 'send') sendFeedback(); });

  if ('contacts' in navigator && 'ContactsManager' in window) {
    $('#btn-contact').hidden = false;
    $('#btn-contact').addEventListener('click', onContactButton);
    renderContactButton();
    // A new Chrome version gets a fresh chance with the picker.
    if (state.settings.pickerBroken && !pickerKnownBroken()) { delete state.settings.pickerBroken; persist(); renderContactButton(); }
  }
  $('#btn-paste').addEventListener('click', pasteAddress);
  $('#dlg-info').addEventListener('close', () => {
    if ($('#dlg-info').returnValue === 'alt' && showInfo.onAlt) showInfo.onAlt();
  });

  $('#btn-emoji').addEventListener('click', openEmojiPicker);
  $('#btn-emoji-clear').addEventListener('click', () => setEmoji(''));
  $('#btn-emoji-close').addEventListener('click', () => $('#dlg-emoji').close());
  $('#btn-emoji-use').addEventListener('click', () => setEmoji($('#emoji-typed').value.trim()));
}

/* ---------- Start ---------- */
bind();
renderAll();
checkLostPick();
consumeShare();
$('#ver').textContent = `v${VERSION}`;

// Updates: an installed app can stay open for days. Check for a new version whenever
// Peel comes to the foreground, and offer a one-tap reload when one is ready.
if ('serviceWorker' in navigator && location.protocol === 'https:') {
  const hadController = Boolean(navigator.serviceWorker.controller);
  navigator.serviceWorker.register('sw.js').then((reg) => {
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'visible') reg.update().catch(() => {});
    });
  }).catch((e) => console.warn('SW', e));
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (hadController) $('#update-bar').hidden = false;
  });
  $('#btn-reload').addEventListener('click', () => location.reload());
}

// Exposed for tests only.
window.__peel = { state: () => state, plan, buildPrint, buildCalibration, geometry, SPECS };
