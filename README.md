# Worth my time

Rechnet aus, wie lange du für etwas arbeiten musst.

**App öffnen:** https://fabioz-7.github.io/worthmytime/

## Auf dem PC installieren
Öffne den Link in Edge oder Chrome und klicke auf ⚙️ → **Als App installieren** (oder auf das Installieren-Symbol in der Adressleiste).

## Auf dem iPhone installieren
Öffne den Link in **Safari**, tippe auf **Teilen** und dann auf **Zum Home-Bildschirm**.

## Dieselben Daten auf PC und iPhone
1. Auf dem ersten Gerät: **Anmelden** → E-Mail und Passwort eingeben → **Konto erstellen**.
2. Auf dem zweiten Gerät: **Anmelden** mit derselben E-Mail und demselben Passwort.

Die App benutzt dasselbe Firebase-Projekt wie der Ziel-Kalender. Wer dort schon ein Konto hat, meldet sich damit an und braucht kein neues.

Punkt beim Konto: grün = synchronisiert, orange = wird übertragen oder offline, rot = kein Zugriff.

Ohne Anmeldung bleiben die Daten nur auf dem jeweiligen Gerät. Beim Abmelden werden sie vom Gerät entfernt und bleiben im Konto.

## Hintergrund und Glas
Unter ⚙️ wählst du ein Motiv oder ein eigenes Foto und stellst das Glas klarer oder milchiger ein. Hintergrund, Glas und Hell/Dunkel gelten pro Gerät, das Foto wird nicht hochgeladen.

## Dateien
- `index.html`: App und Rechner
- `layout.css`: Ansichten für PC und iPhone
- `glass.css`, `glass.js`: Glas-Design und Hintergrundauswahl
- `sync.js`: Anmeldung und Abgleich
- `sw.js`, `manifest.webmanifest`, `*.png`: Installation und Offline-Nutzung

Gespeichert wird in Firestore unter `users/{uid}/apps/worthmytime`. Die Regeln des Projekts erlauben nur dem jeweiligen Konto den Zugriff.
