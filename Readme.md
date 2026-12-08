# Personio Neofonie UI Shifts

Für ein besseres Buchungserlebnis gibt es diese Chrome Browser Extension für Neofoniker mit BCS Gewohnheiten.

Author: Willy Woitas

## Setup

1. `$ git clone https://github.com/Neofonie/Personio-Shifts.git` oder ![ZIP Downloaden](https://github.com/Neofonie/Personio-Shifts/archive/refs/heads/main.zip)
2. Chrome Erweiterung `chrome://extensions/` öffnen
3. `Entpackte Erweiterung laden` drücken
4. `C:\neofonie\personio-shifts` auswählen
5. `Personio Toolbox 1.1.0` > `Details` öffnen
6. `Nutzerscripts zulassen` aktivieren (Dies dient das die Skripte im Personio Tab ausgeführt werden können)

![Addon Settings](https://raw.githubusercontent.com/Neofonie/Personio-Shifts/refs/heads/main/readme-assets/addon-settings.png)

7. Über das `P` im Chrome oben rechts `Einstellungen öffnen` drücken

![Toolbox im Chrome](https://raw.githubusercontent.com/Neofonie/Personio-Shifts/refs/heads/main/readme-assets/addon.png)

![Skripte Setup](https://raw.githubusercontent.com/Neofonie/Personio-Shifts/refs/heads/main/readme-assets/option.png)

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

## Zustände

Personio Default Zustand ohne aktive Skripte:
![Personio Default](https://raw.githubusercontent.com/Neofonie/Personio-Shifts/refs/heads/main/readme-assets/addons-without.png)

Personio Zustand mit aktiven Skripten:
![Personio Fixxed](https://raw.githubusercontent.com/Neofonie/Personio-Shifts/refs/heads/main/readme-assets/addons-active.png)

Browser console:
![Personio Fixxed console](https://raw.githubusercontent.com/Neofonie/Personio-Shifts/refs/heads/main/readme-assets/console.png)


Viel Spaß damit.