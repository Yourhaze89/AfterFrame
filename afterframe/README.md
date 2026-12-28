# AFTERFRAME — Streaming web app (V4 dynamic intro and partner series)

A static, responsive app using HTML, CSS, JavaScript and official YouTube embeds. No API key, database, paid server, build process or npm installation is required.

## Publish with GitHub Pages for free

1. Create or sign in to your GitHub account at https://github.com.
2. Create a new **public** repository called `afterframe`. Keep the repository free of passwords and other private information. The source and artwork you upload will be publicly accessible.
3. Extract the downloaded archive. Open the extracted `afterframe` folder. Upload **its contents**, including `index.html`, `app.js`, `catalogue.js`, `styles.css`, `sw.js`, `manifest.webmanifest`, and the entire `assets` folder, to the root of the repository (not a nested folder). On the GitHub repository page, use **Add file → Upload files**, then drag in these files and folder. Commit the upload to your main branch.
4. On the repository, select **Settings → Pages**. Under Build and deployment, choose **Deploy from a branch**. Select **main** and **/(root)**, then click **Save**.
5. Wait for the Pages deployment to complete. GitHub will show the public URL in Settings → Pages, commonly `https://YOUR-USERNAME.github.io/afterframe/`.
6. Open the live URL and test each episode. If YouTube blocks an embedded video, the app offers an official YouTube watch link.

## Add episodes after release

Open `catalogue.js` in GitHub and click the pencil icon to edit. Inside the desired show's `episodes` list, add or update an entry:

```js
{ number: 3, title: "Your episode title", synopsis: "A short episode description.", youtubeId: "YOUR_11_CHARACTER_ID", duration: "1:30" }
```

Replace the placeholder with the actual 11-character ID from the public YouTube watch or Shorts URL. Add a comma between entries. Never include private or unlisted links without intentionally making them publicly discoverable. Commit your changes to the branch used by Pages. New episodes appear without changing the interface. To replace posters, upload a new image to `assets/` and adjust its path in `catalogue.js`.

The two initial public YouTube uploads were retrieved from the connected AfterFrame channel on December 27, 2026. Episode numbering follows upload order. Gilded Lies is a Plot Twist Studios Original. Two full-length public uploads from its official channel are linked as episodes 1 and 2 (by upload chronology and the earlier release schedule). The 43-second public clip is listed separately under Bonus videos. The Eighteenth Record and Who Lived in Apartment 407? still have no public episodes linked. Series descriptions are editorial summaries. The artwork is taken from the creator's existing artwork. Check that you have the rights to publicly distribute all included assets before publishing.

## Local preview

You can open `index.html` directly in a web browser to preview the catalogue. Embedded video playback and installing the app work best when served over HTTPS (e.g. GitHub Pages). If Python is installed, from inside the extracted folder run `python -m http.server 8080` and visit http://localhost:8080.

## Features & limits

- Original magenta-to-coral film-strip monogram and cinematic midnight-purple design.
- Seven-second cinematic animated intro on opening, using a fresh original cinematic sting. It starts muted to respect browser autoplay policies. Tap Sound on to restart and hear the full intro; tap Skip intro to go straight to the catalogue. The intro is skipped for visitors with reduced-motion preferences. The alternate standalone intros use the creator’s supplied original soundtrack; confirm rights before sharing those publicly.
- Mobile/desktop browsing, series pages, search, genre filters and vertical episode player.
- My List and recently opened episodes are stored locally on each device. No accounts, synced watch history, or individual viewing analytics.
- Episode switching uses previous/next controls. On touch devices, swipe vertically over the episode controls to change episodes. YouTube keeps its own native player and gestures.
- Install from Chrome/Edge when available; on iPhone/iPad use Safari's Share → Add to Home Screen. The service worker caches the app and artwork for offline browsing. Video playback still requires Internet access.
- GitHub Pages hosts the static app; YouTube streams the videos with its own availability, ads and embedding rules. The no-cookie embed loads only when a viewer presses Play; YouTube may still process viewer information.
- No direct video uploads, payments, login, or server-side storage.
- If you make substantial changes to the offline assets later, update CACHE in sw.js to a new version (e.g., afterframe-v2).

Official GitHub Pages setup documentation: https://docs.github.com/en/pages/getting-started-with-github-pages/creating-a-github-pages-site
