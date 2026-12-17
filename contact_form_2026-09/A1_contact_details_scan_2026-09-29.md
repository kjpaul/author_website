# A1: Contact Details in the Manuscripts

Scan date: 2026-09-29. Read-only scan; no files were changed.

Scanned: Vol_I, Vol_II, Vol_III, Other_Books, Ship_Systems, book, orignial_book, orbital-ring-engineering (including the published ePub), pauldejong.com/book, pauldejong.com/content, templates, static, and the cover and bio drafts. Patterns: email addresses, phone numbers, street addresses, PO boxes, US city/state/ZIP.

## Summary

- **Phone numbers: none.** The only regex hits were DOI fragments in reference lists (for example `565-018-0141`, part of a Springer DOI).
- **Street addresses or PO boxes: none.** The copyright pages carry no publisher address.
- **Email addresses: one line per book**, always on the copyright page, always the permissions sentence. Nothing in the prefaces, author bios, dedications, or back matter. The back-cover bio and cover copy carry only `pauldejong.com`.
- **The website carries the real exposure:** About page, Contact page, and the errata admin script.
- **THOR Drive, Generational Ships, and the novel drafts:** no contact details found. The Vol II folder only contains a reference copy of published Vol I and a copy of the Vol III v35 draft, both covered below.

## Proposed replacement text

Copyright page, all volumes:

> For information about permissions, bulk orders, or foreign-language or special-edition rights, contact the author at pauldejong.com/contact.

Anywhere else a bare address appears:

> Contact the author at pauldejong.com/contact.

## Files to change (live working copies only)

| # | File | Line | Current text | Book |
|---|---|---|---|---|
| 1 | `Vol_I/book_vol_1/Vol_I_Ch00_Front_Matter.md` | 38 | `permissions@pauldejong.com` | Vol I, current build source |
| 2 | `Vol_I/book_vol_1/Vol_I_Ch00_Front_Matter_Paul.md` | 38 | `permissions@pauldejong.com` | Vol I, your copy |
| 3 | `pauldejong.com/book/Vol_I_Ch00_Front_Matter_v13_claude.md` | 38 | `permissions@pauldejong.com` | Vol I, website copy |
| 4 | `Vol_III/book/Vol_III_Ch00.md` | 37 | `permissions@pauldejong.com` | Vol III, current |
| 5 | `Vol_III/book/Vol_III_Ch00_Paul.md` | 37 | `permissions@pauldejong.com` | Vol III, your copy |
| 6 | `Vol_III/book/Vol_III_Manuscript.md` | 35 | `permissions@pauldejong.com` | Vol III, assembled manuscript |
| 7 | `Vol_III/book/proofs/Vol_III_Complete_Manuscript_2026-07-30_v01.md` | 35 | `permissions@pauldejong.com` | Vol III, proof source |
| 8 | `Vol_III/2000_km/Front_Matter.md` | 35 | `permissions@pauldejong.com` | Vol III, 2000 km variant |
| 9 | `Vol_III/Vol_III_Production_Handoff.md` | 1157 | `permissions@pauldejong.com` (HTML) | Vol III, production template |
| 10 | `pauldejong.com/content/about.md` | 35, 39 | `author@` and `permissions@pauldejong.com` | Website |
| 11 | `pauldejong.com/content/contact.md` | 15, 16 | `author@` and `permissions@pauldejong.com` | Website (page will be rewritten as the form) |
| 12 | `pauldejong.com/static/js/errata-admin.js` | 8 | `paul@orbitalring.space` | Website admin script |

Superseded drafts that still carry `permissions@orbitalring.space` and orbitalring.space URLs: `Vol_III/Vol_III_Design_Review_v35_claude.md` (and the `- Copy` and `Vol_II/` duplicates), everything under `Vol_III/250_km/`, `Vol_III/old/`, `Vol_I/old/`, and `Vol_II/other_volumes/Vol_I_Published_2026-01-16_Reference.md`. I recommend leaving these alone; they are version history for WinMerge. Say the word if you want them cleaned too.

Internal notes that mention the addresses and need no change: `pauldejong.com/TASKS.md`, `website_design_defects*.md`, `Vol_I/website_content_about_*.md`.

## Published Vol I: what is actually in the printed and ebook files

The published ePub (`orbital-ring-engineering/Yam/Orbital-Ring-Engineering-Vol-I.epub`, January 2026) contains `permissions@orbitalring.space` on the copyright page and **nine other references to orbitalring.space** (coding hub, the "bug tracking system," and the site URL). Since orbitalring.space is now archived, those links are stale in the published book independent of the scam issue. The current build source (`book_vol_1`) already uses pauldejong.com throughout, so a rebuild from it fixes both problems at once.

Question for you: is the copy on sale today the January 2026 build (orbitalring.space) or the August 2026 build (`Vol_I/old/build_2026-08-08b`, pauldejong.com)? The answer decides whether readers who bought recently already have the newer addresses.

## Platform re-upload table (for approval, nothing uploaded)

| Platform | Format | Change type | ISBN / edition | Notes |
|---|---|---|---|---|
| KDP | Ebook (979-8-9932868-5-3) | Silent interior update | Same ISBN, same edition | Upload the rebuilt ePub under "Manuscript." Amazon treats a contact-line and link fix as a minor correction. Existing buyers do not get the update automatically unless you ask KDP support to push it; new buyers get it within about 72 hours. |
| KDP | Paperback (979-8-9932868-4-6) | Silent interior update | Same ISBN | Upload the new interior PDF. Trim, page count, and cover must stay the same or the cover needs a re-upload. Book goes "In Review" for up to 72 hours; keep the copyright page layout so pagination does not shift. |
| KDP or IngramSpark | Hardcover (979-8-9932868-3-9) | Silent interior update | Same ISBN | Tell me which platform prints the hardcover. Same rules as paperback. IngramSpark: a revision upload, check their current revision fee (it has changed several times). |
| IngramSpark | Paperback / hardcover, if used for wide distribution | Silent interior update | Same ISBN | Interior-only revision; distribution to retailers keeps the listing. |
| Library of Congress | LCCN 2026911484 | No change | | An LCCN covers the edition; a copyright-page correction does not need a new number. |
| Kobo / Apple Books / B&N | Ebook | Depends on route | Same ISBN | If these are fed through KDP Expanded Distribution or IngramSpark, they update with the source. If uploaded directly, each needs its own re-upload. Tell me the route. |

When is a new ISBN needed: only if you call the rebuilt book a "Second Edition" or change substantial content. Swapping a contact line and fixing dead links does not qualify. If the August build already changed content (new chapter, corrected numbers), that is a separate decision and worth a short conversation before uploading.

One limit worth stating plainly: copies already printed and ebooks already downloaded keep the old addresses. Both old inboxes stay exposed no matter what, which is why the A3 label filters matter as much as the re-upload.

## Recommended order

1. You confirm the replacement wording and which files in the table above to edit.
2. I make versioned copies (`_v##_claude.md`) and apply the one-line change to each live file; you check them in WinMerge.
3. Website About and Contact pages change together with the form launch, not before, so there is never a window with no way to reach you.
4. Vol I rebuild and platform re-uploads happen after the form is live at pauldejong.com/contact, so the printed link works from day one.
