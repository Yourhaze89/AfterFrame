# AFTERFRAME — Streaming web app (V8 YouTube sync)

A static, responsive app using HTML, CSS, JavaScript and official YouTube embeds. No API key, database, paid server, build process or npm installation is required.

## Update the existing AFTERFRAME site (recommended)

The live project is already published from the main branch of the AfterFrame repository, with the app files inside its `afterframe/` directory. Open that directory in GitHub first. Extract the small V7 GitHub update ZIP and upload its contents **into that existing directory** using Add file → Upload files. Commit the changes. The new files replace the old versions; keep the existing assets folder. GitHub Pages redeploys on commit. Your linked Netlify project should also deploy automatically from main. The official public address is https://watchafterframe.netlify.app/; retain GitHub Pages as a backup. Check the latest deployment on Netlify and GitHub Actions. Open the existing website and refresh after the build succeeds.

The update includes `index.html`, `app.js`, `catalogue.js`, `styles.css`, `sw.js`, `manifest.webmanifest`, and this README. For a brand-new repository, upload the full package including its assets.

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
{ number: 3, title: "Your episode title", synopsis: "A short episode description.", youtubeId: "YOUR_11_CHARACTER_ID", duration: "1:30", publishedAt: "YYYY-MM-DDTHH:MM:SSZ" }
```

Replace the placeholder with the actual 11-character ID from the public YouTube watch or Shorts URL. Add a comma between entries. Never include private or unlisted links without intentionally making them publicly discoverable. Commit your changes to the branch used by Pages. New episodes appear without changing the interface. To replace posters, upload a new image to `assets/` and adjust its path in `catalogue.js`.

The two initial public YouTube uploads were retrieved from the connected AfterFrame channel on December 27, 2026. Episode numbering follows upload order. Gilded Lies is a Plot Twist Studios Original. Two full-length public uploads from its official channel are linked as episodes 1 and 2 (by upload chronology and the earlier release schedule). The 43-second public clip is listed separately under Bonus videos. The Eighteenth Record and Who Lived in Apartment 407? still have no public episodes linked. Series descriptions are editorial summaries. The artwork is taken from the creator's existing artwork. Check that you have the rights to publicly distribute all included assets before publishing.

## Release calendar

Edit the `upcoming` array near the top of `catalogue.js`. The confirmed schedule is Gilded Lies Episode 3 and The Eighteenth Record premiere on December 28, 2026, and the next episode of The Popularity Game on December 30, 2026 (all Eastern time). Keep `date: null` until a date is confirmed; set an ISO date such as `"2027-01-15"` only when officially announced. The app sorts confirmed dates chronologically, displays Tomorrow / Scheduled today, and flags past dates whose public video links are still pending. The status uses Toronto local time, including daylight saving, and updates on the open home/schedule pages. Once the corresponding episode number is added to the public catalogue, its scheduled card automatically disappears and the episode appears in the published release history. Dates alone never make an unverified video playable. Add the real public YouTube video ID in the relevant show's episodes list once it goes live, then commit to main. V8 can retrieve marked public uploads using the separate GitHub Actions episode feed.

## Local preview

You can open `index.html` directly in a web browser to preview the catalogue. Embedded video playback and installing the app work best when served over HTTPS (e.g. GitHub Pages). If Python is installed, from inside the extracted folder run `python -m http.server 8080` and visit http://localhost:8080.

## Features & limits

- Original magenta-to-coral film-strip monogram and cinematic midnight-purple design.
- Seven-second cinematic animated intro on opening, using a fresh original cinematic sting. It starts muted to respect browser autoplay policies. Tap Sound on to restart and hear the full intro; tap Skip intro to go straight to the catalogue. The intro is skipped for visitors with reduced-motion preferences. The alternate standalone intros use the creator’s supplied original soundtrack; confirm rights before sharing those publicly.
- Automatic, pausable featured-series carousel; responsive mobile/desktop browsing, series pages, search and studio/genre filters.
- Dedicated vertically scroll-snapping drama feed for public episodes and bonus videos. Only the selected video loads when Play is pressed; navigating to another item removes the previous player.
- Separate AFTERFRAME Originals and Plot Twist Studios collections, published release history and TBA upcoming schedule.
- Subtle page/card transitions respect reduced-motion preferences.
- Prominent install button uses the browser's PWA installation prompt when available and shows manual installation instructions otherwise.
- My List, recently opened episodes, saved playback position and completion are stored locally on each browser/origin. Continue Watching displays a real progress bar when the YouTube IFrame Player API reports playback; users can resume or clear history from My List. A separate Up Next panel highlights the next available episode after completion; playback starts only on a viewer action. No accounts, synced watch history or operator analytics.
- Episode switching uses previous/next controls. On touch devices, swipe vertically over the episode controls to change episodes. YouTube keeps its own native player and gestures.
- Install from Chrome/Edge when available; on iPhone/iPad use Safari's Share → Add to Home Screen. The service worker caches the app and artwork for offline browsing. Video playback still requires Internet access.
- GitHub Pages hosts the static app; YouTube streams the videos with its own availability, ads and embedding rules. The no-cookie embed loads only when a viewer presses Play; YouTube may still process viewer information.
- No direct video uploads, payments, login, or server-side storage.
- If you make substantial changes to the offline assets later, update CACHE in sw.js to a new version (e.g., afterframe-v7).

Official GitHub Pages setup documentation: https://docs.github.com/en/pages/getting-started-with-github-pages/creating-a-github-pages-site


## V6 launch features

- Continue Watching saves verified position and completed status locally as the embedded player reports progress. Reloading or returning on the same browser and host preserves progress. Browsers may block the API, embeds or autoplay; the official YouTube link remains available.
- Up Next offers the next released episode on a button; no auto-advance without a viewer action. New Episode labels apply to confirmed publication dates within the last 14 days. Featured Now is an editorial selection, not a claim about viewer popularity or platform analytics.
- Share links use the official Netlify address and deep link to the selected episode or series. Browser share and copy options vary by device.
- Feedback & Privacy links to official studio YouTube channels; no personal information is collected by an AFTERFRAME feedback form. YouTube comments may be public.
- Configure an official trailer only after the public YouTube upload: add `trailers: [{number:"trailer-1",title:"Official trailer",youtubeId:"VIDEO_ID_HERE",duration:"0:24"}]` to a series, using the actual 11-character video ID. A Trailers shelf appears when valid trailers are available. The separate app launch trailer is ready to publish on YouTube; once published, set `appTrailer: {youtubeId:"VIDEO_ID_HERE"}` in catalogue.js to show it on the home page. The MP4 is not bundled into the app to avoid duplicate video hosting and unnecessary bandwidth.

## Before public launch

- Confirm https://watchafterframe.netlify.app/ is publicly accessible in a private browser window.
- On a phone and desktop, test the opening animation, episode playback, progress saving and resume, next episode, share links, schedule and app installation. If an embed is blocked, use the official YouTube link.
- Confirm Westbridge High is correct, Gilded Lies remains credited to Plot Twist Studios, and unannounced release dates remain TBA. Add only public episode and trailer links you have permission to feature.
- Verify the Netlify free usage allowance and keep GitHub Pages available as a backup. Watch history on the old GitHub Pages address does not transfer to the new Netlify address.

## V8 — Automatic YouTube episode synchronization

The production app reads a public JSON snapshot from the repository's separate
`afterframe-episode-feed` branch. GitHub Actions checks official AFTERFRAME and
Plot Twist Studios public upload feeds twice an hour, only commits new data when
needed, and never modifies main, artwork, or website files. This avoids production
deploys for episode changes when Netlify branch deploys are disabled (the default).
The app reads the new data on launch; when browsing non-playback pages, it refreshes
every five minutes and on returning to the tab. The manually maintained catalogue
always takes precedence. If the feed is unavailable, the app uses its last cached
snapshot and built-in episodes.

**One-time setup**: upload the V8 app update files inside `afterframe/`. In the
repository root, create `.github/workflows/afterframe-sync.yml` with the supplied
workflow and commit to main. Under Actions → AFTERFRAME YouTube Sync, click
Run workflow for main. The first successful run creates the data branch. Check
that GitHub's Actions tab shows a successful run. No API key or login credentials
are required by the automation; it uses the workflow's repository-scoped token.
Do not enable production deployments for the data branch.

**Every new episode**: place one exact marker on its own line near the start of
the YouTube description. Keep your own attention-grabbing title and other text.
Only add this marker to actual full episodes that you intend to make public, not
trailers, clips or bonus videos.

```
AFTERFRAME_EPISODE: gilded-lies/3
AFTERFRAME_EPISODE: eighteenth-record/1
AFTERFRAME_EPISODE: popularity-game/3
```

Use the corresponding single line per episode, increasing its number for later
episodes. The Apartment 407 slug is `apartment-407`. The marker is visible in the
public video description. The workflow never reads private YouTube Studio data.
It verifies channel identity, validates IDs, ignores duplicate/conflicting markers,
honors announced release days, and stores the public title and publication time.
Video duration is not fabricated when the feed does not include it. Public
premieres may appear in a feed before their playback begins, so YouTube's own
player controls availability. Feed updates and GitHub scheduled runs can be delayed;
the site does not promise an exact minute. If GitHub disables scheduled workflows
after inactivity, re-enable them in Actions. If a previously public episode is
later removed or made private, add the video ID to `syncExcludedVideoIds` in
catalogue.js and run the workflow again (the exclusion also takes effect in the
app after redeploy). Do not remove the data branch.
