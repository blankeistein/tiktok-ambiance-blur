"use strict";

const DEFAULTS = { enabled: true, mode: "full", blur: 70, brightness: 80, saturation: 130 };
const els = {
  enabled: document.getElementById("enabled"),
  blur: document.getElementById("blur"),
  brightness: document.getElementById("brightness"),
  saturation: document.getElementById("saturation"),
  controls: document.getElementById("controls"),
};
const vals = {
  blur: document.getElementById("blurVal"),
  brightness: document.getElementById("brightnessVal"),
  saturation: document.getElementById("saturationVal"),
};

document.getElementById("version").textContent = `v${chrome.runtime.getManifest().version}`;

const modeButtons = document.querySelectorAll("#mode button");

function renderMode(mode) {
  for (const btn of modeButtons) {
    btn.classList.toggle("active", btn.dataset.mode === mode);
  }
}

function render(settings) {
  els.enabled.checked = settings.enabled;
  els.controls.classList.toggle("off", !settings.enabled);
  renderMode(settings.mode);
  for (const key of ["blur", "brightness", "saturation"]) {
    els[key].value = settings[key];
    vals[key].textContent = key === "blur" ? `${settings[key]}px` : `${settings[key]}%`;
  }
}

chrome.storage.sync.get(DEFAULTS, (settings) => render({ ...DEFAULTS, ...settings }));

// chrome.storage.sync membatasi 120 operasi tulis per menit. Slider yang
// menulis di setiap event "input" bisa menembus kuota itu dalam hitungan
// detik, lalu tulisan berikutnya gagal diam-diam dan setting berhenti
// tersimpan. Jadi tulisan digabung (batch) dan dibatasi maksimal satu
// operasi per 600 ms (100/menit, di bawah kuota), dengan nilai terakhir
// selalu ikut terkirim.
const WRITE_INTERVAL_MS = 600;
let pendingWrites = {};
let writeTimer = null;
let lastWriteAt = 0;

function flushWrites() {
  if (writeTimer) {
    clearTimeout(writeTimer);
    writeTimer = null;
  }
  if (Object.keys(pendingWrites).length === 0) return;
  const batch = pendingWrites;
  pendingWrites = {};
  lastWriteAt = Date.now();
  chrome.storage.sync.set(batch);
}

function queueWrite(key, value) {
  pendingWrites[key] = value;
  const wait = WRITE_INTERVAL_MS - (Date.now() - lastWriteAt);
  if (wait <= 0) {
    flushWrites();
  } else if (!writeTimer) {
    writeTimer = setTimeout(flushWrites, wait);
  }
}

for (const btn of modeButtons) {
  btn.addEventListener("click", () => {
    renderMode(btn.dataset.mode);
    queueWrite("mode", btn.dataset.mode);
    // Klik = nilai final; jangan sampai hilang kalau popup langsung ditutup.
    flushWrites();
  });
}

els.enabled.addEventListener("change", () => {
  queueWrite("enabled", els.enabled.checked);
  flushWrites();
  els.controls.classList.toggle("off", !els.enabled.checked);
});

for (const key of ["blur", "brightness", "saturation"]) {
  els[key].addEventListener("input", () => {
    const value = Number(els[key].value);
    vals[key].textContent = key === "blur" ? `${value}px` : `${value}%`;
    queueWrite(key, value);
  });
  // Lepas slider = nilai final; kirim sekarang juga supaya tidak hilang
  // kalau popup langsung ditutup sebelum timer batch-nya jalan.
  els[key].addEventListener("change", flushWrites);
}
