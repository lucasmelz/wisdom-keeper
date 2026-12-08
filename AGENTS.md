# Agent notes

## Testing in a browser: play silent

Whenever you open the game in a browser (dev server, preview build or the staging site), keep it silent: switch **Music** and **Sounds** off before you play.

1. Click through the "Click to Start" splash. This click starts the music.
2. Open **Settings** and switch **Music** and **Sounds** off. Both switches show the dimmer amber when off.
3. Click **Go back**, then **Start Game** (or **Historic Mode** while the unfinished modes are shown).

Settings are saved in the browser's `localStorage`, so they stay off after a reload in the same browser profile. A fresh profile, a private window or cleared site data starts with both on again: check the switches whenever you open the game somewhere new.
