# Issue log

Kept by Claude's scheduled issue check. One entry per GitHub issue it has looked at, newest first. Claude edits code in this folder but never pushes; review with `git diff`, then commit and push yourself.

| Issue | Seen | Status | What was done | Version |
| --- | --- | --- | --- | --- |
| #2 Add a contact failed again | 2026-11-29 | Waiting on retest | Report from v0.3.1 logged no contact step at all, and no Android-restart flag. That leaves two unlogged cases: the picker returned an empty list after you chose a contact (likely a Chrome or Android 17 picker problem), or it never answered. v0.3.3 logs both and says which on screen. Ask Jere which message he saw. Also treat as the same problem as #1. | 0.3.3 |
| #1 Contact data was not populated | 2026-11-29 | Duplicate of #2 | Report came from v0.2.0, before the v0.2.1 contact-picker fix reached the phone. v0.2.0 logged no "contact-picked" step, so the code after the picker never ran (Android restart or picker error). v0.2.1 shows a message for each outcome and logs the returned field names. v0.3.1 adds an in-app update prompt so fixes reach the phone. Retest on v0.3.1+; workaround is Contacts > Share > Peel. | 0.3.1 |
