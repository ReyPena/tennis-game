# Tennis Game

A Pong-style tennis game against the computer, drawn on an HTML canvas. The first player to reach 3 points wins. I first made it in 2016, inspired by the early tennis video games.

**[Play it here](https://reypena.github.io/tennis-game/)**

![The game running on an arcade cabinet](docs/screenshot.png)

## Controls

- Mouse: move up and down
- Touch: drag anywhere on the page
- Keyboard: arrow keys, or W and S
- Pause and resume: Space, P or Escape

Hit the ball with the end of your paddle to send it off at a steeper angle.

## Run it

There is nothing to install or build. Serve the folder with any static file server, for example:

```
python3 -m http.server 8000
```

Then open http://localhost:8000. Opening `index.html` directly from disk does not work, because browsers block JavaScript modules there.

The tests need Node 22 or later:

```
npm test
```

## Built with

Plain HTML, CSS and JavaScript, with no dependencies. The game rules are in `assets/scripts/game.js`, separate from the drawing and controls in `assets/scripts/main.js`.
