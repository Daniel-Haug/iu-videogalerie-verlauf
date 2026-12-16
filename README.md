# IU Kaltura Watch History Tracker (Userscript)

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
  <img width="486" height="900" alt="Fortschritt-text" src="https://github.com/user-attachments/assets/25f15baa-db0d-4e32-b9bb-086b09825d93" />
<br /><br />

- **Quick-Access "Video Verlauf" / "Watch History" Buttons:** Placed directly in the gallery tab bar and below the video player.
- **Playlist Progress Badges (`Gesehen (X%)` / `Watched (X%)`):** Marks already-watched entries directly in playlist views with their percentage progress.
- **Spacebar Playback Control (`Space`):** Adds play/pause toggling with the spacebar.
- **Built-in myCampus Layout Tweaks:** Applies the full-height frame, navigation spacing, and title alignment to give the video player more room on the screen without having to scroll or enter full screen mode.
<br />
<img width="1010" height="899" alt="Verlauf-text" src="https://github.com/user-attachments/assets/ff9eee9c-85b6-4083-be35-685173163aa7" />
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
