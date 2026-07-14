# Deploying to GitHub Pages

I can't push to your GitHub account directly, but everything in this project is ready to go — here's the exact sequence.

## 1. Create the GitHub repository

Go to github.com → New repository. Name it whatever you like (e.g. `diocese-website`). Public or private both work with GitHub Pages (private repos need GitHub Pro/Team/Enterprise for Pages; public is free).

## 2. Push this project to it

From inside this project folder:

```bash
git init
git add .
git commit -m "Initial site"
git branch -M main
git remote add origin https://github.com/YOUR-USERNAME/YOUR-REPO.git
git push -u origin main
```

## 3. Enable GitHub Pages

In your repo on GitHub: **Settings → Pages** → under "Build and deployment", set Source to **Deploy from a branch**, Branch to **main** and folder to **/ (root)** → Save.

GitHub will give you the live URL, typically:
```
https://YOUR-USERNAME.github.io/YOUR-REPO/
```
(unless your repo is literally named `YOUR-USERNAME.github.io`, in which case it's `https://YOUR-USERNAME.github.io/` with no subpath).

## 4. Update the placeholder domain everywhere

This project uses `https://example.com` as a placeholder in every SEO tag (canonical links, Open Graph tags, `sitemap.xml`, `robots.txt`) so it was obvious what needed to change. Once you know your real GitHub Pages URL (or a custom domain, if you set one up — see step 6), replace it in one shot:

```bash
grep -rl "example.com" --include="*.html" --include="*.xml" --include="*.txt" . | \
  xargs sed -i 's#https://example.com#https://YOUR-USERNAME.github.io/YOUR-REPO#g'
```

(On macOS, `sed -i ''` instead of `sed -i` — the empty string after `-i` is required there.)

## 5. Point the Admin panel at your Netlify function

Separately from GitHub Pages, deploy this same project folder to Netlify too (drag-and-drop the whole folder at app.netlify.com, or connect the repo) — `netlify.toml` is already set up to only run the `manage-admin` function from it, not duplicate your public site. Once deployed, Netlify gives you a URL like `https://something-random.netlify.app`. Open `assets/js/admin.js` and replace:

```js
const MANAGE_ADMIN_ENDPOINT = 'https://YOUR-NETLIFY-SITE.netlify.app/.netlify/functions/manage-admin';
```

with your actual Netlify site's URL. Then re-push to GitHub (`git add`, `commit`, `push`) so the live site picks up the change.

Don't forget to also add the `FIREBASE_SERVICE_ACCOUNT_JSON` environment variable in that Netlify site's settings (see `CHANGES-AND-TODO.md` for details) — without it, the Admins tab won't work.

## 6. Optional: custom domain

If you'd rather use your own domain (e.g. `www.igbominawest.org`) instead of the `github.io` address: add a `CNAME` file at the project root containing just your domain name, point your domain's DNS to GitHub Pages (an `A` record to GitHub's IPs, or a `CNAME` record if using a subdomain), and set it in Settings → Pages → Custom domain. Then use that domain instead of the `github.io` one in step 4.

## 7. Confirm it worked

Visit your Pages URL. You should see the homepage load, with News/Events/etc. showing "No items found" until you add content via `admin.html` (which will be at `https://YOUR-USERNAME.github.io/YOUR-REPO/admin.html`).
