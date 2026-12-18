import re, urllib.parse
import os as _os
ROOT=_os.environ.get('ZENBIRD_ROOT') or _os.path.dirname(_os.path.dirname(_os.path.abspath(__file__)))
T=ROOT+'/tools/'; S=ROOT+'/src/'; B=ROOT+'/build/'
exec(open(T+'iconmap.py').read())
exec(open(T+'hugemap.py').read())
# Hugeicons (MIT), Stil „stroke rounded“, über Iconify-JSON
import json
_SET=json.load(open(ROOT+'/node_modules/@iconify-json/hugeicons/icons.json'))
_ICONS=_SET['icons']; _AL=_SET.get('aliases',{})
MAP.update({k:(v if v.startswith('art:') else 'huge:'+v) for k,v in TBV.items()})
MUTED='#8E8982'; TEXT2='#B8B2A9'; TEXT='#E8E4DE'; ACC='oklch(from AccentColor max(l, 0.74) c h)'; ONACC='AccentColorText'
STROKE='1.75'
_cache={}
USED=set()
def icon_body(name):
    while name not in _ICONS and name in _AL: name=_AL[name]['parent']
    ic=_ICONS[name]; return ic['body'], ic.get('width',_SET.get('width',24)), ic.get('height',_SET.get('height',24))
# Antworten/Weiterleiten exakt wie im Entwurf (ZenApp): gleiches Paar, gespiegelt
ART = {
 'reply':'<path d="M9 14 4 9l5-5"/><path d="M4 9h10a6 6 0 0 1 6 6v4"/>',
 'reply-all':'<path d="M7 14 2 9l5-5"/><path d="M12 14 7 9l5-5"/><path d="M7 9h8a6 6 0 0 1 6 6v4"/>',
 'forward':'<path d="m15 14 5-5-5-5"/><path d="M20 9H10a6 6 0 0 0-6 6v4"/>',
}
def svg(name, color, size=16, sw=None, fill=None):
    k=(name,color,size,fill,sw)
    if k in _cache: return _cache[k]
    if name.startswith('art:'):
        s=f'<svg xmlns="http://www.w3.org/2000/svg" width="{size}" height="{size}" viewBox="0 0 24 24" fill="none" stroke="{color}" stroke-width="{sw or STROKE}" stroke-linecap="round" stroke-linejoin="round">{ART[name[4:]]}</svg>'
        r='url("data:image/svg+xml,'+urllib.parse.quote(s,safe=" =:/;,'-.")+'")'
        _cache[k]=r; return r
    base=name[5:] if name.startswith('huge:') else L2H[name]
    USED.add(base)
    body,w,h=icon_body(base)
    body=body.replace('currentColor',color)
    if fill: body=body.replace('fill="none"',f'fill="{fill}"',1)
    # Strichstärke: Hugeicons liefert 1,5; das Theme zeichnet etwas kräftiger mit 1,75
    body=body.replace('stroke-width="1.5"',f'stroke-width="{sw or STROKE}"')
    s=f'<svg xmlns="http://www.w3.org/2000/svg" width="{size}" height="{size}" viewBox="0 0 {w} {h}">{body}</svg>'
    s=re.sub(r'\s+',' ',s).replace('> <','><').strip()
    r='url("data:image/svg+xml,'+urllib.parse.quote(s,safe=" =:/;,'-.")+'")'
    _cache[k]=r; return r
VARS=[l.split(':')[0].strip() for l in open(T+'iconvars.txt')]
def entries(bases=None):
    out=[]
    for v in VARS:
        b=v[len('--icon-'):]; m=re.match(r'(.*?)(?:-(xs|sm|md|lg))?$',b)
        base,suf=m.group(1),m.group(2) or ''
        if base in MAP and (bases is None or base in bases):
            out.append((v,MAP[base],SIZE[suf]))
    return out
NOT=':root:not([windowtype="mail:accountcentral"], [windowtype="msgcompose"])'
def scope(sel):
    # Konto-Übersicht und Verfassen verbieten eingebettete Bilder: dort Thunderbirds Icons lassen
    parts=[p.strip() for p in sel.split(',')]
    return ",\n".join(NOT if p==':root' else NOT+' '+p for p in parts)
def block(sel, items, color):
    sel=scope(sel)
    return "\n".join([f"{sel} {{"]+[f"  {v}: {svg(n,color,sz)} !important;" for v,n,sz in items]+["}"])
FOLDER={'folder','inbox','draft','sent','archive','trash','spam','template','outbox','rss','newsletter','tag',
        'globe','globe-secure','folder-filter','mail','mail-secure','mail-lock','clock','folder-rss'}
QFB={'pin','unread','star','address-book','tag','attachment','filter','display-options','more','kebab'}
HEADER={'reply','reply-all','reply-list','forward','archive','spam','trash','restore','kebab','redirect','star'}
NEWISH={'add','new-mail','new-event','new-contact','new-task','new-address-book','new-chat','pencil','circle-add'}
FP={'--folder-pane-icon-new':('pencil-line',ONACC),'--folder-pane-icon-more':('ellipsis',MUTED),'--folder-pane-icon-download':('huge:refresh',MUTED)}
out=["""/* ═════════════ Icons: Hugeicons (MIT-Lizenz, https://hugeicons.com) ═════════════
   Alle Thunderbird-Icon-Variablen (--icon-…) werden durch Hugeicons (Stroke Rounded)
   ersetzt – in Menüs, Symbolleisten, Ordnern, Kalender, Adressbuch, Verfassen.
   Eingebettete Bilder kann Thunderbird nicht selbst einfärben; deshalb gibt es
   jedes Icon passend zum Ort in hell, gedämpft, Akzent oder Text-auf-Akzent.
   Diese Zeilen werden erzeugt (gen/icons.py), nicht von Hand pflegen. */"""]
out.append(block(":root",entries(),TEXT2))
out.append("/* Ordnerbereich: gedämpft, gewählter Ordner im Akzent */")
out.append("/* Statusicons (Warnung, Fehler, Erfolg) in den gedämpften Zen-Statusfarben */")
STATUS={'warning':'#F5B83D','warning-dialog':'#F5B83D','error-circle':'#F26D5B','error':'#F26D5B','success':'#4CC47A','check-circle':'#4CC47A'}
for b,c in STATUS.items():
    it=[e for e in entries({b})]
    if it: out.append(block(":root",it,c))
out.append(block('notification-message[type="success"],\nmoz-message-bar[type="success"]',[(v,'circle-check',sz) for v,n,sz in entries({'check','success'})],'#4CC47A'))
out.append(block('notification-message[type="info"],\nmoz-message-bar:is([type="info"], :not([type]))',entries({'info','information'}),ACC))
out.append(block("#folderTree",entries(FOLDER),MUTED))
out.append(block("#folderTree li.selected > .container,\n#folderPane:not(:hover) #folderTree li:has(li.selected) > .container",entries(FOLDER),ACC))
out.append("""#folderTree li > .container > .icon {
  --icon-color: currentColor !important;
}""")
out.append("/* Leisten über der Liste: gedämpft, Hover hell, aktiv im Akzent */")
out.append(block("#quick-filter-bar,\n#threadPaneHeaderBar,\n#folderPaneHeaderBar",entries(QFB),MUTED))
out.append(block("#quick-filter-bar button:hover,\n#threadPaneHeaderBar button:hover,\n#folderPaneHeaderBar button:hover",entries(QFB),TEXT))
out.append(block('#quick-filter-bar button[aria-pressed="true"],\n#threadPaneHeaderBar button[aria-pressed="true"]',entries(QFB),ACC))
out.append("/* Aktionen im Mail-Kopf: Hover hell */")
out.append(block("#header-view-toolbar toolbarbutton:hover,\n#starMessageButton:hover",entries(HEADER),TEXT))
out.append("/* Buttons mit Akzentfläche: Icon in der Textfarbe auf Akzent */")
out.append(block(".button-primary,\n#folderPaneWriteMessage,\n#unifiedToolbarContent .write-message",entries(NEWISH),ONACC))
out.append(NOT+" {\n"+"\n".join(f"  {k}: {svg(n,c)} !important;" for k,(n,c) in FP.items() if c!=ONACC)+"\n}")
out.append("#folderPaneWriteMessage {\n  --folder-pane-icon-new: "+svg('huge:mail-add-01',ONACC,20)+" !important;\n}")
out.append(block("#folderPaneHeaderBar button:hover",[('--folder-pane-icon-more','ellipsis',16),('--folder-pane-icon-download','huge:refresh',16)],TEXT))

# ── Icons, die Thunderbird direkt als Datei verdrahtet (src / list-style-image) ──
SRC = {  # Pfadende der Original-Datei -> (Lucide-Name → Hugeicons über hugemap.py, Farbe)
 'icons/close.svg':('x',MUTED),
 'icons/new/nav-down-sm.svg':('chevron-down',MUTED),'icons/new/nav-up-sm.svg':('chevron-up',MUTED),
 'compact/folder.svg':('folder',TEXT2),'compact/settings.svg':('settings',TEXT2),
 'compact/calendar.svg':('calendar',TEXT2),'compact/address-book.svg':('book-user',TEXT2),
 'compact/chat.svg':('message-circle',TEXT2),'compact/tasks.svg':('list-checks',TEXT2),
 'compact/account-settings.svg':('user-cog',TEXT2),'compact/extension.svg':('puzzle',TEXT2),
 'extensions/extension.svg':('puzzle',TEXT2),'compact/info.svg':('info',TEXT2),
 'icons/info.svg':('info',TEXT2),'icons/information.svg':('info',TEXT2),
 'compact/star.svg':('star',TEXT2),'compact/checkbox.svg':('square-check',MUTED),
 'compact/priority.svg':('chevrons-up',MUTED),'compact/user-list-alt.svg':('users',TEXT2),
 'icons/search-glass.svg':('search',MUTED),'icons/connection-secure.svg':('lock',MUTED),
 'icons/new/bell-disabled.svg':('bell-off',MUTED),'icons/new/calendar-empty.svg':('calendar',TEXT2),
 'icons/attach.svg':('paperclip',TEXT2),'normal/calendar-invite.svg':('calendar-plus',TEXT2),
 'touch/settings.svg':('settings',TEXT2),'touch/paint-palette.svg':('palette',TEXT2),
 'touch/pencil.svg':('pencil',TEXT2),'touch/lock.svg':('lock',TEXT2),'touch/chat.svg':('message-circle',TEXT2),
 'lg/mobile-export.svg':('smartphone',TEXT2),
 'new/address-book-indicator.svg':('book-user',MUTED),
 'compact/event-status.svg':('circle-dot',TEXT2),
}
SIZEOF = lambda k: 20 if ('touch/' in k or 'lg/' in k) else 16
src_rules=[]
for k,(n,c) in SRC.items():
    src_rules.append(f'img[src$="{k}"] {{\n  content: {svg(n,c,SIZEOF(k))} !important;\n}}')
out.append("/* Bilder, die Thunderbird direkt über src setzt (Tabs, Einstellungen, Mail-Kopf …) */")
for r in src_rules:
    sel,rest=r.split(' {',1)
    out.append(scope(sel)+' {'+rest)
# Tab-Schließen: hell beim Drüberfahren
out.append(scope('#tabmail-tabs .tab-close-button:hover img.tab-close-icon')+' {\n  content: '+svg('x',TEXT)+' !important;\n}')
# Gewählter Tab: Icon hell
LSI = {  # Element mit list-style-image -> Lucide-Name (→ Hugeicons)
 '.findbar-find-next':'chevron-down','.findbar-find-previous':'chevron-up',
 'image.treecol-sortdirection':'arrow-down-narrow-wide',
 '#appMenu-fontSizeReduce-button':'circle-minus','#appMenu-fontSizeEnlarge-button':'circle-plus',
 '#openpgpImportButton':'key-round',
 '.close-icon':'x',
 '#button-status':'circle-dot',
}
out.append("/* Buttons, die ihr Icon direkt über list-style-image setzen */")
for sel,n in LSI.items():
    out.append(scope(sel)+' {\n  list-style-image: '+svg(n,TEXT2)+' !important;\n}')
out.append(scope('image.treecol-sortdirection[sortDirection="descending"]')+' {\n  list-style-image: '+svg('arrow-up-wide-narrow',TEXT2)+' !important;\n}')

# Markierte Nachrichten: gefüllter goldener Stern (Thunderbird färbt sonst über fill ein)
STARS=[(v,sz) for v,n,sz in entries({'star'})]
GOLD='#F5B83D'  # = Warnfarbe (--zen-warning)
def starblock(sel):
    return scope(sel)+" {\n"+"\n".join(f"  {v}: {svg('star',GOLD,sz,fill=GOLD)} !important;" for v,sz in STARS)+"\n}"
out.append(block("#offline-status",entries({"offline"}),"#F5B83D"))
out.append("/* Markiert: gefüllter in der Warnfarbe Stern */")
out.append(starblock('#starMessageButton.flagged,\nbutton.email-action-flagged.flagged,\n#threadTree tr[data-properties~="flagged"]'))
out.append(scope('#starMessageButton.flagged img,\nbutton.email-action-flagged.flagged img')+" {\n  content: "+svg('star',GOLD,16,fill=GOLD)+" !important;\n}")
out.append(scope('img[src$="compact/star.svg"]')+" {\n  content: "+svg('star',TEXT2)+" !important;\n}")
# Obere Leiste „Schreiben“: Stift wie im Entwurf; Ordner-Leiste: Auf-/Zuklappen
out.append(NOT+" #unifiedToolbarContent .write-message .button-icon {\n  content: "+svg("huge:pencil-edit-01",ONACC,16)+" !important;\n}")
out.append(":root {\n  --zen-icon-folders: "+svg("huge:text-indent-more",MUTED,20)+";\n  --zen-icon-folders-hover: "+svg("huge:text-indent-more",TEXT,20)+";\n  --zen-icon-folders-open: "+svg("huge:menu-collapse",ACC,20)+";\n}")
# Einstellungen: Navigation wie die Leiste links (Icon als Maske, Farbe frei)
PREF={'general':'settings','appearance':'palette','compose':'pencil','privacy':'lock','chat':'message-circle',
      'qrexport':'smartphone','calendar':'calendar','account':'user-cog','addons':'puzzle'}
out.append(":root {\n"+"\n".join(f"  --zen-mask-pref-{k}: {svg(n,'black',24)};" for k,n in PREF.items())+"\n}")
out.append(":root {\n  --zen-icon-search-15: "+svg("huge:search-01",MUTED,15)+";\n}")
out.append(":root {\n  --zen-icon-moon: "+svg("moon",TEXT2,18)+";\n  --zen-icon-sun: "+svg("sun",TEXT,18)+";\n}")
out.append("/* Häkchen in Menüs */")
out.append(scope('menuitem[checked]:not([checked="false"]) > .menu-icon,\nmenuitem[checked]:not([checked="false"]) > .menu-iconic-left > .menu-iconic-icon,\nmenuitem[checked]:not([checked="false"]) img.menu-icon')+" {\n  content: "+svg('check',ACC,16)+" !important;\n}")
out.append(scope('#noConvBox')+" {\n  background-image: "+svg('info',MUTED,24)+" !important;\n}")
SP={'mail':'mail','addressBook':'book-user','calendar':'calendar','tasks':'list-checks',
    'chat':'message-circle','settings':'sliders-horizontal','collapse':'huge:panel-left-open'}
out.append("/* Bereichsleiste: Icons als Maske, Farbe = Textfarbe des Buttons */")
out.append(":root {\n"+"\n".join(f"  --zen-mask-{k}: {svg(n,'black',24)};" for k,n in SP.items())+"\n}")
out.append("""#spacesToolbar .spaces-toolbar-button > img {
  width: 20px !important;
  height: 20px !important;
  mask-repeat: no-repeat !important;
  mask-position: center !important;
  mask-size: 20px 20px !important;
}""")
for k in SP:
    out.append(f"#{k}Button > img {{ mask-image: var(--zen-mask-{k}) !important; object-position: -999px -999px !important; background-color: currentColor !important; }}")
# Bereiche-Menü: „Symbolleiste anzeigen“ mit Panel-Icon statt Pfeilen
out.append("#spacesPopupButtonReveal {\n  --menuitem-icon: "+svg("huge:panel-left-close",TEXT2,16)+" !important;\n}\n#spacesPopupButtonReveal image, #spacesPopupButtonReveal .menu-icon {\n  transform: none !important;\n}")
# Eigener Editor im Vorschaubereich
ZC={'attach':'attachment-01','save':'floppy-disk','popout':'square-arrow-up-right','close':'cancel-01',
    'bold':'text-bold','italic':'text-italic','underline':'text-underline','ul':'left-to-right-list-bullet',
    'ol':'left-to-right-list-number','link':'link-01','clear':'text-clear'}
out.append(":root {\n"+"\n".join(f"  --zen-zc-{k}: {svg('huge:'+n,TEXT2,18)};" for k,n in ZC.items())+
  f"\n  --zen-zc-remove: {svg('huge:cancel-01',MUTED,14)};\n  --zen-zc-send: {svg('huge:sent',ONACC,16)};\n}}")
print("\n".join(out))
