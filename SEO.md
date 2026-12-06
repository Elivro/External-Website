# SEO — how elivro.se gets found

Dev-tracker #4306, "Ta reda på hur vi rankar högt på Google på elivro.se".
Written 2026-12-07 from an audit of the production build and of the live site.

Four parts: what the audit found, which searches to aim for, what was written,
and the checklist of things only a person with the accounts can do.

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

### Left for a decision — not changed

1. **The H1 is "Framtidens assistansbolag byggs med AI."** It contains no phrase
   anyone searches for. The title tag now carries "verksamhetssystem för
   personlig assistans", which is the stronger signal, so this is not urgent.
   Changing the hero headline is a brand decision.
2. **The navbar has no link to `/kunskap`.** Only the footer does. Add it the
   day the first article is published; until then the hub is empty in
   production and the link would lead nowhere useful.
3. **`FAQSection` is unmounted.** The six questions are good long-tail content
   ("Vad kostar Elivro?", "Hur lång tid tar det att komma igång?"). Mounting
   the section brings both the content and its markup back. Note that Google
   has not shown FAQ rich results for commercial sites since 2023, so the gain
   is the text, not a richer listing.
4. **`public/llms-full.txt` contains unsourced claims**: "87% av en
   assistansverksamhets ersättning går till löner", "En typisk kund har 30
   brukare och 80 assistenter", "en av Västerås största assistansanordnare".
   AI assistants quote this file verbatim. Source them or cut them.
5. **`public/elivro-macbook-color.webp`** is no longer referenced by anything.
6. **The existing schablonbelopp draft may describe the wrong party.** Its
   "fem kostnadsslagen" and "redovisning" sections are sourced from a
   Försäkringskassan page addressed to people who *employ their own
   assistants*. For someone buying assistance from an anordnare,
   Försäkringskassan lists six cost types and only when a higher timbelopp has
   been granted. Needs a domain read before that article ships.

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
- [ ] **Google Search Console.** Add `elivro.se` as a *Domain* property
      (verifies via a DNS TXT record, covers `www` and both protocols). Then
      Sitemaps → submit `https://elivro.se/sitemap.xml`.
- [ ] **Request indexing** in Search Console (URL inspection) for the homepage
      and for each article as it is published. There is too little crawl
      activity on the site for discovery to be quick on its own.
- [ ] **Bing Webmaster Tools.** Sign in, choose "Import from Google Search
      Console". Two minutes. Bing's index also feeds Copilot and ChatGPT search.
- [ ] **Add "Kunskap" to the navbar** on the day the first article goes live
      (finding 2 above).

### This month

- [ ] **Google Business Profile** for Elivro AB in Västerås. Category
      "Programvaruföretag". It puts the company name, address and site in the
      panel shown when someone searches "Elivro", and it is a trusted link.
      Verification is by postcard or video and takes one to two weeks.
- [ ] **LinkedIn company page.** Make sure it exists, links to `elivro.se`,
      and uses the same one-line description as the site. Then add its URL to
      `sameAs` in `app/layout.tsx`.
- [ ] **Ask 2U Assistans for a link.** One line on their site, "Vi använder
      Elivro", linking to `elivro.se`. A link from a real anordnare's own
      domain is the most relevant one available.
- [ ] **Check the Försäkringskassan listing.** Elivro AB is on the list of
      systemleverantörer (read 2026-12-07) as "Elivro AB (elivro.se)". The
      domain is written as plain text there. Ask whether it can be a link.
- [ ] **Decide on findings 1, 3 and 4** in "Left for a decision".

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
