# IU Kaltura Watch History Tracker (Userscript) (Enlish)

A Tampermonkey userscript for the Kaltura video gallery in Moodle (`mycampus-classic.iu.org` / `videogallery.iu.org`) that locally tracks watched videos, resumes playback, groups history by course, displays progress in playlists, and improves player usability.

## Features

- **Automatic History:** Logs videos only after more than 5 seconds of active playback.
- **Resume Playback:** Automatically jumps back near your last saved position (excluding videos right near the end so completed ones can start fresh).
- **Course-Grouped History Modal:**
  - Groups watched videos by course in collapsible sections
  - displays the playlist title, video title and other info
  - supports deleting individual entries, entire course groups, or the full history, and opens the corresponding course page in a new tab on click.
  - **DE / EN Language Toggle (`Language: DE` / `Language: EN`):** Switch the script's UI labels between German and English directly inside the history modal, with your selection saved and synchronized across tabs and frames. 
<br />
  <img width="1010" height="899" alt="Verlauf-text" src="https://github.com/user-attachments/assets/ff9eee9c-85b6-4083-be35-685173163aa7" />
<br /><br />

- **Quick-Access "Video Verlauf" / "Watch History" Buttons:** Placed directly in the gallery tab bar and below the video player.
- **Playlist Progress Badges (`Gesehen (X%)` / `Watched (X%)`):** Marks already-watched entries directly in playlist views with their percentage progress.
- **Spacebar Playback Control (`Space`):** Adds play/pause toggling with the spacebar.
- **Built-in myCampus Layout Tweaks:** Applies the full-height frame, navigation spacing, and title alignment to give the video player more room on the screen without having to scroll or enter full screen mode.
<br />
<img width="486" height="900" alt="Fortschritt-text" src="https://github.com/user-attachments/assets/25f15baa-db0d-4e32-b9bb-086b09825d93" />
<br />


## Installation

1. Install the **Tampermonkey** browser extension (for Chrome, Edge, Firefox, Brave, etc.) (https://www.tampermonkey.net/)
2. Click the direct installation link: **[Install iu-kaltura-verlauf.user.js](https://raw.githubusercontent.com/Daniel-Haug/iu-videogalerie-verlauf/main/iu-kaltura-verlauf.user.js)**
3. Tampermonkey will open the installation view—click **Install**.
4. Reload the video gallery.

> **Browser Settings Note:** If the script does not take effect immediately inside embedded frames (such as the Kaltura video gallery), check your browser's extension or Tampermonkey settings to ensure userscripts / developer mode are enabled for the relevant sites.

## Privacy & Storage

- All watch history, progress percentages, course groupings, collapse states, and language preferences are stored **exclusively locally in your browser** via Tampermonkey storage (`GM_setValue` / `GM_getValue`).
- No data is transmitted to external servers.

## Notes & Limitations

- The script relies on the current DOM structure of Moodle (`mycampus-classic.iu.org`) and the Kaltura video gallery (`videogallery.iu.org`). Platform updates may require adjustments to the script.
- Updates are delivered automatically through Tampermonkey whenever a new `@version` is published.

## Disclaimer

This is an unofficial community script created by students for students and is not affiliated with or endorsed by IU International University of Applied Sciences.
<br />
<br />
<br />

# IU Kaltura Video-Verlauf Tracker (Userscript) (Deutsch)

Ein Tampermonkey-Userscript für die Kaltura-Videogalerie in Moodle (`mycampus-classic.iu.org` / `videogallery.iu.org`), das angesehene Videos lokal speichert, die Wiedergabe an der letzten Stelle fortsetzt, den Verlauf nach Kursen gruppiert, den Fortschritt in Playlists anzeigt und die Bedienung des Players verbessert.

## Funktionen

- **Automatischer Verlauf (erst ab > 5 Sekunden aktiver Wiedergabe)**
- **Wiedergabe fortsetzen (Resume Playback):** Springt beim erneuten Öffnen automatisch kurz vor die zuletzt gespeicherte Stelle zurück (Videos kurz vor dem Ende werden ausgenommen, damit abgeschlossene Videos wieder von vorne starten).
- **Nach Kursen gruppiertes Verlaufs-Modal:**
  - Gruppiert angesehene Videos nach Kurs in ein- und ausklappbaren Abschnitten.
  - Zeigt den Playlist-Titel, den Videotitel sowie weitere Infos (Zeitstempel & Fortschritt) an.
  - Ermöglicht das Löschen einzelner Einträge, ganzer Kursgruppen oder des gesamten Verlaufs und öffnet beim Klick auf einen Eintrag die zugehörige Kursseite in einem neuen Tab.
  - **DE / EN Sprachumschalter (`Language: DE` / `Language: EN`):** Wechselt die Beschriftungen des Skripts direkt im Verlaufs-Modal zwischen Deutsch und Englisch; die Auswahl wird gespeichert und über Tabs und Frames hinweg synchronisiert.
<br />

<img width="1010" height="899" alt="Verlauf-text" src="https://github.com/user-attachments/assets/ff9eee9c-85b6-4083-be35-685173163aa7" />
<br /><br />
- **Schnellzugriff über „Video Verlauf“- / „Watch History“-Buttons:** Direkt in der Galerie-Tab-Leiste sowie unter dem Video-Player platziert.
- **Fortschritts-Badges in Playlists (`Gesehen (X%)` / `Watched (X%)`):** Kennzeichnet bereits angesehene Einträge direkt in der Playlist-Ansicht mit ihrer Prozentzahl.
- **Leertasten-Steuerung (`Space`):** Ermöglicht das Starten und Pausieren des Videos über die Leertaste.
- **Integrierte myCampus-Layout-Anpassungen:** Passt Frame-Höhe, Navigationsabstände und Titelausrichtung direkt im Skript an, damit der Videoplayer mehr Platz auf dem Bildschirm hat, ohne scrollen oder den Vollbildmodus aktivieren zu müssen.
<br />
<img width="486" height="900" alt="Fortschritt-text" src="https://github.com/user-attachments/assets/25f15baa-db0d-4e32-b9bb-086b09825d93" />
<br />
## Installation

1. Installiere die Browser-Erweiterung **Tampermonkey** (für Chrome, Edge, Firefox, Brave usw.) ([https://www.tampermonkey.net/](https://www.tampermonkey.net/))
2. Klicke auf den Direkt-Installationslink: **[iu-kaltura-verlauf.user.js installieren](https://raw.githubusercontent.com/Daniel-Haug/iu-videogalerie-verlauf/main/iu-kaltura-verlauf.user.js)**
3. Tampermonkey öffnet automatisch die Installationsansicht – klicke auf **Installieren**.
4. Lade die Videogalerie neu.

> **Hinweis zu Browser-Einstellungen:** Falls das Skript in eingebetteten Frames (wie der Kaltura-Videogalerie) nicht sofort greift, prüfe in den Erweiterungs- bzw. Tampermonkey-Einstellungen deines Browsers, ob Userscripts / der Entwicklermodus für die entsprechenden Seiten freigegeben sind.

## Datenschutz & Speicherung

- Der gesamte Videoverlauf sowie Fortschrittswerte, Kursgruppierungen, Ein-/Ausklappzustände und Spracheinstellungen werden **ausschließlich lokal in deinem Browser** über den Tampermonkey-Speicher (`GM_setValue` / `GM_getValue`) abgelegt.
- Es werden keine Daten an externe Server übertragen.

## Hinweise & Grenzen

- Das Skript stützt sich auf die aktuelle DOM-Struktur von Moodle (`mycampus-classic.iu.org`) und der Kaltura-Videogalerie (`videogallery.iu.org`). Änderungen an der Plattform können Anpassungen am Skript erforderlich machen.
- Updates werden automatisch über Tampermonkey bereitgestellt, sobald eine neue `@version` veröffentlicht wird.

## Haftungsausschluss

Dies ist ein inoffizielles Community-Skript von Studierenden für Studierende und steht in keiner offiziellen Verbindung zur IU Internationale Hochschule.
