# Kolej Rasikh — website files

One folder for the whole site. Every page shares one save system
(`shared/rasikh.js`), so the pupil's name, progress, scores and badges
follow them from page to page.

```
kolej-rasikh/
├── index.html          ← page links (for you, not pupils)
├── shared/rasikh.js    ← the save system (the ONLY file you edit)
├── intro/              ← Main Gate
├── admissions/         ← Admissions Office
├── town/               ← Rasikh Town
├── knowledge/          ← Knowledge Hall (Uwais’s 3D Museum of Cool Jobs)
├── shared/lib/         ← three.js 3D library + GSAP (hosted with your site)
└── google-sheet/Code.gs  ← for later (scores to Google Sheets)
```

## 1. Put it on GitHub Pages
1. On github.com, click **+ → New repository**. Name it `kolej-rasikh`, choose **Public**, then **Create repository**.
2. Click **uploading an existing file**. Drag **everything inside** this folder
   (`index.html`, `shared`, `intro`, `admissions`, `town`, `google-sheet`, `README.md`) into the box.
   Wait for all files to finish, then **Commit changes**.
3. Go to **Settings → Pages**. Under *Branch*, choose **main** and **/(root)**, then **Save**.
4. Wait 1–2 minutes. Your site is at `https://YOUR-USERNAME.github.io/kolej-rasikh/`.
   Open it: you should see the list of page links.

## 2. Put the pages in Google Sites
For each page (Main Gate, Admissions Office, Rasikh Town, Knowledge Hall):
1. Delete the old embed box (the one made with *Embed code*).
2. **Insert → Embed → By URL**, paste the page link, for example
   `https://YOUR-USERNAME.github.io/kolej-rasikh/town/`
3. Choose **Whole page**, click **Insert**, then drag the box to full width and make it tall.

## 3. Test that the pages are connected
Open your published Google Site. Make a student card in the Admissions Office,
then open Rasikh Town. Arjuna should already know your name. ✅

## 4. Link the "Next stop" buttons (once)
1. Copy each Google Sites page address (from the published site).
2. On GitHub, open `shared/rasikh.js`, click the ✏️ pencil, and paste each
   address between the quotes in `pages: { … }`. Click **Commit changes**.
Every page's "Next stop" button now works. Do this again whenever you add a page.

## Later: scores to Google Sheets
See `google-sheet/Code.gs` (we will do this together at the Examination Hall).
