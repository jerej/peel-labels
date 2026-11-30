# Issue log

Kept by Claude's scheduled issue check. One entry per GitHub issue it has looked at, newest first. Claude edits code in this folder but never pushes; review with `git diff`, then commit and push yourself.

| Issue | Seen | Status | What was done | Version |
| --- | --- | --- | --- | --- |
| #1 Contact data was not populated | 2026-11-29 | Waiting on retest | Report came from v0.2.0, before the v0.2.1 contact-picker fix reached the phone. v0.2.0 logged no "contact-picked" step, so the code after the picker never ran (Android restart or picker error). v0.2.1 shows a message for each outcome and logs the returned field names. v0.3.1 adds an in-app update prompt so fixes reach the phone. Retest on v0.3.1+; workaround is Contacts > Share > Peel. | 0.3.1 |
