# Changelog

## 0.4.3 — 2026-12-02

- Contacts shared as a vCard: when the contact's address was saved as free text, Android puts the whole address (street and "City, ST ZIP") in one vCard field and leaves city, state and ZIP empty. Peel now splits it, so the city, state and ZIP go in their own fields and print on their own line. Quoted-printable vCards (vCard 2.1) and the LABEL field are read too.
- The sheet map now shows the return address on labels that carry it (small, top left, with the To address below and indented), matching the print.

## 0.4.2 — 2026-12-02

- Waitlist form: optional "I'm open to a 15-minute chat" checkbox. Checking it shows how they'd like to meet: Zoom (the default, with a scheduling link sent by email), Google Meet, Microsoft Teams, a phone call (asks for a number) or something else (free text). The submission adds `chat`, `chatMethod` and `chatContact`, and its email subject says "(open to a chat)".
- Privacy notice v0.3 covers the chat opt-in and the optional phone number.

## 0.4.1 — 2026-11-30

- Waitlist and feedback forms switched on (Formspree), and cookieless visit counting on the landing page (GoatCounter: peel-labels).

## 0.4.0 — 2026-11-29

- Landing page for the public-interest test at `/landing/`: a working sheet demo, how it works, pricing preview, and a waitlist form (email, what you'd print, whether you have a partly used sheet now, devices, printer, beta opt-in, Pro reservation with no payment).
- Feedback without an account: when a feedback form is configured, reports go straight to the developer. Asking for a reply by email is optional. GitHub issues remain an option.
- Feedback dialog's Cancel button no longer requires a title first.
- `js/config.js` holds form IDs and the optional cookieless visit counter; see `docs/SETUP-FORMS.md`.
- Privacy notice v0.2 covers the waitlist, feedback form and visit counting.

## 0.3.4 — 2026-11-29

- Issue #4 (and #1, #2): on this phone, Chrome's contact picker answers with an empty list within a second, while the picker is still on screen. Peel now spots that, explains it in a message that stays until you dismiss it, and switches the button to "From Contacts…", which shows the Share steps (Contacts → person → Share → Peel). "Try the picker anyway" is still there, and a new Chrome version gets a fresh try automatically.
- Issue #3: sharing a contact as text no longer brings in field labels. Labels like "Name:", "Home:" and "Address:" are stripped; phone numbers, emails, websites and birthdays are dropped; "street, city, ST ZIP" on one line is split correctly.
- Contact problems now show in a message box instead of a quick pop-up that could disappear behind the picker.

## 0.3.3 — 2026-11-29

- Issue #2 (contact still not filled on v0.3.1): the report logged no contact step, which leaves two unlogged cases: the picker returned an empty list, or it never answered. Both are now logged (contact-pick-start, contact-empty-result, contact-pick-hung) with a clear message on screen.

## 0.3.2 — 2026-11-29

- Privacy page is now a readable web page (privacy.html) instead of raw markdown.
- Updates arrive right away: the app no longer reuses GitHub Pages' 10-minute cached copies of its own files when checking for a new version.

## 0.3.1 — 2026-11-29

- Updates reach the installed app: Peel checks for a new version whenever it comes to the foreground and shows "A new version of Peel is ready — Reload".
- Version number shown next to the app name, so feedback reports and screenshots show which build you're on.
- Issue #1 (contact not filled): the report came from v0.2.0, before the contact-picker fix in v0.2.1 had reached the phone.

## 0.3.0 — 2026-11-29

- Emoji field is now a picker with search, categories, skin tones and recently used (emoji-picker-element, Apache-2.0, loaded from jsDelivr on first use and cached for offline). A Remove button clears it. If the picker can't load, you can type or paste an emoji instead.

## 0.2.1 — 2026-11-29

- Pick a contact (Android): sturdier reading of the name and address Chrome returns, and a clear message for each outcome: filled, name only, empty, error, or Peel restarted while the picker was open.
- Records which fields came back (field names only, never values) in Recent actions, so a Feedback report shows what went wrong.

## 0.2.0 — 2026-11-29

- "How to load" dialog: the dismiss button now says **Close** (it says **Cancel** only when you're about to print).
- New default checkbox on the Address tab: **Also add a separate return-address label for each address**.
- New option for large labels (18163, 5164): **Put my return address on the same label**. The return address prints small at top left; the To address prints larger below it, after a blank line and indented about 30% of the label width.
- Sheet ID date now uses your local date.

## 0.1.0 — 2026-11-29

First personal build: sheet map, several partial sheets, Avery 18163/5160/5167/5164, USPS formatting, contact picker and Share to Peel on Android, emoji, Brother loading guide, calibration, opt-in GitHub feedback, offline, backup and restore.
