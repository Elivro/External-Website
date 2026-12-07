# SEO — how elivro.se gets found

Dev-tracker #4306, "Ta reda på hur vi rankar högt på Google på elivro.se".
Written 2026-12-07 from an audit of the production build and of the live site.

Four parts: what the audit found, which searches to aim for, what was written,
and the checklist of things only a person with the accounts can do.

**Status 2026-12-07:** merged to master as
[Elivro/External-Website#5](https://github.com/Elivro/External-Website/pull/5)
and live on elivro.se. The six articles are still drafts.

**The short version.** The site was technically close to fine and is now
clean. It does not rank because it has almost nothing to rank *with*: the live
sitemap lists three URLs (home, quiz, privacy policy), and every `/kunskap`
article is still `draft: true`, so the hub is `noindex` in production. The
single biggest lever is publishing articles, and that is blocked on domain
review, not on code.

---

## 1. Audit

Method: `next build` + `next start`, then every route fetched and parsed
(title, description, canonical, robots, Open Graph, JSON-LD, headings, image
alts, internal links), plus redirects and headers on the live site. Source
that reads right and HTML that is wrong is a known failure mode in this repo,
so everything below was checked in served HTML.

### Fixed in this branch

| Finding | Why it matters | Fix |
|---|---|---|
| `/integritetspolicy` had `og:url` and `og:title` of the homepage. `/quiz` and `/kunskap` had no share image and the homepage's `twitter:title`. | Next merges metadata shallowly, so a page either inherited the layout's whole `openGraph` or replaced it. A shared link showed the wrong page. | `pageMetadata()` in `lib/seo.ts` builds title, description, canonical, Open Graph and Twitter from one call. Every page uses it. The layout no longer carries any URL. |
| Unknown URL returned Next's English 404 with **no `<html>` element**. Unknown article slug returned a client-rendered error shell with the homepage's title. | A broken document on every mistyped or stale link, in the wrong language. | `app/layout.tsx` is now the real root layout and `app/not-found.tsx` is a Swedish 404 with nav, footer and links onward. `dynamicParams = false` on articles. |
| `FAQPage` JSON-LD on every page, while `FAQSection` is mounted on none. | Google requires marked-up questions to be visible on the page. Markup for invisible content is a structured-data violation. | The JSON-LD now lives inside `FAQSection`, so it exists only where the questions do. |
| `SoftwareApplication` and `Service` JSON-LD repeated on the privacy policy and on every article. | They described nothing on those pages. | Moved to the homepage. `Organization` and `WebSite` stay site-wide, with stable `@id`s that `Article` now references. |
| `Organization.sameAs` was `https://login.elivro.se`. | `sameAs` is for the same organisation's profiles elsewhere. A login page is not one. | Removed. Add LinkedIn there once the URL is confirmed (see checklist). |
| Share image was a 3300×2475 **WebP** declared as 1200×630. It showed an old dark UI on a stock desk photo. | LinkedIn does not reliably render WebP, and the declared size was false. This buyer shares on LinkedIn. | `public/og-image.jpg`, a true 1200×630 JPEG of the real hero. Regenerate with `node audit/og-image.mjs`. |
| Sitemap `lastmod` was "now" on every hourly regeneration. | A `lastmod` that is always fresh teaches a crawler to ignore the field, including where it is real. | Dropped on the three static routes. Articles keep their real `updatedAt`. |
| Homepage description was 197 characters and the title led with the brand. | Truncated in results; the search phrase came last. | Title `Verksamhetssystem för personlig assistans · Elivro` (50), description 151 characters. |
| `/quiz` title read `Är Elivro rätt för er? \| Kvalificeringsquiz · Elivro`. | Two separators, no keyword. | `Är Elivro rätt för er assistansverksamhet? · Elivro`. |
| `/kunskap` title was `Kunskap · Elivro`. | Sixteen characters that say nothing to a searcher. | `Personlig assistans: regelverk, ersättning och rutiner · Elivro`. |
| Articles linked only back to the hub. | One internal link in is close to an orphan. | "Läs också" under every article, same category first. |
| The three existing drafts used a 240-character dek as meta description. | Truncated mid-sentence in results. | `seo.metaDescription` under 160 characters on each. |
| `site.webmanifest` had an empty name and was not linked. | Blank label when the site is saved to a home screen. | Named, linked from metadata. |
| `llms.txt` linked to `#cta-section`, `#manifesto`, `#faq`. | None of those sections is mounted. | Repointed or removed; `/kunskap` added. |
| The primary "Boka demo" button under every article rendered as an empty outline. | `.bg-ink` is turned transparent inside a light `data-surface`, and the unlayered `a { color: inherit }` beats text-colour utilities on links. The page's one call to action was invisible. | Background via `bg-[var(--ink)]`, text colour inline. Verified with `getComputedStyle`. |
| `robots.txt` disallowed `/admin`. | Payload is gone; the path is a plain 404. | Removed. |

### Checked and fine

- `lang="sv"`, exactly one `<h1>` per page, no skipped heading levels.
- Every image has an `alt`; the three empty ones are decorative.
- Every internal link resolves. `/privacy` redirects 308 to `/integritetspolicy`.
- Live: `http://` redirects 308 and `www.` redirects 301 to `https://elivro.se`. HSTS is on.
- Canonicals are self-referential on every page.
- Speed was handled in the May pass (Lighthouse mobile 88, desktop 100) and was not re-measured.

### Decisions

Six things were left open after the audit. The owner asked for the
recommended course on all of them (2026-12-07). What that meant:

| # | Question | Outcome |
|---|---|---|
| 1 | The navbar had no link to `/kunskap`. | **Done.** The link appears by itself when at least one article is published (`SiteContext`, read in the root layout). Nothing to remember on publish day. |
| 2 | `public/llms-full.txt` held unsourced figures. On a full read it also named three competitors with a "40% lägre prislapp" claim, gave the address as Stockholm, and published internal brand notes. | **Done.** Cut: the 87% figure, the "30 brukare och 80 assistenter" customer, "en av Västerås största", the competitor section and bullet, the stale design principles and the vocabulary lists. Address corrected to Västerås. A comparative price claim against named companies has to be provable under marknadsföringslagen, and AI assistants quote this file verbatim. |
| 3 | The schablonbelopp draft described cost reporting for people who employ their own assistants. | **Done.** Rewritten from Försäkringskassan's page on buying assistance from an anordnare: six cost items, and only with a higher timbelopp. Still a draft; the open-points block says what 2U should confirm. |
| 4 | The H1 is "Framtidens assistansbolag byggs med AI." and contains no search phrase. | **Keep it.** The title tag and meta description now carry "verksamhetssystem för personlig assistans", and those weigh more than the H1. The headline is doing a brand job that a keyword would weaken. Revisit only if Search Console shows the homepage stuck on page two for that phrase after a quarter. |
| 5 | `FAQSection` is unmounted. | **Leave it unmounted for now.** Its answers make product promises nobody has re-checked since it was hidden ("2–4 veckor", "raderas inom 30 dagar"), and its styling predates Brand Kit v4. Worth bringing back as its own small task: verify the six answers, restyle, mount. The gain is long-tail text; Google no longer shows FAQ rich results for commercial sites. |
| 6 | `public/elivro-macbook-color.webp` is unreferenced. | **Keep the file.** It was the share image until this change, so any link posted before now uses it as its preview. Deleting it breaks those cards and saves 200 kB. |

---

## 1b. Baseline from Search Console

Search Console was already set up: `elivro.se` is a verified Domain property
and the sitemap was submitted on 2026-08-24. These are the numbers the work
above starts from. Read 2026-12-07, period 5 September to 4 December 2026.

| | |
|---|---|
| Clicks | 211 |
| Impressions | 388 |
| Average position | 3.0 |
| Indexed pages | 2 (`/` and `/integritetspolicy`) |

| Query | Clicks | Impressions | Position |
|---|---|---|---|
| elivro | 118 | 168 | 3.1 |
| mobilapp assistansanordnare | 0 | 4 | 24.8 |
| elivros, eliveos, elvro, elyvro (misspellings) | 0 | 5 | 2 to 4 |

What it says:

- **Every click is a search for the company name.** Nobody has yet found the
  site by searching for what Elivro does. That is the gap the title change and
  the articles are aimed at, and the number to watch is impressions on queries
  that do not contain "elivro".
- **Elivro is first for its own name in Sweden.** The 3.1 average is pulled
  down by a handful of foreign impressions and odd days; day by day the
  position is 1.0 to 1.3, and a search for "elivro" on google.se shows
  elivro.se first, then allabolag, a YouTube video, bolagsfakta, `elivro.net`
  (an unrelated company with the same name), hitta.se and ratsit. There is no
  company panel on the right. (An earlier version of this file said Elivro was
  third for its own name. That was a misreading of the average.)
- **92% of clicks are from phones** (195 of 211), and traffic went from near
  zero in September to about four clicks a day from late October. People who
  type a product's name into a phone are mostly existing users looking for the
  login, so most of these clicks are probably assistants, not buyers. That is
  an inference, not something Search Console shows.
- **One external site links to elivro.se: crunchbase.com.** Links are the
  weakest part of the site's standing, which is why the 2U link and the
  profiles in the checklist matter.
- **Google's AI summary for "elivro"** is built from elivro.se and Allabolag.
  The Allabolag part describes the company as "digital byråverksamhet med
  fokus på webbproduktion", which comes from the registered
  verksamhetsbeskrivning at Bolagsverket.
- **The 60 "not indexed" pages are not a problem with this site.** The property
  covers every subdomain, and the list is the app: login pages, font files and
  manifests on `login.`, `admin.`, `2u.` and `test-tenant.elivro.se`. Nothing
  on the marketing site is wrongly excluded.
- **One thing in that list is worth a decision in the app, not here:** the
  public job ads at `2u.elivro.se/jobb/…` carry `noindex`, so they cannot
  appear in Google or in Google for Jobs.

The homepage was re-submitted for indexing on 2026-12-07, after the new title
went live.

---

## 2. Keyword map

No keyword tool was available, so there are **no volume figures here** and
none should be assumed. The order is by fit with the buyer (VD or
verksamhetschef at an assistansbolag) and by how winnable the query looks.
Confirm with Search Console data after four to six weeks of impressions.

Queries in this sector are small. A page that ranks first for a question a
hundred verksamhetschefer ask once a year is worth more than a broad term the
kommuner own.

| # | Search | Intent | Page | State |
|---|---|---|---|---|
| 1 | verksamhetssystem personlig assistans · system för assistansbolag · assistanssystem | Buying. Comparing suppliers. | `/` and `/kunskap/verksamhetssystem-personlig-assistans-oversikt` | Homepage retitled. Article is a draft. |
| 2 | redovisning assistansersättning · tidsredovisning Försäkringskassan · räkning assistansersättning senast | Operational, urgent. New rule from 1 January 2027. | `/kunskap/redovisa-utford-assistans-forsakringskassan` | **Written.** Draft. |
| 3 | sanktionsavgift assistansersättning · sanktionsavgift Försäkringskassan anordnare | Regulatory. In force since 1 July 2026. | `/kunskap/sanktionsavgift-assistansersattning` | **Written.** Draft. |
| 4 | genomförandeplan personlig assistans · genomförandeplan mall · genomförandeplan LSS | How-to. No authoritative page exists for assistans specifically. | `/kunskap/genomforandeplan-personlig-assistans` | **Written.** Draft. |
| 5 | schablonbelopp assistansersättning 2027 · timbelopp assistansersättning | Budget. Peaks December to January every year. | `/kunskap/schablonbelopp-assistansersattning` | Draft, on 2026 figures. Update when the 2027 belopp is published. |
| 6 | dygnsvila personlig assistans · arbetstidslagen personlig assistans · schemaläggning personlig assistans | Operational and legal. Rules changed through kollektivavtal. | New: `/kunskap/dygnsvila-personlig-assistans` | Not written. Next in line. |
| 7 | ledningssystem SOSFS 2011:9 personlig assistans · kvalitetsledningssystem assistans | Compliance. Tied to IVO-tillstånd. | New: `/kunskap/ledningssystem-personlig-assistans` | Not written. |
| 8 | lex Sarah personlig assistans · avvikelsehantering LSS rutin | Compliance, how-to. | New: `/kunskap/lex-sarah-personlig-assistans` | Not written. |
| 9 | IVO tillstånd personlig assistans · ägar- och ledningsprövning | Compliance. Asked at start-up and at every change of ownership. | New: `/kunskap/ivo-tillstand-personlig-assistans` | Not written. |
| 10 | ChatGPT GDPR brukaruppgifter · AI personlig assistans GDPR | Emerging. Few competing pages. | `/kunskap/chatgpt-brukaruppgifter-assistans` | Draft. |

Why these three were written first: 2 and 3 are rule changes dated 2026 and
2027, so almost nothing has been written about them yet, and the first good
Swedish page on a new rule tends to keep its position. 4 is the evergreen one,
and the search results for it are municipal PDFs written for hemtjänst.

For 6, the sources are the kollektivavtal texts (Fremia, Vårdföretagarna),
which need to be read in full before a word is written. Do not draft it from
news coverage.

---

## 3. What was written

Three new articles in `content/kunskap/`, all `draft: true`. They render
locally and on Vercel previews and are absent from production.

| File | Words | Sources |
|---|---|---|
| `redovisa-utford-assistans-forsakringskassan.md` | ~960 | FKFS 2026:5, FKFS 2016:4, three Försäkringskassan pages |
| `sanktionsavgift-assistansersattning.md` | ~800 | Two Försäkringskassan pages, riksdagens betänkande 2025/26:SfU26 |
| `genomforandeplan-personlig-assistans.md` | ~1170 | SOSFS 2014:5 consolidated, LSS |

Every figure, date and paragraph reference was read in the primary source on
2026-12-06 or 2026-12-07. Each file ends with an `ÖPPNA PUNKTER` comment
listing what a reviewer must confirm. The points that matter most:

- **Redovisning:** the date table is calculated from the rule, not read from
  it. The föreskrift is silent on what happens when the 5th is a holiday.
- **Sanktionsavgift:** the statute itself was not read, only
  Försäkringskassan's and riksdagen's descriptions. No paragraph references
  are given for that reason.
- **Genomförandeplan:** the numbering of 6 kap. 1 § points was counted from
  the web version, which omits the numerals. Check against the printed text.

All three pass the measured part of the gate in
`.claude/skills/kunskap/references/gate.md`: median sentence 9 to 11 words,
longest 20, no em-dashes in running text, no banned vocabulary. They do
**not** pass the gate's rule that a human with domain knowledge verifies the
facts. That is what `draft: true` is for.

Timing matters for the first one. The rule takes effect on 1 January 2027.
Published before Christmas it answers a question people are about to have;
published in February it explains a payment they have already lost.

---

## 4. Owner checklist

Things that need a login, a decision or a relationship. In order of effect.

### This week

- [ ] **Review and publish the articles.** Jimmy or Daniel reads each
      `ÖPPNA PUNKTER` block, fixes or confirms, deletes `draft: true`, merges.
      Start with `redovisa-utford-assistans-forsakringskassan`. Six drafts are
      waiting; nothing else on this list matters as much.
- [x] **Google Search Console.** Already in place: Domain property, sitemap
      submitted 2026-08-24. Homepage re-submitted 2026-12-07.
- [ ] **Request indexing** in Search Console (URL inspection) for each article
      on the day it is published. There is too little crawl activity on the
      site for discovery to be quick on its own.
- [x] **Bing Webmaster Tools.** Done 2026-12-07: `elivro.se` imported from
      Search Console (Bing has view-only access to it), and
      `https://elivro.se/sitemap.xml` submitted. Bing says reports take up to
      48 hours to fill in. Bing's index also feeds Copilot and ChatGPT search.

### This month

- [ ] **Google Business Profile.** Created 2026-12-07 on Filiph's Google
      account: name "Elivro", category Software company, no storefront,
      service area Sverige, phone and website filled in, mailing address
      hidden from the public. **Not verified yet**, so it does not show in
      search. The only method Google offers is a business video: open
      business.google.com on a phone, choose the profile and record the
      video. Google asks it to show "your location, equipment and proof of
      management", and says it is used only for verification and not shown
      publicly.
- [ ] **LinkedIn company page.** Make sure it exists, links to `elivro.se`,
      and uses the same one-line description as the site. Then add its URL to
      `sameAs` in `app/layout.tsx`.
- [ ] **Ask 2U Assistans for a link to elivro.se.** Their page
      `2uassistans.se/assistent-2u` has a button to `2u.elivro.se`, which is
      the assistants' login and redirects to a `noindex` page, so it passes
      nothing to this site. Ask for one sentence with a text link to
      `https://elivro.se/`, for example on "Om oss": "Vi arbetar i Elivro, ett
      verksamhetssystem för personlig assistans." Keep the login button.
- [ ] **Check the Försäkringskassan listing.** Elivro AB is on the list of
      systemleverantörer (read 2026-12-07) as "Elivro AB (elivro.se)". The
      domain is written as plain text there. Ask whether it can be a link.

### Ongoing

- [ ] **Branch organisations.** Vårdföretagarna and Fremia do not list
      suppliers. The way in is contributed expertise: offer the redovisning
      article as a member-newsletter item before the January deadline. Write
      the page first, then offer it.
- [ ] **Assistanskoll.** They report on the sector and interview anordnare.
      2U is the plausible subject, with Elivro named as what they run on.
- [ ] **Directories that fit.** allabolag.se and hitta.se (make sure the
      website field is filled in). Skip generic "SaaS directories"; nobody in
      this sector reads them and the links carry no weight.
- [ ] **January every year:** rewrite the schablonbelopp page with the new
      belopp (same slug), and update the minimum sanktionsavgift, which
      follows prisbasbeloppet.
- [ ] **After six weeks of data:** open Search Console → Performance →
      Queries. Whatever people actually typed replaces the guesses in
      section 2. Do not rewrite a page on two weeks of numbers.

### Do not

- Buy links, or swap them with unrelated sites.
- Publish an article that still has an open point in its `ÖPPNA PUNKTER`
  block. One wrong figure about Försäkringskassan, read by a verksamhetschef,
  costs more than the page will ever bring in.
- Change a published slug. The URL carries the history.
