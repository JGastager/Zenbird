# Zenbird

**Zen Dark** – a calm, warm dark theme for Thunderbird: few lines, lots of space, Hugeicons, and your Windows accent colour as the only accent.

Tested with Thunderbird 162 (Release) on Windows. Requires Thunderbird 128 or newer.

## What's inside

| Part | What it does |
| --- | --- |
| **Zen Dark** (theme) | Window colours plus a `theme_experiment` stylesheet for the main window, folder pane, message list (cards and table), message header, compose window, address book, calendar, tasks and chat. |
| **Zen Dark – Ergänzung** (companion add-on) | Reaches what a theme can't: <ul><li>message content shown as a quiet reading column</li><li>settings, add-ons manager, account settings and dialogs</li><li>Hugeicons on pages that block embedded images</li><li>a collapsing message header</li><li>writing new mail **inside the preview pane** instead of a separate window</li></ul> |
| `userChrome.css` / `userContent.css` | Alternative without add-ons (fewer features). |

Design details:
- Palette: background `#181816`, reading pane `#141413`, surfaces `#201F1D` / `#272623`, text `#E8E4DE` / `#B8B2A9` / `#8E8982`.
- Accent: the Windows accent colour (`AccentColor`).
- Fonts: Inter for text, Manrope for headings.
- Radii: 6 / 8 / 10 / 12 / 14 / 20 px.
- Icons: Hugeicons, stroke 1.75.

## Install

1. Download `Zen-Dark-0.2.0.xpi` and `Zen-Dark-Ergaenzung-0.2.0.xpi` from [`dist/`](dist/).
2. In Thunderbird, open *Add-ons and Themes*, then the gear menu, then *Install Add-on From File…*. Install both files.
3. Activate the theme **Zen Dark**.

The companion is an *experiment* add-on: it needs full access to Thunderbird's interface and asks for that when you install it.

### Without add-ons

1. Copy `dist/userChrome.css` and `dist/userContent.css` into `<profile>/chrome/`.
2. Set `toolkit.legacyUserProfileCustomizations.stylesheets` to `true` in the Config Editor.
3. Restart Thunderbird.

This works best together with the Zen Dark theme or the built-in *Dark* theme.

## Build

Requirements: Python 3.9+ and Node.js (only to fetch the icon set).

```sh
npm install        # Hugeicons as Iconify JSON
npm run build      # = python3 tools/build.py
```

The result lands in `dist/`. Stylesheet names carry a content hash, so Thunderbird never keeps a stale copy after an update.

## Layout

```
src/theme/          manifest.json, zen.css          – the theme
src/companion/      manifest.json, background.js     – the companion add-on
  api/              implementation.js, composer.js   – experiment API (pages, reader, embedded compose)
  reader.css        message content
  compose.css       editor inside the compose window
  pages-extra.css   settings, add-ons, multi-message view
  fonts/            Inter + Manrope (OFL)
tools/              build.py and icon generators (icons.py, cspicons.py, pages.py, *map.py)
dist/               built add-ons and userChrome/userContent files
```

## Licence

- Code and styles: [MIT](LICENSE).
- Icons: [Hugeicons Free](https://hugeicons.com), MIT. See `tools/hugeicons-LICENSE.txt`.
- Fonts: Inter and Manrope, SIL Open Font License 1.1. See `src/companion/fonts/OFL.txt`.

Thunderbird is a trademark of the Mozilla Foundation. This project is not affiliated with Mozilla or MZLA.
