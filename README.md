# Gülşah Kreutzfeldt, product designer

Source of my portfolio: [gulsahkreutzfeldt.com](https://gulsahkreutzfeldt.com)

Plain HTML, CSS and JavaScript. No framework, no build step, no cookies and no tracking. Fonts are self-hosted, so pages load nothing from other servers.

## Pages

| File                   | What it is                                                                 |
| ---------------------- | -------------------------------------------------------------------------- |
| `index.html`           | Homepage                                                                   |
| `aviv-case-study.html` | Case study: portfolio management for real estate agents at AVIV Group      |
| `aviv-prototype.html`  | Clickable prototype from the case study, in German, with illustrative data |
| `table-component.html` | Table component documentation with a playground                            |
| `datenschutz.html`     | Privacy policy, in German                                                  |

## Structure

- `css/` and `js/`: one stylesheet per page, and one script where a page needs it. Each file starts with a list of its sections.
- `css/fonts.css`: shared by all pages.
- `js/theme.js`: shared by the pages with dark mode. It runs in the head, so they never flash in the wrong colours.
- `images/` and `fonts/`: assets. Font licences sit next to the fonts.

The homepage, case study and privacy policy support dark mode. Animations respect the reduced motion setting.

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
