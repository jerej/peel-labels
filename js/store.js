// Local-only storage. No account, no server. One JSON blob in localStorage.
import { DEFAULT_SPEC, SPECS } from './specs.js';
import { emptyAddress } from './address.js';

const KEY = 'peel.v1';
const HISTORY_MAX = 50;

export function defaultState() {
  return {
    schema: 1,
    settings: {
      specId: DEFAULT_SPEC,
      printerId: 'brother-mfc-l3750cdw',
      usps: true,
      printSheetId: true,
      autoReturn: true,
      combineFromTo: false,
      emojiMode: 'silhouette',
      nicknames: { '18163': 'Shipping 2x4' },
      returnAddress: emptyAddress(),
    },
    profiles: {
      'brother-mfc-l3750cdw': { offsetX: 0, offsetY: 0, scale: 100 },
      generic: { offsetX: 0, offsetY: 0, scale: 100 },
    },
    sheets: [],
    activeSheet: {},
    queue: [],
    history: [],
  };
}

export function loadState() {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return defaultState();
    const s = JSON.parse(raw);
    return mergeDefaults(s);
  } catch (e) {
    console.warn('Peel: could not read saved data, starting fresh', e);
    return defaultState();
  }
}

function mergeDefaults(s) {
  const d = defaultState();
  return {
    ...d, ...s,
    settings: { ...d.settings, ...(s.settings || {}), returnAddress: { ...d.settings.returnAddress, ...((s.settings || {}).returnAddress || {}) } },
    profiles: { ...d.profiles, ...(s.profiles || {}) },
  };
}

export function saveState(state) {
  try {
    localStorage.setItem(KEY, JSON.stringify(state));
  } catch (e) {
    console.warn('Peel: could not save', e);
  }
}

export function importState(json) {
  const s = JSON.parse(json);
  if (!s || typeof s !== 'object' || !s.settings) throw new Error('Not a Peel backup file');
  return mergeDefaults(s);
}

// Action history: event names and non-personal details only.
export function logAction(state, event, detail = {}) {
  state.history.push({ t: new Date().toISOString(), event, ...detail });
  if (state.history.length > HISTORY_MAX) state.history.splice(0, state.history.length - HISTORY_MAX);
}

export function newSheet(state, specId) {
  const spec = SPECS[specId];
  const used = state.sheets.filter((s) => s.specId === specId).map((s) => s.letter);
  let letter = 'A';
  for (let i = 0; i < 26 * 26; i++) {
    const cand = i < 26 ? String.fromCharCode(65 + i) : String.fromCharCode(65 + Math.floor(i / 26) - 1) + String.fromCharCode(65 + (i % 26));
    if (!used.includes(cand)) { letter = cand; break; }
  }
  const sheet = {
    id: `${specId}-${Date.now().toString(36)}`,
    specId,
    letter,
    cells: Array(spec.cols * spec.rows).fill('free'),
    created: new Date().toLocaleDateString('en-CA'),
  };
  state.sheets.push(sheet);
  state.activeSheet[specId] = sheet.id;
  return sheet;
}

export function activeSheet(state) {
  const specId = state.settings.specId;
  let sheet = state.sheets.find((s) => s.id === state.activeSheet[specId] && s.specId === specId);
  if (!sheet) sheet = state.sheets.find((s) => s.specId === specId && s.cells.includes('free'));
  if (!sheet) sheet = newSheet(state, specId);
  state.activeSheet[specId] = sheet.id;
  return sheet;
}

export function freeCount(sheet) {
  return sheet.cells.filter((c) => c === 'free').length;
}
