# Kylo Karaoke

[Open the songbook](https://valkanyz.github.io/kylo-karaoke/)

Search by song title, artist or remote number for the WOW! Fiesta Soprano 10 Digital (WF270HD). Tap a song for its large number, or save it to a list on this device.

## Catalog

- 10,000 built-in listings from the [official songbook export](https://songlist.wowfiesta.com/csv/built-in.csv) for the WF270HD.
- 260 entries from the song indexes in volumes 1, 2, 3, 7, 8, 10, 14, 16, 17, 18, 19, 20 and 21. Numbers and titles follow the actual WF270HD updates. Categories draw on the [official songlist](https://songlist.wowfiesta.com/).
- 112 USB extras, numbered 900000–900111. These require the matching USB drive.

The built-in catalog assigns 49 numbers to multiple entries. Both listings remain searchable, with a warning to check the player. All purchased volumes are listed regardless of installation status.

## Privacy and maintenance

Only song metadata and the static website are included. No recordings, lyrics, player files or purchase codes are hosted. Saved songs stay in the current browser.

The site runs directly from the main branch with GitHub Pages. Each record in `songs.js` is an array of song number, title, artist, source (0 for built-in, -1 for USB, otherwise the update volume), catalog category and genre. Keep numbers as strings. No build tools or backend are needed.
