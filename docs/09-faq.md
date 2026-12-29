# 09 — FAQ

## Apakah saya perlu API key untuk repo ini?

Tidak. Repo ini hanya menambahkan preset dan baris konfigurasi ke DSH yang sudah Anda miliki. Kredensial model tetap diatur di DSH seperti biasa.

## Apakah ini plugin atau paket npm?

Bukan. Ini kumpulan file konfigurasi YAML, installer, validator, dan dokumentasi. Installer tidak mengubah `package.json` profil DSH dan tidak memasang plugin baru.

## Apakah semua delapan spesialis akan berjalan bersamaan?

Tidak otomatis. Orchestrator memilih spesialis yang relevan dengan tugas. `maxActiveSubagents: 8` adalah batas kapasitas, bukan perintah untuk menjalankan semuanya.

## Kenapa spesialis tidak dipanggil walaupun sudah terpasang?

Model memutuskan sendiri kapan memanggil tool. Tugas sederhana bisa dijawab langsung. Tulis instruksi delegasi yang eksplisit dan sebutkan peran yang diinginkan. Lihat [Cara mentrigger Orchestrator](05-cara-mentrigger.md).

## Apakah spesialis membaca `AGENTS.md` sendiri?

Tidak. Delapan preset spesialis sengaja tidak memasang `@deepseek-ai/dsh-agent-instructions`, sehingga tidak auto-load `AGENTS.md`. Sebelum delegasi pertama, Orchestrator meminta `specialist_explorer` membaca `AGENTS.md` di root proyek dan `.agents/AGENTS.md`, lalu Orchestrator mengirim potongan aturan yang relevan ke masing-masing spesialis. Ini mencegah aturan untuk peran lain ikut memengaruhi atau berbenturan dengan aturan bawaan spesialis.

## Apakah `.agent-presets` di `DSH_HOME` sudah cukup?

Tidak pada DSH `0.4.0-rc.1`. Registry tidak memindai folder itu. Baris preset yang aktif ada di `cordis.patch.yml` (blok yang ditambahkan installer). File di `.agent-presets` adalah salinan referensi. Baca [Konsep dasar](01-konsep-dasar.md#kenapa-agent-presets-saja-tidak-cukup).

## Apakah repo ini bisa dipakai di profil `web` dan `desktop`?

Ya, baris patch dirancang untuk keduanya. Repo ini diuji langsung pada Desktop Windows `0.4.0-rc.1`; komposisi untuk profil `web` divalidasi dengan template web. Pilih profil yang benar saat instalasi (`-ProfileName`/`--profile`).

## Apakah data saya atau kode proyek saya dikirim ke repo ini?

Tidak. Repo ini tidak memiliki telemetri atau server. Semua file ada di komputer Anda dan GitHub hanya menyimpan repo dokumentasi/konfigurasi ini.

## Apakah repo ini publik?

Ya. Jangan pernah menaruh data pribadi, kredensial, atau kode proprietary di issue/PR.

## Apakah saya bisa memakai bahasa Indonesia saat meminta tugas?

Bisa. Tulis tugas dalam bahasa Indonesia; agent akan merespons sesuai bahasa permintaan. Persona internal memakai bahasa Inggris agar konsisten, tetapi prompt dapat berbahasa Indonesia.

## Apakah agen boleh membaca atau mengubah file di C: tanpa izin?

Tidak. Orchestrator dan seluruh delapan spesialis memuat aturan wajib: *“DILARANG KERAS MEMBACA DAN MENGUBAH FILE SYSTEM OPERASI (C:) TANPA IJIN USER, WALAUPUN DI MODE FULL ACCESS. JIKA BERADA DI MODE FULL ACCESS DAN ADA OPTION UNTUK MENGUBAH FILE SYSTEM OPERASI (C:) HARUS MINTA IJIN USER DULU.”* Agen harus meminta izin user terlebih dahulu, termasuk saat mode Full access menawarkan opsi untuk mengubah file system C:.

## Bagaimana cara mengganti default ke Standard lagi?

Buka **Settings → Agent presets** lalu pilih default lain, atau ubah `default: orchestrator` menjadi `default: standard` di `cordis.patch.yml` lalu restart. Jika pilihan UI mengalahkan patch, ubah lewat UI. Lihat [Kustomisasi](06-kustomisasi.md).

## Bagaimana cara menghapus setup ini?

Pulihkan `cordis.patch.yml` dari backup dan restart DSH. File `.agent-presets` boleh dibiarkan karena tidak memengaruhi `0.4.0-rc.1`. Langkah detail ada di [Troubleshooting](08-troubleshooting.md#rollback).

## Apakah `lsp` sudah berfungsi?

Belum pada runtime Desktop `0.4.0-rc.1` yang diuji, karena paket tool LSP tidak terpasang. Backend/Frontend memakai shell untuk type check/build. Allowlist `lsp` disiapkan untuk masa depan.

## Apakah QA Browser selalu bisa membuka browser?

QA Browser memakai `cua_run_code` bila Computer Use aktif dan diizinkan. Jika tidak, ia bisa menjalankan E2E runner proyek lewat shell. Paket Playwright/browser-use tidak dibundel oleh repo ini.

## Apakah ini aman untuk produksi?

Ini adalah alat bantu. Batas peran/allowlist berguna, tetapi bukan sandbox keamanan penuh, dan shell tetap bisa menulis. Gunakan permission/sandbox DSH, backup, review diff, dan uji di lingkungan aman. Baca [Keamanan dan batasan](07-keamanan-dan-batasan.md).

## Apakah butuh Git dan Node.js?

- **Git** hanya untuk clone repo; Anda juga bisa mengunduh ZIP.
- **Node.js** tidak dibutuhkan installer. Node.js 18+ hanya untuk menjalankan `npm run validate` (validator opsional) dan kontribusi.
- **PowerShell 5.1+** untuk Windows, atau **bash** untuk macOS/Linux.

## Bagaimana cara berkontribusi?

Baca [CONTRIBUTING.md](../CONTRIBUTING.md). Pastikan `npm run validate` lulus dan jangan pernah menyertakan secret.
