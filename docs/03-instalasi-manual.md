# 03 — Instalasi Manual

Panduan ini tidak memakai skrip installer. Anda menyalin preset dan menempelkan blok patch sendiri. Cocok untuk memahami setiap perubahan atau jika Anda tidak ingin menjalankan skrip.

> **Peringatan:** Jangan menambahkan blok patch dua kali. Jika pengecekan di langkah 5 menemukan `Orchestrator delegation setup` sudah ada, **berhenti** — setup sudah terpasang.

## Langkah 0 — Siapkan variabel

**Windows PowerShell** (jalankan di folder repo yang sudah di-clone):

```powershell
$dshHome = if ($env:DSH_HOME) { $env:DSH_HOME } else { Join-Path $HOME ".dsh" }
$profile = "desktop"   # ganti ke "web" bila perlu
$repo = (Get-Location).Path
$patch = Join-Path $dshHome "profiles\$profile\cordis.patch.yml"

Write-Host "DSH_HOME : $dshHome"
Write-Host "Profil   : $profile"
Write-Host "Patch    : $patch"
Test-Path -LiteralPath $patch
```

**macOS/Linux** (jalankan di folder repo):

```bash
DSH_PATH="${DSH_HOME:-$HOME/.dsh}"
PROFILE="desktop"      # ganti ke "web" bila perlu
REPO="$(pwd)"
PATCH="$DSH_PATH/profiles/$PROFILE/cordis.patch.yml"

echo "DSH_HOME : $DSH_PATH"
echo "Profil   : $PROFILE"
echo "Patch    : $PATCH"
test -f "$PATCH" && echo "patch ditemukan"
```

Jika `Test-Path`/`test -f` gagal, kembali ke [Persiapan](02-persiapan.md) dan pastikan `DSH_HOME` serta nama profil benar.

## Langkah 1 — Pastikan DSH sudah ditutup

Tutup total DeepSeek Harness sebelum melanjutkan. Jangan menjalankan DSH selama proses edit.

## Langkah 2 — Backup patch

**PowerShell:**

```powershell
Copy-Item -LiteralPath $patch -Destination "$patch.bak-$(Get-Date -Format yyyyMMdd-HHmmss)"
```

**Bash:**

```bash
cp "$PATCH" "$PATCH.bak-$(date +%Y%m%d-%H%M%S)"
```

Catat nama file backup yang muncul.

## Langkah 3 — Salin sembilan file preset ke `.agent-presets`

File ini adalah salinan referensi. Konfigurasi yang benar-benar aktif tetap berasal dari blok patch di langkah 5.

**PowerShell:**

```powershell
$presetTarget = Join-Path $dshHome ".agent-presets"
New-Item -ItemType Directory -Force -Path $presetTarget | Out-Null
Copy-Item -Path (Join-Path $repo "presets\*.yml") -Destination $presetTarget -Force
Get-ChildItem $presetTarget -Filter "*.yml" | Select-Object Name
```

Harus muncul sembilan file: `architect.yml`, `backend.yml`, `database.yml`, `explorer.yml`, `frontend.yml`, `orchestrator.yml`, `qa-browser.yml`, `security.yml`, `tester.yml`.

**Bash:**

```bash
mkdir -p "$DSH_PATH/.agent-presets"
cp "$REPO"/presets/*.yml "$DSH_PATH/.agent-presets/"
ls -1 "$DSH_PATH/.agent-presets"/*.yml
```

## Langkah 4 — Cek apakah blok sudah pernah dipasang

**PowerShell:**

```powershell
Select-String -LiteralPath $patch -Pattern "Orchestrator delegation setup"
```

**Bash:**

```bash
grep -n "Orchestrator delegation setup" "$PATCH" || true
```

- **Tidak ada output** → lanjut ke langkah 5.
- **Ada output** → setup sudah terpasang. Jangan menambahkan lagi. Jika ingin memasang ulang dari bersih, pulihkan backup terlebih dahulu (lihat [Troubleshooting](08-troubleshooting.md#rollback)).

## Langkah 5 — Tambahkan blok patch ke akhir `cordis.patch.yml`

Blok yang akan ditambahkan ada di [`patch/orchestrator.patch.yml`](../patch/orchestrator.patch.yml). Blok ini berisi:

- 5 baris override: default preset, `subagent`, `subagent-spawn-in-process`, `tool-subagent` (orchestrator), `tool-subagent-control`.
- 1 blok `insert` berisi 8 tool spesialis + 9 baris preset inline.

### Opsi A — lewat PowerShell

```powershell
$block = Get-Content -Raw -LiteralPath (Join-Path $repo "patch\orchestrator.patch.yml")
$utf8NoBom = [System.Text.UTF8Encoding]::new($false)
[System.IO.File]::AppendAllText($patch, "`n`n" + $block.TrimEnd() + "`n", $utf8NoBom)
```

Perintah ini hanya **menambahkan** di akhir file; isi lama tidak diubah.

### Opsi B — lewat bash

```bash
printf '\n\n' >> "$PATCH"
cat "$REPO/patch/orchestrator.patch.yml" >> "$PATCH"
printf '\n' >> "$PATCH"
```

### Opsi C — editor teks (Notepad, VS Code, nano, dsb.)

1. Buka `cordis.patch.yml` dengan editor teks UTF-8.
2. Letakkan kursor di baris kosong paling akhir.
3. Buka [`patch/orchestrator.patch.yml`](../patch/orchestrator.patch.yml), salin **seluruh isinya**.
4. Tempel di akhir `cordis.patch.yml`. Pastikan ada minimal satu baris kosong sebelum baris pertama `# --- Orchestrator delegation setup ...`.
5. Simpan dengan encoding UTF-8 (tanpa BOM) dan newline LF atau CRLF yang konsisten dengan file asli.

Jangan mengubah baris-baris lama di `cordis.patch.yml`.

## Langkah 6 — Verifikasi hasil edit

**PowerShell:**

```powershell
Select-String -LiteralPath $patch -Pattern "Orchestrator delegation setup","toolName: orchestrator","toolName: specialist_qa_browser","default: orchestrator"
(Get-ChildItem (Join-Path $dshHome ".agent-presets") -Filter "*.yml").Count
```

**Bash:**

```bash
grep -nE "Orchestrator delegation setup|toolName: orchestrator|toolName: specialist_qa_browser|default: orchestrator" "$PATCH"
ls -1 "$DSH_PATH/.agent-presets"/*.yml | wc -l
```

Yang diharapkan:

- Empat baris/lebih hasil pencarian (marker, tool orchestrator, tool QA browser, default orchestrator).
- Jumlah file preset: `9`.

### Validasi otomatis (opsional, perlu Node.js)

Jika Node.js 18+ dan npm tersedia:

```bash
cd "$REPO"
npm install
npm run validate -- --installed --dsh-home "$DSH_PATH" --profile "$PROFILE"
```

Di Windows PowerShell, dari folder repo:

```powershell
npm install
npm run validate -- --installed --dsh-home $dshHome --profile $profile
```

Jika memakai default `~/.dsh` dan profil `desktop`, cukup:

```bash
npm run validate -- --installed
```

Output yang benar berakhir dengan:

```text
Validasi berhasil.
  Preset      : 9
  Tool        : 9 (orchestrator + 8 specialist_*)
  Baris patch : 5 override + 17 insert
  Terpasang   : desktop di ...
```

## Langkah 7 — Restart dan cek di DSH

1. Buka kembali DeepSeek Harness.
2. Buka **Settings → Agent presets**.
3. Pastikan ada sembilan kartu **Custom**: Orchestrator, Architect, Backend, Database, Explorer, Frontend, QA Browser, Security, Tester.
4. Kartu **Orchestrator** harus bertanda **New task default**.
5. Klik **New Session**. Tulis tugas seperti biasa, misalnya dari [`examples/prompts.md`](../examples/prompts.md).

Jika kartu tidak muncul, lihat [Troubleshooting](08-troubleshooting.md).

## Langkah 8 — Jika gagal di tengah jalan

Pulihkan backup:

**PowerShell:**

```powershell
Copy-Item -LiteralPath "<path-backup>" -Destination $patch -Force
```

**Bash:**

```bash
cp "<path-backup>" "$PATCH"
```

Lalu restart DSH. File preset di `.agent-presets` boleh dibiarkan atau dihapus; file tersebut tidak memengaruhi pemuatan preset di `0.4.0-rc.1`.

Lanjutkan ke [Cara mentrigger Orchestrator](05-cara-mentrigger.md).
