# Mohit Vaibhav Ram Prattipati’s portfolio

[Open my portfolio](https://mohitvaibhav.github.io/MyPortfolio/) · [Recruiter view](https://mohitvaibhav.github.io/MyPortfolio/recruiter/) · [Certifications](https://mohitvaibhav.github.io/MyPortfolio/sections/certifications/)

The certifications section includes ten Google Cloud badges issued in October 2026. Each badge links to its individual Credly record.

## GitHub Pages

Push changes to `main` to rebuild and publish the site. The [Pages workflow](.github/workflows/pages.yml) tests the application and deploys the public portfolio from `dist/pages/`. To build it locally, run `npm run build:pages`. The repository’s Pages source is **GitHub Actions**.

Edit [the portfolio content](src/initial-content.mjs) to update GitHub Pages. The Explore and Recruiter views, project pages, and certificate downloads all have direct links. Visitors can contact me by email. The private studio manages its own drafts, uploads, and inbox separately.

Forma serves a professional portfolio in an interactive Explore view and a compact Recruiter view. The hosted application uses a Cloudflare Worker, a D1 relational database, a private R2 bucket and the Sites sign-in gateway. The downloadable application includes a loopback development server backed by SQLite and a private media directory. The frontend uses server-rendered HTML, CSS and native JavaScript modules. A custom WebGL renderer draws the interactive sculpture on demand.

New installations start with Mohit Vaibhav Ram Prattipati’s portfolio. The six PDFs in `certificates/` are linked to their corresponding education, sports, volunteering and Forage records. Upload a résumé through the owner studio when one is ready.

## Open the private hosted studio

1. Open `/admin` on the deployed portfolio and sign in with the ChatGPT account that owns the Site.
2. Under **Content → Portfolio profile**, edit your name, photo, headline, availability, location, institution, interests, email, links and accent colour.
3. Upload documents or artwork under **Media**. Each file starts private. Use the media selector in an entry to attach it.
4. **Save draft** keeps the current live version. **Preview drafts** opens an owner-only preview, including unpublished entries and sections. **Publish** replaces the live version. A published entry appears to visitors when its section is also published.
5. Use **Sections** to add a custom section, rename or hide a section, or reorder sections. Drag rows or use the keyboard-accessible Earlier and Later buttons. The background index follows the section order. Recruiter view presents the full ordered list.
6. Under **Résumé**, publish the version to show visitors. Publishing selects that version and withdraws the previous public CV. PDFs support inline preview and download. Select **Unpublish** to remove a section or item from the public read views.

Contact messages arrive in **Inbox**. The studio supports review and deletion. The form uses a time-bound single-use challenge, a hidden honeypot, size limits and rate limits. Contact does not depend on a transactional email service. **Analytics** counts Explore and Recruiter page requests and public résumé downloads. Counts include repeat requests.

## Run locally

Use Node.js 22.13 or newer with `node:sqlite`. The project includes its browser dependencies and can build offline.

```sh
cp .env.example .env
npm run owner:setup
npm start
```

The setup command prompts for an email and a password of at least 12 characters in an interactive terminal. Password entry is hidden. Visit [the local portfolio](http://127.0.0.1:4317/) or [the local studio](http://127.0.0.1:4317/admin). The public view runs without configuring a local owner. To reset the local password, rerun the setup command. It invalidates existing sessions. Restart the server after changing code or environment settings.

```sh
npm run build
npm test
```

Tests use temporary, isolated databases. The HTTP session test opens a loopback listener. The build creates `dist/server/index.js` and `dist/client/`. It packages the same assets in the Worker so hosting can serve them without a separate asset binding.

## Deployment

The private studio runs on **OpenAI Sites**. Sites provisions and binds D1 as `DB` and private R2 storage as `BUCKET`. Its ingress verifies ChatGPT sign-in and supplies the authenticated identity to the Worker.

For subsequent deployments of this Site, retain its project identity in `.openai/hosting.json`. Update source, run the tests, build, synchronize this exact source revision with the Site repository, package the Worker and migration directory using the Sites source workflow, then deploy the saved version. The Sites plugin performs this sequence when you ask Codex to deploy changes. Existing D1 and R2 bindings preserve content on redeploy. A fresh Site needs a new Site identity, bindings and its own owner allowlist. Its database is separate.

| Setting | Purpose |
| --- | --- |
| `OWNER_EMAIL` | Hosted runtime secret containing the verified email of the single authorized owner. The first matching identity pins its stable site-specific subject in the database. |
| `MAX_UPLOAD_MB` | Hosted or local upload ceiling. Defaults to 16 MiB. The application accepts a value from 1 to 32 MiB. |
| `GITHUB_READ_TOKEN` | Optional server-only token for the public GitHub contribution calendar. Use a minimally scoped credential with public data access. |
| `DATA_DIR` | Local database, owner credentials, sessions and uploaded objects. Defaults to the ignored `.local/` directory. |
| `PORT` | Local HTTP port, default 4317. |

Set hosted values in the Site runtime environment. Deploy a version after changing them. The default email and database grant were configured for the owning account on this Site. Verify account security and enable two-factor authentication in the underlying identity account. Hosted password recovery and MFA follow that provider’s process. The local server strips inbound identity headers and only accepts loopback requests. A deployment outside Sites requires a trusted identity-verifying ingress that removes caller-supplied identity headers before forwarding requests.

## Data and permissions

The migration in `drizzle/` defines the schema. Append a migration and journal entry for future changes. New databases initialize once from `src/initial-content.mjs` and copy the bundled certificates into media storage. Existing databases keep their saved drafts, uploads and publication settings.

| Record | Purpose |
| --- | --- |
| `owner_identity` | Single eligible stable owner subject. The runtime email allowlist gates initial binding. |
| `sections` | Named, ordered collections with a content type, independent draft/live headers and revision number. |
| `entries` | Ordered child records for profile/settings, education, projects, skills, experience, leadership, achievements, certifications, research, timeline milestones, résumé versions and custom content. Each type has its own validated field definition. |
| `media` and `entry_media` | Private object metadata and foreign-key relationships to draft or live entry versions. One asset can be referenced by multiple entries. |
| `published_sections`, `published_entries`, `public_media` | Database views that select published sections, their public entries, the current CV and the files referenced by those entries. |
| `messages`, `metrics` | Private contact submissions and aggregate daily counters. |
| `app_state`, `rate_limits` | Initialization marker, expiring form challenges, short-lived GitHub cache and request counters. |

SQLite and D1 expose storage exclusively to server code. Visitors access the public read views through the Worker. Every administrative route checks identity, all writes use bound parameters, and browser mutations require a same-origin request. Content writes verify revisions and update their media references within one transaction. Private object keys stay on the server. Media responses check live references for each request, including PDF preview, video byte ranges and downloads. Revocation affects future requests. A visitor who already downloaded a file retains their copy.

The library validates file signatures. Its SVG subset permits simple geometry and presentation attributes and rejects script, external references, active elements and ambiguous syntax. Larger raster images are resized and converted to WebP in the browser when that reduces their size. Replacement preserves the media ID and updates all uses. The studio asks before replacing a live file. Attach a new file to a draft to stage a change privately.

## Backup and recovery

**Backups → Download backup** exports draft/live content, ordering, media bytes with SHA-256 checksums, inbox messages and analytics. Store the file privately. It contains uploaded private documents and visitor correspondence. Credentials and sessions stay on the server.

To restore, sign in to the intended studio, select the exported JSON and choose **Restore backup**. This also transfers a local portfolio to the hosted site. Matching files are reused. Other files are uploaded privately, then the validated content and public media references are replaced atomically. An interrupted import can leave unused private files in the library. Retry the import or remove unused files. Unrelated existing media remains available for manual cleanup.

For a complete local filesystem backup, stop the server and copy the entire `DATA_DIR`, including the SQLite files, owner file and objects directory, to encrypted storage. Restore to the same path with the server stopped. The application backup can also be imported into a fresh local installation with a newly configured owner. For hosted infrastructure recovery, retain the corresponding media backup alongside database snapshots. A D1-only restore cannot recover deleted R2 objects.

Backups are intended for a personal library. The browser assembles the archive in memory. Binary fields increase the JSON size by about one-third. The content restore request accepts up to 6 MB of metadata and up to 2,000 entries. Files upload separately under the per-file ceiling. For large video archives, keep independent originals and use external demonstration links.

## Interaction and integration

- Explore mode includes a draggable indexed WebGL study, pointer lighting particles, project-card perspective, individual geometric section studies, an interactive skill constellation and a year-filtered timeline. Arrow keys rotate the hero and Home resets it. WebGL is initialized on interaction. A poster and CSS transforms provide the lightweight fallback.
- Recruiter mode renders semantic HTML with the shared content and skips the 3D modules. Project pages and the résumé work through ordinary links. Reduced-motion preferences suppress automatic movement and navigation transitions.
- The command palette searches published items, skills and case studies. Use Cmd/Ctrl + K, arrow keys, Enter and Escape. Light/dark mode is the only browser-stored preference.
- The footer generates a shareable QR code locally. Case studies have their own URLs and share controls.
- A published project with a GitHub repository URL can show its language, stars, forks and last push through GitHub’s public REST API. A real GitHub profile and the optional token enable the contribution calendar on the About page. Results cache for one hour. [GitHub REST documentation](https://docs.github.com/en/rest/repos/repos) · [GitHub GraphQL reference](https://docs.github.com/en/graphql/reference)

## Hosting capacity

The application stores file bytes in object storage and only metadata in the database. Public traffic and downloads consume Worker requests, D1 queries and R2 reads. The Sites workspace determines its managed quotas and availability. For a separately operated Cloudflare account, published free-plan reference limits include 100,000 Worker requests per day and 500 MB per D1 database. Standard R2 includes 10 GB-month of storage, one million Class A operations and ten million Class B operations per month, with free internet egress. Plan limits and pricing can change. [Workers limits](https://developers.cloudflare.com/workers/platform/limits/) · [D1 limits](https://developers.cloudflare.com/d1/platform/limits/) · [R2 pricing](https://developers.cloudflare.com/r2/pricing/)

## Source map

| Path | Responsibility |
| --- | --- |
| `web/ui.js`, `web/views.js` | Shared accessible markup, public sections and case studies |
| `web/public.js`, `web/scene.js`, `web/modules.js` | Public interactions and on-demand graphics |
| `web/admin.js`, `web/fields.js`, `web/backup.js` | Owner studio, schema-driven forms and portable backups |
| `src/router.mjs`, `src/data.mjs` | Request handling, identity, read views and content transactions |
| `src/media.mjs`, `src/restore.mjs` | Private storage delivery and transactional restore |
| `src/github.mjs`, `src/seed.mjs` | Optional live GitHub integration and initial portfolio content |
| `scripts/`, `drizzle/`, `test/` | Local runtime, packaging, migrations and automated verification |

The initial sculpture, three project covers and portrait are generated sample artwork. The bundled QR encoder is qrcode-generator 2.0.4 by Kazuhiko Arase, licensed under MIT. Its attribution is retained in `web/qr.js` and `THIRD-PARTY-LICENSES.txt`.

