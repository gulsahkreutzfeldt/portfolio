# Gülşah Kreutzfeldt, product designer

Source of my portfolio: [gulsahkreutzfeldt.com](https://gulsahkreutzfeldt.com)

Plain HTML, CSS and JavaScript. No framework, no build step, no cookies and no tracking. Fonts are self-hosted, so pages load nothing from other servers.

## Pages

| File                   | What it is                                                                 |
| ---------------------- | -------------------------------------------------------------------------- |
| `index.html`           | Homepage                                                                   |
| `aviv-case-study.html` | Case study: portfolio management for real estate agents at AVIV Group      |
| `table-component.html` | Table component documentation with a playground                            |
| `datenschutz.html`     | Privacy policy, in German                                                  |

## Structure

- `css/` and `js/`: one stylesheet per page, and one script where a page needs it. Each file starts with a list of its sections.
- `css/fonts.css`: shared by all pages.
- `js/theme.js`: shared by the pages with dark mode. It runs in the head, so they never flash in the wrong colours.
- `images/` and `fonts/`: assets. Font licences sit next to the fonts.

The homepage, case study and privacy policy support dark mode. Animations respect the reduced motion setting.

## Password-protected case studies

Part of a case study can sit behind a password. The protected part is encrypted before it is committed, so the public repository and the live site only hold ciphertext.

- `NAME.src.html`: the readable source of a gated page. Ignored by git, it stays on my computer. Everything between `<!-- GATE:START -->` and `<!-- GATE:END -->` gets encrypted.
- `private/`: ignored by git. Confidential images go here; the build puts them inside the encrypted part.
- `scripts/gate.mjs`: the build step. AES-256-GCM, key from PBKDF2-SHA256 with 600,000 iterations and a random salt.
- `scripts/gate-template.html`: the markup and copy of the password form.
- `js/gate.js` and `css/gate.css`: unlocking in the browser and the look of the form.

After editing a gated page, from the repository root (needs Node 18 or later):

```sh
node scripts/gate.mjs
```

It asks for the password, checks it against the current one, and rewrites `NAME.html`. Commit that file, never the `.src.html`. To change the password, run `node scripts/gate.mjs --new-password`; everyone needs the new one afterwards.

Anyone can download the encrypted part and guess passwords offline, so the password is the whole protection: use 4 or more random words from a password manager.

## Run it locally

```sh
python -m http.server 8765
```

Then open `http://localhost:8765`.

## How it was made

Designed by me in Figma and built with Claude Code.

## Copyright

© 2026 Gülşah Kreutzfeldt. All rights reserved.

The code, design and texts in this repository may not be copied, modified or distributed without prior written permission.
