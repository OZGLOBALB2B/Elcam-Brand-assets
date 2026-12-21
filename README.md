# Elcam Medical — Brand Guidelines 2027

Interactive digital brand guidelines for Elcam Medical, built by OZ Global B2B.
A static site: plain HTML, CSS and JavaScript with no build step.

## Folder structure

```
index.html              the whole guideline (single page, side navigation)
assets/css/style.css    styles
assets/js/data.js       asset lists (logos, icons, shapes …) used to draw the grids
assets/js/main.js       navigation, toggles, search, downloads, lightbox
assets/js/zipmap.js     keep empty on the public site
assets/fonts/           DM Sans + Hatrik web fonts
assets/img/             photos, layouts and social examples from the brandbook
downloads/              master SVG files, fonts, posters
downloads/zip/          ready-made download packages (SVG + PNG)
```

PNG buttons on single assets are rendered in the browser from the master SVG
at full resolution, so the repo holds only SVGs. The ZIP packages include
both SVG and PNG.

## Publish

**GitHub Pages:** push this folder to a repository → Settings → Pages →
Deploy from branch → `main` / root. The `.nojekyll` file is already included.

**Vercel / Netlify:** import the repository, framework "Other", no build
command, output directory = root.

## Updating assets

Replace the SVG in `downloads/…` keeping the same file name. If you add or
remove an item, update its entry in `assets/js/data.js`, and rebuild the
matching ZIP in `downloads/zip/`.

## Fonts

- DM Sans — SIL Open Font License.
- Hatrik — © Freepik 2023. Embedded for display only and not included in the
  downloads. Confirm the Freepik licence covers web use before going live.
