# qwerty

An endless, draggable 3D table of brand, web and motion work.

### 🔗 Live site: **[aquib9911.github.io/qwerty-site](https://aquib9911.github.io/qwerty-site/)**

---

## What it is

A single-page portfolio where every project sits as a cluster of cards on a curved, infinite grid. Visitors drag around to explore, click a card to open the full project, and filter the work by discipline.

**Highlights**

- Typing intro loader with a spinning wireframe globe
- Infinite 3D grid on a curved surface (WebGL, Three.js) that bends and pulls back as you move faster
- Drag with momentum, scroll, arrow keys, pinch or Ctrl + scroll to zoom
- Hover a card to see the project name; click to fly to it and open its case-study panel
- **Branding / Web / Motion** filters in the header, with live counts
- About panel: hover a service to light up the projects that used it
- Index: a full project list with hover previews
- Start A Project panel with a contact form
- Animated keycap logo and keycap mascot
- Works on phones and respects "reduce motion" settings
- Shareable links, e.g. [`#/project/orbit-pay`](https://aquib9911.github.io/qwerty-site/#/project/orbit-pay)

## How to use the site

| Action | How |
| --- | --- |
| Explore | Drag the grid, scroll, or use the arrow keys |
| Zoom | `−` / `+` buttons (bottom left), pinch, or Ctrl + scroll |
| Open a project | Click any card |
| Filter | Click **Branding**, **Web** or **Motion** in the header (click again to clear) |
| Browse the list | **Index** in the top left |
| Random project | **Surprise me** (bottom left) |
| Close a panel | Esc, the ✕ button, or **Home** |

## Files

| File | What it holds |
| --- | --- |
| `index.html` | Page layout: header, panels, loader, mascot |
| `styles.css` | All styling, colours and animations |
| `app.js` | The 3D grid, drag physics, hover/click, panels and page routing |
| `data.js` | **Brand settings, the project list and ticker news; edit this first** |
| `textures.js` | Draws each project's card artwork |

## Editing the content

### Brand name, tagline, email, phones, socials

Open `data.js` and change the `BRAND` block at the top:

```js
export const BRAND = {
  name: 'qwerty',
  suffix: '',
  taglineRight: 'Every Brand Starts With A Keystroke',
  email: 'hello@qwerty.studio',
  phones: ['+1 (555) 014-2290', '+1 (555) 017-8841'],
  socials: [ { label: 'Insta', href: '#' }, { label: 'Link', href: '#' } ],
};
```

> The email, phone numbers and social links are **placeholders**. Replace them before sharing the site widely.

### Projects

Each project is one line in the `RAW` list in `data.js`:

```js
['Orbit Pay', 'Fintech', 2026, ['Branding', 'Digital'], 'ring',
 ['#0E1A3A', '#FFFFFF', '#3D7BFF', '#9BE7FF', '#FFD447'],
 'Money that moves.', 'Short description…', '$2.4M', 'Sent today'],
```

In order: name, sector, year, disciplines (`Branding`, `Digital`, `Motion`), logo shape (`ring`, `half`, `tri`, `diamond`, `star`, `bars`, `dot2`, `arch`, `leaf`, `wave`, `arrow`), five colours (background, text, three accents), headline, description, headline number, number label.

The card artwork is generated from these values, so no images are needed.

### News ticker

Edit the `NEWS` list at the bottom of `data.js`.

### Colours

Edit the variables at the top of `styles.css`:

```css
--bg: #181616;          /* page background */
--ink: #fffddb;         /* main text */
--accent: #5b4bff;      /* buttons */
--accent-ink: #a49bff;  /* highlighted text */
--spark: #c6ff3d;       /* cursor + mascot sparks */
```

## Run it on your computer

It needs a small local web server (opening `index.html` directly won't load the scripts):

```bash
cd qwerty-site
python3 -m http.server 5173
```

Then open <http://localhost:5173>.

## Publish changes

The live site is served by **GitHub Pages** from the `main` branch.

1. On GitHub, open the repo and choose **Add file → Upload files** (or push with git).
2. Drop in the changed files and click **Commit changes**.
3. The live site updates within a minute or two.

Pages settings: **Settings → Pages → Deploy from a branch → `main` / `(root)`**.

## Notes

- The contact form checks the fields but **does not send anything yet**. Connect it to a form service (e.g. Formspree, Basin or Netlify Forms) to receive submissions.
- Needs an internet connection: Three.js loads from the jsDelivr CDN and fonts from Google Fonts.
- Fonts: Bricolage Grotesque, Instrument Serif, Inter, Roboto Mono, Syne (Google Fonts, open licence).
- The 30 projects are fictional samples. Swap in real work in `data.js`.
