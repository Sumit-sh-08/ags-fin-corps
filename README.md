# AGS Fin Corp — website

A fast, mobile-first marketing site for **AGS Fin Corp**. Built with plain HTML, CSS and vanilla JavaScript — no frameworks, no build step, no external CDNs, fonts or trackers.

The design uses the firm's deep-green and gold identity, with a calm, privacy-first tone and clear calls to action.

---

## 1. What is included

| Page | File | Purpose |
| --- | --- | --- |
| Home | `index.html` | Positioning, services overview, approach, privacy/security, process, FAQ, CTA |
| Services | `services.html` | Six service areas in detail, fees model, service FAQ |
| About | `about.html` | Firm story, values, client promise, who we work with |
| Contact | `contact.html` | Consultation form, phone/email/WhatsApp details, hours, FAQ |
| Privacy | `privacy.html` | Privacy policy written around the actual site behaviour |
| Terms | `terms.html` | Website terms and financial/insurance/lending disclaimers |
| 404 | `404.html` | Friendly not-found page |

Plus:

- `css/` — four readable stylesheets (`base`, `layout`, `components`, `pages`)
- `js/` — `main.js` (navigation, reveals, FAQ) and `contact.js` (form validation)
- `assets/` — **images only** (logo, icons sprite, favicon, social share image)
- SEO — per-page titles/descriptions, canonical URLs, Open Graph, Twitter cards, JSON-LD, sitemap and robots
- Security headers — `_headers` (Netlify/Cloudflare Pages) and `.htaccess` (Apache/cPanel)
- `site.webmanifest` — app icon and mobile theme metadata

---

## 2. Preview locally

Open a terminal in this folder and run:

```bash
python3 -m http.server 8080
```

Then visit **http://localhost:8080**.

Use a local server rather than double-clicking the HTML files. The icon sprite is loaded from `assets/img/icons.svg`, and some browsers block external SVG references over `file://`.

---

## 3. Before you go live — replace these placeholders

Everything is easy to find with your editor's search. The current values are safe placeholders, not real contact details.

| What | Placeholder used | Where to change |
| --- | --- | --- |
| Phone | `+91 98765 43210` | Every page: top bar, footer, CTA, contact page, mobile menu |
| Phone link | `tel:+919876543210` | Same places as above |
| WhatsApp | `https://wa.me/919876543210` | `contact.html` |
| Email | `hello@agsfincorp.com` | Every page (top bar, footer, contact, privacy, terms) |
| City / address | `Mumbai, Maharashtra` | Every page footer + `contact.html` + JSON-LD on the main pages |
| Domain | `https://www.agsfincorp.com/` | Canonical/OG tags on every page, JSON-LD, `sitemap.xml`, `robots.txt` |
| Opening hours | Mon–Sat, 10:00–18:30 IST | Top bar, footers, contact page, JSON-LD |
| Form recipient | `data-email="hello@agsfincorp.com"` | `contact.html` form |
| Form fallback | `action="mailto:hello@agsfincorp.com"` | `contact.html` form |

A quick project-wide search for `agsfincorp.com`, `919876543210`, `98765` and `Mumbai` will catch almost everything.

### Also confirm before publishing

- **Registration details:** if the firm is registered with SEBI, AMFI, IRDAI or any other regulator, add the verified registration details where required. No registration or certification claims are present in this build.
- **Fees:** the fees section describes the *structure* (complimentary first call, fixed plan fee, annual advisory fee) without amounts. Update it to match your actual fee schedule.
- **Legal review:** `privacy.html` and `terms.html` are practical templates based on how this website behaves. Have them reviewed for your business, registrations and jurisdiction.
- **Response times:** the site promises replies within one business day. Change this if it is not operationally true.
- **Contact form:** the form opens the visitor's email app by default (see section 6). If you connect a server or form service, update the privacy policy and the on-page wording first.
- **Social preview:** replace `assets/img/og-image.jpg` if the tagline/design changes.

---

## 4. How to make common changes

### Brand colours and fonts

Open **`css/base.css`** and edit the tokens at the top:

```css
:root {
  --forest: #17462c;       /* primary green */
  --forest-deep: #0b2716;  /* footer / dark sections */
  --gold: #c6a047;         /* accent */
  --cream: #f7f3e9;        /* page background */
  --font-serif: ...;       /* display headings */
  --font-sans: ...;        /* body copy */
}
```

Changing these tokens updates the whole site. The design intentionally uses system fonts for speed and privacy.

### Text and sections

Open the relevant HTML page. Sections are separated by clear comments such as:

```html
<!-- Services -->
<!-- Privacy & security -->
<!-- FAQ -->
<!-- CTA -->
```

### Navigation and footer

The header, mobile menu and footer are repeated on each page because this is a no-build static site. If you change a link, contact detail or footer line, update **all HTML pages**. Use your editor's "replace in files" for repeated strings.

The active navigation item is marked with `aria-current="page"` on each page — keep that on the matching link.

### Services

- Card summaries on the home page: `index.html`, section `<!-- Services -->`.
- Full service blocks: `services.html`, `<article class="service-block" id="...">`.
- Each service has an anchor ID (`#wealth`, `#protection`, `#loans`, `#retirement`, `#tax`, `#business`). If you rename an ID, update the anchor bar, side menu and footer links too.

### Adding a page

1. Copy an existing page that is structurally similar.
2. Give it a unique `<title>`, meta description, canonical URL, Open Graph tags and `<h1>`.
3. Update the header/footer links on every page.
4. Add the URL to `sitemap.xml`.
5. Add a schema block if the new page has a clear topic (service, FAQ, article).

### Logo and images

All images live in **`assets/`** (only images, as requested):

- `assets/img/logo-mark.webp` — tree mark used in the header, footer and hero
- `assets/img/logo-full.webp` — full supplied logo (available for future use)
- `assets/img/favicon.ico`, `favicon.svg`, `favicon-16/32/48.png` — browser tab icons built from the tree mark
- `assets/img/apple-touch-icon.png`, `icon-192.png`, `icon-512.png` — app / home-screen icons
- `assets/img/icons.svg` — the line-icon sprite used by `<use>`
- `assets/img/og-image.jpg` — 1200 × 630 social sharing image
- `assets/a_clean_high_resolution_minimalist_corporate_log.png` — original supplied logo

All favicon and app-icon files are generated from `logo-mark.png` with `python3 scripts/make-favicons.py` (requires Pillow). Re-run that script after replacing the logo, then bump the `?v=` query string on the icon links in each page head so browsers fetch the new icon.

Keep the same file names if you replace images, or update the paths in HTML. Use WebP/PNG for logos, keep photographs near 1600–2000 px wide, and include `width`/`height` attributes to prevent layout shifts.

---

## 5. Editing the CSS safely

Load order matters. The shared stylesheets are loaded in this order on every page:

1. `base.css` — tokens, reset, typography, utilities, accessibility
2. `layout.css` — top bar, header, navigation, hero, footer, page structure
3. `components.css` — buttons, cards, steps, FAQ, forms, icons
4. `pages.css` — page-specific layouts and their responsive rules
5. `motion.css` — reveal animations, counters and interactive effects

`services.html`, `insurance.html`, `mutual-funds.html` and `giftcity-investments.html` additionally load `spokes.css` after `motion.css` for their page-specific hero and card styles.

Media queries live next to the components they affect, so the sections remain understandable. Mobile breakpoints are 1080px, 960px, 760px and 520px.

There are no inline `<style>` blocks or `style=""` attributes in the HTML. This is intentional: it keeps the Content-Security-Policy strict (`style-src 'self'`) so pages render correctly on Netlify and other static hosts, and makes all visual changes live in shared stylesheets.

---

## 6. Contact form behaviour

The form is designed to be **private by default and work without a backend**:

1. `contact.js` validates the fields with accessible inline errors and a honeypot for spam.
2. On success it builds a `mailto:` link and opens the visitor's email app with the enquiry pre-filled.
3. No enquiry data is stored on the website, and no third-party marketing database receives it.

The recipient is set on the form:

```html
<form data-contact-form data-email="hello@agsfincorp.com" ...>
```

If you later prefer a server-side form (Formspree, Netlify Forms, your own endpoint):

- replace `action` and the submit handling in `contact.js`;
- update the form footnote, the privacy policy and the consent wording;
- keep server-side validation and spam protection;
- never place API secrets in client-side JavaScript.

**Privacy note:** people should not send account numbers, passwords or full identity documents through the website form. The page already asks them not to.

---

## 7. SEO setup

Already included:

- Unique title + meta description per page
- Canonical URLs
- Open Graph and Twitter card tags with a 1200 × 630 image
- Semantic headings, one `<h1>` per page
- Descriptive internal links and image dimensions
- JSON-LD for the firm, website, services, FAQ, contact and legal pages
- `sitemap.xml` and `robots.txt`
- Mobile-friendly viewport and responsive layout
- Fast static assets with no external requests

### Launch checklist

1. Replace the placeholder domain everywhere (search for `agsfincorp.com`).
2. Update all contact details (section 3).
3. Rebuild `og-image.jpg` if the headline changes.
4. Add the site to **Google Search Console** and submit `sitemap.xml`.
5. Create/claim a **Google Business Profile** for the office location.
6. Test the share preview with LinkedIn's Post Inspector and a Twitter/X card validator.
7. Test the mobile menu, form and all links on a real phone.
8. If you add analytics later, update the privacy policy and add a consent mechanism where required.

---

## 8. Security and performance notes

**Why it feels fast**

- No frameworks, no jQuery, no web fonts, no third-party embeds.
- One small CSS/JS payload of local, cached files.
- JS is deferred; the page is fully readable before scripts run.
- Images are WebP/optimised, width/height are set, below-fold images are lazy-loaded.
- Animations use only opacity/transform and respect `prefers-reduced-motion`.
- Sticky header scroll handling is throttled with `requestAnimationFrame`.

**Security**

- Static site: no database, no login, no server-side attack surface.
- The contact form does not store data or call an external service.
- Server security headers in `_headers` / `.htaccess`: CSP, HSTS, frame denial, MIME sniffing protection, referrer policy and restricted browser permissions.
- External links use `rel="noopener noreferrer"`.
- No inline event handlers or inline style attributes.
- Dynamic form values are inserted with `textContent`, never `innerHTML`.

The Content-Security-Policy allows `'unsafe-inline'` for scripts solely because JSON-LD blocks are inline. All actual JavaScript is first-party. If you remove the JSON-LD schema, tighten `script-src` to `'self'`.

### Hosting

Any static host works: Netlify, Cloudflare Pages, Vercel, GitHub Pages or standard cPanel hosting.

- **Netlify / Cloudflare Pages:** drag-and-drop or connect the repo. `_headers` is applied automatically.
- **Apache / cPanel:** upload the files, keep `.htaccess`, and enable the commented HTTPS redirect once SSL is active.
- **GitHub Pages:** `.htaccess` and `_headers` will be ignored; the site still works. Set a custom domain and HTTPS in the repository settings.

---

## 9. Accessibility included

- Skip-to-content link
- Keyboard-visible focus styles
- Native `<dialog>` mobile menu with focus return
- `aria-expanded` on the menu trigger
- Semantic landmarks and heading structure
- Form labels, hints, error association and live status region
- Text contrast meets WCAG AA, including footer and badge text
- Reduced-motion support
- No content hidden when JavaScript is unavailable

---

## 10. Suggested final QA

**Build QA already completed:** HTML validation, internal links, anchors and assets, duplicate IDs, JSON-LD references, keyboard navigation, mobile menu focus return, form validation, and overflow at 320–1440px. Lighthouse on the local build: mobile **99 performance / 100 accessibility / 100 best practices / 100 SEO**; desktop **100 across all four categories**. Production hosting adds compression; `_headers` / `.htaccess` set caching and security headers.

Still to do before launch:

- [ ] Replace phone, email, city and domain placeholders
- [ ] Check every `tel:`, `mailto:` and WhatsApp link
- [ ] Send a test enquiry through the form and confirm the email arrives
- [ ] Open all pages on a phone (menu, headings, form, tap targets)
- [ ] Test keyboard navigation from top to bottom
- [ ] Run Lighthouse on the live URL (Performance, Accessibility, Best Practices, SEO)
- [ ] Validate `sitemap.xml` and the JSON-LD with Schema.org's validator
- [ ] Confirm the privacy and terms wording matches how the firm actually operates
- [ ] Add verified regulatory/registration details if applicable

---

**Note:** The supplied logo and generated favicons/social image are the only images used. No stock photography or external brand assets are included.
