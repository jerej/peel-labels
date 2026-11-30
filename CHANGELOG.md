# Changelog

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
