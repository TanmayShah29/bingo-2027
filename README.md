<div align="center">

# Bingo 2027

**A year of goals, carved into a board on the beach.**

[**Open the app**](https://tanmayshah29.github.io/bingo-2027/)

<img src="docs/board.webp" width="300" alt="An empty wooden bingo board on wet sand while waves roll in and drain away">

</div>

## Why a bingo board?

Weekly to-do lists fall apart the first time you miss a week. A bingo board doesn't care when you do things. You write 16 goals, finish them in any order, and every square you fill makes the board better.

## What it does

<p align="center">
<img src="docs/edit.jpg" width="31%" alt="A glass panel for editing a goal">
<img src="docs/bingo.jpg" width="31%" alt="A completed diagonal with gold coins on the sand">
<img src="docs/sunset.jpg" width="31%" alt="A full board glowing at sunset">
</p>

- **Edit a goal:** your words are carved into the wood as you type.
- **Get a bingo:** a finished line spills gold coins that stay on the sand.
- **Fill the card:** all 16 done turns the beach to sunset.
- The first time, it walks you through all 16 squares one by one, or takes a pasted list. Then you can shuffle them until you like the order.
- Tap a square to paint a red X on it. Tap again to see the date you finished it, or remove it.
- The ocean sound follows the waves, and a chime plays for each bingo.
- It works offline once it has loaded fully.

## Your goals stay with you

There is no account, server or tracking. Goals are encrypted in your browser with a key made from your password (PBKDF2 and AES-GCM) and saved only on your device.

That has three consequences:

- **A forgotten password can't be reset.** You would have to erase the board and start again.
- **Each browser and the installed app can keep separate boards.** Write your goals in the place you plan to use.
- **Deleting the app deletes the board.** Use **More → Save a backup** to keep an encrypted copy.

The app also keeps a few earlier copies of your board on the device. You can find them under **More → Earlier versions**.

## Put it on your iPhone

1. Open [the app](https://tanmayshah29.github.io/bingo-2027/) in Safari.
2. Tap **Share → Add to Home Screen**.
3. Open it from the new icon, then set your password there. Goals written in Safari don't carry over.

## How it's made

The app is plain HTML, CSS and JavaScript, with no framework and no build step.

- **The beach** is a 7.8-second loop rendered in Blender: 234 frames at 1290 × 2796. The waves follow a simple model of water running up a slope and sliding back, and every part returns to its starting point, so the loop has no visible jump.
- **The lettering and the red X** are drawn live on a canvas over the video, so any goal can be carved.
- **The coins** are 24 rendered angles of one coin, with a maple leaf on one side and 2027 on the other.
- **The sound** is generated on the device with the Web Audio API. There are no audio files.

## Run it yourself

```bash
git clone https://github.com/TanmayShah29/bingo-2027.git
cd bingo-2027
python3 -m http.server 8000
```

Then open `http://localhost:8000`. If you change any file the app uses, raise the version number at the top of `sw.js` so installed copies update.

| File | What it holds |
|---|---|
| `app.js` | Board, drawing, coins, sound, encryption and backups |
| `style.css` | Layout and the glass panels |
| `sw.js` | Offline support |
| `beach.mp4` | The wave loop |
| `coins.png` | The coin angles |

Lettering is set in [Barlow Condensed](https://fonts.google.com/specimen/Barlow+Condensed).
