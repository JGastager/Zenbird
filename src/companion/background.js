// Zen Dark – Ergänzung
// 1) Angezeigte Mails: Hintergrund wie der Lesebereich, Text als ruhige Spalte.
//    (Der Verfassen-Editor bleibt bewusst unverändert: er soll zeigen, was gesendet wird.)
//    document_start: der warme Hintergrund steht, bevor die Mail gezeichnet wird
//    (sonst blitzt kurz Thunderbirds blaugraues Dunkel #18181B auf).
messenger.messageDisplayScripts.register({
  css: [{ file: "reader.css" }],
  runAt: "document_start",
});
// 2) Einstellungen, Add-ons, Kontoeinstellungen, Dialoge: siehe api/implementation.js

// 3) Schreibfläche im Verfassen-Fenster: warm-dunkel wie der Lesebereich statt
//    Thunderbirds bläulichem Grau. Nur Anzeige – an der gesendeten Mail ändert
//    sich nichts (das Stylesheet wird nicht Teil der Nachricht).
messenger.composeScripts.register({
  css: [{ file: "compose.css" }],
});
