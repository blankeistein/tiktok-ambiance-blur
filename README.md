# TikTok Ambient Blur

A Chrome extension that turns TikTok's plain black background (web/desktop)
into a soft, blurred mirror of the video itself — an ambient mode for TikTok,
similar to YouTube's ambient mode.

By default the blur fills the **whole page**, including behind the sidebar,
header, and comments panel (those panels turn semi-transparent so text stays
readable). You can switch to **video area** mode in the popup if you only want
the black bars around the video filled.

> 🇮🇩 Versi Bahasa Indonesia: [README.id.md](README.id.md)

## Installation

This extension is not on the Chrome Web Store, so it is installed manually:

1. Download **[tiktok-ambient-blur.zip](https://github.com/blankeistein/tiktok-ambiance-blur/releases/latest/download/tiktok-ambient-blur.zip)**
   from the latest release. Older versions are on the
   [Releases page](https://github.com/blankeistein/tiktok-ambiance-blur/releases).
2. Unzip it. You get a `tiktok-ambient-blur` folder; put it somewhere
   permanent (for example `Documents`). Chrome loads the extension from this
   folder, so don't delete or move it while the extension is in use.
3. Open Chrome and go to `chrome://extensions`.
4. Turn on **Developer mode** (toggle in the top-right corner).
5. Click **Load unpacked** and select the `tiktok-ambient-blur` folder
   (the one containing `manifest.json`).
6. Open or refresh a TikTok tab. The background turns into a blurred mirror
   that follows the playing video.

<details>
<summary>Install from source with git</summary>

```bash
git clone https://github.com/blankeistein/tiktok-ambiance-blur.git
```

Then follow steps 3–6 and select the cloned folder. To update, run `git pull`
and continue from step 2 below.

</details>

## Updating

Chrome does not update manually installed extensions by itself.

1. Download the [latest ZIP](https://github.com/blankeistein/tiktok-ambiance-blur/releases/latest/download/tiktok-ambient-blur.zip)
   and replace the contents of your existing `tiktok-ambient-blur` folder.
   Keeping the same folder keeps your settings.
2. At `chrome://extensions`, click the **reload** icon on the TikTok Ambient
   Blur card.
3. Refresh your TikTok tab.
4. Check the version number at the bottom of the extension popup.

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

## Releasing

1. Bump `version` in `manifest.json`.
2. Add a `## x.y.z` section with the same version to `CHANGELOG.md`.
3. Push or merge to `main`.

The [Release workflow](.github/workflows/release.yml) then builds the ZIP and
publishes release `vx.y.z` with those changelog notes. Versions that are
already released are skipped.

## Author

[@blankeistein](https://github.com/blankeistein)

---

*Independent project, not affiliated with, endorsed by, or sponsored by
TikTok or ByteDance.*
