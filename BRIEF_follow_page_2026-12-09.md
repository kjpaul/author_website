# Brief: the /follow/ page, and a few site updates (2026-12-09)

For the pauldejong.com website session. Written from the ORE_Vol_III session on 2026-12-09.

## Why

The book's "A Request from the Author" page now sends readers to a QR code for **pauldejong.com/follow**, and the first MailerLite emails will link there too. The page does not exist yet: https://pauldejong.com/follow returns a 404. It has to be live before the emails go out.

## 1. Build /follow/

One page that gathers every way to follow Paul. Short. No long copy (Paul found the /arc page copy "way too wordy").

**Build it like the other single pages** (`build_arc_page`, `build_lists_page` in `build.py`): output to `public/follow/index.html`, so `/follow/` works. Make sure `/follow` without the trailing slash also reaches it (check how `firebase.json` handles the other pages); the QR code in the book is printed without the slash.

**Contents, in this order:**

1. A heading and one or two sentences: follow the series as it grows, hear about new volumes, the simulation code and the novels.
2. **The email sign-up**: reuse `templates/includes/notify-form.html` as it is (Book releases, Monthly news, Blog tick boxes; Turnstile; the honeypot; the "Manage email lists" link). Suggested context: `default_list="news"`, `button="Sign up"`. Do not build a new form; the function in `functions/index.js` already maps the boxes to the MailerLite groups (vol1 = Book Releases, progress = Monthly News, blog = Blog) with double opt-in.
3. **Patreon**: a clear link to https://www.patreon.com/cw/pauldejong with one line on what members get (the chapters as they are written, progress on the simulations and design decisions, a say in what goes into the books).
4. **Social media and profiles**: take them from `data/author.json` `profiles` (skip the empty ones). Group them sensibly: books (Amazon, Goodreads), code (GitHub project), social (Facebook, Instagram, TikTok, LinkedIn).
5. A link to the advance-reader page (/arc/) only if that page is still taking applications; ask Paul.

**Page metadata:** title "Follow Paul G. de Jong", a plain description, and add the page to the sitemap like the others. Optionally add "Follow" to the footer.

## 2. Already changed in the source today, needs a build and deploy

- The Patreon URL is now https://www.patreon.com/cw/pauldejong everywhere (was patreon.com/kjpaul/ and patreon.com/c/kjpaul): `data/author.json`, the footer, the About page, nine blog posts, one draft, one archived hub.
- Paul removed every claim that the technical works are "written to serve as undergraduate textbooks": the series line and medium bio and a talking point and the press-kit fact in `data/author.json`, `content/about.md`, the Volume II blurb in `content/series/technical/orbital-rings/index.md`, and the home page heading ("Engineering books and hard science fiction"). Do not put that wording back anywhere. The Audience fields in `series.json` were left alone (store metadata, not a claim); ask Paul if in doubt.

Run `build.py`, check METADATA.md shows the new Patreon URL and no "undergraduate textbooks" line, then deploy.

## 3. Check with Paul before changing (release date has moved)

The advance reader copy is delayed by an engineering question in the book, and the 19 January 2027 release may move (HMD Publishing has been told). Nothing is set up on Amazon; there is no pre-order.

- `series.json`, Volume I: publication date 19 January 2027 and status "Pre-order". Probably no date and "Forthcoming" or "Coming soon" until the new date is set.
- `templates/pages/preorder.html` and any page that says "pre-order", December 2026 or 19 January 2027 (the /arc page, the Volume I page, the home page).
- The Volume I store description says the mass driver "releases at 10 km/s and more". The book's front matter now says passengers are released faster than orbital velocity (7.5 km/s at 700 km), up to 16.3 km/s, and cargo up to 30 km/s; Chapter 1 still says at least 10 km/s. Leave the store text until Paul settles that.

## Not part of this brief

- `website_content_vol_1_hub.md` line 284 still says "Undergraduate textbook level"; it looks like an unused old draft.
- `TASKS.md` line 96 "patreon.com/kjpaul" is Paul's task list.
