import os as _os
ROOT=_os.environ.get('ZENBIRD_ROOT') or _os.path.dirname(_os.path.dirname(_os.path.abspath(__file__)))
T=ROOT+'/tools/'; S=ROOT+'/src/'; B=ROOT+'/build/'
s=open(S+'theme/zen.css').read()
head=s[:s.index("/* ═════════════ Hauptfenster (messenger.xhtml) ═════════════ */")]
head=head[head.index(":root {"):]
btn=s[s.index("/* ═════════════ Buttons, Hinweisleisten ═════════════ */"):s.index("/* ═════════════ Kalender und Aufgaben ═════════════ */")]
ns='@namespace html url("http://www.w3.org/1999/xhtml");\n'
head=head.replace(ns,'')
menus=s[s.index("/* Menüs & Popups"):s.index("/* ═════════════ Buttons, Hinweisleisten")] if "/* Menüs & Popups" in s else ""
extra=open(S+'companion/pages-extra.css').read()
open(B+'pages-icons.css','w').write(open(B+'icons.css').read())
open(B+'pages.css','w').write(ns+"/* Zen Dark – Ergänzung: Stile für Einstellungen, Add-ons, Kontoeinstellungen und Dialoge.\n   Wird aus zen.css erzeugt. */\n"+head+menus+btn+extra)

# Masken der Einstellungs-Navigation auch in pages.css (für userContent.css)
import re as _re
ic=open(B+'icons.css').read()
m=_re.search(r':root \{\n  --zen-mask-pref-general.*?\n\}', ic, _re.S)
if m:
    with open(B+'pages.css','a') as f:
        f.write('\n'+m.group(0)+'\n')
