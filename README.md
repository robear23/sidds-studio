# Sidds Studio

Marketing site for Sidds Studio — a dance and performance studio in Mansfield,
Nottinghamshire.

## Running it

It's a static site with no build step. Open `index.html` directly, or serve the
folder if you want correct relative-path behaviour everywhere:

```
python -m http.server 8000
```

Then visit http://localhost:8000

## Layout

```
index.html            Single page — hero, about, classes, timetable, gallery, reviews, contact
assets/css/styles.css All styling
assets/js/main.js     Nav, scroll behaviour, gallery interactions
assets/img/           Photography and logo — see assets/img/README.md for the
                      filename-to-slot mapping and suggested crops
```

Images are wired to fixed filenames. Swapping a photo means dropping a
replacement in `assets/img/` under the same name — no code changes. Missing
files fall back to a styled placeholder rather than a broken image.

## Fonts

Oswald is loaded from Google Fonts. Everything else is self-hosted.
