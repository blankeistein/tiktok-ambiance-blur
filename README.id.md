# TikTok Ambient Blur

Extension Chrome yang mengubah background TikTok (web/desktop) menjadi cerminan
video yang sama dalam versi blur — ambient mode ala YouTube. Default-nya blur
memenuhi **satu halaman penuh** (termasuk di belakang sidebar, header, dan panel
komentar, yang dibuat semi-transparan supaya teks tetap terbaca); bisa diganti
ke mode **area video** saja lewat popup.

## Cara install

Extension ini tidak ada di Chrome Web Store, jadi dipasang manual:

1. Download **[tiktok-ambient-blur.zip](https://github.com/blankeistein/tiktok-ambiance-blur/releases/latest/download/tiktok-ambient-blur.zip)**
   dari rilis terbaru. Versi lama ada di
   [halaman Releases](https://github.com/blankeistein/tiktok-ambiance-blur/releases).
2. Unzip. Hasilnya folder `tiktok-ambient-blur`; taruh di tempat permanen
   (misalnya `Documents`). Chrome memuat extension dari folder ini, jadi
   jangan dihapus/dipindah selama extension dipakai.
3. Buka Chrome, masuk ke `chrome://extensions`.
4. Nyalakan **Developer mode** (toggle di kanan atas).
5. Klik **Load unpacked**, lalu pilih folder `tiktok-ambient-blur`
   (folder yang isinya ada `manifest.json`).
6. Buka/refresh tab TikTok. Background langsung jadi blur mengikuti videonya.

<details>
<summary>Install dari source pakai git</summary>

```bash
git clone https://github.com/blankeistein/tiktok-ambiance-blur.git
```

Lalu ikuti langkah 3–6 dan pilih folder hasil clone. Untuk update, jalankan
`git pull` lalu lanjut dari langkah 2 di bawah.

</details>

## Update dari versi sebelumnya

Extension yang dipasang manual tidak di-update otomatis oleh Chrome.

1. Download [ZIP terbaru](https://github.com/blankeistein/tiktok-ambiance-blur/releases/latest/download/tiktok-ambient-blur.zip)
   lalu timpa isi folder `tiktok-ambient-blur` yang lama. Pakai folder yang
   sama supaya pengaturanmu tetap tersimpan.
2. Di `chrome://extensions`, klik ikon **reload** pada kartu TikTok Ambient Blur.
3. Refresh tab TikTok.
4. Cek nomor versi di bagian bawah popup extension.

## Pengaturan

Klik ikon extension di toolbar Chrome:

- **Aktif** — nyala/matiin efeknya.
- **Cakupan** — *Satu halaman* (default): blur memenuhi seluruh halaman, panel
  besar seperti sidebar/komentar jadi semi-transparan. *Area video*: blur hanya
  mengisi sisi hitam di sekitar video.
- **Blur** — seberapa buram background-nya (10–140px, default 70px).
- **Kecerahan** — default 80%, biar video utamanya tetap jadi fokus.
- **Saturasi** — default 130%, biar warnanya lebih hidup.

Perubahan langsung diterapkan tanpa refresh.

## Cara kerja

Content script mencari video yang sedang tampil, lalu menggambar frame-nya ke
sebuah `<canvas>` kecil (lebar 256px) yang ditaruh di belakang video dan di-blur
pakai CSS filter. Jadi tidak ada download video kedua dan bebannya ringan.
Video berganti (scroll FYP, klik video lain) otomatis diikuti.

## Troubleshooting

- **Background belum berubah** — refresh tab TikTok setelah install, dan pastikan
  toggle **Aktif** di popup menyala.
- **Efeknya hilang setelah TikTok update tampilan** — extension ini tidak bergantung
  pada nama class TikTok, tapi kalau layout-nya berubah drastis, logika pencarian
  wadah video di `content.js` (`findContainer`) yang perlu disesuaikan.
- **Mau uninstall** — hapus dari `chrome://extensions`, lalu foldernya boleh dihapus.

## Membuat rilis

1. Naikkan `version` di `manifest.json`.
2. Tambahkan bagian `## x.y.z` dengan versi yang sama di `CHANGELOG.md`.
3. Push atau merge ke `main`.

[Workflow Release](.github/workflows/release.yml) lalu membuat ZIP dan
menerbitkan rilis `vx.y.z` dengan catatan dari changelog itu. Versi yang sudah
pernah dirilis dilewati.

## Penulis

[@blankeistein](https://github.com/blankeistein)
