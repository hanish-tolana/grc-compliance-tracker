<p align="center">
  <img src="app/icons/icon-192.png" width="96" height="96" alt="Trustboard icon">
</p>

<h1 align="center">Trustboard</h1>

<p align="center">
  <a href="https://hanish-tolana.github.io/trustboard/media/explainer.mp4"><img src="docs/preview.gif" width="720" alt="Watch the explainer: readiness rings fill up, one control lights up requirements in three frameworks, and a risk is dragged across the heat map"></a><br>
  <sub><a href="https://hanish-tolana.github.io/trustboard/media/explainer.mp4">▶ Watch the 37-second explainer</a></sub>
</p>

<p align="center">
  A private compliance tracker for SOC 2, ISO 27001, NIST CSF 2.0, GDPR and HIPAA.<br>
  Track every requirement, map each control once across frameworks, keep a risk register and export audit-ready spreadsheets.
  No account and no server.
</p>

## Use it now

**[Open Trustboard in your browser →](https://hanish-tolana.github.io/trustboard/)**

There is no account and no sign-up. Click **Try it with sample data** to look around a made-up company first, or pick
your frameworks and start your own board. It works offline after the first visit, and on a phone you can use
*Add to Home Screen* to install it like an app.

## Download

| System  | Download |
| ------- | -------- |
| Windows | [Trustboard-Windows-Setup.exe](https://github.com/hanish-tolana/trustboard/releases/latest/download/Trustboard-Windows-Setup.exe) |
| Mac     | [Trustboard-Mac.dmg](https://github.com/hanish-tolana/trustboard/releases/latest/download/Trustboard-Mac.dmg) (Apple silicon and Intel) |

The desktop apps are not code-signed yet, so your computer will warn you the first time:

- **Windows:** SmartScreen says "Windows protected your PC". Click **More info**, then **Run anyway**.
- **Mac:** macOS says it can't verify the developer. Open **System Settings → Privacy & Security**, scroll down and click **Open Anyway**.

## Frameworks included

| Framework | What is included | Wording |
| --------- | ---------------- | ------- |
| NIST Cybersecurity Framework 2.0 | 106 subcategories in 6 functions and 22 categories | Official text (public domain) |
| SOC 2 Trust Services Criteria | 61 criteria: the common criteria (CC1–CC9) plus availability, confidentiality, processing integrity and privacy | In Trustboard's own words |
| ISO/IEC 27001:2022 | The 25 requirements in clauses 4–10 and all 93 Annex A controls | In Trustboard's own words |
| GDPR | 34 key obligations: principles, data subject rights, accountability, security and breaches, international transfers | Plain summary |
| HIPAA Security Rule | 68 rows: 22 standards and their implementation specifications, each marked *required* or *addressable* | Plain summary |

You choose which ones to turn on, and you can switch them off and on again without losing your work. You can also
**add your own framework** (PCI DSS, an internal policy, a customer's questionnaire) by pasting one requirement per line.

The SOC 2 and ISO 27001 texts are copyrighted, so Trustboard describes each item in its own words and links to the
official source. Use the official documents for the exact wording.

## What it does

- **Requirements with a status, an owner and a due date.** Mark each one *To do*, *In progress*, *Done* or *Not applicable*,
  add notes, and search or filter the list. With a requirement selected, press **1**–**4** to set its status.
- **Evidence** on every requirement and control: what it is, a link to where it lives, when it was collected and when it expires.
  Trustboard stores the link only; your files stay where they are.
- **Do it once, count it everywhere.** A control such as "Multi-factor sign-in" can cover requirements in several frameworks at once.
  28 starter controls come already mapped across all five frameworks, and you can edit them or add your own.
- **Control reviews.** Give each control a review cycle (monthly, quarterly, every 6 months or yearly). Trustboard tells you when
  a review is due.
- **Risk register with a 5×5 heat map.** Score each risk before and after controls, choose what to do about it
  (reduce, accept, transfer or avoid) and link the controls that reduce it. Drag a risk to another square, or select it
  and use the arrow keys.
- **An overview of where you stand**: a readiness ring per framework, how much your controls cover, a *Needs attention* list
  (overdue work, reviews due, evidence about to expire, high risks with no control) and recent activity.
- **Reports**: a spreadsheet (CSV) per framework, an ISO 27001 **Statement of Applicability**, control and risk registers,
  and a printable summary you can save as a PDF.
- **Undo** after deleting, erasing or changing a status. With a keyboard, press **Ctrl+Z** (**⌘Z** on a Mac) while the message shows.
- **Backup and restore** as a JSON file, to move your board to another device or share it with a colleague.
- **Glass design** in light and dark mode, with liquid glass on the floating controls. It respects *Reduce motion*
  and is built to work with a keyboard and screen readers.

## Privacy

Everything you enter is saved only in your browser's local storage, on your device. Trustboard has no account, no server,
no analytics and no trackers, and it makes no network requests apart from loading its own files.

Clearing your browser data deletes your board, so download a backup now and then. If the board saved in your browser
ever can't be read, Trustboard keeps a copy of it and offers it as a download, instead of saving over it.

## Good to know

Trustboard helps you organize compliance work. It is not legal advice, it does not certify anything and it does not
replace an auditor. It is not affiliated with or endorsed by NIST, the AICPA, ISO, the European Union or the U.S.
Department of Health and Human Services. HIPAA rows follow the Security Rule as published; a proposed update from January 2025
was not final when this catalog was written.

Spreadsheet cells that start with `=`, `+`, `-` or `@` are exported with a leading apostrophe, so a spreadsheet app
never runs them as formulas.

## Run it locally

The web app is plain HTML, CSS and JavaScript with no build step:

```sh
python -m http.server 8080 -d app
# or: npx serve app
```

Then open http://localhost:8080.

## Build the desktop apps

```sh
npm install
npm start        # run the desktop app
npm run dist     # build an installer for your system into dist/
```

Installers for Windows and Mac are built automatically by GitHub Actions when a version tag such as `v1.0.0` is pushed,
and attached to the [latest release](https://github.com/hanish-tolana/trustboard/releases/latest).

## Tests

```sh
npm test
```

The tests check the framework catalogs (ids, counts, structure), that every starter control maps to a real requirement,
readiness and coverage numbers, review dates and month ends, risk scoring, the *Needs attention* list, pasting your own
framework, spreadsheet export (including formula escaping and the Statement of Applicability), backup and restore, and
how saved data that can't be read is kept.

## Explainer video

The video is made from [`media/explainer.html`](media/explainer.html), a page drawn with the app's own styles.
[`media/README.md`](media/README.md) says how to render it again.

## License

[MIT](LICENSE). The app uses the [Inter](https://rsms.me/inter/) typeface, under the SIL Open Font License
([app/fonts/OFL.txt](app/fonts/OFL.txt)). NIST CSF 2.0 text is a work of the U.S. Government and is not subject to copyright in the United States.
