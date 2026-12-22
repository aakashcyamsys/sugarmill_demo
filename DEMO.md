# Sugar Mill Solution

Run `npm run dev` and log in to the existing dashboard. Select **Alerts** in the Operations menu. This tab contains four simulated incidents. Filter by godown and select an image to review or acknowledge the incident. Status changes stay in the browser tab and never update plant records.

Build the dashboard with `npm run build`. The dashboard uses its existing authentication and backend.

## Offline preview

Open `Sugar-Mill-Solution.html` directly in a browser to start on **Overview → Today**. Open **Count Log** to see daily bag counts for the last seven operating days, split by shift. Choose production or any of the 11 cameras and compare today with a previous day. Each operating day starts at 6 AM IST. The demo starts at zero on every page load and adds one simulated bag per second. A bag reaches the C5 merge after two seconds and a godown after five seconds. C9 stays at zero for all seven days because the Route B clip shows an empty belt. Switching tabs keeps the count running. Refreshing resets the current session and leaves the six completed days intact.

Choose **Last 7 days** to include the six completed days. The counts in the plant flow, godowns, reconciliation and hourly event history come from the same sample data. The file runs without a server. Live camera feeds and PDF reports require the connected dashboard. Rebuild this file with `npm run standalone` after source changes.

## Optional local recordings and replay

The public source includes four generated alert images. Without the private files listed in `demo-assets.mjs`, the demo uses those images and leaves the camera previews empty. To enable replay locally, place the complete set of MP4 and WebP files in `demo-media/` before starting the demo or building the standalone file.

Open **Live Cameras → Clips** in the offline file or use `npm run demo` for a local preview. The full-length recordings use muted H.264 copies in `demo-media/`. C8 and C10 share a video because the supplied files are identical. Camera IDs without recordings remain available under **All**. The standalone HTML contains the footage, so share it only with people who should see those recordings.

Select an alert to loop seven seconds around the marked clip time. **Show original** removes all markings and effects. **View camera** opens the full recording at the marked time. These examples are scripted. No detection model runs in the browser.

| Camera | Clip time | Scenario |
| --- | --- | --- |
| C3 | 00:55 | Helmet check at the bagging machine |
| C1 | 00:38 | Worker within an example restricted area |
| C10 | 00:10 | Simulated flame overlay |
| C8 | 00:33 | Simulated smoke overlay |
| C9 | 00:33 | Gap in bag flow on the Godown 2 Route B conveyor |

The C6 Godown 1 example retains a sample still because no C6 recording was supplied. The normal connected build excludes the recordings and retains the existing live streams and four sample alert images.

## Image assets

The built-in OpenAI image generator created a contact sheet. The four individual views were cropped and saved as WebP files in `public/demo/`. The app draws the detection boxes and camera tags separately.

### Alert prompt

Files include `ppe.webp`, `restricted.webp`, `fire.webp` and `smoke.webp`.

> Create a photorealistic 2 by 2 contact sheet, landscape 3:2 canvas, divided exactly into 4 equal rectangular photographs. Photographs touch at the midlines with absolutely no borders or gutters, no writing or graphics. Four separate industrial safety incidents as seen in high-quality sharp color factory security camera images inside an Indian sugar mill warehouse. Realistic warehouse lighting with daylight, industrial yellow railings and steel blue machinery, concrete floors, white stacked sugar sacks. Each photo needs its main subject centered in the middle 55% of the frame for a wide crop. Top left: medium close view of a male Indian worker, visible waist up from behind in three-quarter view near center, wearing bright orange safety vest with reflective strips over blue work shirt, black hair clearly visible WITHOUT a helmet on his head, facing industrial conveyors with yellow railings. Top right: high angled security camera view down onto a single full body worker in bright yellow hardhat, navy uniform walking across yellow and black striped lines within a clearly marked restricted safety zone on concrete floor, flanked by industrial equipment and yellow railing. Bottom left: very clear bright orange flames and charcoal grey smoke on a stack of wooden pallets in middle ground in front of tall stacks of white sugar sacks in a warehouse, no person. Bottom right: a localized, very obvious thick light grey smoke cloud rising from behind a stack of white sugar sacks on wooden pallets, centered against a darker industrial warehouse background of steel beams, no flame at all. No text, no boxes, no timestamp, no labels, no people in bottom photos. Render the photos edge to edge, distinct, convincingly photographic.
