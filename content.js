(() => {
  "use strict";
  if (window.__tiktokAmbientBlurLoaded) return;
  window.__tiktokAmbientBlurLoaded = true;

  // mode: "full" = blur memenuhi satu halaman, "video" = area video saja.
  const DEFAULTS = { enabled: true, mode: "full", blur: 70, brightness: 80, saturation: 130 };
  let settings = { ...DEFAULTS };

  let canvas = null;
  let ctx = null;
  let currentVideo = null;
  let currentContainer = null;
  let currentMode = null;
  let frameCallbackId = null;
  let rafId = null;
  let lastDrawAt = 0;
  let lastPanelScanAt = 0;
  let panelStyleEl = null;
  const markedPanels = new Set();
  // Panel yang diberi warna semi-transparan (bukan transparan total).
  let tintedPanels = new WeakSet();
  let checkTimer = null;
  let videoMissingSince = null;
  // Saat scroll sering ada jeda tanpa video; efek dipertahankan selama ini.
  const VIDEO_GAP_MS = 2500;

  // Inline style asli elemen yang kita ubah, supaya bisa dikembalikan persis
  // saat extension dimatikan / video berganti / mode diganti.
  const touched = new Map(); // el -> Map(prop -> {value, priority})

  function setStyle(el, prop, value) {
    if (!touched.has(el)) touched.set(el, new Map());
    const props = touched.get(el);
    if (!props.has(prop)) {
      props.set(prop, {
        value: el.style.getPropertyValue(prop),
        priority: el.style.getPropertyPriority(prop),
      });
    }
    el.style.setProperty(prop, value, "important");
  }

  function restoreStyles() {
    for (const [el, props] of touched) {
      for (const [prop, original] of props) {
        if (original.value) {
          el.style.setProperty(prop, original.value, original.priority);
        } else {
          el.style.removeProperty(prop);
        }
      }
    }
    touched.clear();
  }

  function applyFilter() {
    if (!canvas) return;
    canvas.style.filter =
      `blur(${settings.blur}px) brightness(${settings.brightness}%) ` +
      `saturate(${settings.saturation}%)`;
    if (currentMode === "full") {
      // Blur memudar di tepi canvas; lebihkan ke luar layar supaya pinggir
      // halaman tidak ikut menggelap.
      const bleed = settings.blur * 2;
      canvas.style.inset = `${-bleed}px`;
      canvas.style.width = `calc(100vw + ${bleed * 2}px)`;
      canvas.style.height = `calc(100vh + ${bleed * 2}px)`;
    }
  }

  // Video yang paling layak jadi sumber background: paling besar terlihat
  // di viewport, diutamakan yang sedang play.
  function pickVideo() {
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    let best = null;
    let bestScore = 0;
    for (const video of document.querySelectorAll("video")) {
      const r = video.getBoundingClientRect();
      if (r.width < 200 || r.height < 200) continue;
      const visibleW = Math.max(0, Math.min(r.right, vw) - Math.max(r.left, 0));
      const visibleH = Math.max(0, Math.min(r.bottom, vh) - Math.max(r.top, 0));
      if (visibleW < r.width * 0.5 || visibleH < r.height * 0.5) continue;
      let score = visibleW * visibleH;
      if (!video.paused && !video.ended) score *= 1.6;
      // Bonus kalau pusat video dekat pusat layar (feed FYP).
      const dx = (r.left + r.width / 2 - vw / 2) / vw;
      const dy = (r.top + r.height / 2 - vh / 2) / vh;
      score *= 1 - Math.min(0.5, Math.hypot(dx, dy));
      if (score > bestScore) {
        bestScore = score;
        best = video;
      }
    }
    return best;
  }

  // Mode "video": cari wadah area video (letterbox hitamnya) — ancestor
  // pertama yang cukup lebar dibanding videonya, tidak lebih tinggi dari
  // viewport, dan bukan scroller (supaya canvas tidak ikut tergeser).
  function findContainer(video) {
    const vr = video.getBoundingClientRect();
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const wideEnough = Math.max(vr.width * 1.35, vw * 0.5);
    let firstWider = null;
    let el = video.parentElement;
    while (el && el !== document.body) {
      const r = el.getBoundingClientRect();
      const scrollable = el.scrollHeight > el.clientHeight + 8;
      if (
        r.width > 0 &&
        r.height >= vr.height * 0.9 &&
        r.height <= vh * 1.15 &&
        !scrollable
      ) {
        if (!firstWider && r.width >= vr.width * 1.15) firstWider = el;
        if (r.width >= wideEnough) return el;
      }
      el = el.parentElement;
    }
    return firstWider || video.parentElement;
  }

  const DIALOG = '[role="dialog"], [aria-modal="true"]';

  // Mode "full": biasanya canvas di belakang <body>. Tapi video yang diklik
  // dari profil/explore dibuka TikTok di overlay fixed selayar penuh; di
  // situ canvas ditaruh di dalam overlay-nya, supaya halaman di belakang
  // overlay tidak ikut tembus kelihatan.
  function findFullHost(video) {
    let host = document.body;
    for (let el = video.parentElement; el && el !== document.body; el = el.parentElement) {
      const r = el.getBoundingClientRect();
      if (r.width >= window.innerWidth * 0.9 && r.height >= window.innerHeight * 0.9 &&
          getComputedStyle(el).position === "fixed") {
        host = el;
      }
    }
    return host;
  }

  // Popup (login, captcha, menu) harus tetap solid, kecuali dialog yang
  // berisi video itu sendiri. Pembungkus popup juga dihitung popup.
  function isPopup(panel, video) {
    const dialog = panel.closest(DIALOG);
    if (dialog) return !dialog.contains(video);
    return panel.querySelector(DIALOG) !== null;
  }

  function insideTintedPanel(panel, r) {
    for (let el = panel.parentElement; el; el = el.parentElement) {
      if (!tintedPanels.has(el)) continue;
      const pr = el.getBoundingClientRect();
      return r.left >= pr.left - 1 && r.right <= pr.right + 1 &&
        r.top >= pr.top - 1 && r.bottom <= pr.bottom + 1;
    }
    return false;
  }

  // Mode "full": panel besar (sidebar, header, kolom komentar) yang
  // background-nya solid dibuat semi-transparan, supaya blur di belakangnya
  // kelihatan tapi teksnya tetap terbaca.
  //
  // Pemindaian ke semua elemen di body: background solid sidebar/komentar
  // bisa berada di lapisan dalam, berupa gradient, atau di pseudo-element
  // ::before/::after (yang terakhir ditangani stylesheet kecil di attach()
  // lewat atribut data-ambient-blur-panel). Filter ukuran dulu (murah),
  // baru getComputedStyle untuk yang lolos; dibatasi tiap 2 detik.
  function parseColors(str) {
    const colors = [];
    const re = /rgba?\((\d+)[,\s]+(\d+)[,\s]+(\d+)(?:\s*[,/]\s*([\d.]+%?))?\)/g;
    let m;
    while ((m = re.exec(str || "")) !== null) {
      let alpha = m[4] === undefined ? 1 : Number(m[4].replace("%", ""));
      if (m[4]?.includes("%")) alpha /= 100;
      colors.push({ r: +m[1], g: +m[2], b: +m[3], alpha });
    }
    return colors;
  }

  function hasSolidPseudo(el) {
    return ["::before", "::after"].some((pseudo) => {
      const cs = getComputedStyle(el, pseudo);
      if (!cs.content || cs.content === "none") return false;
      const color = parseColors(cs.backgroundColor)[0];
      return Boolean(color && color.alpha >= 0.9);
    });
  }

  // Semua lapisan pembungkus video sampai body dibuat transparan, kalau
  // tidak background solid-nya menutupi canvas di belakang. Dipanggil di
  // setiap check(), bukan sekali saja: di beranda TikTok memindahkan elemen
  // <video> yang sama ke kartu berikutnya saat scroll, jadi pembungkusnya
  // berganti walaupun videonya tetap. Mengembalikan true kalau ada
  // pembungkus baru.
  function clearAncestors(video) {
    let changed = false;
    for (let el = video.parentElement; el; el = el.parentElement) {
      if (!touched.get(el)?.has("background")) {
        changed = true;
        setStyle(el, "background", "transparent");
        if (hasSolidPseudo(el)) {
          el.setAttribute("data-ambient-blur-panel", "1");
          markedPanels.add(el);
        }
      }
      if (el === document.body) break;
    }
    return changed;
  }

  // Elemen yang sudah dibuang TikTok tidak perlu diingat lagi. Mengembalikan
  // true kalau ada yang dibuang: penggantinya mungkin perlu dipindai.
  function forgetRemovedElements() {
    let removed = false;
    for (const el of touched.keys()) {
      if (el.isConnected) continue;
      touched.delete(el);
      removed = true;
    }
    for (const el of markedPanels) if (!el.isConnected) markedPanels.delete(el);
    return removed;
  }

  function scanPanels(video) {
    lastPanelScanAt = performance.now();
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const vr = video.getBoundingClientRect();
    for (const panel of document.querySelectorAll("body *")) {
      if (panel === canvas || panel.contains?.(video)) continue;
      const r = panel.getBoundingClientRect();
      if (r.width === 0 || r.height === 0) continue;
      if (r.bottom <= 0 || r.top >= vh || r.right <= 0 || r.left >= vw) continue;
      const bigPanel =
        r.width * r.height >= vw * vh * 0.08 ||
        (r.width >= 160 && r.height >= vh * 0.35) ||
        // Sidebar ramping yang isinya ikon saja.
        (r.width >= 40 && r.height >= vh * 0.8) ||
        (r.height >= 48 && r.width >= vw * 0.5) ||
        // Bar lebar seperti header/tab/input kolom komentar.
        (r.width >= 300 && r.height >= 40);
      if (!bigPanel) continue;
      const fullScreen = r.width >= vw * 0.9 && r.height >= vh * 0.9;
      if (!fullScreen && isPopup(panel, video)) continue;
      if (fullScreen && panel.closest(DIALOG) && isPopup(panel, video)) continue;

      const computed = getComputedStyle(panel);
      const coversVideo =
        r.left <= vr.left + 2 && r.right >= vr.right - 2 &&
        r.top <= vr.top + 2 && r.bottom >= vr.bottom - 2;
      // Lapisan selebar player/halaman: pasti latar, bukan bayangan caption.
      const isBackdrop = coversVideo && r.width >= vr.width * 1.15;
      // Lapisan blur bawaan TikTok di belakang video akan menutupi canvas.
      if (isBackdrop && computed.filter.includes("blur(")) {
        setStyle(panel, "visibility", "hidden");
        continue;
      }
      const bgImage = computed.backgroundImage || "none";
      const hasGradient = bgImage.includes("gradient");
      let color = parseColors(computed.backgroundColor)[0];
      if (!color || color.alpha < 0.9) {
        // Background solid bisa berupa gradient, bukan background-color.
        if (!hasGradient) continue;
        color = parseColors(bgImage).sort((a, b) => b.alpha - a.alpha)[0];
        if (!color || color.alpha < 0.5) continue;
      }

      // Warna mencolok berarti tombol/aksen (mis. "Log in"), bukan panel.
      if (Math.max(color.r, color.g, color.b) - Math.min(color.r, color.g, color.b) > 60) {
        continue;
      }

      // Gradient yang menimpa video (mis. bayangan caption) jangan dicabut.
      const overlapW = Math.max(0, Math.min(r.right, vr.right) - Math.max(r.left, vr.left));
      const overlapH = Math.max(0, Math.min(r.bottom, vr.bottom) - Math.max(r.top, vr.top));
      const overlapsVideo =
        !isBackdrop && overlapW * overlapH > r.width * r.height * 0.3;

      if (!overlapsVideo) {
        panel.setAttribute?.("data-ambient-blur-panel", "1");
        markedPanels.add(panel);
      }
      if (hasGradient && !overlapsVideo) {
        setStyle(panel, "background-image", "none");
      }
      // Lapisan background sepenuh layar atau selebar player dibuat
      // transparan total; panel biasa cukup semi-transparan supaya teks
      // tetap terbaca.
      // Panel di dalam panel yang sudah semi-transparan tidak diwarnai lagi,
      // supaya tidak jadi dua lapis lebih gelap.
      if (fullScreen || isBackdrop || insideTintedPanel(panel, r)) {
        setStyle(panel, "background-color", "transparent");
        continue;
      }
      tintedPanels.add(panel);
      // Bar yang menempel saat konten di bawahnya di-scroll: buramkan isinya
      // supaya teksnya tidak bertumpuk dengan komentar yang lewat.
      if (computed.position === "sticky") {
        setStyle(panel, "backdrop-filter", "blur(24px)");
      }
      const luminance = 0.2126 * color.r + 0.7152 * color.g + 0.0722 * color.b;
      setStyle(
        panel,
        "background-color",
        luminance > 160 ? "rgba(255, 255, 255, 0.35)" : "rgba(10, 10, 10, 0.28)"
      );
    }
  }

  function stopDrawing() {
    if (currentVideo && frameCallbackId !== null &&
        typeof currentVideo.cancelVideoFrameCallback === "function") {
      currentVideo.cancelVideoFrameCallback(frameCallbackId);
    }
    frameCallbackId = null;
    if (rafId !== null) cancelAnimationFrame(rafId);
    rafId = null;
  }

  function detach() {
    stopDrawing();
    if (canvas) canvas.remove();
    if (panelStyleEl) panelStyleEl.remove();
    panelStyleEl = null;
    for (const panel of markedPanels) {
      panel.removeAttribute?.("data-ambient-blur-panel");
    }
    markedPanels.clear();
    tintedPanels = new WeakSet();
    canvas = null;
    ctx = null;
    currentVideo = null;
    currentContainer = null;
    currentMode = null;
    videoMissingSince = null;
    restoreStyles();
  }

  function styleVideo(video) {
    setStyle(video, "background", "transparent");
    if (getComputedStyle(video).position === "static") {
      setStyle(video, "position", "relative");
    }
    setStyle(video, "z-index", "1");
  }

  // Mode "full": ganti sumber gambar saja saat scroll. Canvas dan panel yang
  // sudah transparan tidak dibongkar-pasang, supaya sidebar dan background
  // tidak sempat kembali hitam di setiap pergantian video.
  function switchVideo(video) {
    stopDrawing();
    currentVideo = video;
    clearAncestors(video);
    scanPanels(video);
    styleVideo(video);
    drawFrame(true);
    scheduleDraw();
  }

  function attach(video, container) {
    detach();
    currentVideo = video;
    currentContainer = container;
    currentMode = settings.mode;
    const full = currentMode === "full";

    canvas = document.createElement("canvas");
    canvas.id = "tiktok-ambient-blur-canvas";
    canvas.setAttribute("aria-hidden", "true");
    Object.assign(canvas.style, full
      ? {
          // Satu halaman penuh, di belakang semua konten. Panel solid
          // dibuat semi-transparan oleh scanPanels() supaya blur-nya tembus.
          // Ukurannya diatur applyFilter() karena bergantung pada blur.
          position: "fixed",
          zIndex: "-1",
          pointerEvents: "none",
          display: "block",
        }
      : {
          // Di dalam wadah video pun paling belakang: wadahnya dibuat
          // stacking context sendiri (isolation) dan canvas z-index -1,
          // jadi teks statis di wadah itu tidak akan tertutup blur.
          position: "absolute",
          inset: "0",
          width: "100%",
          height: "100%",
          zIndex: "-1",
          pointerEvents: "none",
          display: "block",
        });
    applyFilter();
    ctx = canvas.getContext("2d", { alpha: false });

    if (full) {
      // Canvas ditaruh DI LUAR body (saudara sebelum body, anak <html>)
      // dan body dibuat stacking context sendiri lewat isolation.
      // Hasilnya seluruh isi halaman — teks, panel, overlay, termasuk
      // elemen TikTok yang z-index-nya negatif — selalu satu lapisan
      // utuh di atas canvas. Blur-nya benar-benar paling belakang,
      // full screen, tidak bisa menutupi tulisan apa pun.
      if (container === document.body) document.body.before(canvas);
      else container.prepend(canvas);
      setStyle(container, "isolation", "isolate");
      // Background solid panel kadang digambar pseudo-element; inline
      // style tidak bisa menjangkaunya, jadi pakai stylesheet kecil.
      panelStyleEl = document.createElement("style");
      panelStyleEl.id = "tiktok-ambient-blur-panel-style";
      panelStyleEl.textContent =
        '[data-ambient-blur-panel="1"]::before,' +
        '[data-ambient-blur-panel="1"]::after{' +
        "background-color:transparent!important;" +
        "background-image:none!important}";
      (document.head || document.documentElement).appendChild(panelStyleEl);
      clearAncestors(video);
      scanPanels(video);
    } else {
      if (getComputedStyle(container).position === "static") {
        setStyle(container, "position", "relative");
      }
      setStyle(container, "isolation", "isolate");
      container.prepend(canvas);
      let el = video.parentElement;
      while (el && el !== container) {
        setStyle(el, "background", "transparent");
        el = el.parentElement;
      }
    }
    styleVideo(video);

    sizeCanvas();
    drawFrame(true);
    scheduleDraw();
  }

  // Canvas internal sengaja kecil (lebar 256px): hasilnya memang mau di-blur,
  // jadi ringan dan tidak membebani GPU/CPU.
  function sizeCanvas() {
    if (!canvas || !currentContainer) return;
    const r = currentMode === "full"
      ? { width: canvas.offsetWidth, height: canvas.offsetHeight }
      : currentContainer.getBoundingClientRect();
    if (r.width === 0 || r.height === 0) return;
    const w = 256;
    const h = Math.max(64, Math.min(512, Math.round((w * r.height) / r.width)));
    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = w;
      canvas.height = h;
    }
  }

  function drawFrame(force = false) {
    const video = currentVideo;
    if (!video || !ctx || !canvas) return;
    if (video.readyState < 2 || video.videoWidth === 0) return;
    const now = performance.now();
    if (!force && now - lastDrawAt < 33) return; // ~30fps cukup untuk background
    lastDrawAt = now;

    const cw = canvas.width;
    const ch = canvas.height;
    // Cover + zoom sedikit, supaya warna di tepi tetap mewakili videonya.
    const scale = Math.max(cw / video.videoWidth, ch / video.videoHeight) * 1.15;
    const dw = video.videoWidth * scale;
    const dh = video.videoHeight * scale;
    try {
      ctx.drawImage(video, (cw - dw) / 2, (ch - dh) / 2, dw, dh);
    } catch (_) {
      // Frame belum siap digambar; frame berikutnya akan mencoba lagi.
    }
  }

  function scheduleDraw() {
    const video = currentVideo;
    if (!video) return;
    if (typeof video.requestVideoFrameCallback === "function") {
      const step = () => {
        if (currentVideo !== video) return;
        drawFrame();
        frameCallbackId = video.requestVideoFrameCallback(step);
      };
      frameCallbackId = video.requestVideoFrameCallback(step);
    } else {
      const step = () => {
        if (currentVideo !== video) return;
        if (!document.hidden) drawFrame();
        rafId = requestAnimationFrame(step);
      };
      rafId = requestAnimationFrame(step);
    }
  }

  function check() {
    if (!settings.enabled) {
      if (canvas) detach();
      return;
    }
    const video = pickVideo();
    if (!video) {
      if (!canvas) return;
      const now = performance.now();
      videoMissingSince ??= now;
      if (currentMode !== "full" || settings.mode !== "full" ||
          now - videoMissingSince > VIDEO_GAP_MS) detach();
      return;
    }
    videoMissingSince = null;
    const container = settings.mode === "full" ? findFullHost(video) : findContainer(video);
    if (
      video !== currentVideo && canvas?.isConnected &&
      currentMode === "full" && settings.mode === "full" &&
      container === currentContainer
    ) {
      switchVideo(video);
    } else if (
      video !== currentVideo ||
      container !== currentContainer ||
      settings.mode !== currentMode ||
      !canvas?.isConnected
    ) {
      attach(video, container);
    } else {
      sizeCanvas();
      drawFrame(true); // jaga-jaga kalau video sempat pause lalu resize
      // Panel baru bisa muncul belakangan (mis. kolom komentar dibuka).
      if (currentMode === "full") {
        const removed = forgetRemovedElements();
        const moved = clearAncestors(video);
        if (removed || moved || performance.now() - lastPanelScanAt > 2000) {
          scanPanels(video);
        }
      }
    }
  }

  function queueCheck() {
    if (checkTimer) return;
    checkTimer = setTimeout(() => {
      checkTimer = null;
      check();
    }, 250);
  }

  // TikTok itu SPA: video berganti tanpa reload (scroll FYP, klik video lain).
  new MutationObserver(queueCheck).observe(document.documentElement, {
    childList: true,
    subtree: true,
  });
  setInterval(check, 800);
  window.addEventListener("resize", queueCheck, { passive: true });
  window.addEventListener("scroll", queueCheck, { passive: true, capture: true });

  chrome.storage.sync.get(DEFAULTS, (stored) => {
    settings = { ...DEFAULTS, ...stored };
    check();
  });
  chrome.storage.onChanged.addListener((changes, area) => {
    if (area !== "sync") return;
    for (const [key, { newValue }] of Object.entries(changes)) {
      if (key in DEFAULTS) settings[key] = newValue;
    }
    applyFilter();
    check();
  });
})();
