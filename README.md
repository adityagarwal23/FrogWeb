# Frog

Website for Frog naphthalene balls, white phenol and glass cleaner, for homes and shops.

**Live site: https://adityagarwal23.github.io/FrogWeb/**

![Frog naphthalene balls, white phenol and glass cleaner](assets/og.jpg)

## Features

- **Stock your shelf.** A shop shutter rolls up and one of each product drops onto the shelves. Tap a pack to add more, and the site writes the list to read out on the call. Amounts can also be typed. The list is saved in the visitor's own browser.
- **Mirror test.** Turns the visitor's camera into a grimy mirror. Spray it with Frog glass cleaner, wipe it clean by hand, then save or share a picture. Nothing leaves the device unless they share it.
- **Floor test.** Frog white phenol pours into a bucket, then the mop dips and cleans a muddy floor. Grab the mop to take over.
- **Woolens comparison.** Moths swoop in over holey woolens, then the picture crosses to the ones stored with Frog naphthalene balls: the moths clear off and the Frog box drops onto the shelf. Drag it back and forth to compare.
- **Product slideshow.** The packs drop into line, then each product takes the stage in turn, starting with the balls bursting out of their box. It holds still for a short scroll, so people who keep going still see every product. Swipe it, pick a slide, pause it, or play it again.
- **Order in three steps.** A progress bar fills as each step appears.
- **Call buttons.** Every green button rings Frog directly, and one stays in reach while scrolling.

It fits phones, tablets and computers, works with a keyboard, and drops the animations for visitors who ask their device for less motion. The basics, including the call buttons, work without JavaScript.

## Run it

There is nothing to install or build. From this folder:

```
python -m http.server 5178 --bind 127.0.0.1
```

Then open http://localhost:5178/. Browsers allow the mirror's camera only on `localhost` or `https`.

## Files

| Path | What it holds |
|---|---|
| `index.html` | The page and all its text |
| `css/styles.css` | All styling |
| `js/main.js` | Menu, animations, product slideshow, wiping and the woolens slider |
| `js/wipe.js` | The mirror's camera and picture, the spray, and the phenol pour |
| `js/shelf.js` | The shop shutter, the shelves and the list |
| `assets/` | Logo, icons, product pictures and backdrops |
| `404.html` | "Page not found" page |

Built with plain HTML, CSS and JavaScript. The [Poppins](https://fonts.google.com/specimen/Poppins) font and [Phosphor](https://phosphoricons.com/) icons load from the web.

## Make changes

- **Phone number:** in `index.html`, replace both `+919810776776` and `+91 98107 76776` everywhere.
- **Wording:** edit `index.html`.
- **Styles or scripts:** after editing one, raise its `?v=` number in `index.html` so visitors get the new copy.
- **Publish:** GitHub Pages serves the `gh-pages` branch, so push to `main` and `gh-pages`.
