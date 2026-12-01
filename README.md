# LiveBeyond website

The LiveBeyond marketing site, built on Pavel's concept in LiveBeyond colours (November 2026).

- `index.html`: the whole page (layout, styles and the small script for the menu, sample report and enquiry form)
- `images/`: every image the page uses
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
