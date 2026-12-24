# remry.ai

The marketing site for [Remry](https://github.com/remry-ai/remry): one static page, no build step.
Product claims come from Remry's README; keep them in step with it.

In copy, say "your agent" rather than "Claude". Name Claude products only where it's a fact
about compatibility, such as which apps Remry works with.

```
public/
├── index.html      the page
├── faq.html        every question with its full answer (/faq); the page shows a short list and links here
├── styles.css      light and dark themes (tokens on :root)
├── main.js         picks the visitor's download (phones: send the link), the demo's pause button, the screenshot carousel, analytics events
├── analytics.js    sets up Plausible and `remryTrack`, which main.js sends events through
├── _headers        Cloudflare Pages headers: CSP and caching
├── images/         screenshots and the demo, recorded from the app (see Images), plus og.png
└── 404.html, robots.txt, sitemap.xml, favicons, icons/
```

## Pricing

Pro shows the founding price in Canadian dollars first ($50 CAD / $40 USD a year, locked in while you
renew) and the later price ($80 CAD / $60 USD) as a future price, not struck through, since no one has paid it yet.

## Phones

Remry runs on a Mac or Windows computer, so on a phone `main.js` turns the hero's main button into
**Send a link to download later**: it opens the phone's share sheet (`navigator.share`) with
`https://remry.ai/`, so people can send it to themselves however they like. Where there's no share
sheet it copies the link and says so. Nothing is collected and there's no backend. Clicks are sent
as `send-to-computer`. Linux visitors get "Get it for Mac or Windows", which jumps to
`#get-started`; Windows visitors get "Download for Windows".

## Newsletter

The footer form submits `email` to `https://blog.jweatherby.dev/subscribe`, Substack's subscribe
page, with the address filled in. The hero's "Follow along" button links to that form
(`#subscribe`) and puts the cursor in the email box; share `remry.ai/#subscribe` for the same.

## Blog

The page links to the blog from the top bar and the footer, sent as `blog-nav` and `blog-all`.

## Screenshots

Tapping any screenshot (`a.zoom`) opens all of them in a full-screen carousel, starting with that
one, built by `main.js` on a `<dialog>`. Arrows, swipes and the arrow keys move between them. Opens
are sent as `screenshot-open`. Without JavaScript each link opens its own image.

## Run it locally

```bash
npx serve public     # or: python3 -m http.server -d public
```

## Deploy

`.github/workflows/deploy.yml` deploys `public/` to the Cloudflare Pages project `remry-landing`
with Wrangler, creating the project on the first run. A push to `main` deploys production; any
other branch gets a preview URL. It uses two repository secrets:

- `CLOUDFLARE_ACCOUNT_ID`
- `CLOUDFLARE_API_KEY` (or `CLOUDFLARE_API_TOKEN`): a Cloudflare **API token** with *Account → Cloudflare Pages → Edit*
  (Wrangler reads it as `CLOUDFLARE_API_TOKEN`). A legacy Global API Key won't work here.

Once the project exists, attach the domain in the Cloudflare dashboard: Workers & Pages →
remry-landing → Custom domains → `remry.ai` (and `www.remry.ai`, redirecting to it).

## Analytics

Plausible (no cookies, no personal data). `index.html` loads `public/analytics.js`, which sets up
Plausible's queue, then Plausible's script; `public/_headers` allows https://plausible.io in
`script-src` and `connect-src`. Download, newsletter, Buy Pro, blog and phone "Send a link to download
later" clicks are sent as custom events named by their `data-track` attributes (links and
buttons); add those names as goals in Plausible to see them.

## Images

The screenshots and demos are recorded from the real app, not copied from Remry's README, so
they follow the current layout. `tools/demo/build.sh` remakes all of them:

1. It fills a throwaway notebook with a demo team (`seed.py`), then makes each example's change
   with the Remry CLI, what Claude does over MCP (`finish.py`). Remry runs with `APP_ENV=test`,
   so the notebook is in the clone's `data/test` (wiped each run, as the integration tests do)
   and a key signed with Remry's test-only key turns on Pro, which the sync brief needs.
2. It cuts the pieces of the app each example changed, at 3x (`crops.js`), and takes the stills
   at both sizes (`shots.js`).
3. It draws the demo from `story.html`: each example's prompt, then the pieces it changed
   floating in. `story.js` renders it frame by frame at 30 fps (a screenshot after each
   `render(t)`, so no frame is half drawn), once at desktop size (960×640) and once at phone
   size (390×660, with narrower crops and fewer pieces).
4. It writes everything the page uses into `public/images` (`images.py`).
5. For Remry's README, it writes the same demo as a GIF, 880 wide, to the Remry clone's
   `docs/images/demo.gif`, and full-page screenshots of the same notebook, with the right panel
   open, beside it (`readme-shots.js`). Commit those in the Remry repo.

It needs a Remry clone beside this repo (or `REMRY_REPO`) with `bun install` and
`bunx prisma generate` run, plus Playwright, ffmpeg and Python 3 with Pillow. Run it after a
UI change, check the images, and commit `public/images`.

Images are cached for a week, so every local link carries a hash of its file
(`/images/demo.mp4?v=8655170d`). `build.sh` updates them; after changing any other file in
`public/` by hand, run `python3 tools/version.py`. A link only changes when its file does.
The link preview, `og.png`, is drawn from `tools/og/og.html`: run `node tools/og/render.js` after
changing it. `og:image` and `twitter:image` are full URLs, which it leaves alone: after replacing `og.png`, set
their `?v=` by hand to the first 8 characters of `sha256sum public/images/og.png`.
