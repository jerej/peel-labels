# Switching on the waitlist and feedback forms

Both forms post to [Formspree](https://formspree.io), which emails each submission to you. No server or account system is needed for Peel itself.

1. Sign up at formspree.io with your personal email.
2. Create two forms: **Peel waitlist** and **Peel feedback**. Each gets an ID like `xqkrabcd` (from `https://formspree.io/f/xqkrabcd`).
3. Paste the IDs into `js/config.js`:
   ```js
   waitlistFormId: 'xqkrabcd',
   feedbackFormId: 'mwpeqrst',
   ```
4. Optional: in each form's Formspree settings, restrict submissions to `jerej.github.io` and turn on spam filtering.
5. Optional: create a free [GoatCounter](https://www.goatcounter.com) site (for example `peel`) and set `goatcounterCode: 'peel'`. It counts landing-page visits without cookies, which gives you the visitor → waitlist rate for the decision gates.
6. Commit and push. Pages redeploys in a minute or two.

Until an ID is set, the landing page says sign-ups open soon, and in-app Feedback only offers the GitHub issue option.

The free Formspree plan has a monthly submission cap; check their pricing page if the beta gets busy.

Landing page: `https://jerej.github.io/peel-labels/landing/`
