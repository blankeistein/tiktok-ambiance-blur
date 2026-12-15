# TikTok Ambient Blur

Extension Chrome yang mengubah background TikTok (web/desktop) menjadi cerminan
video yang sama dalam versi blur — ambient mode ala YouTube. Default-nya blur
memenuhi **satu halaman penuh** (termasuk di belakang sidebar, header, dan panel
komentar, yang dibuat semi-transparan supaya teks tetap terbaca); bisa diganti
ke mode **area video** saja lewat popup.

## Cara install (Load unpacked)

1. Download repo ini (**Code → Download ZIP**) lalu unzip ke folder mana pun
   (misalnya `Documents\tiktok-ambient-blur`), atau clone:
   `git clone https://github.com/blankeistein/tiktok-ambiance-blur.git`
   Folder hasil unzip ini jangan dihapus/dipindah selama extension dipakai.
2. Buka Chrome, masuk ke `chrome://extensions`.
3. Nyalakan **Developer mode** (toggle di kanan atas).
4. Klik **Load unpacked**, lalu pilih folder hasil unzip tadi
   (folder yang isinya ada `manifest.json`).
5. Buka/refresh tab TikTok. Background di sisi video langsung jadi blur mengikuti videonya.

## Update dari versi sebelumnya

Pull perubahan terbaru (`git pull`) atau timpa isi folder extension lama
dengan download baru (folder yang sama persis), lalu di `chrome://extensions`
klik ikon **reload** pada kartu TikTok Ambient Blur, dan refresh tab
TikTok-nya.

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

## Penulis

[@blankeistein](https://github.com/blankeistein)
