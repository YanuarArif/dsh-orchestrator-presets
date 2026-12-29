# 08 — Troubleshooting

Gunakan tabel ini untuk mencari gejala yang paling dekat. Setelah memperbaiki, **restart total DSH** dan buat **New Session**.

## Masalah saat instalasi

| Gejala | Penyebab umum | Solusi |
|---|---|---|
| `Folder DSH_HOME tidak ditemukan` / `Folder profiles tidak ditemukan` | Lokasi DSH salah atau DSH belum pernah dibuka | Jalankan dengan `-DshHome`/`--dsh-home` yang benar; buka DSH sekali agar folder profil dibuat. |
| `Ada beberapa profil (desktop, web)` | Ada lebih dari satu profil dan tidak ada yang dipilih | Jalankan `install.ps1 -ProfileName desktop` atau `install.sh --profile desktop`. |
| `Setup orchestrator sudah terpasang` | Marker blok sudah ada di patch | Jangan pasang dua kali. Untuk memasang ulang bersih, pulihkan backup lalu jalankan installer lagi. |
| `File preset sudah ada dan isinya berbeda` | Ada file .agent-presets bernama sama dengan isi lain | Pindahkan file tersebut, atau jalankan dengan `-Force`/`--force` agar file lama dibackup dan ditimpa. |
| PowerShell menolak menjalankan skrip | Execution policy | `Set-ExecutionPolicy -Scope Process Bypass -Force` lalu jalankan lagi. Jika dikunci kebijakan organisasi, gunakan instalasi manual. |
| `Permission denied` saat `./scripts/install.sh` | File tidak executable | `chmod +x scripts/install.sh` lalu jalankan ulang. |
| Path berisi spasi terpecah | Argumen tidak dikutip | Bungkus path dengan tanda kutip: `-DshHome "C:\My Data\.dsh"`. |

## Preset tidak muncul di Settings

1. Pastikan Anda mengedit **profil yang benar-benar dipakai** (`desktop` vs `web`). Jika ragu, buka kedua profil dan lihat mana yang memiliki blok marker `Orchestrator delegation setup`.
2. Pastikan proses edit selesai dan file tersimpan.
3. Restart total DSH (keluar dari aplikasi, bukan sekadar menutup jendela sesi).
4. Buka **Settings → Agent presets** dan scroll ke bagian **Custom**.
5. Jalankan validator untuk melihat penyebab:

```bash
npm run validate -- --installed --dsh-home "PATH_KE_DOH" --profile desktop
```

Jika pesan menyebut id baris ganda, YAML gagal diparse, atau preset inline hilang, pulihkan backup dan gunakan installer atau ulangi instalasi manual dengan hati-hati.

## Orchestrator tidak menjadi default

- Buka **Settings → Agent presets** dan periksa apakah **Orchestrator** bertanda **New task default**.
- Pilihan default yang disimpan lewat UI dapat mengalahkan `default: orchestrator` di patch. Pilih Orchestrator sebagai default di UI, lalu buat sesi baru.
- Pastikan baris ini ada di patch:

```yaml
- id: agent-preset-registry
  name: '@deepseek-ai/dsh-agent-preset-registry'
  config:
    default: orchestrator
```

- Jika ada dua baris dengan id `agent-preset-registry` di file, sisakan satu saja. Id baris ganda dapat membuat loader memakai baris yang salah atau menolak komposisi; cara paling aman adalah memulihkan backup lalu menjalankan installer.

## Tidak ada delegasi ke spesialis

Ini paling sering bukan bug: model memilih menjawab langsung.

1. Tulis instruksi lebih eksplisit, misalnya: “Delegasikan pencarian ke specialist_explorer dan implementasi ke specialist_backend. Jangan kerjakan sendiri.”
2. Pastikan sesi baru memakai **Orchestrator**, atau panggil tool `orchestrator` dari preset lain.
3. Buka **Settings → Agent presets → View configuration** pada Orchestrator. Pastikan `allow` berisi delapan `specialist_*` dan tool kontrol.
4. Buka **Plugins → Subagent**. Pastikan batas paralel menunjukkan `8` (overridden) dan pengaturan tidak menonaktifkan subagent.
5. Untuk tugas kecil, wajar jika hanya satu specialist yang dipanggil. Untuk memaksa peran tertentu, sebut nama tool-nya secara eksplisit.
6. Jika tool mengembalikan error `unknown agent preset`, preset tujuan tidak termuat. Jalankan validator lalu restart DSH.

## Aturan proyek tidak terbaca atau salah dibagikan ke spesialis

1. Minta Orchestrator menampilkan file aturan yang dibaca dan inventaris aturan per peran. Prosedur wajibnya: `specialist_explorer` membaca `AGENTS.md` root proyek dan `.agents/AGENTS.md`.
2. Jika file berada di lokasi lain, sebutkan path-nya di prompt; `.agents/agents.md` juga dapat diminta bila itu nama file proyek Anda.
3. Periksa bahwa Orchestrator mengirim bagian “Project rules relevant to you” pada prompt spesialis, bukan menyuruh spesialis membaca seluruh `AGENTS.md`.
4. Jika ada dua aturan yang bertentangan, minta Orchestrator menyelesaikannya dan mengikuti batas peran yang lebih ketat. Aturan proyek tidak boleh melonggarkan allowlist tool.
5. Pastikan preset spesialis tidak kembali memasang plugin `agent-instructions`; hanya Orchestrator yang boleh memuatnya.
6. Setelah mengubah preset, restart total DSH dan buat sesi baru.

## Tool `specialist_*` tidak ditemukan atau error

- Pastikan baris `tool-subagent-*` ada di blok insert patch dan tidak ada id ganda.
- Pastikan `config.agentPreset` cocok dengan `config.id` preset (misalnya `agentPreset: qa-browser` untuk `toolName: specialist_qa_browser`).
- Pastikan nama tool tidak diubah sebagian saja. Jika Anda mengganti `toolName`, perbarui juga allowlist Orchestrator dan contoh prompt.
- Restart DSH dan buat sesi baru; sesi lama mempertahankan komposisi sebelumnya.

## Setelah edit, tool di sesi yang sedang berjalan hilang

Hot-reload dapat memuat ulang layanan preset dan meninggalkan sesi lama tanpa komposisi preset yang sama. Ini pernah terlihat saat mengedit `agent-preset-registry` pada profil yang sedang dipakai.

Solusi:

1. Tutup total DSH lalu buka kembali.
2. Buat **New Session**.
3. Hindari mengedit patch saat sesi penting sedang berjalan.

## `lsp` tidak tersedia di Backend/Frontend

Ini batasan runtime `0.4.0-rc.1` yang diuji: paket `@deepseek-ai/dsh-tool-lsp` tidak terpasang. Allowlist hanya menyiapkan nama `lsp`. Gunakan type checker, linter, atau build lewat shell. Lihat [Kustomisasi](06-kustomisasi.md#tentang-lsp).

## QA Browser tidak bisa memakai `cua_run_code`

- `cua_run_code` hanya tersedia jika Computer Use aktif dan diizinkan pada DSH.
- Buka plugin **Computer Use** di DSH, aktifkan, dan berikan izin aplikasi/sistem yang diminta.
- Jika tidak bisa/tidak ingin memakai Computer Use, minta QA Browser menjalankan E2E runner proyek lewat shell, atau gunakan Tester untuk tes non-UI.
- Paket Playwright/browser-use tidak dibundel oleh repo ini. Jika proyek Anda punya dependency Playwright sendiri, perintah E2E-nya bisa dijalankan lewat shell.

## `npm run validate` gagal

| Pesan | Solusi |
|---|---|
| `Cannot find package 'yaml'` | Jalankan `npm install` di folder repo. |
| `Profil terpasang tidak ditemukan` | Periksa `--dsh-home` dan `--profile`. Di Windows gunakan path seperti `D:\.dsh`. |
| `Marker orchestrator tidak ditemukan` | Patch yang diberikan bukan profil yang sudah terpasang, atau instalasi belum selesai. |
| `Preset inline ... berbeda dari presets/...` | File preset repo dan blok inline tidak sinkron. Samakan isinya atau jalankan ulang generator/instalasi. |
| `Kunci legacy ... tidak boleh ada` | Ada `backgroundMode`, `enableRunInBackground`, atau `modelSelectionSettings`; hapus dari baris tool. |

## YAML gagal diparse setelah edit manual

Gejalanya antara lain DSH tidak memuat baris baru, profil gagal, atau validator melaporkan `gagal diparse`.

1. Pulihkan backup ke `cordis.patch.yml`.
2. Restart DSH.
3. Gunakan installer otomatis, atau ulangi langkah manual dan perhatikan indentasi serta tanda kutip.
4. Jangan mencampur tab dan spasi; gunakan spasi saja. Pertahankan gaya two-space indentation pada file.

## Rollback

### Kembalikan dari backup

**PowerShell:**

```powershell
$dshHome = if ($env:DSH_HOME) { $env:DSH_HOME } else { Join-Path $HOME ".dsh" }
$profile = "desktop"
$patch = Join-Path $dshHome "profiles\$profile\cordis.patch.yml"
Get-ChildItem (Split-Path $patch) -Filter "cordis.patch.yml.bak-*" |
  Sort-Object LastWriteTime -Descending |
  Select-Object -First 5 FullName, LastWriteTime

# Ganti NAMA_BACKUP dengan file yang dipilih:
Copy-Item -LiteralPath (Join-Path (Split-Path $patch) "cordis.patch.yml.bak-NAMA_BACKUP") `
  -Destination $patch -Force
```

**Bash:**

```bash
ls -lt "$HOME/.dsh/profiles/desktop"/cordis.patch.yml.bak-* | head
# Ganti path backup sesuai hasil di atas:
cp "$HOME/.dsh/profiles/desktop/cordis.patch.yml.bak-NAMA_BACKUP" \
  "$HOME/.dsh/profiles/desktop/cordis.patch.yml"
```

Jika `DSH_HOME` atau profil Anda berbeda, sesuaikan path.

### Menghapus blok secara manual (hati-hati)

Jika tidak ada backup dan blok orchestrator berada **paling akhir** di `cordis.patch.yml`:

1. Cari baris `# --- Orchestrator delegation setup (DSH 0.4.0-rc.1) ---`.
2. Hapus dari baris itu sampai akhir file.
3. Jangan menghapus baris lain yang Anda tambahkan setelah blok tersebut.
4. Restart DSH.

Cara paling aman tetap memulihkan backup. Jika ragu, minta bantuan sebelum mengedit file profil.

## Meminta bantuan

Saat membuka issue di GitHub, sertakan versi DSH, OS, profil, dan output validator. **Jangan** menyertakan token, API key, isi `.credentials.yaml`, atau seluruh `cordis.patch.yml` pribadi Anda.
