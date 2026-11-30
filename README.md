# Sinister Client — website

A static, dependency-free landing page with a real-time WebGL black hole backdrop. It runs as-is on GitHub Pages; there is no build step.

## Files

| File | What it does |
| --- | --- |
| `index.html` | Page content and structure |
| `style.css` | Black / gray / white theme and animations |
| `void.js` | The black hole shader (lensing, accretion disk, stars) |
| `main.js` | **Your settings** (links, prices) plus scroll and hover effects |
| `.nojekyll` | Tells GitHub Pages to serve the files untouched |

## Add your images

Drop these next to `index.html` (the page shows a placeholder until they exist):

- `logo.png` – your "Sc" logo (transparent background works best)
- `shot-ingame.png` – wide in-game screenshot with the click GUI open
- `shot-modules.png` – the Visuals module list
- `shot-visuals.png` – a screenshot with bloom/reflections on

## Edit before going live

1. Open `main.js` and fill in `CONFIG.links` (store and Discord) and the plan prices.
2. In `index.html`, replace the answer under "Which Minecraft versions are supported?" (`#faq-versions`) with your real versions and loaders.
3. Check that the module count in the hero stats (`data-count`) matches your client.

## Put it on GitHub

1. Create a new repository on github.com (for example `sinister-client-site`).
2. Upload all the files from this folder (including `.nojekyll`), or from a terminal:
   ```bash
   git init
   git add .
   git commit -m "Initial site"
   git branch -M main
   git remote add origin https://github.com/<you>/sinister-client-site.git
   git push -u origin main
   ```
3. In the repository go to **Settings → Pages**, set **Source** to *Deploy from a branch*, pick `main` and `/ (root)`, then save.
4. After a minute the site is live at `https://<you>.github.io/sinister-client-site/`.

### Custom domain (optional)

1. Buy your domain from a registrar.
2. In **Settings → Pages → Custom domain** enter it (for example `sinister-client.com`). GitHub creates a `CNAME` file for you.
3. At your registrar add the DNS records GitHub lists (four `A` records for the apex domain, or a `CNAME` for `www`).
4. Tick **Enforce HTTPS** once the certificate is ready.

## Tuning the black hole

- Look and speed live in `void.js`. `RIN` and `ROUT` set the disk size, `uTime * omega * 0.55` sets the spin speed, and `STEPS` sets quality.
- The shader lowers its own resolution if the frame rate drops, and renders at half rate once you've scrolled past the hero.
- Visitors with "reduce motion" enabled get a single still frame.
- If WebGL isn't available, the page falls back to a simple CSS version.

## Local preview

Open `index.html` directly, or run `python3 -m http.server` in this folder and visit `http://localhost:8000`.
