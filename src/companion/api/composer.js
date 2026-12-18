/* Zen Dark – Ergänzung: Schreiben im Vorschaubereich
 *
 * Thunderbird kann nicht in einem Tab oder in der Vorschau schreiben. Statt
 * einen eigenen, abgespeckten Editor nachzubauen, wird hier Thunderbirds
 * echtes Schreibfenster (messengercompose.xhtml) als Rahmen in den
 * Vorschaubereich geladen. Damit sind alle Funktionen da: Empfänger-Pills mit
 * Autovervollständigung, Formatierung, Anhänge, Signatur, Rechtschreibung,
 * Verschlüsselung, Optionen, Entwürfe, Vorlagen, Später senden …
 *
 * Ablauf: Thunderbird öffnet sein Schreibfenster wie gewohnt. Dieses Fenster
 * wird sofort unsichtbar gemacht und geschlossen; seine Startparameter
 * (nsIMsgComposeParams) bekommt der eingebettete Rahmen.
 */
"use strict";

const ZC_URL = "chrome://messenger/content/messengercompose/messengercompose.xhtml";
const ZC_HTML = "http://www.w3.org/1999/xhtml";

var ZenComposer = class {
  /**
   * @param {object} opts
   * @param {Function} opts.sheets - liefert die Stylesheet-URLs für den Rahmen
   * @param {string} opts.editorSheet - Stylesheet für den Text im Editor
   */
  constructor(opts) {
    this.opts = opts;
    this.skipNext = 0; // Fenster, die bewusst normal aufgehen
    this.frames = new Set();
  }

  // Ist im aktuellen Tab ein Vorschaubereich frei?
  target(mw) {
    try {
      const tab = mw.gTabmail?.currentTabInfo;
      if (tab?.mode?.name !== "mail3PaneTab") {
        return null;
      }
      const doc = tab.chromeBrowser?.contentDocument;
      const pane = doc?.getElementById("messagePane");
      if (!pane || doc.getElementById("zenComposer")) {
        return null;
      }
      const r = pane.getBoundingClientRect();
      if (r.width < 420 || r.height < 320) {
        return null;
      }
      return { doc, pane };
    } catch (e) {
      return null;
    }
  }

  // Für jedes Schreib-Dokument (document-element-inserted)
  intercept(w) {
    if (w.parent !== w) {
      this.prepare(w);
      return;
    }
    if (this.skipNext > 0) {
      this.skipNext--;
      return;
    }
    const params = w.arguments?.[0];
    if (!(params instanceof Ci.nsIMsgComposeParams)) {
      return; // mailto-Text u. ä.: normales Fenster
    }
    const mw = Services.wm.getMostRecentWindow("mail:3pane");
    if (!mw || mw.windowState === mw.STATE_MINIMIZED) {
      return;
    }
    const t = this.target(mw);
    if (!t) {
      return;
    }
    // Das echte Fenster gar nicht erst zeigen
    try {
      w.document.documentElement.removeAttribute("persist");
      w.moveTo(-32000, -32000);
      w.docShell.treeOwner.QueryInterface(Ci.nsIBaseWindow).visibility = false;
    } catch (e) {}
    Services.tm.dispatchToMainThread(() => {
      try {
        w.close();
      } catch (e) {}
    });
    this.embed(mw, t, params);
  }

  embed(mw, { doc, pane }, params) {
    const frame = doc.createElementNS(ZC_HTML, "iframe");
    frame.id = "zenComposer";
    const entry = { frame, params, mw, doc, pane, win: null };
    entry.teardown = () => {
      if (!this.frames.has(entry)) {
        return;
      }
      this.frames.delete(entry);
      frame.remove();
      pane.removeAttribute("zen-composing");
      try {
        doc.getElementById("threadTree")?.focus();
      } catch (e) {}
    };
    this.frames.add(entry);
    pane.setAttribute("zen-composing", "true");
    pane.append(frame);
    frame.src = ZC_URL;
  }

  // Im Rahmen, bevor die Skripte des Schreibfensters laufen
  prepare(w) {
    const host = w.frameElement || w.browsingContext?.embedderElement;
    const entry = [...this.frames].find(
      e => e.frame === host || e.frame.contentWindow === w
    );
    if (!entry) {
      return;
    }
    entry.win = w;
    Object.defineProperty(w, "arguments", {
      value: [entry.params],
      configurable: true,
    });
    // Schließen heißt hier: Rahmen entfernen (nicht das Hauptfenster)
    Object.defineProperty(w, "close", {
      value: () => Services.tm.dispatchToMainThread(entry.teardown),
      configurable: true,
      writable: true,
    });
    const root = w.document.documentElement;
    root.setAttribute("zen-embedded", "true");
    root.setAttribute("zen-compose-kind", this.kind(entry.params.type));
    root.removeAttribute("persist");

    // Theme-Stylesheets laden (ein Rahmen bekommt sie nicht von selbst)
    const wu = w.windowUtils;
    for (const url of this.opts.sheets()) {
      try {
        wu.loadSheetUsingURIString(url, wu.AUTHOR_SHEET);
      } catch (e) {
        console.error("Zen Dark: Stylesheet", url, e);
      }
    }

    w.addEventListener(
      "load",
      () => {
        // cmd_close würde über das Hauptfenster laufen und den Tab schließen
        const orig = w.goDoCommand;
        if (typeof orig === "function") {
          w.goDoCommand = cmd => {
            if (cmd === "cmd_close") {
              this.requestClose(w);
              return;
            }
            orig(cmd);
          };
        }
        this.addCloseButton(w);
        this.polish(w, entry.params.type);
        // Der Editor lädt bei Format- oder Identitätswechsel neu
        w.document
          .getElementById("messageEditor")
          ?.addEventListener("load", () => this.styleEditor(w), true);
      },
      { once: true }
    );
    const ready = () => this.styleEditor(w);
    if (w.composeEditorReady) {
      ready();
    } else {
      w.addEventListener("compose-editor-ready", ready, { once: true });
    }
  }

  kind(type) {
    const T = Ci.nsIMsgCompType;
    if (
      [T.Reply, T.ReplyAll, T.ReplyToSender, T.ReplyToGroup,
        T.ReplyToSenderAndGroup, T.ReplyToList, T.ReplyWithTemplate].includes(type)
    ) {
      return "reply";
    }
    if ([T.ForwardInline, T.ForwardAsAttachment, T.Redirect].includes(type)) {
      return "forward";
    }
    if ([T.Draft, T.Template, T.EditTemplate, T.EditAsNew].includes(type)) {
      return "draft";
    }
    return "new";
  }

  // Titel, Platzhalter, ruhige Beschriftungen
  polish(w, type) {
    const doc = w.document;
    const titles = {
      new: "Neue Nachricht",
      reply: "Antworten",
      forward: "Weiterleiten",
      draft: "Entwurf",
    };
    const bar = doc.getElementById("composeToolbar2");
    if (bar && !doc.getElementById("zenComposeTitle")) {
      const title = doc.createXULElement("label");
      title.id = "zenComposeTitle";
      title.setAttribute("value", titles[this.kind(type)]);
      bar.prepend(title);
    }
    const subject = doc.getElementById("msgSubject");
    if (subject && !subject.placeholder) {
      subject.placeholder = "Worum geht's?";
    }
    const to = doc.getElementById("toAddrInput");
    if (to && !to.placeholder) {
      to.placeholder = "Name oder Adresse";
    }
    // Unterstrichene Zugriffstasten zeichnet Gecko selbst – hier unruhig
    for (const id of ["identityLabel", "subjectLabel"]) {
      doc.getElementById(id)?.removeAttribute("accesskey");
    }
    // Standardfarben: TB zeigt Schwarz/Weiß, der Editor ist aber dunkel
    try {
      if (Services.prefs.getBoolPref("msg.compose.default_colors", true)) {
        doc.getElementById("ColorButtons")?.setAttribute("zen-default", "true");
      }
    } catch (e) {}
  }

  // Text im Editor: Zen-Farben und -Schrift
  styleEditor(w) {
    try {
      const ed = w.document.getElementById("messageEditor");
      const edDoc = ed?.contentDocument;
      const cwu = ed?.contentWindow?.windowUtils;
      this.styled ??= new WeakSet();
      if (cwu && edDoc && !this.styled.has(edDoc)) {
        this.styled.add(edDoc);
        cwu.loadSheetUsingURIString(this.opts.editorSheet, cwu.AUTHOR_SHEET);
      }
    } catch (e) {
      console.error("Zen Dark: Editor-Stil", e);
    }
  }

  // Wie „Schließen“ im Schreibfenster: fragt bei Änderungen nach
  requestClose(w) {
    try {
      if (!w.ComposeCanClose || w.ComposeCanClose()) {
        w.close();
      }
    } catch (e) {
      console.error("Zen Dark: Schließen", e);
    }
  }

  // Ohne Titelleiste: Schließen-Knopf rechts neben Senden
  addCloseButton(w) {
    const bar = w.document.getElementById("composeToolbar2");
    if (!bar || w.document.getElementById("zenDockClose")) {
      return;
    }
    const btn = w.document.createXULElement("toolbarbutton");
    btn.id = "zenDockClose";
    btn.className = "toolbarbutton-1";
    btn.setAttribute("tooltiptext", "Schließen");
    btn.addEventListener("command", () => this.requestClose(w));
    bar.append(btn);
  }

  shutdown() {
    for (const entry of [...this.frames]) {
      try {
        entry.teardown();
      } catch (e) {}
    }
  }
};
