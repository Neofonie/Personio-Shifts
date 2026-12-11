# Personio Neofonie UI Shifts

Für ein besseres Buchungserlebnis gibt es diese Chrome Browser Extension für Neofoniker mit BCS Gewohnheiten.

Author: Willy Woitas

## Setup

1. `$ git clone https://github.com/Neofonie/Personio-Shifts.git` oder [ZIP Downloaden](https://github.com/Neofonie/Personio-Shifts/archive/refs/heads/main.zip)
2. Chrome Erweiterung `chrome://extensions/` öffnen
3. `Entpackte Erweiterung laden` drücken
4. `C:\neofonie\personio-shifts` auswählen
5. `Personio Toolbox 1.2.0` > `Details` öffnen
6. `Nutzerscripts zulassen` / `Allow User Scripts` aktivieren (sonst laufen die Skripte nicht)
7. Zurück zu `chrome://extensions/` und bei der Extension **Neu laden** klicken (wichtig nach Schritt 6)
8. Über das `P` im Chrome oben rechts **Einstellungen öffnen** (lädt die Default-Skripte in den Storage)
9. Personio-Tab einmal hard-refreshen (`Cmd/Ctrl+Shift+R`) auf `.../attendance/employee/...`

![Addon Settings](https://raw.githubusercontent.com/Neofonie/Personio-Shifts/refs/heads/main/readme-assets/addon-settings.png)

10. Über das `P` im Chrome oben rechts `Einstellungen öffnen` drücken

![Toolbox im Chrome](https://raw.githubusercontent.com/Neofonie/Personio-Shifts/refs/heads/main/readme-assets/addon.png)

![Skripte Setup](https://raw.githubusercontent.com/Neofonie/Personio-Shifts/refs/heads/main/readme-assets/option.png)

### Wenn es bei dir nicht läuft

Häufigste Ursache: **Allow User Scripts** wurde aktiviert, aber die Extension danach nicht neu geladen und/oder die Einstellungsseite nie geöffnet. Ohne den Options-Open liegen oft noch keine Skripte im Storage, und ohne Reload nach dem Allow-Toggle wurden sie nie registriert.

Schnellcheck:
1. Chrome-Version ≥ **135** (`chrome://settings/help`)
2. Extension-Details: **Nutzerscripts zulassen** an
3. Extension **Neu laden**
4. Toolbox-**Einstellungen** einmal öffnen → aktive Skripte sichtbar?
5. Personio-URL muss `https://neofonie-gmbh-1.app.personio.com/` sein
6. Personio-Konsole (`F12`): Logs wie `[Personio Skript - ...]` bzw. `[Personio Toolbox] Registriert:` im Service Worker (`chrome://extensions` → Service Worker “Prüfen”)

## Default Skripte

### 1. Pause entfernen

Hier wird jediglich die Leere Pause default entfernt weil sie nicht gebraucht wird.

### 2. Endzeit mit übernehmen

Die letzte eingegebene Endzeit wird wie im BCS als Startzeit übertragen. Diese kann im Nachgang verändert werden.

### 3. Zeit Spalte kleiner

Diese wird verkleinert, das die Spalte auf kleineren Displays nicht soviel Platz frisst und eine Horizontale 
Scrollbar erzeugt.

### 4. Kommentar Input fest Breite

Je nach Eingabe und Displaygröße passt sich das Kommentarfeld an und das nervt bei größerer Eingabe. 
Die Breite kann im Skript angepasst werden.

### 5. Projekt vorselektierer (Default: aus)

Hier kann bestimmt werden, welches Projekt bei Klick auf den Picker automatisch angeklickt werden soll.
Das Projekt muss im Skript angepasst werden.

### 6. Kommentarzeile filtern (Default: aus)

Hier wird per Regexp gefiltert bei der Eingabe von einem Kommentar. Beispiel: "PRD-12345" ist das was im Kommentar 
stehen soll aber man kopiert zum Beispiel aus dem Jira "Projekt Name 🐝PRD-12345 Ticket Beschreibung", der Filter 
nimmt dann nur die Ticket "PRD-12345" aus dem Clipboard. Dieser Filter/Skript kann angepasst werden.

### 7. Zuletzt erfasste Unterprojekte (Default: an)

Personio zeigt im Projekt-Picker nur "Zuletzt erfasste Projekte" (Oberprojekte). Dieses Skript ergänzt direkt
darüber die Liste "Zuletzt erfasste Unterprojekte" (max. 10) im Format `Oberprojekt: Unterprojekt`,
mit derselben Schrift wie Personios eigene Liste.

Quellen der Liste:
- bereits gebuchte Einträge auf der offenen Anwesenheitsseite
- lokal gemerkte Auswahl (localStorage), sobald Unterprojekte gewählt werden
- Boost für Unterprojekte, deren Oberprojekt in Personios "Zuletzt erfasste Projekte" vorkommt

Klick auf einen Eintrag klappt das Oberprojekt auf und wählt das Unterprojekt aus.

## Zustände

Personio Default Zustand ohne aktive Skripte:
![Personio Default](https://raw.githubusercontent.com/Neofonie/Personio-Shifts/refs/heads/main/readme-assets/addons-without.png)

Personio Zustand mit aktiven Skripten:
![Personio Fixxed](https://raw.githubusercontent.com/Neofonie/Personio-Shifts/refs/heads/main/readme-assets/addons-active.png)

Browser console:
![Personio Fixxed console](https://raw.githubusercontent.com/Neofonie/Personio-Shifts/refs/heads/main/readme-assets/console.png)


Viel Spaß damit.