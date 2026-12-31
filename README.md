# Zenbird

**Zenbird** – a calm, warm dark theme for Thunderbird: few lines, lots of space, Hugeicons, and your Windows accent colour as the only accent.

Tested with Thunderbird 162 (Release) on Windows. Requires Thunderbird 128 or newer.

## What's inside

| Part | What it does |
| --- | --- |
| **Zenbird** (theme) | Window colours plus a `theme_experiment` stylesheet for the main window, folder pane, message list (cards and table), message header, compose window, address book, calendar, tasks and chat. |
| **Zenbird – Ergänzung** (companion add-on) | Reaches what a theme can't: <ul><li>message content shown as a quiet reading column</li><li>settings, add-ons manager, account settings and dialogs</li><li>Hugeicons on pages that block embedded images</li><li>a collapsing message header</li><li>writing new mail **inside the preview pane** instead of a separate window</li></ul> |
| `userChrome.css` / `userContent.css` | Alternative without add-ons (fewer features). |

Design details:
- Palette: background `#181816`, reading pane `#141413`, surfaces `#201F1D` / `#272623`, text `#E8E4DE` / `#B8B2A9` / `#8E8982`.
- Accent: the Windows accent colour (`AccentColor`).
- Fonts: Inter for text, Manrope for headings.
- Radii: 6 / 8 / 10 / 12 / 14 / 20 px.
- Icons: Hugeicons, stroke 1.75.

## Install

You need two files from [`dist/`](dist/). Install both: the companion only styles anything while the Zenbird theme is active.

| File | What it is |
| --- | --- |
| [`Zenbird-0.2.2.xpi`](dist/Zenbird-0.2.2.xpi) | the theme |
| [`Zenbird-Ergaenzung-0.2.2.xpi`](dist/Zenbird-Ergaenzung-0.2.2.xpi) | the companion add-on |

German menu names are in brackets.

### 1. Before you start

- **Check the version.** Thunderbird 128 or newer is required (*Help → About Thunderbird*).
- **Turn off other custom designs.** If your profile has a `userChrome.css`, for example from Fluentbird, it overrides parts of Zenbird. See [Another design shows through](#another-design-shows-through).
- **Remove Zen Dark.** Zenbird used to be called *Zen Dark* and now has new add-on IDs, so it does not update the old version. Remove *Zen Dark* and *Zen Dark – Ergänzung* first.

### 2. Download

Open each file on GitHub and choose *Download raw file*. If Firefox tries to install the file itself, right-click the download link and choose *Save Link As…* instead. The files are for Thunderbird, not for Firefox.

### 3. Install

1. In Thunderbird, open the menu **≡ → Add-ons and Themes** (*Add-ons und Themes*).
2. Click the gear at the top of the page, then **Install Add-on From File…** (*Add-on aus Datei installieren…*).
3. Choose `Zenbird-0.2.2.xpi` and confirm with **Add** (*Hinzufügen*). The theme becomes active right away.
4. Repeat steps 2 and 3 with `Zenbird-Ergaenzung-0.2.2.xpi`.

For the companion, Thunderbird warns that the add-on gets **full access to Thunderbird and your computer**. This is expected: the companion is an *experiment* add-on, because normal add-ons cannot restyle settings, dialogs or the compose window. The source is in [`src/companion/`](src/companion/). If you don't want to grant this, install only the theme.

### 4. Check that it worked

- *Add-ons and Themes → Themes* shows **Zenbird** as the enabled theme.
- *Add-ons and Themes → Extensions* lists **Zenbird – Ergänzung** as enabled.
- The settings page has the same warm dark background as the main window. If it is still bluish grey, the companion is missing or disabled.
- All icons are thin, single-colour outlines. Colourful icons mean that another design is still active.

## Troubleshooting

### Another design shows through

Typical signs are colourful folder and toolbar icons, unread dots touching the sender's name, or an unreadable bar above mails with blocked remote content. The cause is a `userChrome.css` from another design in your profile.

1. Open **Settings → General** (*Einstellungen → Allgemein*), scroll to the bottom and click **Advanced settings** (*Erweiterte Einstellungen*). Some versions call this button *Config Editor*.
2. Search for `toolkit.legacyUserProfileCustomizations.stylesheets` and set it to `false`.
3. Restart Thunderbird. The change has no effect before that.

This switches off **all** custom `userChrome.css` and `userContent.css` styles, including your own. The files stay where they are, so setting the value back to `true` brings them back.

### Other problems

| Problem | Solution |
| --- | --- |
| The **≡** menu button is missing | Another design may be hiding it. Click the gear at the bottom left (*Settings*), then *Add-ons and Themes* (*Erweiterungen und Themes*) at the bottom of the settings sidebar. |
| A donation pop-up covers *Add-ons and Themes* in the settings sidebar | Close the pop-up with its **×**. |
| Zenbird is installed, but nothing looks different | Under *Add-ons and Themes → Themes*, click *Enable* (*Aktivieren*) next to Zenbird. |
| The main window looks right, but settings and mail content don't | Install or enable **Zenbird – Ergänzung**. It does nothing while a different theme is active. |
| Both *Zen Dark* and *Zenbird* are listed | Remove the two *Zen Dark* entries, then restart Thunderbird. Until the restart, the button that expands the folder rail can be missing. |
| A mail still has a white background | Newsletters and other designed mails can bring their own background. If the mail is shown in its light original, try the sun/moon button in the message header. |
| After a restart, Thunderbird asks to become the default app | This comes from Thunderbird, not from Zenbird. *Skip Integration* (*Integration überspringen*) changes nothing. |

### Uninstall

Remove **Zenbird** and **Zenbird – Ergänzung** under *Add-ons and Themes*. If you switched off another design for Zenbird, set `toolkit.legacyUserProfileCustomizations.stylesheets` back to `true` and restart.

## Alternative without add-ons

Use this only **instead of** the two add-ons. It has fewer features: no embedded compose, no collapsing header, and no Hugeicons in the settings.

1. Open your profile folder: **≡ → Help → Troubleshooting Information** (*Hilfe → Informationen zur Fehlerbehebung*), then *Open Folder* (*Ordner öffnen*) next to *Profile Folder*.
2. Create a folder named `chrome` there if it doesn't exist. **If it already contains a `userChrome.css` or `userContent.css`, back it up first**, or the next step overwrites it.
3. Copy [`dist/userChrome.css`](dist/userChrome.css) and [`dist/userContent.css`](dist/userContent.css) into `chrome`.
4. Open **Settings → General → Advanced settings** (*Erweiterte Einstellungen*) and set `toolkit.legacyUserProfileCustomizations.stylesheets` to `true`.
5. Restart Thunderbird.

The window colours come from the active theme, so pick the built-in *Dark* theme or the Zenbird theme.

## Build

You only need this if you want to change Zenbird. It requires Python 3.9+ and Node.js (only to fetch the icon set).

```sh
npm install        # Hugeicons as Iconify JSON
npm run build
```

This works the same on Windows, macOS and Linux. `npm run build` finds your Python by itself; you can also run `python tools/build.py` directly.

The result lands in `dist/`. Stylesheet names carry a content hash, so Thunderbird never keeps a stale copy after an update. To try a new build, install the `.xpi` files again over the old ones.

| Build problem | Solution |
| --- | --- |
| `Python 3.9 or newer not found` | Install [Python](https://www.python.org/downloads/), then open a new terminal. On Windows, tick *Add python.exe to PATH* in the installer. |
| `Hugeicons missing` | Run `npm install` first. |
| `… failed, dist/ was not changed` | The lines above the message show the cause. Your previous files in `dist/` are still there. |

## Layout

```
src/theme/          manifest.json, zen.css          – the theme
src/companion/      manifest.json, background.js     – the companion add-on
  api/              implementation.js, composer.js   – experiment API (pages, reader, embedded compose)
  reader.css        message content
  compose.css       editor inside the compose window
  pages-extra.css   settings, add-ons, multi-message view
  fonts/            Inter + Manrope (OFL)
tools/              build.js, build.py and icon generators (icons.py, cspicons.py, pages.py, *map.py)
dist/               built add-ons and userChrome/userContent files
```

## Licence

- Code and styles: [MIT](LICENSE).
- Icons: [Hugeicons Free](https://hugeicons.com), MIT. See `tools/hugeicons-LICENSE.txt`.
- Fonts: Inter and Manrope, SIL Open Font License 1.1. See `src/companion/fonts/OFL.txt`.

Thunderbird is a trademark of the Mozilla Foundation. This project is not affiliated with Mozilla or MZLA.
