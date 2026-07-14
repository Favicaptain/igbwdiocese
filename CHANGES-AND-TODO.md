# What was fixed in this pass, and what's still on you

## New — Real history and Bishop biographies (hardcoded, not Firestore)

Added a new **History** page (`history.html`, linked from the nav's Resources dropdown and from About) covering: Christianity's arrival in Iludun-Oro around 1919, the founding and growth of St. James' Church through its present Cathedral complex, the historical clergy roll of St. James' back to 1927, and the creation of the Diocese itself in 2009. This is hardcoded HTML by design, not Firestore content — it's a one-time narrative history, not something that needs day-to-day editing.

`leadership.html` now has two full hardcoded Bishop biographies above the (still Firestore-driven) Officers/Archdeacons grid: **Rt. Revd. Dr. Olajide Abimbola Adebayo** (current Bishop, 2016–present) and **Rt. Revd. James O. Akinola** (founding Bishop, 2009–2016). The admin dashboard's Leadership tab no longer offers "Bishop"/"Former Bishop" as options, to avoid a duplicate or conflicting entry ever appearing alongside these hardcoded profiles — it's now scoped to Diocesan Officers and Archdeacons only.

**This also corrected two real errors already present in `about.html`:** the "Leadership" section had a stock photo of an unrelated person captioned as the Bishop, an invented "Doctorate in Divinity from Oxford" (he actually holds a Doctor of Ministry from Crowther Graduate Theological Seminary), and a typo reading "Anglicaan Diocese." The History section separately claimed the Diocese was "over a century" old covering "twelve counties" — neither is accurate; the Diocese itself was created in 2009, though the church community it grew from dates to 1919. Both sections now state the real facts and link through to the full History/Leadership pages.

**Photos are marked as placeholders throughout**, per your note that you'll add them yourself — look for `<div class="...-photo-placeholder">` (or `.history-image-placeholder`) blocks with an HTML comment just above each one explaining exactly what to replace it with.

**One editorial omission, worth knowing about:** the source material mentioned a three-year internal dispute between the Bishop and some clergy (2020–2023), later resolved through Primate-led mediation. I left this out of the public site — that's the kind of internal matter dioceses don't typically publish about themselves, and it named real people in a way that seemed better left to you to decide on, rather than me publishing by default. Let me know if you'd like it included, reworded, or handled differently.

## 1. Single dynamic parish page

Removed the parallel static-file generator entirely: `scripts/publish_parishes.js`, `parish-template.html`, and the leftover sample `st-peters.html` are all gone, along with the "Download HTML" button in the admin dashboard that used them. There is now exactly one way parishes are published: `parishes.html` lists them, and each links to `parish.html?id=<firestore-doc-id>` — a single file that renders whichever parish's id is in the URL. `readme.txt` and `package.json` were updated to match.

## 2. Role-based permissions

Content Admins can now be scoped to specific sections instead of getting all-or-nothing access:
- The **Admins** tab's invite form has a checkbox grid — check which sections (News, Events, Clergy, etc.) this admin should be able to manage.
- Each existing admin's row has an **Edit Sections** control to change their scope later.
- **Enforced server-side, not just in the UI**: `firestore.rules` now checks a `permissions` array on the user's token for every single collection's create/update/delete — a Content Admin literally cannot write to a section they weren't granted, even if they somehow bypassed the dashboard.
- The dashboard itself hides tabs a Content Admin doesn't have access to — they only ever see what they can actually use.
- The Super Admin (`canManageAdmins`) always has full access to everything, regardless of the permissions array — that's what makes them the Super Admin.
- `netlify/functions/manage-admin.js` gained an `updatePermissions` action, which — like everything else in this system — can only ever touch the `permissions` array, never `canManageAdmins`. There's still exactly one way to create a second Super Admin: the CLI bootstrap script.

## 3. SEO metadata + sitemap

- Audited every page: all had solid `<title>`, meta description, and Open Graph tags already, except `parish.html` (generic "Parish" title, nothing else) and `parishes.html` (missing a canonical link) — both fixed.
- `parish.html`'s title, description, canonical, and OG tags now update dynamically via `parish.js` once the specific parish's data loads, since one file serves every parish.
- Every canonical/OG URL across the site was using a root-relative path (`/about.html`) instead of a full absolute URL, which OG's spec actually requires — all converted to `https://example.com/...` (see the domain note below).
- `sitemap.xml` rewritten to include every real static page (previously missing Parishes, Clergy, Leadership, Archdeaconries, Ministries, Institutions, Knowledge Base, Documents, Downloads). `admin.html` and individual parish pages are deliberately excluded — parish pages are dynamic and keyed by a Firestore id that isn't known in advance, but they're still fully reachable by search engines via the links on `parishes.html`.
- `robots.txt` now explicitly disallows crawling `/admin.html`, on top of its existing `noindex` meta tag.

**About the `example.com` placeholder**: every SEO tag, `sitemap.xml`, and `robots.txt` use `https://example.com` as an obvious placeholder domain. `GITHUB-PAGES-DEPLOY.md` has a one-line command to replace it everywhere once you know your real GitHub Pages URL.

## 4. GitHub Pages deployment

I can't push to your GitHub account directly, but everything's prepared — see **`GITHUB-PAGES-DEPLOY.md`** for the exact step-by-step. Highlights:
- Confirmed every internal link in the project is relative (not root-absolute), which is required for GitHub Pages' project-subpath hosting (`username.github.io/repo-name/`) to work correctly.
- Added `.nojekyll` so GitHub serves the site as plain static files rather than running it through Jekyll.
- **Important architecture change**: since the site now lives on GitHub Pages instead of Netlify, `admin.js`'s call to the admin-management function had to change from a relative path to an absolute Netlify URL (a relative path would have pointed at github.io instead, which has no such function). You'll need to fill in your real Netlify site URL in `assets/js/admin.js` (`MANAGE_ADMIN_ENDPOINT`) after deploying — see the guide.
- `netlify.toml` now only publishes a tiny placeholder page — Netlify's only job going forward is running the admin-management function, not hosting a duplicate copy of your site.

## Admins can now be added/removed entirely from the dashboard (no CLI) — single Super Admin model

At your request, this is locked down to a single-Super-Admin model: **only the account you bootstrap via the CLI can ever manage other admins.** A new **Admins** tab appears in the Admin Dashboard, but only for that one account. From there you can:
- **Add an admin** by email — creates their account if it doesn't exist, grants them Content Admin access (News/Events/Sermons/etc., but not admin management), and gives you a password-reset link to send them (there's no email service wired up, so you relay this link yourself — WhatsApp, SMS, however you'd normally reach them).
- **Remove** an admin's access, which also kills their current login session immediately.

This isn't just a UI restriction — it's enforced server-side too. The Netlify function will never grant `canManageAdmins: true` to anyone through the API, no matter what's sent in the request. The only way to create a second Super Admin is by running `functions/setSuperAdmin.js` yourself, locally.

### Why this needed a small separate deployment
The browser can't be trusted to grant itself admin rights — that has to happen on a server you control, using the Firebase Admin SDK. Rather than use Firebase Cloud Functions (which requires upgrading to the Blaze pay-as-you-go plan and putting a billing card on file, even though usage here would cost $0), this uses a **free Netlify serverless function** instead: `netlify/functions/manage-admin.js`. It does the exact same job, just hosted somewhere that doesn't require a card.

### Setup required (one-time)
1. **Deploy this project to Netlify** (drag-and-drop the folder at app.netlify.com, or connect the GitHub repo). `netlify.toml` is already configured to publish the site root and pick up `netlify/functions`.
2. **Add an environment variable** in Netlify: Site settings → Environment variables → add `FIREBASE_SERVICE_ACCOUNT_JSON`, and paste in the full contents of your (freshly rotated) `serviceAccountKey.json` as one value. Never commit this file — it only goes into this one field.
3. **Bootstrap your first admin** — this one step still needs the CLI, since the whole point of the new system is "an existing admin can add others," which requires one to exist first:
   ```
   node functions/setSuperAdmin.js your-email@example.com
   ```
   This grants both `superAdmin` (content access) and `canManageAdmins` (can manage other admins). Log out and back into `admin.html` once, and the "Admins" tab will appear.
4. From there, add everyone else directly from that tab. `revokeSuperAdmin.js` still works too, as a CLI fallback if you're ever locked out of the dashboard itself.

### A couple of deliberate safety choices
- You can't remove your own admin access from the dashboard (the button is disabled for your own row) — a safeguard against accidentally locking yourself out.
- The Netlify function checks `canManageAdmins` on every single call by re-verifying your Firebase ID token server-side — it never trusts anything the browser claims about itself.

## New — Adding and removing admins

There's no public sign-up on `admin.html` (correctly — sign-in only), so adding an admin is a two-step, you-controlled process:
1. **Create their account**: Firebase Console → Authentication → Users → Add User (email + temporary password).
2. **Grant them access**: `node functions/setSuperAdmin.js their-email@example.com` (requires `functions/serviceAccountKey.json` locally). They need to log out and back in once for the new permission to take effect.

To remove someone's access: `node functions/revokeSuperAdmin.js their-email@example.com` — this also immediately invalidates their current session rather than waiting for their token to expire naturally.

Both scripts previously had your email hardcoded (`setSuperAdmin.js`); they now take the email as a command-line argument so you don't have to edit the file each time.

## New in this pass — all 8 remaining pages wired to Firestore + Admin

Clergy, Leadership, Archdeaconries, Ministries, Institutions, Knowledge Base, Documents, and Downloads are now fully live-driven from Firestore, exactly like News/Events/Sermons/Gallery/Parishes already were. The admin dashboard has a new tab for each one, using the same real-time listener + form pattern as the rest of the site.

**Important — these pages will look empty at first.** Wiring a page to Firestore means it now starts from zero items, not the sample cards that used to be hardcoded (e.g. the 6 sample ministries, or the 3 institution categories). Add at least one real entry per collection from the Admin Dashboard before sharing these pages, or they'll show "No items found."

### New Firestore collections and their fields
| Collection | Fields | Notes |
|---|---|---|
| `clergy` | `name`, `ordainedYear`, `currentParish`, `previousPostings`, `bio`, `imageBase64`/`imageUrl` | Photo optional; only add with the clergy member's consent |
| `leadership` | `role` (Bishop / Former Bishop / Diocesan Officer / Archdeacon), `name`, `title`, `bio`, `imageBase64`/`imageUrl` | One entry per person, not per category |
| `archdeaconries` | `name`, `archdeacon`, `description`, `parishesCovered` | |
| `ministries` | `name`, `leader`, `description` | One entry per ministry (AYF, Mothers' Union, etc.) |
| `institutions` | `name`, `category` (School/Hospital/Guest House/Other), `description`, `location`, `contactInfo` | |
| `knowledge` | `question`, `answer` | Renders as an expandable FAQ accordion |
| `documents` | `title`, `description`, `category`, `fileUrl` | Link to an externally-hosted file (e.g. Google Drive share link) — not uploaded directly, to avoid oversized Firestore documents |
| `downloads` | `title`, `description`, `category` (Logos/Forms/Media/Other), `fileUrl` | Same external-link pattern as Documents |

### Why Documents/Downloads use a link instead of a file upload
PDFs, forms, and media files are usually much bigger than a compressed photo, and the resize-before-base64 trick that works for images doesn't apply to a Word doc or a poster PDF. Rather than risk exceeding Firestore's 1MB document limit, the admin form asks for a URL — upload the actual file to Google Drive (or similar), set it to "anyone with the link," and paste that link in.

### Smaller fixes made while wiring this up
- **Editing an item now correctly repopulates every field**, not just title/summary/date. This was a pre-existing gap (editing an Event or Sermon silently dropped fields like time, location, or the sermon link) — the edit form now auto-fills any field that matches the item's data, for every tab.
- **The "Download HTML" button in the admin item list only appears on the Parishes tab now** — it previously appeared for every content type, but it only ever made sense for parishes.
- **The "Export All Parishes" button only shows while on the Parishes tab.**
- All new render functions use the same HTML-escaping as the rest of the site.

## Fixed automatically (previous pass)

1. **Removed `functions/serviceAccountKey.json`** from the package entirely, and added it to `.gitignore` so it can never be committed again by accident.
2. **Removed `functions/node_modules`** (regenerate it locally with `npm install` inside `/functions` — it was never meant to be zipped/committed in the first place).
3. **Removed `scripts/output_test/` and `scripts/output_test_cdn/`** — leftover test scratch files.
4. **Fixed the homepage news bug**: `index.html` now actually calls `loadLatestNews()` from `data.js`. Previously it imported Firebase but never rendered anything, so the "Latest News" section was stuck on "Loading recent news..." forever.
5. **Added the missing `parishes.html` link to the main navigation** — it existed as a page but wasn't linked anywhere.
6. **Wired up the "Resources" dropdown** in the nav (the CSS for it already existed in `partials.js` but was never actually used in the menu markup) and linked Clergy, Leadership, Archdeaconries, Ministries, Institutions, Knowledge Base, Documents, and Downloads through it, so none of your pages are orphaned anymore.
7. **Removed the public "Admin Login" link from the footer.** Real security is still enforced by Firebase Auth + Firestore rules, but there's no reason to advertise the login page to every visitor.
8. **Added HTML-escaping to all dynamically rendered content** (`data.js`, `parishes.js`, `parish.js`, `admin.js`) so that if a Firestore document ever contains `<script>` or other HTML, it displays as plain text instead of executing. Applies to news, events, sermons, gallery, and parish fields.
9. **Removed the `localStorage` fallback** from `admin.js` and `parishes.js`. Previously, if Firestore was unreachable, the site would silently read/write to the browser's local storage instead — which for a public visitor is almost always empty (showing "no parishes found" instead of a real error) and for the admin risked making them think something was saved live when it only existed in their own browser. Both now show a clear "check your connection" message instead.
10. **Replaced the clergy directory placeholders.** The two sample entries were using real stock photos of unrelated strangers captioned with fabricated names ("Rev. John Adeyemi," "Rev. Mary Ojo") and invented ordination years — publishing that as-is would misrepresent real people. Replaced with clearly bracketed placeholder text (`[Clergy Name]`, `[Year]`) and a plain placeholder box instead of a photo, plus an HTML comment reminding you to replace it with real clergy info and photos (with consent) before launch. (Now superseded by the live Firestore version above.)
11. **Marked the domain placeholder** in `sitemap.xml` and `robots.txt` with an explicit comment, since both still point at `https://example.com`.

## Still needs you — can't be done from here

1. **Rotate the Firebase Admin key.** Go to Firebase Console → Project Settings → Service Accounts → generate a new private key, save it locally as `functions/serviceAccountKey.json` (now gitignored), and revoke/delete the old key (ID starting `975f7401...`). Treat the one that was in this zip as burned.
2. **Deploy the updated `firestore.rules`** (`firebase deploy --only firestore:rules`) so the new collections are actually readable/writable in production — the rules file now covers `clergy`, `leadership`, `archdeaconries`, `ministries`, `institutions`, `knowledge`, `documents`, and `downloads` in addition to the original five.
3. **Populate every newly-wired collection** with at least one real entry via the Admin Dashboard — they all start empty (see note above).
4. **Real clergy info and photos** for the Clergy tab — with each person's consent to publish their photo and bio.
5. **Set your real domain** in `sitemap.xml` and `robots.txt` once you have one.
6. **Decide on the parish publishing approach**: `parishes.html` renders live from Firestore, while `scripts/publish_parishes.js` generates separate static HTML files from an export. Both still work, but it's worth deciding whether the static generator is just an SEO nice-to-have for individual parishes or something you actually want to run each time — otherwise the two can quietly drift out of sync.
7. **Run `npm install` inside `/functions`** before deploying, since `node_modules` was removed from this package.

