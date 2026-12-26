# LiveBeyond website: instructions for Claude

This repository is the LiveBeyond marketing website (livebeyond.ai). It is a plain static site: one `index.html` with inline CSS and a small inline script, image files at the top level (served as `images/…` through `vercel.json`), and an `api/` folder with two small functions for the live sections. There is no build step. Vercel serves the files as they are.

The people editing this site are not developers. They describe changes in plain words. Make the change, keep the site on-brand, and explain what you did in one or two plain sentences.

## How to work

- Never commit straight to `main`. Make every change on a new branch and open a pull request with a short, plain-English title and description ("Shortened the hero headline", not "refactor hero").
- Vercel posts a preview link on every pull request. Remind the person to open it on desktop and phone before merging.
- Keep the site as one `index.html` unless the person asks for a new page. A new page is a new `.html` file in the root, using the same header, footer and styles.
- Do not add frameworks, build tools or npm packages unless the person explicitly asks.
- Check every change at phone width (390px) as well as desktop (1440px). Nothing may scroll sideways.
- Images: the files sit at the top level of the repository, next to `index.html`, but the page refers to them as `images/name.webp`; `vercel.json` maps `/images/…` to the top level. Add new images at the top level and reference them as `images/…`. Use lowercase-hyphenated names, keep each under about 400 KB (resize to 1400px wide max), and give every meaningful image `alt` text. Decorative images get `alt="" aria-hidden="true"`.

## Visual rules (layout from Pavel's concept; colours and type from the approved deck template)

Follow these exactly. If a request conflicts with them, do it, but say which rule it breaks.

**Backgrounds**: only white `#FFFFFF`, lilac `#F4ECFC` and deep plum `#3A0F63` (dark bands, footer). No cream, beige or off-white.

**Colours**

| Use | Colour |
|---|---|
| Primary violet (buttons, links, numerals, labels) | `#6938A0` |
| Deep plum (headings, dark sections) | `#3A0F63` |
| Body text | `#565469` |
| Small/muted text on white | `#6E6C84` |
| Highlight card fill | `#ECDCFC` |
| Borders and hairlines | `#E6E0EE`, stronger `#D9C9F0` |
| Pink emphasis word in a headline (white or lilac ground) | `#B8429F` |
| Pink accent rule on plum | `#D86CCC` |
| Light text on plum | `#FFFFFF`, `#ECDCFC`, `#D9C9F0` |

Pink is only for one or two emphasis words in large headlines and short accent rules. Never for body text or small labels.

**Logo**: official files only, never redrawn or recoloured. Header: red wordmark `images/logo-livebeyond-red.png` (brand red `#CC1C30`, used only for the logo). Footer on plum: white wordmark `images/logo-livebeyond-white.png`.

**Type**: Playfair Display Italic (weight 400) for headlines, names and big numerals; Poppins for everything else (300 body, 400 card titles, 500 labels and buttons). Both load from Google Fonts in the `<head>`.

**Layout**: the page follows Pavel's website concept. Keep his structure and components: the split hero with the 3D sculpture and three proof points, numbered cards with `+` bullets, the BeyondClock block with the sample-report card, the two proof cards, the dark plum "working with us" band, the FAQ list and the enquiry form. Section labels are small uppercase violet eyebrows. Headlines are a Poppins line followed by an italic Playfair line in violet (`<h2>Plain words. <em>Italic words.</em></h2>`). Reuse the existing CSS classes for anything new rather than inventing a new look.

**Section order** (keep unless asked): Hero → Who we are (why we exist) → What we do (Validate · Measure · Scale) → Our Partners (logos + six sectors) → BeyondClock → The research (short summary, one link to beyondclock.com) → Board of Experts (experts, then Research Specialists) → Insights (publications only) → Media & Coverage (podcasts, videos, auto-updated press, On stage) → How to work with us → FAQ → Contact.

**Content rules from Lulu (Dec 2026)**: purchase and testing links (Raffles, our own) live on beyondclock.com, not here. Insights holds peer-reviewed papers only. The enquiry form goes to lulu.zhang@livebeyond.ai (`CONTACT_EMAIL` in the script).

**Newsletter**: people can join in two places, and both post to the BeyondClock Mailchimp list (the same list as beyondclock.com). `newsletter.html` is a page of its own, linked from the top menu and the footer, and Mailchimp shows the confirmation in a new tab. The enquiry form has a tick box, unticked by default, that adds the address when the enquiry is prepared (`LIST_URL` in the script). A small pop-up (`#list-dialog`) then says what Mailchimp answered, and its button opens the prepared email. The hidden `b_…` field keeps bots out; leave it in place. To use another list, change the address and that field name in both files. The header, footer and shared styles of `newsletter.html` are copies: when they change in `index.html`, change them there too (/admin edits `index.html` only).

**Live data**: `api/media.js` refreshes “Latest coverage” from Google News (edit `PEOPLE` to change who is tracked). `api/events.js` reads the public sheet “LiveBeyond website – On Stage (public)” (never the confidential speaking tracker). The snapshot inside `index.html` is the fallback when these are unavailable.

**Accessibility**: text contrast at least 4.5:1 (3:1 only for headlines 24px+). Real `<button>` and `<a href>` elements. Visible focus outlines. Touch targets at least 44px.

## Content rules

- Do not invent statistics, client names, testimonials, prices or clinical claims. If something is missing, write a clear placeholder like `[CONFIRM PRICE]` and tell the person.
- BeyondClock is described as general-wellbeing information, not medical advice, diagnosis or treatment, and it does not predict lifespan. Keep those disclaimers wherever results or reports are shown.
- Keep the caveats next to the LinAge2 paper and the Raffles listing.
- LiveBeyond is more than BeyondClock. Keep the Validate (BeyondInsight) · Measure (BeyondClock) · Scale (BeyondImpact) story and the Expert Network prominent.
- Approved copy source: the LiveBeyond Website Rewrite (29 Sep 2026). Bios for Julie and Chong are drafts until they approve them.
- The sources and open decisions are listed in the "Sources, design decisions & pre-launch notes" panel in the footer. Update it when content changes.

## Before public launch (do only when asked)

1. Done (Dec 2026): draft bar, footer draft line and notes panel removed.
2. Done (Dec 2026): `noindex` removed from `index.html` (it stays on `/admin`).
3. Replace the email-draft form with the approved form service (the destination and privacy terms must be agreed first).
4. Add privacy and legal pages and a social-sharing image. (Favicon done Dec 2026: `favicon.ico`, `favicon.png`, `apple-touch-icon.png` at the top level, made from the official red LB logomark.)
5. Connect the livebeyond.ai domain in Vercel.


**Folder rules (important)**: `api/` must stay a folder at the top level (Vercel runs `api/media.js` and `api/events.js` from there). When uploading through the GitHub website, drag the `api` and `data` FOLDERS themselves, not the files inside them, or GitHub drops the files at the top level and the live sections stop updating.

**Admin editor (/admin)**: `admin/index.html` plus `api/admin.js` and `api/_admin-lib.js` let the team edit text, swap images, change links and reorder/duplicate/remove items in repeatable lists, without touching layout. It logs in with the shared password in the Vercel variable `ADMIN_PASSWORD`, and saves by committing `index.html` (and any new image, stored at the top level) straight to `main` with the `GITHUB_TOKEN` variable. Those commits are expected and are titled "Website edit from /admin". When you change the page structure, keep repeatable items as direct children of their list container (see `REPEATABLE` in `admin/index.html`) so the editor keeps working, and keep `data-visible` on the video grids (it sets how many show before "See more"). New list types for the **+ Add** button go in `ADDABLE`. Hand-pinned media items are `li.pinned` inside `#coverage-list`; the live-feed script keeps them on top, so don't remove that logic. Items inside `#stage-upcoming`, `#stage-past` and the unpinned coverage items are rebuilt from live data and are not editable in /admin.
