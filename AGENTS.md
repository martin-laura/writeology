# Repository Guidelines

## Project Overview

Alternative Reality is a bilingual (English/Romanian) static satire blog built with Astro 7. Content is authored in Markdown; the visual design is derived from a Webflow export. The build emits static HTML into `dist/`. There is no backend: newsletter, contact, checkout, and premium-content flows are not implemented and require separate integrations.

## Architecture & Data Flow

- Astro static site with no `astro.config.mjs`; Astro defaults are used.
- Content collections are defined in `src/content.config.ts`:
  - `posts`: recursive `**/*.md` under `src/content/posts`, with a full Zod schema (`title`, optional `description`, coerced `published`, `author`, `category`, `featured`, `image`, `thumbnail`).
  - `postsRo`: non-recursive `*.md` under `src/content/posts-ro`, with only `title` and `description`.
- `src/catalog.ts` is the central data layer: `Language`, localized category maps, `localePath`, `otherLanguage`, `listPosts`, `Post`, and `formatDate`.
- Data flow: Markdown frontmatter → content collection → `listPosts(lang)` → page/component → static HTML.
- `listPosts('en')` sorts English posts by `published` descending. `listPosts('ro')` takes the same English posts, looks up `postsRo` by the same `post.id`, merges Romanian `title`/`description` over the English metadata, and renders the Romanian entry. A missing Romanian translation throws during build.
- Pages are thin wrappers around `src/layouts/Site.astro` and presentation components. Dynamic routes use async `getStaticPaths`.

### Route Map

| Route | Source | Generation |
|---|---|---|
| `/` | `src/pages/index.astro` | static |
| `/about-me/` | `src/pages/about-me.astro` | static |
| `/categories/` | `src/pages/categories.astro` | static |
| `/search/` | `src/pages/search.astro` | static |
| `/blog/[slug]/` | `src/pages/blog/[slug].astro` | `getStaticPaths` from `listPosts('en')` |
| `/blog-post-categories/[category]/` | `src/pages/blog-post-categories/[category].astro` | paths from `getCategories('en')` |
| `/404.html` | `src/pages/404.astro` | Astro 404 |
| `/ro/` | `src/pages/ro/index.astro` | static |
| `/ro/despre-mine/` | `src/pages/ro/despre-mine.astro` | static |
| `/ro/categories/` | `src/pages/ro/categories.astro` | static |
| `/ro/search/` | `src/pages/ro/search.astro` | static |
| `/ro/blog/[slug]/` | `src/pages/ro/blog/[slug].astro` | `getStaticPaths` from `listPosts('ro')` |
| `/ro/blog-post-categories/[category]/` | `src/pages/ro/blog-post-categories/[category].astro` | paths from `getCategories('ro')` |
| `/ro/404.html` | `src/pages/ro/404.astro` | Astro 404 |

Search is client-side: `SearchPage.astro` renders every post with a `data-search` attribute containing title, description, author, and localized category name. An inline script reads `?query`, splits terms, hides non-matching cards, and updates the result count. Matching is case-insensitive exact-substring, all terms AND, and does not search body text or normalize diacritics.

## Key Directories

- `src/pages/` — route files; English routes at root, Romanian routes under `src/pages/ro/`.
- `src/components/` — presentation components (`ArticlePage`, `PostCard`, `PostByline`, `Sidebar`, `HomeContent`, `SearchPage`, `CategoryPage`, `CategoriesPage`, `WebflowSocialLinks`).
- `src/layouts/Site.astro` — HTML shell, header/nav/footer, language switch.
- `src/content/posts/` and `src/content/posts-ro/` — English and Romanian Markdown content.
- `src/styles/site.css` — local layout, search, hero, and navigation overrides.
- `src/catalog.ts`, `src/content.config.ts`, `src/categories.json` — content schema and shared data helpers.
- `public/webflow/` — Webflow CSS, fonts, and images used at runtime.
- `public/cms/` — CMS article images.
- `lauras-alternative-reality.webflow/` — original Webflow export (HTML templates and assets).
- Root CSV files — source snapshots from the CMS/Webflow export; not runtime data.
- `dist/` — generated static build output; gitignored.

## Development Commands

```bash
npm ci        # clean reproducible install
npm run dev   # local dev server
npm run check # Astro/TypeScript type check
npm run build # static build into dist/
npm run preview # preview built site
```

There are no `test`, `lint`, or `format` scripts.

## Code Conventions & Common Patterns

- Astro frontmatter starts with `---`, imports first, then `interface Props` and destructuring of `Astro.props` with defaults such as `lang = 'en'`.
- Language handling: `Language = 'en' | 'ro'`; `localePath(lang, path)` prefixes `/ro`; UI strings use `romanian ? '...' : '...'` ternaries; `alternate` overrides the language-switch target in `Site.astro`.
- Categories: `getCategories(lang)` returns the English `src/categories.json` map or the Romanian `categoriesRo` map in `src/catalog.ts`. Category links use `/blog-post-categories/${slug}/`. The post schema category enum is derived from `categories.json`, so adding a category requires updating `categories.json` and the Romanian map in `catalog.ts`.
- Content: the Markdown filename is the post slug/id. English posts carry full metadata; Romanian posts carry only `title` and `description`, so category, author, date, image, and featured status come from the English entry.
- Images: use absolute public paths such as `/cms/...` and `/webflow/images/...`. Hero/cover images use `fetchpriority="high"`; thumbnails use `loading="lazy"`; decorative images use `alt=""`.
- Dates: `formatDate` uses `Intl.DateTimeFormat(lang, { dateStyle: 'medium', timeZone: 'UTC' })`; `PostByline` emits `<time datetime={published.toISOString()}>`.
- CSS: Webflow utility classes (`w-container`, `w-layout-grid`, `badge-primary`, `mg-bottom-*`, `color-neutral-*`) plus local overrides in `src/styles/site.css` (`.local-nav`, `.local-search`, `.local-post-hero`, `.author-portrait`, etc.). Put new local overrides there rather than editing the Webflow CSS.
- Async/error handling: top-level `await` in Astro frontmatter, `Promise.all` for translations, async `getStaticPaths`. Missing Romanian translations throw; there is no catch/fallback.
- State management: no client state beyond the search URL and DOM; no dependency injection or framework state.
- Naming/formatting: PascalCase `.astro` components, lowercase page files, kebab-case category slugs, two-space indentation, single quotes, semicolons, strict TypeScript.

## Important Files

| File | Purpose |
|---|---|
| `package.json` | Astro 7.4.1, scripts, TypeScript/@astrojs/check dev dependencies |
| `tsconfig.json` | Extends `astro/tsconfigs/strict`; includes `src/**/*` and `.astro/types.d.ts`; excludes `dist` |
| `src/content.config.ts` | Content collection loaders and Zod schemas |
| `src/catalog.ts` | Language, category, translation, date, and post-list helpers |
| `src/categories.json` | English category names/descriptions; source for the schema enum |
| `src/layouts/Site.astro` | Global HTML shell and language switch |
| `src/pages/*` | Static and dynamic routes |
| `src/components/*` | Presentation and Webflow-derived fragments |
| `public/webflow/` | Runtime CSS, fonts, and images |
| `public/cms/` | Article images |
| `README.md` | Romanian setup/content notes |
| Root `*.csv` | Original CMS/Webflow source snapshots |

## Runtime/Tooling Preferences

- Runtime: Node.js `>=22.22.0` (Astro 7.4.1 engine requirement); npm `>=9.6.5`.
- Package manager: npm with `package-lock.json` (lockfile v3). No Bun or pnpm configuration.
- Module system: ESM (`"type": "module"` in `package.json`).
- TypeScript: strict Astro config, TypeScript 5.9, `@astrojs/check`.
- No Astro config file; default Astro behavior.
- `dist/` and `.astro/` are generated artifacts and gitignored. Do not edit them as source; rebuild instead.

## Testing & QA

- No test framework, test files, lint config, formatter config, CI workflow, or active pre-commit hook exists.
- `npm run check` is the type-check gate: `astro check` over `src/**/*` and `.astro/types.d.ts` under strict TypeScript. It does not validate public Webflow assets, CSV files, or Markdown content as tests.
- `npm run build` validates content schemas and emits the static site; build failures are the main content-validation signal.
- UI verification is manual in a browser (`npm run dev` or `npm run preview`).
- Coverage expectations: none defined. Adding automated tests would require introducing a test framework; none is currently present.

## Caveats for Assistants

- `src/components/WebflowCommerce.astro`, `WebflowNewsletter.astro`, and `WebflowPremium.astro` are comment-only stubs; imports render no output. Only `WebflowSocialLinks.astro` is active.
- `listPosts('ro')` throws if any English post lacks a Romanian counterpart, so one missing translation breaks all Romanian dynamic routes.
- `HomeContent.astro` reverses the featured posts list, so the hero is the oldest featured post rather than the newest.
- `dist/` may be stale; rebuild before inspecting generated routes.

## Media publication

- Before publishing media from this project to any platform, remove optional embedded metadata from the final upload copies of images, covers, video and audio. Preserve originals, playback information and visual quality.
- Inspect the final files after export with ExifTool or a format-specific checker. Verify the published result. Platform disclosure settings are separate from file metadata.
