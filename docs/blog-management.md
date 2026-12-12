# Blog management (admin ↔ website), 20 Oct 2026

## Data flow

The admin and the website now use one data source: the `BlogPosts` table in the .NET API.

| Step | What happens |
|---|---|
| Admin `/admin/blog` | Creates, edits, publishes, unpublishes and deletes articles through `api/blog` (Admin and Editor roles). |
| API | Saves to SQL Server, then clears its cached public blog responses (OutputCache tag `blog`). |
| Admin → `POST /api/revalidate` | Called after every change, once right away and again 4 s later. The admin's token is checked against `/api/auth/me`. It refreshes the `blog` data tag, `/blog`, `/ar/blog`, every article page and `/sitemap.xml`. |
| Website (`lib/blog.ts`) | Reads `GET /api/public/blog?language=en\|ar`, which returns only live articles: published, with a publish date that has arrived. Blog pages check publication status for each request. |

- **Availability:** when the API URL is missing or the API is unreachable, no static articles are served. Article pages may temporarily return 404 and the list may be empty. This prevents an unpublished article from resurfacing from the static copy.
- **Extras:** `content/blog` still provides FAQ schema, related pages and the primary keyword. They are merged into API articles by slug and language.

## Article fields

| Field | Notes |
|---|---|
| Title, slug, excerpt, category, language | Existing fields. |
| `Content` | Markdown. This is the source of truth for the article body. |
| `CoverImageUrl` | `/media/{id}` for an upload, or an `https://` URL. |
| `CoverImageAlt` | Required when an image is set and the article is published. |
| `AuthorName` | Author shown on the article. |
| `Tags` | Up to 15, each up to 40 characters, no commas. |
| `SeoTitle` (70), `SeoDescription` (170) | Saved SEO title and meta description. |
| `Status` | `Draft` or `Published`. |
| `PublishedAt` | A future date schedules the article. |
| `CreatedAt`, `UpdatedAt` | Audit columns. |
| `Sections` | Legacy body, kept so nothing is lost. On startup, `Content` is filled from it, and SEO, author and tags are filled from `Seed/blog-posts.json`. This only happens for rows that have never been saved with the new editor. |

## Images

- **Upload:** `POST /api/media` (multipart field `file`, Admin and Editor roles).
- **Allowed files:** JPG, PNG or WebP, max 5 MB. The real format is detected from the first bytes of the file, so a renamed HTML, SVG or script file is rejected.
- **Storage:** the `MediaFiles` table (`varbinary(max)`). Images survive redeploys with the existing SQL volume and are included in database backups.
- **Serving:** `GET /api/public/media/{id}` returns the image with `nosniff`, a sandbox CSP and a one-year immutable cache. The website serves it at `/media/{id}` through `app/media/[id]/route.ts`, so image URLs are on the site's own domain.

## Markdown

- **Renderer:** `react-markdown` 10 with `remark-gfm` 4 (tables, strikethrough, task lists) in `components/blog/MarkdownContent.tsx`. The admin live preview and the public article page use the same component (`ArticleBody`).
- **Safety:** raw HTML is dropped (`skipHtml`), and `dangerouslySetInnerHTML` is never used. Every URL goes through `urlTransform`:
  - links allow `http`, `https`, `mailto`, `tel`, site paths and `#anchors`;
  - images allow `/media/{id}` and `https` only.
- **Headings:** `#` renders as an H2, so the article title stays the only H1.
- **Quick answer box:** an article that starts with `## Quick answer` (or `## الإجابة المختصرة`) shows that section in the highlighted answer box.

## Deployment checklist

1. **Migration** (local, then commit):
   `dotnet ef migrations add BlogMarkdownAndMedia --project src/Axpense.Infrastructure --startup-project src/Axpense.Api --output-dir Persistence/Migrations`
   It adds `Content`, `CoverImageUrl`, `CoverImageAlt`, `AuthorName` and `Tags` to `BlogPosts`, and creates `MediaFiles`. The API applies it on startup (`MigrateAsync`).
2. **Website env:** `API_INTERNAL_URL` (already set in `docker-compose.yml`) and `NEXT_PUBLIC_API_URL` (build arg).
3. **Reverse proxy:** allow request bodies of at least 6 MB to the API for image uploads (for nginx: `client_max_body_size 6m;`).
4. **After deploy:** verify that the public website can reach the API; public blog pages depend on it for publication status.

## Known limits

- **Replaced or removed images** stay in `MediaFiles`. There is no cleanup job yet.
- **Hand-written internal links** in `content/registry.ts` (related links) still use the original articles in `content/blog`.
- **Twin articles:** the language switcher finds a translation from the page's `hreflang` links, which exist only when an article with the same slug exists in the other language.

Article pages request the individual public article endpoint. A 404 from that endpoint becomes a website 404; failures while reading or rendering become a temporary 503 with Retry-After. The blog proxy makes a loopback request to the local Next server to forward the actual render status; PORT must match the Next server listener (Dockerfile sets 3000). If the API is unavailable, static article copies are never used for public visibility. Other pages omit related articles when the blog service is unavailable.
