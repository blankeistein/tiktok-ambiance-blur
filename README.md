# TikTok Ambient Blur

A Chrome extension that turns TikTok's plain black background (web/desktop)
into a soft, blurred mirror of the video itself — an ambient mode for TikTok,
similar to YouTube's ambient mode.

By default the blur fills the **whole page**, including behind the sidebar,
header, and comments panel (those panels turn semi-transparent so text stays
readable). You can switch to **video area** mode in the popup if you only want
the black bars around the video filled.

> 🇮🇩 Versi Bahasa Indonesia: [README.id.md](README.id.md)

## Installation (Load unpacked)

This extension is not on the Chrome Web Store, so it is installed manually:

1. Download this repository (**Code → Download ZIP**) and unzip it to any
   folder (for example `Documents\tiktok-ambient-blur`), or clone it:
   `git clone https://github.com/blankeistein/tiktok-ambiance-blur.git`
   Keep this folder where it is — Chrome loads the extension from it,
   so don't delete or move it while the extension is in use.
2. Open Chrome and go to `chrome://extensions`.
3. Turn on **Developer mode** (toggle in the top-right corner).
4. Click **Load unpacked** and select the unzipped folder
   (the one containing `manifest.json`).
5. Open or refresh a TikTok tab. The background immediately turns into a
   blurred mirror that follows the playing video.

## Updating

Pull the latest changes (`git pull`) or replace the contents of the existing
extension folder with a fresh download (same folder), then click the
**reload** icon on the TikTok Ambient Blur card at `chrome://extensions`
and refresh your TikTok tab.

## Settings

Click the extension icon in the Chrome toolbar:

- **Enabled** — turn the effect on or off.
- **Coverage** — *Full page* (default): the blur fills the entire page and
  large panels such as the sidebar and comments become semi-transparent.
  *Video area*: the blur only fills the black bars around the video.
- **Blur** — how blurry the background is (10–140px, default 70px).
- **Brightness** — default 80%, so the main video stays in focus.
- **Saturation** — default 130%, for more vivid colors.

Changes apply immediately, no refresh needed.

## How it works

A content script finds the currently playing video and draws its frames to a
small `<canvas>` (256px wide) placed behind the page, blurred with a CSS
filter. There is no second video download and the performance cost is minimal.
When the video changes (scrolling the For You feed, opening another video),
the background follows automatically.

## Privacy

The extension collects no data. It only runs on `tiktok.com`, mirrors video
frames locally inside your own browser, and stores your settings with Chrome's
storage API. It makes no network requests of its own and contains no
analytics or tracking code.

## Troubleshooting

- **The background doesn't change** — refresh the TikTok tab after installing,
  and make sure the **Enabled** toggle in the popup is on.
- **The effect breaks after a TikTok layout update** — the extension doesn't
  depend on TikTok's class names, but if the layout changes drastically, the
  container lookup in `content.js` (`findContainer` / `scanPanels`) may need
  adjusting.
- **Uninstalling** — remove it from `chrome://extensions`, then delete the
  folder.

## Author

[@blankeistein](https://github.com/blankeistein)

---

*Independent project, not affiliated with, endorsed by, or sponsored by
TikTok or ByteDance.*
