# mood-room by hp

**Try it live:** https://hsmttp.github.io/mood-room/  
Part of [Hasmit Patel's portfolio](https://github.com/hsmttp).

A pixel bedroom that does your to-do list with you. Double-click `index.html` to open it in Chrome or Edge. There is nothing to install.

## What's where

| In the room | Does |
| --- | --- |
| notepad | to-dos and habits. Play sends the character to do it with you |
| alarm clock | alarms at a time, or every so often between two times |
| desk, mat, keyboard, shelf | work and study, workout, creative, chores |
| bed | sleep diary: "going to sleep now", or write a night in by hand |
| mirror, clothes rack | character look and name |
| pegboard | decorate: drag, turn, recolour, add, put away |
| window | city, weather, sunrise and sunset |
| mood jar | mood earned so far (nothing to spend it on yet) |
| Pluto the cat | pet, treat, play, or call over. Meows now and then (switch it off at the door) |
| door | volume, pixel size, backup |

Keys: arrows or Q / E turn the room, scroll zooms, T changes the tags, Esc closes.

## Good to know

- Everything is saved in this browser only (`localStorage`). Save a copy from the door now and then.
- Alarms only ring while the tab is open, in the background is fine. They can't ring if the computer is asleep.
- Weather comes from open-meteo.com and is only requested once a city is set.

## Code

- `js/items.js`: every object, built from simple shapes. Add an entry to `ITEMS` to add furniture.
- `js/character.js`: the person, poses and walking. `js/world.js`: rendering, camera, decorating.
- `js/cat.js`: Pluto. `js/state.js`: save data and the rules for tasks, mood, alarms and sleep.
- `js/ui.js`, `style.css`: panels. `js/icons.js`: doodles. `js/sky.js`: sun, moon, weather. `js/audio.js`: sounds.

Uses three.js 0.160 (MIT) and the fonts Pixelify Sans, VT323 and Gaegu (SIL OFL), all stored in `vendor/`.
