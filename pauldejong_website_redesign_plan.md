# pauldejong.com Website Redesign Plan

**Author:** Paul G. de Jong
**Series:** Astronomy's Shocking Twist (AST)
**Platform:** Google Firebase Hosting
**Date:** April 18, 2026
**Version:** 3 (updated: Python + Jinja2 replaces Eleventy)

---

## 1. Current State Assessment

The current site at pauldejong.com is a single-book author website with six pages: About, Book, Blog, Code, Errata, and Contact. It works fine for one book, but it was not designed to scale to a 10-book series. Here are the specific problems.

**Navigation is flat and book-singular.** The top nav has a single "Book" link. There is no way to represent multiple books, volumes, or the distinction between the technical series and the fiction series. When Volume II publishes, there is no place to put it without a confusing dropdown or an overloaded page.

**No references infrastructure.** The books currently carry their references in the printed text. Moving references to the website requires a new section that does not exist. This section needs to be organized by book, volume, and chapter so readers can look up the source for a specific citation like [7] in Chapter 3 of Volume I.

**The errata system is single-book.** The errata form has a single dropdown set to "Orbital Ring Engineering." It needs to distinguish between volumes and eventually between entirely different books. There is no admin workflow for reviewing, tracking, or resolving submissions.

**No series identity.** The site does not communicate that this is a planned 10-book series with a technical track and a fiction track. A visitor sees one book and a blog.

**The blog is undated in structure.** Posts exist but there is no categorization by book or topic that would let readers find posts related to a specific volume.

**Legacy book conflict.** The original "Orbital Ring Engineering" book has been superseded by a three-volume expanded edition, but the site still presents it as the current work.

---

## 2. Series Structure

### 2.1 The Full Series: Astronomy's Shocking Twist (AST)

The series has two parallel tracks: five technical books and five hard science fiction novels. The technical books cover the engineering and physics. The fiction books tell the story of humanity using that technology, constrained by the same physics. Both tracks range from accessible overviews to introductory engineering, keeping the math as straightforward as possible while remaining rigorous. The fiction obeys all known physical laws, uses only technology described in the technical books, and features characters with normal lifespans.

The internal series identifier is "AST" (Astronomy's Shocking Twist). This abbreviation is used in book numbering (AST-T1, AST-F1, etc.) and internal metadata, but not in public-facing URLs, which use human-readable paths.

### 2.2 Technical Books (AST-T1 through AST-T5)

```
AST-T1: Engineering Orbital Rings, Mass Drivers and Space Elevators
        (3 volumes, mass transit to space)
        ├── Vol I:   The Economic Case for Space Mass Transit Systems
        ├── Vol II:  Mass Transit Launch Technologies from First Principles
        └── Vol III: Space Mass Transit Systems, Complete Design Review

AST-T2: [Propulsion Systems and the MIA Drive]
        (Ion propulsion, the Mass Ion Accelerator)

AST-T3: [Living in Space]
        (O'Neill Cylinders, Venus floating cities, lunar/asteroid/gas giant moon mining)

AST-T4: [Generational Ships]

AST-T5: [The Full Picture]
        (System-level integration of all components)
```

**Book title format for AST-T1 volumes (example):**

- Title: "The Economic Case for Space Mass Transit Systems"
- Subtitle: "Engineering Orbital Rings, Mass Drivers and Space Elevators, Vol I"
- Series: "Astronomy's Shocking Twist, Technical Book AST-T1"

### 2.3 Science Fiction Books (AST-F1 through AST-F5)

```
AST-F1: The Beginning of the End (2035-2100)
AST-F2: Learning to Live, Work and Build in Space
AST-F3: En Route to the Challenge
AST-F4: The Challenge Begins
AST-F5: Humanity's Next Chapter
```

**Book title format for fiction (example):**

- Title: "The Beginning of the End, 2035-2100"
- Subtitle: "Astronomy's Shocking Twist"
- Series: "Hard Science Fiction Book AST-F1"

Note: Fiction titles are working titles and may change. The URL structure is designed so that if a title changes, a Firebase redirect preserves old links.

### 2.4 Legacy Book

The original "Orbital Ring Engineering" (single volume) has been superseded by the three-volume AST-T1. It should remain on the website for readers who purchased it, but the page should clearly direct visitors to the expanded edition.

---

## 3. Proposed Site Architecture

### 3.1 URL Structure

URLs use human-readable paths, not the AST abbreviation. Firebase Hosting serves static files with `cleanUrls: true`, so no `.html` extensions appear.

```
/                                        → Homepage (series identity + featured book)
/about                                   → Author bio and series vision
/series                                  → Series overview (both tracks)
/series/technical                        → Technical books landing page
/series/fiction                          → Fiction books landing page

--- Technical Book 1 (3 volumes) ---
/series/technical/orbital-rings                      → AST-T1 book hub
/series/technical/orbital-rings/vol-1                → Vol I detail + TOC + sample
/series/technical/orbital-rings/vol-1/references     → Vol I references by chapter
/series/technical/orbital-rings/vol-2                → Vol II detail + TOC + sample
/series/technical/orbital-rings/vol-2/references     → Vol II references by chapter
/series/technical/orbital-rings/vol-3                → Vol III detail + TOC + sample
/series/technical/orbital-rings/vol-3/references     → Vol III references by chapter
/series/technical/orbital-rings/errata               → Errata for all 3 volumes
/series/technical/orbital-rings/feedback             → Reader feedback form

--- Technical Books 2-5 ---
/series/technical/mia-drive                          → AST-T2
/series/technical/living-in-space                    → AST-T3
/series/technical/generational-ships                 → AST-T4
/series/technical/full-picture                       → AST-T5

--- Fiction Books 1-5 ---
/series/fiction/beginning-of-the-end                 → AST-F1
/series/fiction/learning-to-live                     → AST-F2
/series/fiction/en-route                             → AST-F3
/series/fiction/challenge-begins                     → AST-F4
/series/fiction/humanitys-next-chapter               → AST-F5

--- Legacy Book ---
/series/technical/orbital-ring-engineering-1st-ed    → Original single-volume book

--- Shared Pages ---
/blog                                    → Blog index with category filters
/blog/[post-slug]                        → Individual blog post
/code                                    → Open source projects
/contact                                 → Contact form
/admin/errata                            → Author's errata/feedback dashboard (auth-protected)
```

**When fiction titles change,** add a redirect in `firebase.json`:

```json
{
  "source": "/series/fiction/beginning-of-the-end",
  "destination": "/series/fiction/new-title-slug",
  "type": 301
}
```

### 3.2 Navigation Structure

Replace the current flat nav with a two-level structure.

**Primary navigation bar (always visible):**

```
[Paul de Jong]   Series ▾   Blog   Code   About   Contact
```

**"Series" dropdown on hover/click:**

```
Series
├── Series Overview
├── ──────────────────────
├── Technical Books
│   ├── Orbital Rings, Mass Drivers & Space Elevators (Vols I–III)
│   ├── Propulsion Systems & the MIA Drive
│   ├── Living in Space
│   ├── Generational Ships
│   └── The Full Picture
├── ──────────────────────
└── Science Fiction
    ├── The Beginning of the End
    ├── Learning to Live, Work and Build in Space
    ├── En Route to the Challenge
    ├── The Challenge Begins
    └── Humanity's Next Chapter
```

Each entry shows a small status badge (Published, In Progress, or Coming Soon) next to the title.

**On individual book pages, add a sidebar or sub-nav. Example for AST-T1:**

```
Engineering Orbital Rings, Mass Drivers and Space Elevators
├── Overview
├── Volume I: The Economic Case
│   ├── Table of Contents
│   ├── Sample Excerpt
│   └── References
├── Volume II: From First Principles
│   ├── Table of Contents
│   ├── Sample Excerpt
│   └── References
├── Volume III: Complete Design Review
│   ├── Table of Contents
│   ├── Sample Excerpt
│   └── References
├── Errata
├── Feedback
├── Related Code
└── Related Blog Posts
```

**Mobile:** The dropdown becomes an accordion menu. The sidebar becomes a collapsible panel above the content.

---

## 4. Page Designs

### 4.1 Homepage

The homepage establishes the series identity immediately.

**Layout:**

1. **Hero section:** Series name "Astronomy's Shocking Twist" as the headline. A one-paragraph hook: this is a 10-book series spanning real engineering and hard science fiction, covering humanity's path from first orbital infrastructure to interstellar travel. Author name below.

2. **Two-track display:** Side-by-side cards (stacked on mobile) for "Technical Books" and "Science Fiction." Each card has a brief description of what that track covers, how many books are planned, and a link to the series landing page. The descriptions should make clear that the technical books range from accessible overviews to introductory engineering, and the fiction uses only the technology from the technical books.

3. **Featured book:** A prominent card for AST-T1 (the only book currently in progress). Cover image, the three volume titles with status indicators, and purchase links.

4. **Recent blog posts:** Three most recent posts with title, date, and a one-line summary.

5. **Footer:** Social links (GitHub, Patreon, Amazon, Instagram, LinkedIn, Facebook, TikTok) plus copyright.

### 4.2 Series Overview Page (`/series`)

The master catalog. Shows all 10 books organized by track.

**Layout:**

A brief introduction to the series concept, then two sections.

**Technical Books section:**

Introductory paragraph: These books cover the engineering and physics of building space infrastructure, from orbital rings and mass drivers to propulsion systems, space habitats, and generational ships. They range from high-level overviews to introductory engineering, keeping the math as straightforward as possible while remaining rigorous enough that an engineering student could learn from them. Other authors are welcome to use this material as background for their own science fiction, science, and futurism writing.

Five book cards in a grid. Each card shows: cover image (or placeholder), title, AST identifier (e.g., "AST-T1"), publication status badge, and a one-line description. For AST-T1, the card notes "3 Volumes" and shows individual volume statuses.

**Science Fiction section:**

Introductory paragraph: These novels follow humanity over 800 years as they build the infrastructure described in the technical books. The fiction obeys all known physical laws. Characters live normal lifespans. Propulsion is limited by available power. Materials are limited by what can reasonably be manufactured. There are no shortcuts.

Five book cards in the same format, using the working titles.

**Reading order note:** The technical books provide the engineering foundation. The fiction books tell the human story. They can be read independently but are richer together.

### 4.3 Individual Book Detail Page (example: `/series/technical/orbital-rings`)

This is the landing page for a specific book. For multi-volume books like AST-T1, it serves as a hub.

**Layout:**

1. **Book header:** Cover image, full title ("Engineering Orbital Rings, Mass Drivers and Space Elevators"), author, series line ("Astronomy's Shocking Twist, Technical Book AST-T1"), publication status.

2. **Book description:** Two to three paragraphs describing what the book covers. For AST-T1, this explains the physics and engineering of constructing a planetary orbital ring, mass driver launch system, and space elevator.

3. **Volume cards:** A card for each volume showing:
   - Volume number and title (e.g., "Vol I: The Economic Case for Space Mass Transit Systems")
   - Status badge (Published / In Progress / Planned)
   - Chapter count and approximate page count
   - Links to: Table of Contents, Sample Excerpt, References, Purchase

4. **Quick links:** Errata, Feedback, Related Code, Related Blog Posts.

5. **For the legacy book:** The page at `/series/technical/orbital-ring-engineering-1st-ed` follows this same layout but with a prominent banner at the top: "This book has been expanded into a three-volume edition with significantly more detail. See: [link to AST-T1 hub page]." Below the banner, the original book's information (purchase link, description) remains for existing readers.

### 4.4 Volume Detail Page (example: `/series/technical/orbital-rings/vol-1`)

Shows the table of contents, sample excerpt, and metadata for a specific volume.

**Layout:**

1. **Volume header:** "The Economic Case for Space Mass Transit Systems" as the title. Subtitle line: "Engineering Orbital Rings, Mass Drivers and Space Elevators, Vol I." Status badge, purchase link.

2. **Table of Contents:** Full chapter listing with section titles. Each chapter that has references gets a small "Refs" link that goes to the references page anchored to that chapter.

3. **Sample Excerpt:** One to three passages from the book that give the reader a feel for the writing style and content depth. These should be self-contained sections that make sense without surrounding context. Good candidates: an opening section that sets up an interesting problem, a section with a clear derivation that shows the level of rigor, or a section with a compelling physical insight. Each excerpt should be 500-1500 words. See Section 4.11 for details on selecting and presenting excerpts.

4. **Quick links:** References, Errata, Purchase.

### 4.5 References Page (`/series/technical/orbital-rings/vol-1/references`)

**This is the key new feature.** When references are moved out of the printed book, readers need a clean, fast way to look up reference [N] from Chapter M.

**Layout:**

1. **Header:** "References: The Economic Case for Space Mass Transit Systems (Vol I)"

2. **Chapter navigation:** A row of chapter number buttons or a dropdown: "Ch 1 | Ch 2 | Ch 3 | ... | Ch 20". Clicking a chapter scrolls to or filters to that chapter's references. The URL updates with an anchor: `#ch-03`. The anchor format is `ch-NN` with a leading zero, which is the format encoded in the printed QR codes (locked in during the Vol III build, 2026-05-24). All references pages use this format.

3. **References by chapter:** Each chapter gets a section:

```
Chapter 3: Cable Material Properties

[1] Yu, M.-F., et al. "Tensile Loading of Ropes of Single Wall
    Carbon Nanotubes and their Mechanical Properties."
    Physical Review Letters, Vol. 84, No. 24, pp. 5552-5555, 2000.

[2] Zhang, X., et al. "Spinning and Processing Continuous Yarns
    from 4-Inch Wafer Scale Super-Aligned Carbon Nanotube Arrays."
    Advanced Materials, Vol. 18, pp. 1505-1510, 2006.
```

4. **Reference numbering:** Numbers match the `[N]` citations in the printed book, sequentially within each chapter.

5. **No search needed initially.** The primary interface is: "I'm reading Chapter 5 and see [3], let me click Chapter 5 and find [3]."

**Implementation:** References are stored as JSON files (see Section 5 for the data format and rendering details).

### 4.6 Errata Page (`/series/technical/orbital-rings/errata`)

Each book (or multi-volume set) gets its own errata page. The errata page has two parts: a public list of known corrections, and a submission form.

**Public errata list:**

Organized by volume, then chapter, then page/section. Each entry shows:
- Volume, Chapter, Section/Page
- The error (what the book currently says)
- The correction (what it should say)
- Status: Confirmed, Corrected in Next Printing, Under Review
- Date reported

**Submission form:**

The form needs to be easy for a reader to fill out while also collecting enough information for Paul to find and fix the error. Required fields:

- **Book** (pre-selected based on the page, but changeable)
- **Volume** (dropdown: Vol I, Vol II, Vol III)
- **Chapter** (dropdown, populated based on volume selection)
- **Section or subheading** (optional text field, helps narrow location)
- **Page number or paragraph** (optional, for printed editions)
- **Quote from the book** (text area: "Paste the sentence or phrase containing the error so I can find it quickly")
- **What needs to change** (text area: "Describe the error and what the correction should be")
- **Your name** (optional)
- **Your email** (optional, for follow-up)

**Anti-spam measures:**
- Honeypot field (hidden field that bots fill in but humans do not)
- Rate limiting via Firebase Cloud Functions (max 5 submissions per IP per hour)
- Minimum character count on the quote field (at least 20 characters, which is enough to confirm the person has the book)
- No CAPTCHA. CAPTCHAs are hostile to users. The combination of honeypot, rate limiting, and the quote field requirement is sufficient.

### 4.7 Feedback Page (`/series/technical/orbital-rings/feedback`)

Separate from errata. This is for general reader feedback: questions, suggestions, comments on the content, ideas for future editions. Same anti-spam measures as errata. Simpler form:

- **Book and Volume** (dropdowns)
- **Chapter** (optional dropdown)
- **Your feedback** (text area)
- **Your name** (optional)
- **Your email** (optional)

### 4.8 Author's Errata and Feedback Dashboard (`/admin/errata`)

This is a private page behind Firebase Authentication (only Paul can access it). It shows all errata submissions and feedback across all books in one place.

**Layout:**

1. **Filter bar:** Filter by book, volume, chapter, status (New / Under Review / Confirmed / Rejected / Corrected), date range.

2. **Submission list:** A table or card list showing all submissions, sorted by date (newest first by default). Each entry shows:
   - Book / Volume / Chapter / Section
   - Quote from the book
   - Reported error or feedback
   - Submitter name/email (if provided)
   - Date submitted
   - Status (dropdown to change: New → Under Review → Confirmed → Rejected → Corrected)
   - Notes field (for Paul's private notes on the submission)

3. **Counts:** At the top, summary counts: "12 New, 5 Under Review, 23 Confirmed, 8 Corrected, 3 Rejected" with per-book breakdowns.

4. **Export:** Button to export the current filtered view as CSV, for offline review.

**Implementation:** Firestore collection `submissions` with fields for book, volume, chapter, section, quote, description, type (errata or feedback), submitter info, status, admin notes, timestamps. The admin page is a lightweight single-page app (could be React or even vanilla JS) that reads from Firestore with authenticated queries. Firebase Auth with email/password for Paul's account.

### 4.9 Blog Page (`/blog`)

Add category filtering to the existing blog.

**Changes from current:**
- Add filter tags at the top: "All | Orbital Rings | Propulsion | Living in Space | Fiction | Physics | Engineering | General"
- Each post gets one or more tags stored in its metadata.
- Posts can optionally be associated with a specific book (shown as a small badge).
- Keep the reverse-chronological layout.

### 4.10 About Page (`/about`)

Expand to cover the full series vision.

**Changes from current:**
- Keep the author bio.
- Add a "The Series" section explaining the two-track concept.
- Add a "Why Hard Science Fiction" section explaining the constraints: known physics, normal lifespans, real propulsion limits, real material science, real orbital mechanics.
- Mention that other authors are welcome to use the technical material as background for their own work.
- Remove the "undergraduate-level textbook" language. Replace with a description that the technical books range from accessible overviews to introductory engineering, keeping the math as straightforward as possible.

### 4.11 Sample Excerpts

Every book (and every volume of a multi-volume book) should have one to three sample excerpts available on its detail page. These serve as "try before you buy" content and give the reader a feel for the writing style, the level of technical depth, and the quality of the explanations.

**What makes a good excerpt:**
- Self-contained: makes sense without reading the rest of the chapter
- Interesting: shows the reader something surprising or compelling
- Representative: reflects the actual tone and depth of the book
- 500-1500 words each

**Good candidates from a technical book:**
- An opening section where a chapter poses an interesting engineering question
- A derivation that shows how the math is presented (with physical intuition, not just symbol manipulation)
- A section comparing the orbital ring approach to existing proposals (e.g., space elevator), showing the engineering trade-offs
- A "here is the actual number and here is why it matters" result section

**Good candidates from a fiction book:**
- An opening scene that establishes the world and the technology
- A scene where the technology described in the technical books is used in a story context
- A character-driven scene that shows the human side of the engineering

**Presentation on the page:**
- Each excerpt gets a heading with the chapter and section it comes from
- The excerpt text is rendered in the same typeface as the book content (serif for the fiction, sans-serif for the technical books, or whatever the book's design uses)
- A "Read more in [Volume title]" link and purchase button below each excerpt
- Excerpts can include equations and figures if they are part of the original text

### 4.12 Code Page (`/code`)

Minor changes. The current page works fine. As additional books spawn code projects, organize them by book: "Orbital Ring Python Tools," "MIA Drive Trajectory Calculator," etc.

### 4.13 Contact Page (`/contact`)

No structural changes needed. Keep the existing contact form.

---

## 5. References System: Detailed Design

### 5.1 How It Works for the Reader

The printed book will include a note (in the front matter and at the location where references would normally appear):

> **References for this volume are available at:**
> **pauldejong.com/series/technical/orbital-rings/vol-1/references**
>
> References are numbered by chapter. To find reference [N] from Chapter M, visit the URL above and select Chapter M.

Citations in the text continue to appear as `[1]`, `[2]`, etc., numbered per chapter.

### 5.2 Data Format

Each volume gets a JSON file:

```
public/data/references/
  ast-t1-vol-1.json
  ast-t1-vol-2.json
  ast-t1-vol-3.json
  ast-t2.json           (single-volume books get one file)
  ast-f1.json
  ...
```

JSON schema:

```json
{
  "series_id": "AST-T1",
  "book_title": "Engineering Orbital Rings, Mass Drivers and Space Elevators",
  "volume": 1,
  "volume_title": "The Economic Case for Space Mass Transit Systems",
  "last_updated": "2026-04-18",
  "chapters": [
    {
      "number": 1,
      "title": "Chapter Title Here",
      "references": [
        {
          "num": 1,
          "type": "journal",
          "authors": "Birch, P.",
          "title": "Orbital Ring Systems and Jacob's Ladders - I",
          "journal": "Journal of the British Interplanetary Society",
          "volume": "35",
          "pages": "475-497",
          "year": 1982,
          "doi": "",
          "url": "",
          "note": ""
        },
        {
          "num": 2,
          "type": "book",
          "authors": "Wertz, J.R., Everett, D.F., Puschell, J.J.",
          "title": "Space Mission Engineering: The New SMAD",
          "edition": "1st",
          "publisher": "Microcosm Press",
          "year": 2011
        }
      ]
    }
  ]
}
```

Reference types: `journal`, `book`, `conference`, `report`, `thesis`, `website`, `software`, `video`.

### 5.3 Rendering

A single JavaScript module (`references.js`) renders references for any book/volume. The references page includes a thin HTML shell that calls this module with the book and volume identifiers from the URL.

```javascript
async function loadReferences(seriesId, volumeNum) {
  const slug = volumeNum
    ? `${seriesId}-vol-${volumeNum}`
    : seriesId;
  const data = await fetch(`/data/references/${slug}.json`);
  const refs = await data.json();

  renderChapterNav(refs.chapters);
  renderReferencesList(refs.chapters);
  scrollToAnchor();
}
```

The renderer formats each reference according to its type (journal articles get journal/volume/pages, books get publisher/edition, etc.). DOIs and URLs become clickable links.

### 5.4 Maintaining References

Since the books are written in markdown, a Python script can extract references from the chapter files and produce the JSON. The script parses the `## References` section at the end of each chapter, extracts numbered entries, and writes the JSON file. This can be run as part of the book build process.

---

## 6. Firebase Implementation Notes

### 6.1 Hosting Structure

```
public/
  index.html                                → Homepage
  about/index.html                          → About
  series/
    index.html                              → Series overview
    technical/
      index.html                            → Technical books landing
      orbital-rings/
        index.html                          → AST-T1 book hub
        vol-1/
          index.html                        → Vol I detail
          references/index.html             → Vol I references
        vol-2/
          index.html
          references/index.html
        vol-3/
          index.html
          references/index.html
        errata/index.html
        feedback/index.html
      mia-drive/index.html                  → AST-T2 (placeholder for now)
      living-in-space/index.html            → AST-T3
      generational-ships/index.html         → AST-T4
      full-picture/index.html               → AST-T5
      orbital-ring-engineering-1st-ed/
        index.html                          → Legacy book
    fiction/
      index.html                            → Fiction books landing
      beginning-of-the-end/index.html       → AST-F1
      learning-to-live/index.html           → AST-F2
      en-route/index.html                   → AST-F3
      challenge-begins/index.html           → AST-F4
      humanitys-next-chapter/index.html     → AST-F5
  admin/
    errata/index.html                       → Author dashboard (auth-protected)
  blog/
    index.html
    [post-slug]/index.html
  code/index.html
  contact/index.html
  data/
    references/                             → JSON reference files
  css/
    main.css
  js/
    main.js                                 → Navigation, dropdowns
    references.js                           → Reference page renderer
    admin.js                                → Errata dashboard logic
    errata-form.js                          → Submission form + anti-spam
  images/
    covers/
    series/
```

### 6.2 Firebase Configuration

```json
{
  "hosting": {
    "public": "public",
    "cleanUrls": true,
    "trailingSlash": false,
    "redirects": [
      {
        "source": "/book",
        "destination": "/series/technical/orbital-rings",
        "type": 301
      },
      {
        "source": "/errata",
        "destination": "/series/technical/orbital-rings/errata",
        "type": 301
      },
      {
        "source": "/books/orbital-ring-engineering",
        "destination": "/series/technical/orbital-ring-engineering-1st-ed",
        "type": 301
      },
      {
        "source": "/books/orbital-ring-engineering/**",
        "destination": "/series/technical/orbital-ring-engineering-1st-ed",
        "type": 301
      }
    ],
    "headers": [
      {
        "source": "/data/**",
        "headers": [
          { "key": "Cache-Control", "value": "public, max-age=3600" }
        ]
      },
      {
        "source": "/admin/**",
        "headers": [
          { "key": "Cache-Control", "value": "private, no-cache" }
        ]
      }
    ]
  },
  "firestore": {
    "rules": "firestore.rules"
  }
}
```

### 6.3 Firestore Data Model

```
Collections:

submissions/
  {auto-id}
    type: "errata" | "feedback"
    book_id: "ast-t1"          (AST identifier)
    volume: 1                   (null for single-volume books)
    chapter: 3                  (null if not specified)
    section: "3.2"              (optional)
    page: "47"                  (optional)
    quote: "the cable tension of 710 GN..."
    description: "Should be 712 GN based on the updated quadratic formula"
    submitter_name: "Jane Doe"  (optional)
    submitter_email: "..."      (optional)
    status: "new"               (new | under_review | confirmed | rejected | corrected)
    admin_notes: ""             (Paul's private notes)
    created_at: timestamp
    updated_at: timestamp

published_errata/
  {auto-id}
    book_id: "ast-t1"
    volume: 1
    chapter: 3
    section: "3.2"
    page: "47"
    error_text: "cable tension of 710 GN"
    correction_text: "cable tension of 712 GN"
    status: "confirmed" | "corrected_in_reprint"
    published_at: timestamp
```

### 6.4 Firestore Security Rules

```javascript
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {

    // Anyone can submit errata/feedback (with rate limiting in Cloud Function)
    match /submissions/{docId} {
      allow create: if true;
      allow read, update, delete: if request.auth != null
                                  && request.auth.uid == 'PAULS_UID';
    }

    // Published errata are public read, admin write
    match /published_errata/{docId} {
      allow read: if true;
      allow write: if request.auth != null
                   && request.auth.uid == 'PAULS_UID';
    }
  }
}
```

### 6.5 Templating Approach

**Recommended: Python + Jinja2.** The existing site already has a Python build script (`build.py`) that uses regex-based string replacement on HTML templates. The book source files are markdown, the reference extraction scripts are Python, and the simulation code is Python. Adding a Node.js toolchain (Eleventy) would mean two languages, two sets of dependencies, and two things to maintain on Windows for no real benefit.

The fix is to upgrade `build.py` to use Jinja2, which is Python's standard templating library. Jinja2 provides the same capabilities Eleventy would: layout inheritance, reusable partials (includes), loops over data files, conditional rendering, and filters. The output is identical static HTML. The build tool only affects how the site is maintained, not how it looks to visitors.

**What changes in build.py:**
1. Replace the regex `apply_template()` function with Jinja2's `Environment.get_template().render()`
2. Load `series.json` as a data context passed to every template
3. Use Jinja2 template inheritance: a `base.html` layout with `{% block content %}` that child templates extend
4. Use `{% include %}` for reusable components (nav, footer, book cards, volume cards)
5. Use `{% for book in series.technical %}` loops to auto-generate book pages from `series.json`
6. Markdown content files are rendered to HTML with Python-Markdown, then inserted into Jinja2 templates

**Install:** `pip install Jinja2 markdown`

### 6.6 Python + Jinja2 Project Structure

```
site/
  build.py                      → Main build script (upgraded to Jinja2)
  series.json                   → All book metadata (drives nav + page generation)

  templates/
    base.html                   → Base HTML layout (head, nav, footer)
    includes/
      nav.html                  → Navigation with Series dropdown
      footer.html               → Footer with social links
      book-card.html            → Reusable book card component
      volume-card.html          → Volume card with status badge
      excerpt.html              → Sample excerpt component
      status-badge.html         → Published/In Progress/Coming Soon badge
    pages/
      home.html                 → Homepage
      about.html                → About page
      series-overview.html      → Series overview (both tracks)
      series-track.html         → Technical or Fiction track landing
      book-detail.html          → Individual book page (data-driven)
      volume-detail.html        → Volume page with TOC + excerpt
      references.html           → Thin shell that loads references.js
      errata.html               → Public errata list + submission form
      feedback.html             → Feedback form
      blog-index.html           → Blog listing with filters
      blog-post.html            → Individual blog post
      legacy-book.html          → First edition redirect page
    admin/
      errata-dashboard.html     → Author's private dashboard

  content/
    about.md                    → About page content (rendered to HTML by build.py)
    series/
      technical/
        orbital-rings/
          index.md              → AST-T1 hub page content
          vol-1.md              → Vol I detail content
          vol-2.md              → Vol II detail content
          vol-3.md              → Vol III detail content
        mia-drive.md            → AST-T2 placeholder content
        living-in-space.md      → AST-T3 placeholder content
        generational-ships.md   → AST-T4 placeholder content
        full-picture.md         → AST-T5 placeholder content
      fiction/
        beginning-of-the-end.md → AST-F1 content
        learning-to-live.md     → AST-F2 content
        en-route.md             → AST-F3 content
        challenge-begins.md     → AST-F4 content
        humanitys-next-chapter.md → AST-F5 content
    blog/
      post-1.md
      post-2.md
    excerpts/
      ast-t1-vol-1-excerpt-1.md → Sample excerpt content
      ast-t1-vol-1-excerpt-2.md

  static/
    css/
      main.css
    js/
      main.js                   → Navigation, dropdowns
      references.js             → Client-side reference page renderer
      errata-form.js            → Submission form + anti-spam
      admin.js                  → Errata dashboard logic
    images/
      covers/
      series/

  data/
    references/
      ast-t1-vol-1.json         → Vol I references
      ast-t1-vol-2.json
      ast-t1-vol-3.json

  public/                       → Build output (Firebase deploys from here)
```

**Build process:** `python build.py` reads `series.json`, processes all markdown content files, renders every Jinja2 template, copies static assets, and writes the result to `public/`. Firebase deploys from `public/`.

**Example Jinja2 template (book-detail.html):**

```html
{% extends "base.html" %}
{% block title %}{{ book.title }} - Astronomy's Shocking Twist{% endblock %}
{% block content %}
<div class="book-detail">
  <h1>{{ book.title }}</h1>
  <p class="series-line">Astronomy's Shocking Twist, Technical Book {{ book.id | upper }}</p>
  {% include "includes/status-badge.html" %}

  <div class="book-description">
    {{ book_content }}
  </div>

  {% if book.volumes %}
  <h2>Volumes</h2>
  <div class="volume-grid">
    {% for vol in book.volumes %}
      {% include "includes/volume-card.html" %}
    {% endfor %}
  </div>
  {% endif %}
</div>
{% endblock %}
```

The `series.json` data file drives the navigation dropdown and book cards. Adding a new book means adding an entry to this file and creating a markdown page. Example:

```json
{
  "technical": [
    {
      "id": "ast-t1",
      "title": "Engineering Orbital Rings, Mass Drivers and Space Elevators",
      "slug": "orbital-rings",
      "status": "in_progress",
      "description": "Mass transit to space: orbital rings, mass drivers, and space elevators.",
      "volumes": [
        {
          "number": 1,
          "title": "The Economic Case for Space Mass Transit Systems",
          "status": "in_progress",
          "chapters": 20,
          "has_references": true,
          "has_excerpt": true,
          "purchase_url": ""
        },
        {
          "number": 2,
          "title": "Mass Transit Launch Technologies from First Principles",
          "status": "in_progress",
          "chapters": null,
          "has_references": false,
          "has_excerpt": false,
          "purchase_url": ""
        },
        {
          "number": 3,
          "title": "Space Mass Transit Systems, Complete Design Review",
          "status": "in_progress",
          "chapters": 13,
          "has_references": false,
          "has_excerpt": false,
          "purchase_url": ""
        }
      ]
    },
    {
      "id": "ast-t2",
      "title": "Propulsion Systems and the MIA Drive",
      "slug": "mia-drive",
      "status": "coming_soon",
      "description": "Ion propulsion and the Mass Ion Accelerator (MIA) drive.",
      "volumes": null
    }
  ],
  "fiction": [
    {
      "id": "ast-f1",
      "title": "The Beginning of the End",
      "subtitle": "2035-2100",
      "slug": "beginning-of-the-end",
      "status": "coming_soon",
      "description": "The discovery that changes everything, and humanity's first steps toward orbital infrastructure."
    }
  ]
}
```

---

## 7. Design and Styling Recommendations

### 7.1 Visual Identity

The current site is minimalist and clean. Keep that. No flashy animations, parallax scrolling, or decorative clutter.

**Color palette suggestion:**
- Primary text: `#1a1a2e` (very dark blue-black, easier on the eyes than pure black)
- Secondary text: `#4a4a6a` (subtitles, metadata, dates)
- Technical accent: `#2266aa` (links, buttons, technical book identity)
- Fiction accent: `#884422` (warm tone for fiction book identity, to visually distinguish the two tracks)
- Background: `#ffffff` with `#f5f5f8` for alternating sections
- Card borders: `#e0e0e8`

**Typography:**
- Headings: A clean sans-serif (Inter, Source Sans Pro, or system font stack)
- Body text: Same family, regular weight, 16-18px base size
- Line length: Max 75 characters for readability
- Sample excerpts from fiction books could use a serif font to distinguish them from the site's UI text

### 7.2 Responsive Design

- **Desktop (>1024px):** Two-column layout on book pages (sidebar nav + content). Three-column grid for book cards on the series page.
- **Tablet (768-1024px):** Single column with collapsible sidebar. Two-column grid for book cards.
- **Mobile (<768px):** Single column. Hamburger menu. Accordion for chapter navigation on references pages.

### 7.3 Status Badges

- **Published:** Green solid badge
- **In Progress:** Blue outline badge
- **Coming Soon:** Gray outline badge

These appear on book cards, volume cards, the series overview, and the nav dropdown.

---

## 8. Migration Plan

### Phase 1: Core Infrastructure
1. Upgrade `build.py` to use Jinja2 (replace regex `apply_template()` with proper template rendering)
2. Create `base.html` layout with `{% block %}` inheritance, `nav.html` and `footer.html` includes
3. Create `series.json` with all 10 book entries
4. Create the homepage with series identity
5. Migrate existing About, Blog, Code, Contact pages to Jinja2 templates
6. Set up Firebase redirects for old URLs (`/book`, `/errata`, etc.)

### Phase 2: Book Pages and Series Structure
1. Create the series overview page (`/series`)
2. Create AST-T1 book hub page with volume cards
3. Create volume detail pages for Vol I, II, III with tables of contents
4. Create placeholder pages for AST-T2 through AST-T5 and AST-F1 through AST-F5
5. Create the legacy book page with redirect banner

### Phase 3: References System
1. Finalize JSON schema for references
2. Build `references.js` renderer
3. Create reference page template (one template serves all volumes)
4. Export Vol I references from markdown to JSON
5. Add "references are online" notice to Vol I book text
6. Repeat for Vol II and Vol III as references are ready

### Phase 4: Errata, Feedback, and Admin
1. Set up Firestore collections and security rules
2. Build errata submission form with anti-spam measures
3. Build feedback submission form
4. Build the author's admin dashboard
5. Deploy Cloud Function for rate limiting
6. Migrate any existing errata data from the old form

### Phase 5: Excerpts and Polish
1. Select sample excerpts for each volume
2. Build excerpt display component
3. Add blog post categorization and filtering
4. Full mobile testing across all pages
5. Verify all redirects work
6. Performance audit (page load times, image optimization)
7. Deploy

---

## 9. Content Needed from Paul

Before implementation can begin:

1. **Book cover images:** Current cover for the legacy Orbital Ring Engineering book. New cover or placeholder for the three-volume edition. Series branding or logo if desired.

2. **Series description:** A paragraph or two for the homepage and series overview. The current About page has some of this, but it should be expanded.

3. **Book descriptions:** One to two paragraphs per book describing what it covers. For AST-T2 through AST-T5 and AST-F1 through AST-F5, these can be brief teasers.

4. **Volume I references:** The references from each chapter, either as structured data or as the markdown source files from which they can be extracted.

5. **Sample excerpts:** Paul selects one to three passages from each published or in-progress volume. 500-1500 words each, self-contained.

6. **Blog post tags:** A quick pass through the 10 existing posts assigning one to two category tags each.

7. **Firebase Auth setup:** Paul's Google account or email for the admin dashboard login.

---

## 10. Summary of Recommendations

This redesign transforms pauldejong.com from a single-book site into a 10-book series hub with two parallel tracks. The four most important changes:

**First,** replace the flat "Book" nav with a "Series" dropdown that organizes all 10 books into technical and fiction tracks, using the actual titles (or working titles) and status badges.

**Second,** build a chapter-based references system where each volume's references live in a JSON file rendered by a shared JavaScript module. Readers find reference [N] from Chapter M by visiting the references page and clicking their chapter.

**Third,** build a real errata and feedback workflow: public submission forms with anti-spam measures, Firestore storage, and a private admin dashboard where Paul can see all submissions across all books, filter by book/chapter/status, and track what has been resolved.

**Fourth,** upgrade the existing Python build script to use Jinja2 templating instead of introducing a Node.js toolchain. This keeps the entire project in one language (Python), which is already used for the book builds, reference extraction, and simulation code. Jinja2 provides layout inheritance, reusable includes, and data-driven page generation, which is everything a static site generator offers, without adding a second dependency chain. Adding a new book is just adding a markdown file, a `series.json` entry, and (when ready) a references JSON file. No site restructuring required.

The URL structure uses human-readable paths under `/series/technical/` and `/series/fiction/`. The AST abbreviation is used internally for data file naming and book identifiers but not in URLs. Firebase redirects preserve all old bookmarked URLs and handle future title changes.
