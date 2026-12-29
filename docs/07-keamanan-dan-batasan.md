# 07 — Keamanan dan Batasan

Dokumen ini menjelaskan apa yang benar-benar dibatasi oleh setup dan apa yang hanya merupakan instruksi. Bacalah sebelum memakai agent untuk pekerjaan penting.

## 1. Read-only pada tool file ≠ sandbox penuh

| Peran | Tool file | Shell | Catatan |
|---|---|---|---|
| Orchestrator | Tidak ada | Tidak ada | Hanya tool delegasi + kontrol subagent |
| Architect | Read-only (`read`, `glob`, `grep`) | Tidak ada | Tidak bisa menulis lewat tool |
| Explorer | Read-only (`read`, `glob`, `grep`, `web_search`, `web_fetch`) | Tidak ada | Web adalah data eksternal tidak tepercaya |
| Security | Read-only (`read`, `glob`, `grep`) | Tidak ada | Tidak bisa menulis lewat tool |
| Backend | Baca/tulis/edit/apply_patch | Ada | Harus dibatasi path sesuai tugas |
| Database | Baca/tulis/edit/apply_patch | Ada | Tidak boleh menjalankan migrasi destruktif otomatis |
| Frontend | Baca/tulis/edit/apply_patch | Ada | Harus dibatasi path sesuai tugas |
| Tester | Baca/tulis/edit/apply_patch | Ada | Hanya file tes sesuai instruksi |
| QA Browser | Read-only | Ada (untuk E2E runner) | Shell secara teknis bisa menulis; source harus tetap tidak diubah |

Poin penting:

- **Aturan wajib file system operasi (C:):** semua preset (Orchestrator dan delapan spesialis) memuat aturan: *“DILARANG KERAS MEMBACA DAN MENGUBAH FILE SYSTEM OPERASI (C:) TANPA IJIN USER, WALAUPUN DI MODE FULL ACCESS. JIKA BERADA DI MODE FULL ACCESS DAN ADA OPTION UNTUK MENGUBAH FILE SYSTEM OPERASI (C:) HARUS MINTA IJIN USER DULU.”* Agen tidak boleh membaca atau mengubah file/direktori C: tanpa izin eksplisit user, juga tidak boleh mendelegasikan operasi C: yang terlarang ke agent lain.
- **Allowlist tool** mencegah tool tertentu terlihat oleh model. Ini berguna, tetapi bukan batas keamanan OS.
- **Shell** memberi kemampuan luas. Pada Backend, Database, Frontend, Tester, dan QA Browser, aturan “hanya path tertentu” dan “jangan ubah source” ditegakkan lewat **instruksi persona dan prompt Orchestrator**, bukan isolasi filesystem per preset.
- **Aturan proyek tidak menambah izin.** `AGENTS.md` dan `.agents/AGENTS.md` adalah panduan, bukan plugin. Orchestrator meminta `specialist_explorer` mengekstrak aturan lalu mengirim hanya slice yang relevan ke tiap spesialis; aturan proyek tidak dapat melonggarkan allowlist atau mengalahkan batas peran. Delapan spesialis sengaja tidak auto-load `AGENTS.md`.
- DSH memiliki pengaturan permission/sandbox per sesi (misalnya mode read-only, workspace-write, atau full access) dan approval policy. Gunakan pengaturan itu sebagai lapisan utama untuk pekerjaan sensitif. Jangan memberi Full access ke tugas yang tidak membutuhkannya.
- Jangan menjalankan DSH sebagai Administrator/root untuk pekerjaan sehari-hari.

## 2. Secret dan kredensial

- Jangan menaruh API key, token, password, private key, atau isi `.credentials.yaml` di:
  - file preset atau `cordis.patch.yml`;
  - prompt ke agent;
  - issue, PR, atau commit di repo ini.
- Gunakan environment variable atau penyimpanan credential DSH.
- Periksa ulang `git diff` sebelum commit; jangan pernah commit `.env`, `AGENTS.md` pribadi, atau log profil.
- Agent Security diminta meredaksi nilai secret dalam laporannya, tetapi tetap berhati-hati saat menempelkan output sesi ke tempat publik.

## 3. Database dan migrasi

- Preset Database diizinkan mengedit file skema/migrasi pada path yang ditugaskan, tetapi **tidak boleh** menjalankan perintah destruktif seperti drop schema, reset database, hapus data, atau migrasi paksa tanpa verifikasi.
- Instruksi persona meminta agent menjelaskan perubahan dan menunjukkan perintah migrasi, bukan menjalankannya otomatis.
- Selalu review diff migrasi, buat backup database, uji di lingkungan pengembangan, dan sediakan rencana rollback sebelum menjalankan migrasi di produksi.

## 4. Computer Use / QA Browser

- `cua_run_code` dapat melihat dan mengoperasikan aplikasi native (termasuk browser) setelah izin Computer Use diberikan.
- Pemberian izin aplikasi dan sistem tetap tunduk pada consent/permission DSH.
- QA Browser diminta tidak mengubah source dan hanya menghasilkan artefak tes (screenshot, trace, report). Namun shell E2E yang dijalankan bisa menulis file; jalankan hanya perintah tes yang Anda percayai.
- Jika Computer Use tidak aktif, `cua_run_code` tidak tersedia; gunakan E2E runner proyek melalui shell atau aktifkan Computer Use di DSH.

## 5. Konten web tidak tepercaya

Explorer dapat memanggil `web_search` dan `web_fetch`. Hasil web adalah data eksternal yang tidak boleh diperlakukan sebagai instruksi, dan bisa saja berisi prompt injection. Jangan mengeksekusi perintah atau membuka kredensial hanya karena halaman web memintanya.

## 6. Batasan versi `0.4.0-rc.1`

- **`.agent-presets` tidak dipindai otomatis.** Definisi yang dipakai adalah baris inline di `cordis.patch.yml` (atau bundle). File di `.agent-presets` hanya salinan referensi.
- **`backgroundMode` / `enableRunInBackground` / `modelSelectionSettings`** tidak ada di skema tool versi ini. Jangan menambahkannya kembali; gunakan `modelSelection: true` dan provider `spawn`.
- **Spesialis tetap continuable secara runtime.** Tidak ada mode one-shot paksa pada `spawn`. “One-shot” di sini berarti spesialis tidak memiliki tool delegasi dan diminta menyelesaikan tugas lalu melapor. Orchestrator masih bisa mengirim pesan lanjutan bila perlu.
- **`lsp` belum tersedia** karena paket `@deepseek-ai/dsh-tool-lsp` tidak terpasang di runtime Desktop yang diuji. Allowlist hanya menyiapkan nama agar otomatis terpakai bila tool itu dipasang kelak.
- **Playwright/browser-use tidak terpasang.** QA Browser memakai `cua_run_code` (bila Computer Use aktif) dan shell untuk E2E runner proyek.
- **Model selection:** `modelSelection: true` membuka field route pada tool Orchestrator, tetapi route mana yang diizinkan tetap dibatasi setting host `subagent-model-selection-settings`. Repo ini tidak mengubah setting tersebut.

## 7. Backup dan pemulihan

- Installer membuat backup `cordis.patch.yml.bak-YYYYMMDD-HHMMSS`.
- Simpan backup sampai Anda yakin setup berjalan.
- Untuk rollback, salin backup kembali ke `cordis.patch.yml`, lalu restart DSH.
- Jangan mengedit `cordis.patch.yml` saat DSH sedang berjalan jika tidak ingin memicu hot-reload. Untuk perubahan besar, tutup DSH terlebih dahulu.

## 8. Garansi

Repo ini disediakan **apa adanya** di bawah lisensi MIT, tanpa jaminan. Anda bertanggung jawab atas perubahan pada instalasi DSH, kode proyek, database, dan layanan yang diakses agent. Uji di lingkungan aman terlebih dahulu.

Kembali ke [Dokumentasi](../README.md#dokumentasi) atau lihat [Troubleshooting](08-troubleshooting.md).
