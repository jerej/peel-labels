# Peel — print one or a few labels on a partly used sheet

Peel is a small installable web app for printing a label or two without wasting the rest of the sheet. It is Jere's personal build and the working prototype for the public product plan.

- **Personal setup:** Avery 18163 (2" x 4", 10 per sheet) on a Brother MFC-L3750CDW, from a MacBook and a Galaxy S23
- **No login.** Everything stays on the device in browser storage. Move data between devices with a backup file.
- **Landing page and waitlist:** `https://jerej.github.io/peel-labels/landing/` (switch the forms on with `docs/SETUP-FORMS.md`)
- **Public-interest plan:** [Partial-Sheet Label Printing App — Product Design & Plan](https://claude.ai/artifact/JFfWcrQLLf5vDpxmdX2Uhp) (see `docs/PLAN.md`)

## What it does today (v0.2)

| Feature | Notes |
| --- | --- |
| Sheet map | Tap labels you already peeled off to mark them used; the next print fills the next free spots. Or switch to "choose where to print" and tap specific spots. |
| Several partial sheets | Sheet A, B, C… per label type. A tiny sheet ID prints in the top margin so you can match paper to app. |
| Label types | Avery 18163 family (default), 5160 family, 5167 family, 5164 family. Nicknames in Settings. |
| Address labels | USPS formatting (uppercase, no punctuation, standard abbreviations). Paste an address, or on Android use **Pick a contact** or share a contact to Peel. |
| Return address | Save once in Settings. Then either add a separate return label for every To address automatically (on by default), or, on large labels like 18163, print the return address top left on the same label with the To address below and indented. |
| Text labels and emoji | Free text, emoji as silhouette (Noto Emoji) or color (Noto Color Emoji). |
| Printer guide | Brother MFC-L3750CDW loading steps shown before every print. |
| Calibration | Print the calibration page on plain paper, hold it over a label sheet, nudge offsets (mm) and scale. |
| Feedback | Opens a GitHub issue with opt-in diagnostics and action history. |
| Offline | Works offline after the first visit. |

## Use it

**On the Galaxy S23**
1. Open the GitHub Pages address in Chrome: `https://jerej.github.io/peel-labels/`
2. Chrome menu (⋮) → **Add to Home screen** → Install.
3. Printing uses Android's print service. Install **Brother Print Service Plugin** or **Mopria Print Service** from the Play Store if your printer doesn't appear.
4. To print a label for a contact: in Samsung Contacts, open the person → **Share** → **Peel** (vCard), or use **Pick a contact** in the app.

**On the MacBook**
1. Open the same address in Chrome (or Safari).
2. Chrome: address bar install icon, or ⋮ → **Cast, save and share → Install page as app**.
3. In the print dialog: Paper size **Letter**, Margins **None**, Scale **100**. For media type, use "Print using system dialog" and choose **Labels** / **Manual feed** if offered.

**Loading the Brother MFC-L3750CDW (from Brother's guide)**
1. Open the back cover (face-up output tray).
2. Open the manual feed slot cover on the front; slide the guides to the sheet width.
3. Insert one label sheet, printing side **up**, until the roller grabs it.

## First-time calibration (5 minutes)
1. Settings → **Print calibration page** on plain paper.
2. Check the 2.00 in line with a ruler. If it is short or long, change Scale.
3. Hold the page over a label sheet against a window. If the dashed boxes sit to the left of the labels, increase **Move right**; if they sit high, increase **Move down**.
4. Reprint until the boxes match, then print real labels.

## Develop

No build step. Serve the folder over HTTP and open it:

```bash
cd ~/src/peel-labels
python3 -m http.server 8000
# open http://localhost:8000
```

Files: `index.html`, `css/app.css`, `js/app.js` (UI and printing), `js/specs.js` (label and printer specs), `js/address.js` (formatting and parsing), `js/store.js` (local storage), `sw.js` (offline and share target), `manifest.webmanifest`.

Deploys to GitHub Pages on every push to `main` (`.github/workflows/pages.yml`). One-time setup: repo **Settings → Pages → Source: GitHub Actions**.

## Privacy

See [PRIVACY.md](PRIVACY.md). Short version: Peel has no server and no analytics. Addresses never leave your device unless you choose to include them in a feedback report.

Avery is a trademark of Avery Products Corporation. Brother is a trademark of Brother Industries. Peel is not affiliated with either.
