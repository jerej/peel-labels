# Changelog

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
