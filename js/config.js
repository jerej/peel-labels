// Peel configuration. Safe to commit: these are public form IDs, not secrets.
//
// Forms use Formspree (https://formspree.io), which emails each submission to you.
// Create two forms there ("Peel waitlist", "Peel feedback") and paste their IDs below,
// e.g. 'xqkrabcd' from https://formspree.io/f/xqkrabcd. Leave '' to switch a form off.
//
// Analytics is off unless you add a GoatCounter site code (https://www.goatcounter.com),
// which counts visits without cookies or personal data. Used on the landing page only.
export const CONFIG = {
  waitlistFormId: 'xdegrzdp',
  feedbackFormId: 'xaeogjba',
  goatcounterCode: 'peel-labels',
  earlyProPrice: '$7.99',
};

export function formUrl(id) {
  return id ? `https://formspree.io/f/${id}` : '';
}

// Posts JSON to a Formspree form. Resolves true on success.
export async function submitForm(id, data) {
  const url = formUrl(id);
  if (!url) throw new Error('not-configured');
  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(`http-${res.status}`);
  return true;
}
