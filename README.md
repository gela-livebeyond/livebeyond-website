# LiveBeyond website

The LiveBeyond marketing site, built on Pavel's concept in LiveBeyond colours (November 2026).

- `index.html`: the whole page (layout, styles and the small script for the menu, sample report and enquiry form)
- Image files (`.webp`, `.png`, `.jpg`, `.svg`) sit at the top level next to `index.html`; the page calls them `images/…` and `vercel.json` maps that path.
- `CLAUDE.md`: brand and working rules that Claude Code follows automatically

## Making a change (for the team)

1. Open Claude Code at claude.ai/code and pick the `livebeyond-website` repository.
2. Describe the change in plain words, e.g. "Swap the hero image for the cycling couple" or "Add a new FAQ about turnaround time." Attach images if needed.
3. Claude makes the change on a new branch and opens a pull request.
4. Open the Vercel preview link on that pull request. Check it on desktop and on your phone.
5. Happy? Click **Merge** and the live site updates in about a minute. Not yet? Keep prompting in the same chat.

## Previewing locally

Double-click `index.html` to open it in a browser. No install needed.

## Live sections (added Dec 2026)

- **Media & Coverage → Latest coverage** refreshes itself on the live site every 6 hours from Google News. To change who is tracked, edit the `PEOPLE` list at the top of `api/media.js`.
- **On stage** is fully automatic. The team keeps working in the speaking tracker (Google Sheet “Invited Conferences_Speaking – Tracking (Google Sheet)”). Setting **Show on website = Yes** on a confirmed talk copies only its public fields (date, event, speaker, city, link) into “LiveBeyond website – On Stage (public)” in Shared drive › 10. Website, which the site reads about once an hour. Optional purple columns let you override the public event name, speaker names and date; the Location column is never published. Past talks move to the archive automatically. Keep the public sheet viewable by anyone with the link, and never type in it.
- **Enquiry form** opens an email addressed to Lulu (`CONTACT_EMAIL` in `index.html`).

## Replacing the event data source (for Loka)

The current tracker is a demo source. To switch to the new centralised spreadsheet:

1. The website only needs **one public tab** with this header row, in this order: `Date | Event | Speaker | Location | Link | Show on website`. Dates can be text like `14–16 Mar 2027`. Only rows with `Show on website = Yes` appear. Location should be a city, never an address.
2. Easiest: in “LiveBeyond website – On Stage (public)”, edit the formula in cell A2. Replace the tracker link and the tab name (`Conference!A2:X`) with the new sheet's, and update the column numbers in `INDEX(f,,n)` to match where Date, Event, Speaker, City, Link and Show-on-website sit in the new sheet. Click **Allow access** once. Nothing in the website code changes.
3. Alternative: make a new public sheet with the header above, share it as “Anyone with the link – Viewer”, and set its CSV link (`…/export?format=csv`) as `EVENTS_CSV_URL` in Vercel › Settings › Environment Variables, then redeploy.
4. Never point the website at a sheet that contains fees, contacts, travel or notes.

## Admin editor: livebeyond-website.vercel.app/admin

Log in with the team password. Everything on the page is clickable:

- **Text**: click and type.
- **Menu items, buttons, links**: click to get **Go to section** (or **Open ↗**), **Edit text** and **Change link**.
- **Images**: hover › **Replace image**.
- **Lists** (logos, experts, research specialists, team, videos, papers, FAQs, profiles…): hover an item for **↑ ↓ Duplicate Remove**; the pink **+ Add** button under each list adds a new one to fill in.
- **Media coverage**: the news list fills itself automatically. **+ Pin an article** adds your own link at the top (marked "Featured").
- **On Stage talks**: come from the public events sheet; use **Manage talks in the tracker ↗** (tick "Show on website").
- **Undo / Redo** (or Ctrl/Cmd+Z, Shift+Ctrl/Cmd+Z), **Preview** to see it as visitors do, **Phone view**, **Discard** to throw away unsaved changes.

**Save & publish** puts it live in about a minute. Layout and design can't be changed here; ask Claude Code for that.

- Every save is a commit in GitHub, so anything can be undone (or use Vercel › Deployments › an earlier deployment › **Instant Rollback**).
- To change the password: Vercel › Settings › Environment Variables › edit `ADMIN_PASSWORD` › Save › Deployments › Redeploy. Everyone is logged out.
- The editor needs `GITHUB_TOKEN` (fine-grained token, this repo only, "Contents: Read and write"). It expires after a year; make a new one and replace it the same way.

Claude Code connected: 2026-12-03
