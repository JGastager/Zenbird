#!/usr/bin/env python3
"""Zenbird build: creates the two add-ons and the userChrome/userContent files in dist/.

  npm install          # once: Hugeicons (Iconify JSON)
  npm run build        # or: python tools/build.py

dist/
  Zenbird-<version>.xpi              theme (theme_experiment stylesheet)
  Zenbird-Ergaenzung-<version>.xpi   companion add-on (mail content, settings, compose …)
  userChrome.css / userContent.css    alternative without add-ons
"""
import hashlib, json, os, shutil, subprocess, sys, zipfile

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SRC, TOOLS, BUILD = (os.path.join(ROOT, d) for d in ('src', 'tools', 'build'))
DIST = os.path.join(BUILD, 'dist')  # copied to dist/ once everything has worked
os.environ['ZENBIRD_ROOT'] = ROOT
os.environ['PYTHONUTF8'] = '1'  # the helper scripts read and write UTF-8, also on Windows


def read(p):
    with open(p, encoding='utf-8') as f:
        return f.read()


def write(p, s):
    os.makedirs(os.path.dirname(p), exist_ok=True)
    with open(p, 'w', encoding='utf-8', newline='\n') as f:
        f.write(s)


def sha(*parts):
    h = hashlib.sha1()
    for p in parts:
        h.update(p.encode() if isinstance(p, str) else p)
    return h.hexdigest()[:8]


def py(script, *args):
    r = subprocess.run([sys.executable, os.path.join(TOOLS, script), *args],
                       capture_output=True, encoding='utf-8')
    if r.returncode:
        sys.exit(f'{r.stderr}\n{script} failed, dist/ was not changed.')
    return r.stdout


def zipdir(folder, target):
    with zipfile.ZipFile(target, 'w', zipfile.ZIP_DEFLATED) as z:
        for base, _, files in os.walk(folder):
            for f in sorted(files):
                full = os.path.join(base, f)
                z.write(full, os.path.relpath(full, folder))


if not os.path.exists(os.path.join(ROOT, 'node_modules/@iconify-json/hugeicons/icons.json')):
    sys.exit('Hugeicons missing – run "npm install" first.')

shutil.rmtree(BUILD, ignore_errors=True)
os.makedirs(DIST)

# 1) Icons and full theme stylesheet
icons = py('icons.py')
write(os.path.join(BUILD, 'icons.css'), icons)
full = read(os.path.join(SRC, 'theme/zen.css')) + icons
py('pages.py')  # writes build/pages.css and build/pages-icons.css

notice = ('Zenbird verwendet Hugeicons (Free, https://hugeicons.com), MIT-Lizenz.\n'
          'Die Icons wurden eingefärbt und in der Größe angepasst.\n\n'
          + read(os.path.join(TOOLS, 'hugeicons-LICENSE.txt')))

# 2) Theme (hashed stylesheet name, so Thunderbird never serves a cached copy)
theme = os.path.join(BUILD, 'theme')
css_name = 'zenbird-' + sha(full) + '.css'
manifest = json.loads(read(os.path.join(SRC, 'theme/manifest.json')))
version = manifest['version']
manifest['theme_experiment']['stylesheet'] = css_name
write(os.path.join(theme, 'manifest.json'), json.dumps(manifest, ensure_ascii=False, indent=2))
write(os.path.join(theme, css_name), full)
write(os.path.join(theme, 'THIRD-PARTY-NOTICES.txt'), notice)
zipdir(theme, os.path.join(DIST, f'Zenbird-{version}.xpi'))

# 3) Companion add-on
comp = os.path.join(BUILD, 'companion')
c = os.path.join(SRC, 'companion')
os.makedirs(comp)
for f in ('manifest.json', 'background.js', 'reader.css', 'compose.css'):
    shutil.copy(os.path.join(c, f), os.path.join(comp, f))
shutil.copytree(os.path.join(c, 'api'), os.path.join(comp, 'api'))
shutil.copytree(os.path.join(c, 'fonts'), os.path.join(comp, 'fonts'))
pages, pages_icons = read(os.path.join(BUILD, 'pages.css')), read(os.path.join(BUILD, 'pages-icons.css'))
hp = sha(pages, pages_icons)
write(os.path.join(comp, f'pages-{hp}.css'), pages)
write(os.path.join(comp, f'pages-icons-{hp}.css'), pages_icons)
csp = py('cspicons.py', os.path.join(comp, 'chrome/icons'))
hc = sha(csp)
write(os.path.join(comp, f'csp-icons-{hc}.css'), csp)
shutil.copy(os.path.join(c, 'api/composer.js'), os.path.join(comp, 'chrome/composer.js'))
impl_path = os.path.join(comp, 'api/implementation.js')
impl = (read(impl_path)
        .replace('resolve("csp-icons.css")', f'resolve("csp-icons-{hc}.css")')
        .replace('resolve("pages.css")', f'resolve("pages-{hp}.css")')
        .replace('resolve("pages-icons.css")', f'resolve("pages-icons-{hp}.css")'))
write(impl_path, impl)
write(os.path.join(comp, 'THIRD-PARTY-NOTICES.txt'), notice)
comp_version = json.loads(read(os.path.join(comp, 'manifest.json')))['version']
zipdir(comp, os.path.join(DIST, f'Zenbird-Ergaenzung-{comp_version}.xpi'))

# 4) userChrome.css / userContent.css (alternative without add-ons)
uc = full.replace('  Diese Datei lädt das Theme über „theme_experiment“.',
                  '  ALS userChrome.css: zusammen mit userContent.css in den Ordner <Profil>/chrome/\n'
                  '  legen, in der Konfiguration „toolkit.legacyUserProfileCustomizations.stylesheets“\n'
                  '  auf true setzen und Thunderbird neu starten. Am besten zusammen mit dem Theme\n'
                  '  (liefert die Fensterfarben) oder mit dem eingebauten Theme „Dunkel“.\n\n'
                  '  Im Theme lädt Thunderbird diese Datei über „theme_experiment“.', 1)
write(os.path.join(DIST, 'userChrome.css'), uc)
ns = '@namespace html url("http://www.w3.org/1999/xhtml");\n'
reader = read(os.path.join(c, 'reader.css')).split('*/', 1)[1]
write(os.path.join(DIST, 'userContent.css'), ns + '''/*
  Zenbird – userContent.css (Weg über userChrome.css, ohne die Ergänzung)
  1) Angezeigte Mails: Hintergrund wie der Lesebereich, Text als ruhige Spalte.
  2) Einstellungen, Add-ons, Kontoeinstellungen: Zen-Palette (ohne Icons).
  Wer Theme + „Zenbird – Ergänzung“ nutzt, braucht diese Datei nicht.
*/
@-moz-document url-prefix("mailbox:"), url-prefix("imap:"), url-prefix("news:"), url-prefix("ews:"), url-prefix("graph:") {
''' + reader.strip() + '''
}
@-moz-document url-prefix("about:preferences"), url-prefix("about:addons"), url-prefix("about:accountsettings") {
''' + pages.replace(ns, '') + '''
}
''')

# 5) Everything worked: replace dist/
out = os.path.join(ROOT, 'dist')
shutil.rmtree(out, ignore_errors=True)
shutil.copytree(DIST, out)

for f in sorted(os.listdir(DIST)):
    print(f'{os.path.getsize(os.path.join(DIST, f)):>9}  dist/{f}')
