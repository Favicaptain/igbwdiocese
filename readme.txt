How to Use the Diocese of Igbomina West Website

This site is the official digital archive and knowledge base for the Diocese of Igbomina West. It helps visitors find information about the diocese, its parishes, clergy, leadership, events, church news, sermons, gallery, and contact details.

1. Public pages

- index.html: homepage and main introduction to the Diocese.
- about.html: information about the Diocese, its mission, vision, and history.
- parishes.html: directory of parish profiles. Each card links to parish.html?id=... for that parish's full page.
- parish.html: a single dynamic page that loads and displays whichever parish's id is in the URL. There is only one parish.html file for every parish - it is not duplicated per parish.
- news.html, events.html, sermons.html, gallery.html: content lists, all loaded live from Firestore.
- clergy.html, leadership.html, archdeaconries.html, ministries.html, institutions.html, knowledge.html, documents.html, downloads.html: additional content sections, also loaded live from Firestore.
- contact.html: contact details and a contact form.

2. Admin panel

- admin.html is where you add and manage all content, and (for the Super Admin account only) manage other admins.
- Every content type above has its own tab in the dashboard: add, edit, and delete items directly - changes appear on the public pages immediately, no republishing step required.
- When you save an item with a photo, the site resizes and compresses it in your browser before uploading, so it stays within Firebase's size limits.

3. How the public pages get their data

- Every public page loads its content live from Firebase Firestore, using real-time listeners - if you edit something in Admin, anyone already viewing that public page will see the update within moments, no page refresh needed.
- If a page has no items yet, or Firestore can't be reached, the page shows a clear message rather than fake or stale data.

4. Parish pages specifically

- There is exactly one way parishes are published: parishes.html lists them all, and each one links to parish.html?id=<the parish's Firestore document id>.
- There is no separate static-file generator anymore - previous versions of this project had a script that generated one HTML file per parish, but that has been removed in favor of the single dynamic page, to avoid the two approaches drifting out of sync.

5. Admins

- Only the Super Admin (set up once via functions/setSuperAdmin.js) can add, remove, or manage other admins, from the "Admins" tab in admin.html.
- Every other admin is a Content Admin, scoped to whichever content sections the Super Admin granted them when adding them - they will only see tabs for the sections they can manage.

6. What to do if a page shows no content

- Open admin.html, go to the relevant tab, and add at least one item.
- The public page updates automatically - no need to "publish" or "export" anything.
- If it still doesn't appear, check the browser console for errors and confirm your Firebase config in assets/js/firebase-config.js is correct.

7. Notes for content managers

- Use the Admin panel for every content update - it is the only source of truth for this site.
- Each parish should have a name, location, history, priest(s), service times, and contact information for the best visitor experience.
- This is a static website (plain HTML/CSS/JS) with Firebase as its live backend - there is no build step and no separate server to maintain.
