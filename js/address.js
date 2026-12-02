// Address helpers: USPS-style formatting, parsing pasted text, vCards and
// Contact Picker results. Everything runs on the device; nothing is sent anywhere.

const SUFFIX = {
  STREET: 'ST', AVENUE: 'AVE', ROAD: 'RD', DRIVE: 'DR', LANE: 'LN', COURT: 'CT',
  BOULEVARD: 'BLVD', CIRCLE: 'CIR', PLACE: 'PL', PARKWAY: 'PKWY', HIGHWAY: 'HWY',
  TERRACE: 'TER', TRAIL: 'TRL', SQUARE: 'SQ', EXPRESSWAY: 'EXPY', FREEWAY: 'FWY',
  POINT: 'PT', CROSSING: 'XING', MOUNTAIN: 'MTN', HEIGHTS: 'HTS', CENTER: 'CTR',
  NORTH: 'N', SOUTH: 'S', EAST: 'E', WEST: 'W',
  NORTHEAST: 'NE', NORTHWEST: 'NW', SOUTHEAST: 'SE', SOUTHWEST: 'SW',
  APARTMENT: 'APT', SUITE: 'STE', BUILDING: 'BLDG', FLOOR: 'FL', ROOM: 'RM',
  DEPARTMENT: 'DEPT',
};

const STATES = {
  ALABAMA: 'AL', ALASKA: 'AK', ARIZONA: 'AZ', ARKANSAS: 'AR', CALIFORNIA: 'CA', COLORADO: 'CO',
  CONNECTICUT: 'CT', DELAWARE: 'DE', 'DISTRICT OF COLUMBIA': 'DC', FLORIDA: 'FL', GEORGIA: 'GA',
  HAWAII: 'HI', IDAHO: 'ID', ILLINOIS: 'IL', INDIANA: 'IN', IOWA: 'IA', KANSAS: 'KS',
  KENTUCKY: 'KY', LOUISIANA: 'LA', MAINE: 'ME', MARYLAND: 'MD', MASSACHUSETTS: 'MA',
  MICHIGAN: 'MI', MINNESOTA: 'MN', MISSISSIPPI: 'MS', MISSOURI: 'MO', MONTANA: 'MT',
  NEBRASKA: 'NE', NEVADA: 'NV', 'NEW HAMPSHIRE': 'NH', 'NEW JERSEY': 'NJ', 'NEW MEXICO': 'NM',
  'NEW YORK': 'NY', 'NORTH CAROLINA': 'NC', 'NORTH DAKOTA': 'ND', OHIO: 'OH', OKLAHOMA: 'OK',
  OREGON: 'OR', PENNSYLVANIA: 'PA', 'RHODE ISLAND': 'RI', 'SOUTH CAROLINA': 'SC',
  'SOUTH DAKOTA': 'SD', TENNESSEE: 'TN', TEXAS: 'TX', UTAH: 'UT', VERMONT: 'VT',
  VIRGINIA: 'VA', WASHINGTON: 'WA', 'WEST VIRGINIA': 'WV', WISCONSIN: 'WI', WYOMING: 'WY',
  'PUERTO RICO': 'PR',
};

export function emptyAddress() {
  return { name: '', line1: '', line2: '', city: '', state: '', zip: '' };
}

function uspsLine(s) {
  let t = (s || '').toUpperCase();
  t = t.replace(/\bP\.?\s*O\.?\s*BOX\b/g, 'PO BOX');
  t = t.replace(/[.,]/g, ' ');
  t = t.split(/\s+/).filter(Boolean).map((w) => SUFFIX[w] || w).join(' ');
  return t;
}

function stateCode(s) {
  const t = (s || '').trim().toUpperCase().replace(/\./g, '');
  return STATES[t] || t;
}

// Returns the printable lines for an address.
export function addressLines(a, usps) {
  const lines = [];
  if (usps) {
    if (a.name) lines.push(a.name.toUpperCase().replace(/[.,]/g, ''));
    if (a.line1) lines.push(uspsLine(a.line1));
    if (a.line2) lines.push(uspsLine(a.line2));
    const last = [a.city && a.city.toUpperCase().replace(/[.,]/g, ''), stateCode(a.state), a.zip]
      .filter(Boolean).join(' ');
    if (last) lines.push(last.replace(/\s+/g, ' ').trim());
  } else {
    if (a.name) lines.push(a.name);
    if (a.line1) lines.push(a.line1);
    if (a.line2) lines.push(a.line2);
    const cs = [a.city, a.state].filter(Boolean).join(', ');
    const last = [cs, a.zip].filter(Boolean).join(' ');
    if (last) lines.push(last);
  }
  return lines;
}

const LAST_LINE = /^(.*?)[,\s]+([A-Za-z]{2}|[A-Za-z]+(?:\s[A-Za-z]+)?)[,\s]+(\d{5}(?:-\d{4})?)\s*(?:USA|US|United States)?$/i;

// Contacts apps that "share as text" add labels and extra fields, e.g.
//   "Name: Jane Doe", "Mobile: (919) 555-0100", "Email: jane@x.com", "Home: 123 Main St".
// Keep the name and address; drop the rest; strip the labels.
const LABEL_ONLY = /^(name|full name|address|addresses|home|work|other|postal|mailing|contact|contact info|mobile|cell|phone|phones|tel|telephone|email|e-mail|emails|company|organi[sz]ation|note|notes|birthday|website|websites|url|nickname|group|groups)\s*[:：]?$/i;
const DROP_LABEL = /^(mobile|cell|phone|tel|telephone|home phone|work phone|main|fax|pager|email|e-mail|home email|work email|website|url|birthday|anniversary|note|notes|nickname|group|groups|ringtone|job title|title|relationship|im|sip)\b/i;
const KEEP_LABEL = /^(name|full name|address|home address|work address|other address|postal address|mailing address|home|work|other|company|organi[sz]ation)\s*[:：]\s*/i;
const GENERIC_LABEL = /^[A-Za-z][A-Za-z .]{0,24}[:：]\s+/;

export function cleanSharedLines(rawLines) {
  const out = [];
  for (let raw of rawLines) {
    let l = String(raw || '').replace(/\u00a0/g, ' ').trim();
    if (!l) continue;
    if (/^(usa|us|united states( of america)?)$/i.test(l)) continue;
    if (LABEL_ONLY.test(l)) continue;
    if (DROP_LABEL.test(l)) continue;
    if (/@/.test(l) && !/\d{5}/.test(l)) continue;                 // email
    if (/^https?:\/\//i.test(l) || /^www\./i.test(l)) continue;   // web link
    if (/^[+()\d][\d\s().-]{6,}$/.test(l)) continue;             // bare phone number
    if (KEEP_LABEL.test(l)) l = l.replace(KEEP_LABEL, '');
    else if (GENERIC_LABEL.test(l) && !/^\d/.test(l)) l = l.replace(GENERIC_LABEL, '');
    l = l.replace(/\s+/g, ' ').trim();
    if (l && !/^(usa|us|united states( of america)?)$/i.test(l)) out.push(l.replace(/,?\s*(USA|United States( of America)?)$/i, ''));
  }
  return out;
}

// Parse a pasted block like:
//   Jane Doe
//   123 Main St Apt 4
//   Raleigh, NC 27601
export function parseAddressText(text) {
  const a = emptyAddress();
  if (!text) return a;
  let lines = cleanSharedLines(text.split(/\r?\n/));
  // Split "street, city, ST ZIP" (or "name, street, city, ST ZIP") into separate lines.
  lines = lines.flatMap((l) => {
    const parts = l.split(',').map((p) => p.trim()).filter(Boolean);
    if (parts.length >= 3 && LAST_LINE.test(l)) {
      const stZip = parts.pop();
      const city = parts.pop();
      return [...parts, `${city}, ${stZip}`];
    }
    return [l];
  });
  const lastIdx = lines.findIndex((l) => LAST_LINE.test(l));
  if (lastIdx === -1) {
    a.name = lines[0] || '';
    a.line1 = lines[1] || '';
    a.line2 = lines.slice(2).join(' ');
    return a;
  }
  const m = lines[lastIdx].match(LAST_LINE);
  a.city = m[1].replace(/,$/, '').trim();
  a.state = stateCode(m[2]);
  a.zip = m[3];
  const before = lines.slice(0, lastIdx);
  if (before.length >= 3) {
    a.name = before[0]; a.line1 = before[1]; a.line2 = before.slice(2).join(' ');
  } else if (before.length === 2) {
    if (/^\d/.test(before[0]) || /^po box/i.test(before[0])) { a.line1 = before[0]; a.line2 = before[1]; }
    else { a.name = before[0]; a.line1 = before[1]; }
  } else if (before.length === 1) {
    a.line1 = before[0];
  }
  return a;
}

// vCard (2.1/3.0/4.0) reader: FN/N and the first ADR (LABEL as a fallback).
// Android often exports an address that was typed as free text with the whole
// thing ("123 Main St\nRaleigh, NC 27601") in one ADR part and city/state/ZIP
// empty, sometimes quoted-printable encoded. Those are parsed like pasted text
// so the city, state and ZIP land in their own fields (and on their own line).
function decodeQP(v, charset) {
  const bytes = [];
  const s = v.replace(/=\r?\n/g, '');
  for (let i = 0; i < s.length; i++) {
    if (s[i] === '=' && /^[0-9A-F]{2}$/i.test(s.slice(i + 1, i + 3))) { bytes.push(parseInt(s.slice(i + 1, i + 3), 16)); i += 2; } else bytes.push(s.charCodeAt(i) & 0xff);
  }
  try { return new TextDecoder(charset || 'utf-8').decode(new Uint8Array(bytes)); } catch (e) { return String.fromCharCode(...bytes); }
}

// Split on unescaped ';', then unescape each part. "\n" becomes a real line break.
function vParts(v) {
  const out = []; let cur = '';
  for (let i = 0; i < v.length; i++) {
    const ch = v[i];
    if (ch === '\\' && i + 1 < v.length) {
      const nx = v[++i];
      cur += /n/i.test(nx) ? '\n' : nx;
    } else if (ch === ';') { out.push(cur); cur = ''; } else cur += ch;
  }
  out.push(cur);
  return out;
}

function splitLines(v) {
  return String(v || '').split(/\r?\n/).map((l) => l.replace(/\s+/g, ' ').trim()).filter(Boolean);
}

function fromVCardAdr(p) {
  const a = emptyAddress();
  const [pobox, ext, street, city, region, zip] = p;
  const streetLines = splitLines(street);
  const extra = [...splitLines(ext), ...splitLines(pobox)];
  if (!(city || '').trim() && !(region || '').trim() && !(zip || '').trim()) {
    // Free-text address packed into one part: parse it like a pasted block.
    const all = [...streetLines, ...extra];
    const parsed = parseAddressText(all.join('\n'));
    if (parsed.city || parsed.zip) return parsed;
    return { ...a, line1: all[0] || '', line2: all.slice(1).join(' ') };
  }
  // A last line that repeats the city/state/ZIP inside the street part is dropped.
  const rest = streetLines.slice(1).filter((l) => !LAST_LINE.test(l));
  a.line1 = streetLines[0] || extra.shift() || '';
  a.line2 = [...rest, ...extra].join(' ');
  a.city = (city || '').trim();
  a.state = stateCode(region || '');
  a.zip = (zip || '').trim();
  return a;
}

export function parseVCard(text) {
  const a = emptyAddress();
  if (!text) return a;
  // Quoted-printable soft breaks first, then normal line folding.
  const unfolded = text.replace(/=\r?\n(?=[^\r\n])/g, '=\n').replace(/\r?\n[ \t]/g, '');
  const lines = unfolded.replace(/=\n/g, '').split(/\r?\n/);
  let n = null, adr = null, label = null;
  for (const raw of lines) {
    const idx = raw.indexOf(':');
    if (idx < 0) continue;
    const key = raw.slice(0, idx).toUpperCase();
    let val = raw.slice(idx + 1);
    if (/ENCODING=QUOTED-PRINTABLE|;QUOTED-PRINTABLE/.test(key)) {
      const cs = (key.match(/CHARSET=([^;:]+)/) || [])[1];
      val = decodeQP(val, cs);
    }
    const base = key.split(';')[0].split('.').pop();
    if (base === 'FN' && !a.name) a.name = vParts(val).join(';').trim();
    if (base === 'N' && !n) n = vParts(val);
    if (base === 'ADR' && !adr) adr = vParts(val);
    if (base === 'LABEL' && !label) label = vParts(val).join(';');
  }
  if (!a.name && n) a.name = [n[1], n[0]].filter(Boolean).join(' ').trim();
  let addr = adr ? fromVCardAdr(adr) : null;
  if ((!addr || !(addr.city || addr.zip)) && label) {
    const fromLabel = parseAddressText(splitLines(label).join('\n'));
    if (fromLabel.city || fromLabel.zip) addr = fromLabel;
  }
  if (addr) {
    a.line1 = addr.line1; a.line2 = addr.line2; a.city = addr.city; a.state = addr.state; a.zip = addr.zip;
    if (!a.name && addr.name) a.name = addr.name;
  }
  return a;
}

// Chrome on Android Contact Picker result -> address.
// Defensive: Chrome versions differ in how ContactAddress objects expose fields.
function field(o, k) {
  try { const v = o && o[k]; return v == null ? '' : v; } catch (e) { return ''; }
}
function plain(ad) {
  if (!ad) return null;
  if (typeof ad.toJSON === 'function') {
    try { const j = ad.toJSON(); if (j && typeof j === 'object') return { ...j }; } catch (e) { /* fall through */ }
  }
  return ad;
}
export const ADDRESS_FIELDS = ['addressLine', 'city', 'region', 'postalCode', 'country', 'recipient',
  'dependentLocality', 'organization', 'sortingCode', 'phone'];

export function firstPickedAddress(c) {
  let list = field(c, 'address');
  if (list && !Array.isArray(list) && typeof list.length !== 'number') list = [list];
  return plain(list && list.length ? list[0] : null);
}

export function fromContactPicker(c) {
  const a = emptyAddress();
  const names = field(c, 'name');
  a.name = (Array.isArray(names) ? names[0] : names) || '';
  const ad = firstPickedAddress(c);
  if (ad) {
    let lines = field(ad, 'addressLine');
    if (typeof lines === 'string') lines = lines.split(/\r?\n/);
    lines = Array.from(lines || []).map((l) => String(l).trim()).filter(Boolean);
    if (!lines.length) {
      // Some sources put the whole address in one field; try to parse it.
      const whole = [field(ad, 'organization')].filter(Boolean).join(' ');
      if (whole) lines = [whole];
    }
    a.line1 = lines[0] || '';
    a.line2 = lines.slice(1).join(' ');
    a.city = String(field(ad, 'city') || field(ad, 'dependentLocality')).trim();
    a.state = stateCode(String(field(ad, 'region')));
    a.zip = String(field(ad, 'postalCode')).trim();
    if (!a.name) a.name = String(field(ad, 'recipient')).trim();
  }
  return a;
}
