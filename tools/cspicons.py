# Hugeicons als Dateien für Seiten, die eingebettete Bilder (data:) verbieten
# (Add-ons-Verwaltung, Kontoübersicht, Verfassen, Feed-Konto-Einstellungen).
# Die Ergänzung registriert sie als chrome://zendark/content/icons/…, das ist dort
# erlaubt. Gefärbt wird über context-stroke/context-fill wie bei Thunderbirds
# eigenen Icons: die Farbe kommt aus dem Stil der jeweiligen Seite.
import os, re, sys
import os as _os
src = open(_os.path.join(_os.path.dirname(_os.path.abspath(__file__)),'icons.py')).read()
src = src[:src.index('out=["""')]
exec(src)

OUT = sys.argv[1]  # Zielordner …/chrome/icons
os.makedirs(OUT, exist_ok=True)
os.makedirs(OUT + '/fill', exist_ok=True)

def raw(name, size, paint, box=None):
    if name.startswith('art:'):
        return (f'<svg xmlns="http://www.w3.org/2000/svg" width="{size}" height="{size}" viewBox="0 0 24 24" '
                f'fill="none" stroke="{paint}" stroke-width="{STROKE}" stroke-linecap="round" '
                f'stroke-linejoin="round">{ART[name[4:]]}</svg>')
    base = name[5:] if name.startswith('huge:') else L2H[name]
    body, w, h = icon_body(base)
    body = body.replace('currentColor', paint).replace('stroke-width="1.5"', f'stroke-width="{STROKE}"')
    vb = f'-2.4 -2.4 {w + 4.8} {h + 4.8}' if size == 24 and not paint.startswith('context') else f'0 0 {w} {h}'
    s = f'<svg xmlns="http://www.w3.org/2000/svg" width="{size}" height="{size}" viewBox="{vb}" fill="none">{body}</svg>'
    return re.sub(r'\s+', ' ', s).replace('> <', '><').strip()

def fname(name, size):
    n = name.replace('huge:', '').replace('art:', 'art-')
    return f'{n}-{size}.svg'

written = set()
PAINT = {'': 'context-stroke', 'fill': 'context-fill', 'mut': '#8E8982', 'txt': '#B8B2A9', 'white': '#FFFFFF',
         'acc': 'oklch(from AccentColor max(l, 0.74) c h)'}
def put(name, size, sub=''):
    f = fname(name, size)
    key = (sub, f)
    if key not in written:
        paint = PAINT[sub]
        os.makedirs(f'{OUT}/{sub}', exist_ok=True)
        open(f'{OUT}/{sub + "/" if sub else ""}{f}', 'w').write(raw(name, size, paint))
        written.add(key)
    return f'chrome://zendark/content/icons/{sub + "/" if sub else ""}{f}'

css = ['/* Zen Dark – Ergänzung: Hugeicons für Seiten ohne eingebettete Bilder.\n'
       '   Erzeugt von gen/cspicons.py, nicht von Hand pflegen. */',
       ':root {']
for v, n, sz in entries():
    css.append(f'  {v}: url("{put(n, sz)}") !important;')
css.append('}')
# Thunderbird färbt Icons über fill (20 % Fläche) und stroke (Linie): die
# Hugeicons haben nur Linien, die Kontur folgt also stroke.

# Seitennavigation der Add-ons-Verwaltung (Schatten-DOM, Quelle per iconsrc)
NAV = {'discover': 'huge:star', 'extension': 'huge:puzzle', 'theme': 'huge:paint-brush-02',
       'plugin': 'huge:plug-01', 'dictionary': 'huge:book-open-01', 'locale': 'huge:translate',
       'sitepermission': 'huge:square-lock-02', 'mlmodel': 'huge:ai-brain-01',
       'settings': 'huge:settings-01', 'help': 'huge:help-circle'}
import json
# Icons 20 px groß, aber Thunderbird zeigt sie in einem 24-px-Feld: Rand im viewBox
nav = {k: {'mut': put(v, 24, 'mut'), 'acc': put(v, 24, 'acc')} for k, v in NAV.items()}
open(f'{OUT}/../nav.json', 'w').write(json.dumps(nav))
# Formatleiste im Verfassen-Fenster
FORMAT = {'boldButton': 'text-bold', 'italicButton': 'text-italic', 'underlineButton': 'text-underline',
          'ulButton': 'left-to-right-list-bullet', 'olButton': 'left-to-right-list-number',
          'outdentButton': 'text-indent-less', 'indentButton': 'text-indent-more',
          'AlignPopupButton': 'text-align-left', 'InsertPopupButton': 'image-add-01',
          'smileButtonMenu': 'smile', 'removeStylingButton': 'text-clear',
          'AbsoluteFontSizeButton': 'text-font', 'DecreaseFontSizeButton': 'text-smallcaps',
          'IncreaseFontSizeButton': 'text-font'}
css.append('/* Formatleiste im Verfassen-Fenster: Hugeicons */')
for bid, n in FORMAT.items():
    # Feste Farbe: -moz-context-properties dürfen Stylesheets von Erweiterungen nicht setzen
    u = put("huge:" + n, 16, 'txt')
    css.append(f'#{bid} {{ list-style-image: url("{u}") !important; }}')
    css.append(f'#{bid} > .toolbarbutton-icon, #{bid} > image {{ content: url("{u}") !important; }}')
close = put('huge:cancel-01', 20, 'txt')
css.append('''/* Andock-Modus: Schließen-Knopf statt Titelleiste */
#zenDockClose { list-style-image: url("'''+close+'''") !important; }
#zenDockClose > .toolbarbutton-icon { content: url("'''+close+'''") !important; width: 20px !important; height: 20px !important; }''')
tick = put('huge:tick-02', 16, 'white')
css.append('''/* Häkchen der Checkboxen (eingebettete Bilder sind hier verboten) */
:root:not(#zen-hoeher) input[type="checkbox"]:not(.toggle-checkbox):checked,
:root:not(#zen-hoeher) input[type="checkbox"]:not(.toggle-checkbox):indeterminate,
:root:not(#zen-hoeher) checkbox[checked] > .checkbox-check {
  background-image: url("'''+tick+'''") !important;
  background-size: 12px 12px !important;
}''')
print('\n'.join(css))
print(f'{len(written)} Dateien', file=sys.stderr)
