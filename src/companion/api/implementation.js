/* Zenbird – Ergänzung: Seiten-Stile
 *
 * Ein Theme erreicht in Thunderbird nur Dokumente mit Theme-Unterstützung
 * (Hauptfenster, Ordner/Liste, Mail-Kopf, Adressbuch). Einstellungen,
 * Add-ons-Verwaltung, Kontoeinstellungen und viele Dialoge bleiben sonst im
 * Standard-Dunkel. Diese Datei lädt pages.css als Stylesheet in genau diese
 * Dokumente – und nur, solange „Zenbird“ das aktive Theme ist.
 */
"use strict";

var { ExtensionCommon } = ChromeUtils.importESModule(
  "resource://gre/modules/ExtensionCommon.sys.mjs"
);

Cu.importGlobalProperties(["fetch"]);

const THEME_ID = "zenbird@thunderbird-theme";
const PAGE_PREFIXES = [
  "about:preferences",
  "about:addons",
  "about:accountsettings",
  "about:accountsetup",
  "about:import",
];

// Seiten, die eingebettete Bilder (data:) per CSP verbieten: dort kommen die
// Hugeicons als chrome://zenbird/…-Dateien (csp-icons.css)
const CSP_DOCS = [
  "about:addons",
  "chrome://messenger/content/msgAccountCentral.xhtml",
  "chrome://messenger/content/messengercompose/messengercompose.xhtml",
  "chrome://messenger-newsblog/content/am-newsblog.xhtml",
];

// Termin/Aufgabe: Das Beschreibungsfeld ist ein eigenes Dokument, das
// Thunderbird fest auf #2A2A2E setzt; das Theme allein erreicht es nicht
const EVENT_URL = "chrome://calendar/content/calendar-item-iframe.xhtml";
const EVENT_EDITOR_SHEET =
  "data:text/css," +
  encodeURIComponent(
    'body { background-color: #201F1D !important; color: #E8E4DE !important; font: 14px/1.5 "Segoe UI Variable Text", "Segoe UI", system-ui, sans-serif; }'
  );

function themeActive() {
  return (
    Services.prefs.getStringPref("extensions.activeThemeID", "") === THEME_ID
  );
}

// Schriften aus der Ergänzung: Inter (Text) und Manrope (Überschriften).
// Thunderbirds Fenster erlauben per CSP keine Schriften aus Add-ons oder
// data:-Adressen. Eine FontFace aus Binärdaten lädt nichts nach und ist davon
// nicht betroffen; sie gilt nur in dem Dokument, dem sie hinzugefügt wird.
const LATIN =
  "U+0000-00FF,U+0131,U+0152-0153,U+02BB-02BC,U+02C6,U+02DA,U+02DC,U+0304,U+0308,U+0329,U+2000-206F,U+20AC,U+2122,U+2191,U+2193,U+2212,U+2215,U+FEFF,U+FFFD";
const LATIN_EXT =
  "U+0100-02BA,U+02BD-02C5,U+02C7-02CC,U+02CE-02D7,U+02DD-02FF,U+0304,U+0308,U+0329,U+1D00-1DBF,U+1E00-1E9F,U+1EF2-1EFF,U+2020,U+20A0-20AB,U+20AD-20C4,U+2113,U+2C60-2C7F,U+A720-A7FF";
const FONTS = [
  ["Zen Inter", "fonts/inter-latin-wght-normal.woff2", LATIN],
  ["Zen Inter", "fonts/inter-latin-ext-wght-normal.woff2", LATIN_EXT],
  ["Zen Manrope", "fonts/manrope-latin-wght-normal.woff2", LATIN],
  ["Zen Manrope", "fonts/manrope-latin-ext-wght-normal.woff2", LATIN_EXT],
];

function chromeDoc(doc) {
  if (!doc?.nodePrincipal?.isSystemPrincipal || !doc.fonts) {
    return false;
  }
  const url = doc.documentURI || "";
  return url.startsWith("chrome://") || url.startsWith("about:");
}

function wanted(doc) {
  if (!doc?.nodePrincipal?.isSystemPrincipal) {
    return false;
  }
  const url = doc.documentURI || "";
  if (PAGE_PREFIXES.some(p => url.startsWith(p))) {
    return true;
  }
  // Dialogfenster von Thunderbird ohne eigene Theme-Unterstützung
  return (
    url.startsWith("chrome://") &&
    url.endsWith(".xhtml") &&
    !url.endsWith("/messenger.xhtml") &&
    !doc.documentElement?.hasAttribute("lightweightthemes")
  );
}

// Ordner-Leiste (about:3pane): Knopf zum Auf- und Zuklappen der vollen
// Ordnerliste. Das Theme blendet ihn nur ein, wenn die Ordner als Icon-Leiste
// erscheinen; sonst bleibt er versteckt (hidden).
const XHTML = "http://www.w3.org/1999/xhtml";
function addFolderToggle(doc) {
  const pane = doc.getElementById("folderPane");
  const tree = doc.getElementById("folderTree");
  if (!pane || !tree || doc.getElementById("zenFolderToggle")) {
    return;
  }
  const body = doc.body;
  const btn = doc.createElementNS(XHTML, "button");
  btn.id = "zenFolderToggle";
  btn.type = "button";
  btn.hidden = true;
  btn.title = "Alle Ordner";
  btn.setAttribute("aria-label", "Alle Ordner");
  btn.setAttribute("aria-expanded", "false");
  const set = open => {
    body.toggleAttribute("zen-folders-open", open);
    btn.setAttribute("aria-expanded", String(open));
  };
  const onClick = e => {
    e.stopPropagation();
    set(!body.hasAttribute("zen-folders-open"));
  };
  // Ordner gewählt, daneben geklickt oder Esc: wieder einklappen
  const onSelect = () => set(false);
  const onDown = e => {
    if (body.hasAttribute("zen-folders-open") && !pane.contains(e.target)) {
      set(false);
    }
  };
  const onKey = e => {
    if (e.key == "Escape" && body.hasAttribute("zen-folders-open")) {
      set(false);
    }
  };
  btn.addEventListener("click", onClick);
  tree.addEventListener("select", onSelect);
  doc.addEventListener("mousedown", onDown, true);
  doc.addEventListener("keydown", onKey, true);
  pane.appendChild(btn); // unten in der Leiste
  // Theme zeigt die Icon-Leiste nur, wenn dieser Knopf da ist (sonst kämen
  // Nutzer ohne Ergänzung nicht mehr an Unterordner)
  body.setAttribute("zen-rail", "true");
  doc.__zenToggleCleanup = () => {
    tree.removeEventListener("select", onSelect);
    doc.removeEventListener("mousedown", onDown, true);
    doc.removeEventListener("keydown", onKey, true);
    btn.remove();
    body.removeAttribute("zen-folders-open");
    body.removeAttribute("zen-rail");
  };
}

const COMPOSE_URL =
  "chrome://messenger/content/messengercompose/messengercompose.xhtml";

var zenPages = class extends ExtensionCommon.ExtensionAPI {
  onStartup() {
    // Icon-Dateien als chrome://zenbird/content/… bereitstellen
    try {
      const aomStartup = Cc[
        "@mozilla.org/addons/addon-manager-startup;1"
      ].getService(Ci.amIAddonManagerStartup);
      const manifestURI = Services.io.newURI(
        "manifest.json",
        null,
        this.extension.rootURI
      );
      this.chromeHandle = aomStartup.registerChrome(manifestURI, [
        ["content", "zenbird", "chrome/"],
      ]);
      Services.obs.notifyObservers(null, "chrome-flush-caches");
    } catch (e) {
      console.error("Zenbird: chrome-Registrierung", e);
    }
    this.cspSheet = this.extension.rootURI.resolve("csp-icons.css");
    this.navIcons = {};
    fetch(this.extension.rootURI.resolve("chrome/nav.json"))
      .then(r => r.json())
      .then(j => {
        this.navIcons = j;
        this.applyToOpenDocuments();
      })
      .catch(() => {});
    this.fontData = null;
    this.fontWaiting = [];
    this.loadFonts();
    this.sheet = this.extension.rootURI.resolve("pages.css");
    this.iconSheet = this.extension.rootURI.resolve("pages-icons.css");
    this.docs = new Set();
    this.panes = new Set();
    // Eigener Editor im Vorschaubereich (composer.js)
    try {
      const scope = {};
      Services.scriptloader.loadSubScript(
        "chrome://zenbird/content/composer.js?" + Date.now(),
        scope
      );
      const editorSheet = this.extension.baseURL + "compose.css";
      this.composer = new scope.ZenComposer({
        editorSheet,
        // Stylesheet des Themes (Name mit Prüfsumme steht im Manifest)
        sheets: () => {
          try {
            const { ExtensionParent } = ChromeUtils.importESModule(
              "resource://gre/modules/ExtensionParent.sys.mjs"
            );
            const ext = ExtensionParent.GlobalManager.getExtension(THEME_ID);
            const css = ext?.manifest?.theme_experiment?.stylesheet;
            return css ? [ext.rootURI.resolve(css)] : [];
          } catch (e) {
            return [];
          }
        },
      });
    } catch (e) {
      console.error("Zenbird: composer.js", e);
    }
    this.observer = subject => {
      const doc = subject;
      if (chromeDoc(doc) && themeActive()) {
        this.addFonts(doc);
      }
      if (doc.documentURI === "chrome://messenger/content/messenger.xhtml") {
        doc.defaultView?.addEventListener(
          "load",
          () => this.quietNavTips(doc),
          { once: true }
        );
      }
      if ((doc.documentURI || "").startsWith("about:3pane")) {
        this.watchPane(doc);
      }
      if ((doc.documentURI || "").startsWith("about:message")) {
        this.watchMessage(doc);
      }
      if (doc.documentURI === EVENT_URL && themeActive()) {
        this.styleEventEditor(doc);
      }
      if (this.isCsp(doc)) {
        this.applyCsp(doc);
      }
      if (
        doc.documentURI === COMPOSE_URL &&
        themeActive() &&
        doc.defaultView &&
        this.composer
      ) {
        try {
          this.composer.intercept(doc.defaultView);
        } catch (e) {
          console.error("Zenbird: Editor", e);
        }
      }
      if (!wanted(doc)) {
        return;
      }
      const apply = () => this.apply(doc);
      if (doc.readyState === "loading") {
        doc.addEventListener("DOMContentLoaded", apply, { once: true });
      } else {
        apply();
      }
    };
    Services.obs.addObserver(this.observer, "document-element-inserted");
    for (const w of Services.wm.getEnumerator("mail:3pane")) {
      this.quietNavTips(w.document);
    }
    this.applyToOpenDocuments();
  }

  isCsp(doc) {
    const url = doc?.documentURI || "";
    return (
      !!doc?.nodePrincipal?.isSystemPrincipal &&
      CSP_DOCS.some(p => url.startsWith(p))
    );
  }

  applyCsp(doc) {
    if (!themeActive() || !doc.defaultView) {
      return;
    }
    const wu = doc.defaultView.windowUtils;
    if (!doc.__zenCsp) {
      try {
        wu.loadSheetUsingURIString(this.cspSheet, wu.AUTHOR_SHEET);
        doc.__zenCsp = true;
        this.docs.add(Cu.getWeakReference(doc));
      } catch (e) {}
    }
    // Add-ons-Verwaltung: Icons der Seitennavigation sitzen im Schatten-DOM,
    // ihre Quelle kommt aus dem Attribut iconsrc
    if ((doc.documentURI || "").startsWith("about:addons")) {
      // Icons in zwei Fassungen: gedämpft (#8E8982) und – für den gewählten
      // Bereich – in der Akzentfarbe, wie die Leiste links
      const setNav = () => {
        const nav = doc.querySelector("moz-page-nav");
        const current = nav?.getAttribute("currentview");
        for (const b of doc.querySelectorAll("moz-page-nav-button")) {
          const view = b.getAttribute("view");
          const key =
            view ||
            (/(settings|preferences)/i.test(b.id)
              ? "settings"
              : /help|support/i.test(
                    b.id + " " + (b.getAttribute("data-l10n-id") || "") + " " + (b.getAttribute("iconsrc") || "")
                  )
                ? "help"
                : "");
          const set = this.navIcons[key];
          if (!set) {
            continue;
          }
          const src = view && view === current ? set.acc : set.mut;
          if (b.getAttribute("iconsrc") !== src) {
            b.setAttribute("iconsrc", src);
          }
        }
      };
      setNav();
      // Bei einem Update der Ergänzung den Beobachter der alten Fassung ersetzen
      doc.__zenNavObs?.disconnect();
      {
        const obs = new doc.defaultView.MutationObserver(setNav);
        obs.observe(doc, {
          childList: true,
          subtree: true,
          attributes: true,
          attributeFilter: ["currentview"],
        });
        doc.__zenNavObs = obs;
      }
    }
  }

  styleEventEditor(doc) {
    doc.defaultView?.addEventListener(
      "load",
      () => {
        const win = doc.getElementById("item-description")?.contentWindow;
        try {
          win?.windowUtils.loadSheetUsingURIString(
            EVENT_EDITOR_SHEET,
            win.windowUtils.AUTHOR_SHEET
          );
        } catch (e) {
          console.error("Zenbird: Terminbeschreibung", e);
        }
      },
      { once: true }
    );
  }

  watchPane(doc) {
    const add = () => {
      try {
        addFolderToggle(doc);
        this.panes.add(Cu.getWeakReference(doc));
      } catch (e) {
        console.error("Zenbird: Ordner-Knopf", e);
      }
    };
    if (doc.readyState === "loading") {
      doc.addEventListener("DOMContentLoaded", add, { once: true });
    } else {
      add();
    }
  }

  async loadFonts() {
    try {
      this.fontData = await Promise.all(
        FONTS.map(async ([family, file, range]) => {
          const res = await fetch(this.extension.rootURI.resolve(file));
          return [family, await res.arrayBuffer(), range];
        })
      );
    } catch (e) {
      console.error("Zenbird: Schriften nicht geladen", e);
      this.fontData = [];
    }
    const waiting = this.fontWaiting;
    this.fontWaiting = [];
    for (const ref of waiting) {
      const doc = ref.get();
      if (doc) {
        this.addFonts(doc);
      }
    }
  }

  addFonts(doc) {
    if (!this.fontData) {
      this.fontWaiting.push(Cu.getWeakReference(doc));
      return;
    }
    const win = doc.defaultView;
    if (!win || !doc.fonts || doc.__zenFonts) {
      return;
    }
    doc.__zenFonts = [];
    for (const [family, data, range] of this.fontData) {
      try {
        const face = new win.FontFace(family, data.slice(0), {
          weight: "100 900",
          style: "normal",
          unicodeRange: range,
        });
        doc.fonts.add(face);
        doc.__zenFonts.push(face);
      } catch (e) {
        console.error("Zenbird: Schrift", family, e);
      }
    }
  }

  apply(doc) {
    if (!themeActive() || !doc.defaultView) {
      return;
    }
    const wu = doc.defaultView.windowUtils;
    try {
      wu.loadSheetUsingURIString(this.sheet, wu.AUTHOR_SHEET);
      this.docs.add(Cu.getWeakReference(doc));
    } catch (e) {
      // Stylesheet war schon geladen oder das Dokument ist weg.
    }
    // Die Lucide-Icons sind eingebettete Bilder (data:). Manche Seiten
    // verbieten das; dort bleiben Thunderbirds eigene Icons stehen.
    const img = doc.createElementNS("http://www.w3.org/1999/xhtml", "img");
    img.onload = () => {
      img.remove();
      if (img.naturalWidth > 0 && doc.defaultView) {
        try {
          wu.loadSheetUsingURIString(this.iconSheet, wu.AUTHOR_SHEET);
        } catch (e) {}
      }
    };
    // Bilder aus data: verboten (z. B. viele Kontoeinstellungs-Seiten):
    // dann die Icons als chrome://zenbird-Dateien laden
    img.onerror = () => {
      img.remove();
      this.applyCsp(doc);
    };
    img.style.display = "none";
    img.src =
      "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='1' height='1'/%3E";
    doc.documentElement.appendChild(img);
  }

  // Mail-Kopf beim Scrollen kompakt (zen-compact): Kopf und Text sind zwei
  // getrennte Bereiche, ohne das bliebe nur die untere Hälfte zum Lesen
  watchMessage(doc) {
    const setup = () => {
      const br = doc.getElementById("messagepane");
      const hdr = doc.getElementById("messageHeader");
      this.instanceId ??= Date.now();
      if (!br || !hdr || doc.__zenScrollSetup === this.instanceId) {
        return;
      }
      doc.__zenScrollSetup = this.instanceId;
      const win = doc.defaultView;
      let locked = false;
      let raf = 0;
      const setCompact = on => {
        if (on === hdr.hasAttribute("zen-compact") || locked) {
          return;
        }
        const h0 = hdr.getBoundingClientRect().height;
        hdr.toggleAttribute("zen-compact", on);
        hdr.toggleAttribute("zen-expanding", !on);
        const h1 = hdr.getBoundingClientRect().height;
        if (win.matchMedia("(prefers-reduced-motion: reduce)").matches) {
          hdr.removeAttribute("zen-expanding");
          return;
        }
        locked = true; // Größenänderung des Textbereichs nicht als Scrollen werten
        hdr.style.overflow = "hidden";
        hdr.style.height = h0 + "px";
        hdr.getBoundingClientRect();
        hdr.style.transition = "height 180ms cubic-bezier(.2,0,0,1)";
        hdr.style.height = h1 + "px";
        win.setTimeout(() => {
          hdr.style.removeProperty("overflow");
          hdr.style.removeProperty("height");
          hdr.style.removeProperty("transition");
          hdr.removeAttribute("zen-expanding");
          locked = false;
        }, 200);
      };
      const onScroll = () => {
        if (raf) {
          return;
        }
        raf = win.requestAnimationFrame(() => {
          raf = 0;
          const cw = br.contentWindow;
          if (!cw || !themeActive()) {
            return;
          }
          const y = cw.scrollY;
          const room = cw.scrollMaxY;
          if (!hdr.hasAttribute("zen-compact") && y > 24 && room > 120 + 48) {
            setCompact(true); // nur, wenn danach noch etwas zu scrollen bleibt
          } else if (hdr.hasAttribute("zen-compact") && y <= 2) {
            setCompact(false);
          }
        });
      };
      const hook = () => {
        const cw = br.contentWindow;
        if (!cw) {
          return;
        }
        this.styleMessage(cw);
        // Feeds: Adresse = Name („Itoh Itoh“) – dann nur den Namen zeigen
        win.setTimeout(() => {
          for (const r of hdr.querySelectorAll(".header-recipient")) {
            const n = r.querySelector(".recipient-multi-line-name");
            const a = r.querySelector(".recipient-multi-line-address");
            if (n && a) {
              a.toggleAttribute("zen-same", !a.textContent.trim() || a.textContent.trim() === n.textContent.trim());
            }
          }
        }, 60);
        if (cw.__zenScroll !== this.instanceId) {
          cw.__zenScroll = this.instanceId;
          locked = false;
          setCompact(false); // jede neue Mail beginnt mit vollem Kopf
          cw.addEventListener("scroll", onScroll, { passive: true });
        }
      };
      br.addEventListener("DOMContentLoaded", hook, true);
      br.addEventListener("load", hook, true);
      // Klick auf den Betreff im kompakten Kopf: zurück nach oben
      hdr.addEventListener("click", e => {
        if (hdr.hasAttribute("zen-compact") && e.target.closest?.("#expandedsubjectRow")) {
          br.contentWindow?.scrollTo({ top: 0, behavior: "smooth" });
        }
      });
      hook();
    };
    if (doc.readyState === "complete") {
      setup();
    } else {
      doc.defaultView?.addEventListener("load", setup, { once: true });
    }
  }

  // Lese-Stylesheet als Benutzer-Stylesheet in die angezeigte Mail: schlägt
  // auch !important-Hintergründe der Mail, Schriften des Absenders bleiben
  styleMessage(cw) {
    try {
      this.instanceId ??= Date.now();
      if (!this.extension || !themeActive() || cw.__zenReader === this.instanceId) {
        return;
      }
      const proto = cw.location?.protocol || "";
      if (!/^(mailbox|imap|news|file|x-mozilla|ews|graph|owl)/.test(proto)) {
        return;
      }
      if (!cw.document?.documentElement) {
        return;
      }
      cw.__zenReader = this.instanceId;
      const wu = cw.windowUtils;
      wu.loadSheetUsingURIString(this.extension.baseURL + "reader.css", wu.USER_SHEET);
      const id = this.instanceId;
      const align = () => {
        try {
          if (cw.__zenReader === id && this.extension && themeActive()) {
            this.alignMessage(cw);
          }
        } catch (e) {}
      };
      let timer = 0;
      if (cw.document.readyState === "loading") {
        cw.addEventListener("DOMContentLoaded", align, { once: true });
      } else {
        align();
      }
      if (cw.document.readyState !== "complete") {
        cw.addEventListener("load", align, { once: true });
      }
      cw.addEventListener("resize", () => {
        cw.clearTimeout(timer);
        timer = cw.setTimeout(align, 120);
      });
    } catch (e) {
      console.error("Zenbird: Lese-Stylesheet", e);
    }
  }

  // Newsletter linksbündig wie der Mail-Kopf: von außen nach innen durch die
  // seitenbreiten Hüllen gehen und nur den ersten zentrierten Block nach links
  // setzen. Alles innerhalb dieses Blocks bleibt, wie der Absender es wollte.
  alignMessage(cw) {
    const COLUMN = 640;
    const page = cw.innerWidth;
    const body = cw.document.body;
    if (!body) {
      return;
    }
    const root = cw.document.documentElement;
    const roomy = page >= COLUMN + 80;
    let surface = "";
    root.style.removeProperty("--zen-mail-bg");
    const wide = r => r.width >= page * 0.85;
    const set = (el, name, value) => el.style.setProperty(name, value, "important");
    const blank = el =>
      !el.textContent.trim() && !el.querySelector("img, table, svg, video, hr, input");
    let budget = 600;
    const walk = (el, depth) => {
      const cs = cw.getComputedStyle(el);
      const box = el.getBoundingClientRect();
      const left = box.left + parseFloat(cs.paddingLeft) + parseFloat(cs.borderLeftWidth);
      const right = box.right - parseFloat(cs.paddingRight) - parseFloat(cs.borderRightWidth);
      // Hintergrundfarbe der Mail: soll bis zum Rand und unten weiterlaufen
      // (steht oft nicht an der Zeile, sondern gleich an allen ihren Zellen)
      const colors = new Set(
        el.localName === "tr"
          ? Array.from(el.cells, c => cw.getComputedStyle(c).backgroundColor)
          : [cs.backgroundColor]
      );
      const [color] = colors;
      if (!surface && colors.size === 1 && !/^(transparent|rgba\(.*, 0(\.\d+)?\))$/.test(color) &&
          wide(box) && box.height >= body.scrollHeight * 0.6) {
        surface = color;
      }
      // Randspalte: leere erste Zelle, die den Inhalt nur in die Mitte schiebt
      if (roomy && el.localName === "tr" && el.cells.length > 1) {
        const first = el.cells[0];
        if (blank(first) && first.getBoundingClientRect().width > 24) {
          for (const name of ["width", "min-width", "padding-left", "padding-right"]) {
            set(first, name, "0");
          }
        }
      }
      let blocks = 0;
      for (const child of el.children) {
        if (--budget < 0) {
          return;
        }
        const ccs = cw.getComputedStyle(child);
        if (ccs.display === "none" || /^(absolute|fixed)$/.test(ccs.position)) {
          continue;
        }
        if (ccs.display.startsWith("inline")) {
          continue;
        }
        const r = child.getBoundingClientRect();
        if (!r.width) {
          continue;
        }
        blocks++;
        const before = r.left - left;
        const after = right - r.right;
        if (roomy && !ccs.display.startsWith("table-") && before > 8 && Math.abs(before - after) < 6) {
          set(child, "margin-left", "0");
          set(child, "margin-right", "auto");
        } else if (wide(r) && depth < 30) {
          walk(child, depth + 1);
        }
      }
      // seitenbreite Zeile nur mit Text oder Bild: in derselben Spalte zentrieren
      if (roomy && !blocks && wide(box) && /center/.test(cs.textAlign) && !blank(el)) {
        set(el, "padding-right", `max(${cs.paddingRight}, calc(100% - ${COLUMN}px))`);
      }
    };
    walk(body, 0);
    if (surface) {
      root.style.setProperty("--zen-mail-bg", surface);
    }
  }

  applyToOpenDocuments() {
    const visit = doc => {
      if (!doc) {
        return;
      }
      if (chromeDoc(doc) && themeActive()) {
        this.addFonts(doc);
      }
      if (wanted(doc)) {
        this.apply(doc);
      }
      if ((doc.documentURI || "").startsWith("about:3pane")) {
        this.watchPane(doc);
      }
      if ((doc.documentURI || "").startsWith("about:message")) {
        this.watchMessage(doc);
      }
      if (this.isCsp(doc)) {
        this.applyCsp(doc);
      }
      for (const b of doc.querySelectorAll("browser, iframe")) {
        try {
          visit(b.contentDocument);
        } catch (e) {}
      }
    };
    for (const win of Services.wm.getEnumerator(null)) {
      visit(win.document);
    }
  }

  // Navigationsleiste: System-Tooltips aus, das Theme zeigt eigene (::after).
  // Ein tooltip-Verweis ohne passendes Element unterdrückt den System-Tooltip.
  quietNavTips(doc) {
    const bar = doc?.getElementById("spacesToolbar");
    if (bar && themeActive()) {
      bar.setAttribute("tooltip", "zenNoTooltip");
    }
  }

  /* ── Schreibfenster im Vorschaubereich ──────────────────────────────
   * Thunderbird kann nicht in einem Tab schreiben. Das Schreibfenster wird
   * deshalb rahmenlos genau über den Vorschaubereich des Hauptfensters
   * gelegt und folgt ihm (Verschieben, Größe, Minimieren, Tab-Wechsel). */
  previewRect(mw) {
    try {
      const tab = mw.gTabmail?.currentTabInfo;
      if (tab?.mode?.name !== "mail3PaneTab") {
        return null;
      }
      const br = tab.chromeBrowser;
      const d = br?.contentDocument;
      const mp = d?.getElementById("messagePane");
      if (!mp || d.getElementById("messagePaneSplitter")?.isCollapsed) {
        return null;
      }
      const r = mp.getBoundingClientRect();
      if (r.width < 320 || r.height < 240) {
        return null;
      }
      const b = br.getBoundingClientRect();
      return {
        x: Math.round(mw.mozInnerScreenX + b.left + r.left),
        y: Math.round(mw.mozInnerScreenY + b.top + r.top),
        w: Math.round(r.width),
        h: Math.round(r.height),
        doc: d,
        local: r,
      };
    } catch (e) {
      return null;
    }
  }

  dockCompose(cw) {
    const mw = Services.wm.getMostRecentWindow("mail:3pane");
    if (!mw || mw.windowState === mw.STATE_MINIMIZED) {
      return;
    }
    const first = this.previewRect(mw);
    if (!first) {
      return; // Vorschau nicht sichtbar: normales Fenster lassen
    }
    const root = cw.document.documentElement;
    root.removeAttribute("persist"); // Andock-Position nicht merken
    root.setAttribute("customtitlebar", "true"); // ohne Windows-Titelleiste
    root.setAttribute("zen-docked", "true");
    // Ohne Titelleiste: eigener Schließen-Knopf rechts in der Werkzeugleiste
    const bar = cw.document.getElementById("composeToolbar2");
    if (bar && !cw.document.getElementById("zenDockClose")) {
      const btn = cw.document.createXULElement("toolbarbutton");
      btn.id = "zenDockClose";
      btn.className = "toolbarbutton-1";
      btn.setAttribute("tooltiptext", "Schließen (Strg+W)");
      btn.addEventListener("command", () => cw.goDoCommand("cmd_close"));
      bar.append(btn);
    }
    if (cw.windowState !== cw.STATE_NORMAL) {
      cw.restore();
    }
    this.docked ??= new Set();

    let last = "";
    let hidden = false;
    let overlay = null;
    const place = () => {
      if (cw.closed || mw.closed) {
        cleanup();
        return;
      }
      const r =
        mw.windowState === mw.STATE_MINIMIZED ? null : this.previewRect(mw);
      if (!r) {
        if (!hidden && cw.windowState !== cw.STATE_MINIMIZED) {
          cw.minimize();
        }
        hidden = true;
        overlay?.remove();
        overlay = null;
        return;
      }
      if (hidden) {
        hidden = false;
        last = "";
        cw.restore();
      }
      const key = `${r.x},${r.y},${r.w},${r.h}`;
      if (key !== last) {
        last = key;
        // unsichtbare Windows-Rahmen herausrechnen: Inhalt deckungsgleich
        const fw = cw.outerWidth - cw.innerWidth;
        const fh = cw.outerHeight - cw.innerHeight;
        const ox = cw.mozInnerScreenX - cw.screenX;
        const oy = cw.mozInnerScreenY - cw.screenY;
        cw.resizeTo(r.w + fw, r.h + fh);
        cw.moveTo(r.x - ox, r.y - oy);
      }
      // Platzhalter im Hauptfenster: liegt das Schreibfenster dahinter,
      // holt ein Klick es wieder nach vorne
      if (!overlay || overlay.ownerDocument !== r.doc) {
        overlay?.remove();
        overlay = r.doc.createElement("div");
        overlay.id = "zenDockedCompose";
        overlay.textContent = "Entwurf geöffnet – klicken zum Weiterschreiben";
        overlay.style.cssText =
          "position:fixed;z-index:2147483647;display:flex;align-items:center;" +
          "justify-content:center;background:#141413;color:#8E8982;" +
          "font:500 14px 'Zen Inter',Inter,sans-serif;cursor:pointer;";
        overlay.addEventListener("click", () => cw.focus());
        r.doc.body.append(overlay);
      }
      Object.assign(overlay.style, {
        left: r.local.left + "px",
        top: r.local.top + "px",
        width: r.local.width + "px",
        height: r.local.height + "px",
      });
    };
    const timer = mw.setInterval(place, 150);
    const cleanup = () => {
      try {
        mw.clearInterval(timer);
      } catch (e) {}
      overlay?.remove();
      overlay = null;
      this.docked?.delete(entry);
    };
    const entry = { cw, cleanup };
    this.docked.add(entry);
    cw.addEventListener("unload", () => {
      cleanup();
      try {
        if (!mw.closed) {
          mw.focus();
        }
      } catch (e) {}
    });
    place();
    cw.focus();
  }

  onShutdown(isAppShutdown) {
    if (isAppShutdown) {
      return;
    }
    Services.obs.removeObserver(this.observer, "document-element-inserted");
    try {
      this.composer?.shutdown();
    } catch (e) {}
    for (const w of Services.wm.getEnumerator("mail:3pane")) {
      w.document.getElementById("spacesToolbar")?.removeAttribute("tooltip");
    }
    for (const entry of [...(this.docked || [])]) {
      try {
        entry.cleanup();
        const root = entry.cw.document.documentElement;
        root.removeAttribute("customtitlebar");
        root.removeAttribute("zen-docked");
        entry.cw.document.getElementById("zenDockClose")?.remove();
      } catch (e) {}
    }
    for (const ref of this.docs) {
      const doc = ref.get();
      if (doc?.defaultView) {
        const wu = doc.defaultView.windowUtils;
        for (const sheet of [this.sheet, this.iconSheet, this.cspSheet]) {
          try {
            wu.removeSheetUsingURIString(sheet, wu.AUTHOR_SHEET);
          } catch (e) {}
        }
      }
    }
    for (const ref of this.docs) {
      const doc = ref.get();
      try {
        doc?.__zenNavObs?.disconnect();
        if (doc) {
          delete doc.__zenNavObs;
          delete doc.__zenCsp;
        }
      } catch (e) {}
    }
    this.docs.clear();
    for (const ref of this.panes) {
      try {
        ref.get()?.__zenToggleCleanup?.();
      } catch (e) {}
    }
    this.panes.clear();
    try {
      this.chromeHandle?.destruct();
    } catch (e) {}
  }

  getAPI() {
    return { zenPages: {} };
  }
};
