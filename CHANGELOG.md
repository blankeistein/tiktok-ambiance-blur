# Changelog

## 1.3.7
- Fix: full-page mode now also fills the video overlay that opens when a
  video is clicked from a profile or Explore. That overlay is a dialog,
  which panel detection used to skip entirely, so its solid backdrop and
  comments panel hid the blur.
- Fix: nested sidebar panels are no longer darkened twice, and the login
  popup stays solid.

## 1.3.6
- Fix: the sidebar no longer turns black while scrolling the feed. In
  full-page mode a video change now only swaps the blur's source instead
  of removing and re-applying the whole effect, and short gaps without a
  video no longer drop it.
- The popup footer shows the installed version.

## 1.3.5
- Fix: full-page mode now stays full-page on the home feed. TikTok moves
  the same `<video>` element into the next card while scrolling, and the
  new card's solid background used to hide the blur. The video's wrappers
  are now re-checked continuously.
- Fix: the narrow icon-only sidebar, player backgrounds drawn with
  `::before`/`::after`, and blur layers behind the video no longer cover
  the full-page blur.
- Full-page blur no longer darkens toward the edges of the window.
- Fix: changing Coverage or Enabled in the popup is saved immediately, so
  closing the popup right away can no longer lose the change.

## 1.3.4
- Fix: full-page mode now reaches the left sidebar too. Panel detection
  scans every element in the body, understands solid backgrounds drawn
  as gradients or via `::before`/`::after` pseudo-elements, and panels
  are more transparent (dark 28% / light 35%) so the ambient blur reads
  as truly full-page.

## 1.3.3
- Fix: the comments panel now turns semi-transparent in full-page mode.
  Panel detection previously only looked at siblings of the video's
  ancestors, so a solid comments background nested deeper in the page
  was missed. Detection now scans all large panels on the page
  (including the comments header and input bar) and understands both
  legacy and modern `rgb()` color syntax.

## 1.3.2
- Fix: the ambient blur now sits truly behind everything. In full-page
  mode the canvas lives outside `<body>` (full-screen, fixed) and the
  body is isolated into its own stacking context, so no page text —
  including TikTok elements with negative z-index — can be covered by
  the blur. Video-area mode gets the same treatment inside its
  container (canvas z-index -1 + isolation).

## 1.3.1
- Fix: popup settings are now batched and throttled before writing to
  `chrome.storage.sync` (quota: 120 writes/minute). Dragging a slider
  previously wrote on every input event, which could exhaust the quota
  and silently stop settings from saving.

## 1.3.0
- Wider popup (340px); all popup text in English.

## 1.2.1
- Footer shows only `@blankeistein`; English README added
  (Indonesian version kept as `README.id.md`).

## 1.2.0
- Added GitHub link (`@blankeistein`) to the popup footer and as the
  extension homepage.

## 1.1.1
- Fix: the Enabled toggle switch is now clickable (it previously only
  responded to clicks on its label text).

## 1.1.0
- Full-page coverage mode (default): the blur fills the whole page,
  with large panels made semi-transparent. Video-area mode remains
  available in the popup.

## 1.0.0
- Initial release: blurred mirror of the playing video fills the black
  bars around portrait TikTok videos, with blur, brightness, and
  saturation controls.
