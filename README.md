# DSH Orchestrator Presets

Panduan lengkap dan preset siap pakai untuk mengubah **DeepSeek Harness (DSH)** menjadi tim kecil: satu **Orchestrator** yang merencanakan dan membagi pekerjaan, plus delapan **specialist agent** untuk desain, backend, database, riset, frontend, QA browser, keamanan, dan pengujian.

Cocok untuk pemula: Anda cukup menjalankan satu skrip, atau mengikuti langkah manual copy-paste. Tidak perlu menulis kode plugin.

> **Diuji pada:** DSH `0.4.0-rc.1` (Windows Desktop). Komposisi patch juga divalidasi terhadap template profil `web`. Versi DSH lain mungkin memiliki skema berbeda — lihat [Catatan versi](#catatan-versi-0400-rc1).

---

## Apa yang Anda dapatkan?

- **Satu pintu masuk:** sesi baru memakai preset **Orchestrator** sebagai default.
- **Delapan spesialis** dengan pembatasan alat (tool) dan instruksi peran masing-masing.
- **Delegasi paralel:** Orchestrator bisa memulai beberapa spesialis sekaligus, memantau dengan `list_agents`, menunggu dengan `wait_agent`, dan berkomunikasi lewat `send_message`.
- **Routing aturan proyek:** sebelum delegasi pertama, Orchestrator meminta `specialist_explorer` membaca `AGENTS.md` root dan `.agents/AGENTS.md`, lalu hanya mengirim potongan aturan yang relevan ke tiap spesialis. Spesialis tidak memuat `AGENTS.md` secara otomatis.
- **Batas aman dasar:** arsitek, explorer, QA browser, dan security hanya mendapat alat file read-only; backend/frontend/database/tester mendapat akses edit sesuai peran.
- **Dokumentasi bahasa Indonesia** dari konsep dasar sampai troubleshooting.
- **Installer Windows & macOS/Linux**, plus validator otomatis untuk memastikan konfigurasi tidak rusak.

## Arsitektur

```mermaid
flowchart TD
    U[Pengguna] --> O[Orchestrator<br/>Perencana & dispatcher]
    O --> A[specialist_architect<br/>Desain & kontrak]
    O --> E[specialist_explorer<br/>Cari kode & dokumentasi]
    O --> B[specialist_backend<br/>Implementasi server]
    O --> D[specialist_database<br/>Skema & migrasi]
    O --> F[specialist_frontend<br/>UI & komponen]
    O --> T[specialist_tester<br/>Unit & integration test]
    O --> Q[specialist_qa_browser<br/>Verifikasi UI & E2E]
    O --> S[specialist_security<br/>Audit keamanan]
    C[(Subagent control)] -.-> O
    O -. list_agents / wait_agent / send_message .-> C
```

Alur kerjanya:

1. Anda membuat **New Session** dan menulis tugas seperti biasa.
2. Sebelum delegasi pertama, Orchestrator meminta `specialist_explorer` membaca `AGENTS.md` di root proyek dan `.agents/AGENTS.md`, lalu mengembalikan inventaris aturan per peran.
3. Orchestrator memilah aturan tersebut, menyelesaikan aturan yang bentrok, dan memanggil `specialist_*` dengan **potongan aturan yang relevan** untuk masing-masing.
4. Setiap spesialis bekerja di sesi anak dengan alat yang sudah dibatasi dan slice aturan dari Orchestrator.
5. Orchestrator menunggu hasil, menyelesaikan konflik, lalu memberi **satu ringkasan akhir**.

## Isi repositori

| Lokasi | Isi |
|---|---|
| [`presets/`](presets/) | Sembilan deklarasi preset: `orchestrator.yml` dan delapan spesialis |
| [`patch/orchestrator.patch.yml`](patch/orchestrator.patch.yml) | Blok patch siap tempel ke `cordis.patch.yml` profil DSH |
| [`scripts/install.ps1`](scripts/install.ps1) | Installer otomatis untuk Windows PowerShell |
| [`scripts/install.sh`](scripts/install.sh) | Installer otomatis untuk macOS/Linux (bash) |
| [`scripts/validate.mjs`](scripts/validate.mjs) | Validator YAML, struktur, dan batas akses tiap peran |
| [`docs/`](docs/) | Panduan lengkap berbahasa Indonesia |
| [`examples/prompts.md`](examples/prompts.md) | Contoh prompt siap salin-tempel |

## Prasyarat

- DeepSeek Harness sudah terpasang dan minimal pernah dibuka sekali.
- Profil DSH sudah ada di `DSH_HOME/profiles/` — biasanya `desktop` (aplikasi Desktop) atau `web`.
- **Windows:** PowerShell 5.1 atau lebih baru.
- **macOS/Linux:** `bash`.
- **Opsional:** Node.js 18+ dan npm hanya jika ingin menjalankan validator repositori. Installer tidak memerlukan Node.js.
- Tidak perlu API key atau perubahan `package.json` profil.

## Mulai cepat

> **Penting:** tutup total DeepSeek Harness sebelum memasang, lalu buka kembali setelah selesai. Ini menghindari hot-reload yang bisa mengubah toolset sesi yang sedang berjalan.

### Windows (PowerShell)

```powershell
git clone https://github.com/YanuarArif/dsh-orchestrator-presets.git
cd dsh-orchestrator-presets

# Jika PowerShell memblokir skrip, izinkan hanya untuk jendela ini:
Set-ExecutionPolicy -Scope Process Bypass -Force

.\scripts\install.ps1
```

Jika DSH memakai lokasi khusus atau Anda ingin memilih profil tertentu:

```powershell
.\scripts\install.ps1 -DshHome "D:\.dsh" -ProfileName desktop
```

### macOS / Linux (bash)

```bash
git clone https://github.com/YanuarArif/dsh-orchestrator-presets.git
cd dsh-orchestrator-presets
chmod +x scripts/install.sh
./scripts/install.sh
```

Contoh dengan lokasi/profil khusus:

```bash
./scripts/install.sh --dsh-home "$HOME/.dsh" --profile desktop
```

Installer akan:

1. Menemukan `DSH_HOME` dan profil aktif.
2. Membuat backup `cordis.patch.yml` di samping file aslinya.
3. Menyalin sembilan preset ke `DSH_HOME/.agent-presets/` sebagai salinan referensi.
4. Menambahkan blok patch ke `cordis.patch.yml` tanpa mengubah isi lama.
5. Menolak pemasangan ganda bila blok sudah ada.

**Tidak suka skrip?** Ikuti [panduan instalasi manual](docs/03-instalasi-manual.md).

### Setelah restart: cek dan gunakan

1. Buka **Settings → Agent presets**. Pastikan **Orchestrator** ada dan bertanda **New task default**.
2. Klik **New Session**, lalu kirim tugas seperti biasa. Contoh:

```text
Gunakan Orchestrator untuk mengerjakan fitur login pengguna.

Mulai dengan specialist_architect untuk merancang kontrak API dan
pembagian file. Lalu specialist_explorer mencari pola autentikasi yang
sudah ada, specialist_backend dan specialist_frontend mengimplementasikan,
specialist_tester menulis dan menjalankan tes, specialist_qa_browser
memverifikasi UI, dan specialist_security mengaudit keamanan.

Kembalikan satu ringkasan akhir berisi perubahan, hasil verifikasi,
dan risiko yang tersisa.
```

Penjelasan lengkap cara memicu dan contoh prompt lain ada di [Cara mentrigger Orchestrator](docs/05-cara-mentrigger.md) dan [`examples/prompts.md`](examples/prompts.md).

## Daftar preset

| Preset | Peran | Akses utama |
|---|---|---|
| **Orchestrator** | Merencanakan, membagi tugas, memantau anak, menggabungkan hasil | Hanya tool `specialist_*` + `list_agents`, `wait_agent`, `send_message` |
| **Architect** | Desain sistem, batas modul, kontrak API/type, kepemilikan file | `read`, `glob`, `grep` (read-only) |
| **Backend** | Implementasi sisi server pada path backend yang ditugaskan | `read`, `write`, `edit`, `apply_patch`, shell; allowlist `lsp` disiapkan |
| **Database** | Skema, migrasi, dan query pada path database/migrasi | `read`, `write`, `edit`, `apply_patch`, shell |
| **Explorer** | Pencarian kode dan dokumentasi | `read`, `glob`, `grep`, `web_search`, `web_fetch` (read-only) |
| **Frontend** | Implementasi UI/komponen pada path frontend yang ditugaskan | `read`, `write`, `edit`, `apply_patch`, shell; allowlist `lsp` disiapkan |
| **QA Browser** | Verifikasi UI live, layout, error console, aksesibilitas | file read-only, `glob`, `grep`, shell, `cua_run_code`, `skill` |
| **Security** | Audit auth, validasi input, secret, risiko dependensi | `read`, `glob`, `grep` (read-only) |
| **Tester** | Menulis dan menjalankan unit/integration test | `read`, `write`, `edit`, `apply_patch`, shell (hanya file tes sesuai instruksi) |

## Catatan versi `0.4.0-rc.1`

DSH `0.4.0-rc.1` berbeda dari tutorial lama DSH:

| Hal | Perilaku `0.4.0-rc.1` | Yang dilakukan repo ini |
|---|---|---|
| Lokasi preset | Registry **tidak memindai** folder `.agent-presets/` | Baris preset ditulis inline di `cordis.patch.yml`; file di `presets/` dan `.agent-presets/` adalah salinan referensi |
| `backgroundMode` | Tidak ada di skema tool | Dihapus; provider `spawn` selalu menjalankan child sebagai managed background activation yang bisa dilanjutkan |
| `enableRunInBackground` | Tidak ada di skema tool | Dihapus; child otomatis berjalan di background |
| `modelSelectionSettings` | Tidak ada di skema tool | Diganti `modelSelection: true` pada baris tool `orchestrator` |
| Mode one-shot | `spawn` tetap continuable | Spesialis tidak diberi tool delegasi dan diberi instruksi menyelesaikan tugas lalu lapor; bukan isolasi runtime one-shot |

Detail lengkap ada di [Konsep dasar](docs/01-konsep-dasar.md).

## Keamanan dan batasan penting

- **Aturan wajib file system C:** Orchestrator dan seluruh delapan spesialis memuat aturan verbatim: *“DILARANG KERAS MEMBACA DAN MENGUBAH FILE SYSTEM OPERASI (C:) TANPA IJIN USER, WALAUPUN DI MODE FULL ACCESS. JIKA BERADA DI MODE FULL ACCESS DAN ADA OPTION UNTUK MENGUBAH FILE SYSTEM OPERASI (C:) HARUS MINTA IJIN USER DULU.”* Aturan ini juga melarang mendelegasikan operasi C: yang terlarang ke agent lain.
- **Read-only pada alat file, bukan sandbox penuh.** QA Browser dan beberapa peran read-only masih memakai shell untuk menjalankan tes; shell secara teknis bisa menulis. Instruksi peran melarang mengubah source, tetapi tetap gunakan pengaturan permission DSH dengan bijak.
- **`lsp` belum tersedia** karena paket `@deepseek-ai/dsh-tool-lsp` tidak terpasang di runtime Desktop `0.4.0-rc.1`. Allowlist backend/frontend sudah menyiapkan nama `lsp` agar otomatis terpakai jika paket itu dipasang.
- **Playwright browser-use tidak terpasang.** QA Browser memakai `cua_run_code` (Computer Use) untuk verifikasi GUI live jika fitur itu aktif, dan shell untuk menjalankan E2E runner proyek.
- **Agent memilih alatnya sendiri.** Tulis instruksi delegasi secara eksplisit jika ingin spesialis tertentu dipanggil.
- **Database:** jangan menjalankan migrasi destruktif secara otomatis. Baca [Keamanan dan batasan](docs/07-keamanan-dan-batasan.md).

## Dokumentasi

1. [Konsep dasar](docs/01-konsep-dasar.md) — istilah DSH dan cara kerja Orchestrator.
2. [Persiapan](docs/02-persiapan.md) — menemukan `DSH_HOME`, profil, dan patch; backup.
3. [Instalasi manual](docs/03-instalasi-manual.md) — langkah copy-paste untuk Windows/macOS/Linux.
4. [Instalasi otomatis](docs/04-instalasi-otomatis.md) — memakai `install.ps1` / `install.sh`.
5. [Cara mentrigger Orchestrator](docs/05-cara-mentrigger.md) — sesi baru, sesi lain, dan pola prompt.
6. [Kustomisasi](docs/06-kustomisasi.md) — mengubah persona, allowlist, default, dan batas subagent.
7. [Keamanan dan batasan](docs/07-keamanan-dan-batasan.md) — apa yang benar-benar dibatasi.
8. [Troubleshooting](docs/08-troubleshooting.md) — memperbaiki masalah umum dan rollback.
9. [FAQ](docs/09-faq.md) — pertanyaan yang sering diajukan.

Contoh prompt siap pakai: [`examples/prompts.md`](examples/prompts.md).

## Validasi untuk kontributor

```bash
npm install
npm run validate
```

Contoh memvalidasi profil DSH yang sudah terpasang:

```bash
npm run validate -- --installed
npm run validate -- --installed --dsh-home "$HOME/.dsh" --profile desktop
```

Di Windows PowerShell:

```powershell
npm run validate -- --installed --dsh-home "D:\.dsh" --profile desktop
```

Sebelum membuka PR, pastikan `npm run validate` dan `bash -n scripts/install.sh` lulus di komputer Anda. Anda juga dapat mengusulkan workflow CI terpisah jika akun GitHub Anda memiliki scope `workflow`.

## Kontribusi

Lihat [CONTRIBUTING.md](CONTRIBUTING.md). Jangan pernah menyertakan token, API key, kredensial, atau isi profil pribadi dalam issue/PR.

## Lisensi

[MIT](LICENSE) © 2026 Yanuar Lukman Arif
