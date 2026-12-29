# 04 — Instalasi Otomatis

Installer melakukan langkah-langkah di [Instalasi manual](03-instalasi-manual.md) secara otomatis dan membuat backup. Installer **tidak** membutuhkan Node.js dan **tidak** mengubah `package.json` profil.

> **Tutup total DeepSeek Harness sebelum menjalankan installer.** Setelah selesai, buka kembali aplikasi.

## Windows (PowerShell)

Jalankan dari folder repo yang sudah di-clone:

```powershell
cd C:\path\ke\dsh-orchestrator-presets

# Hanya jika PowerShell memblokir eksekusi skrip:
Set-ExecutionPolicy -Scope Process Bypass -Force

.\scripts\install.ps1
```

Jika PowerShell 5.1/7 menampilkan kebijakan eksekusi saat pertama kali, perintah `Set-ExecutionPolicy -Scope Process Bypass -Force` hanya mengubah kebijakan untuk jendela PowerShell tersebut.

### Opsi PowerShell

| Opsi | Arti |
|---|---|
| `-DshHome "D:\.dsh"` | Menentukan folder DSH_HOME secara eksplisit. Jika tidak diisi, skrip memakai `$env:DSH_HOME`, lalu `%USERPROFILE%\.dsh`. |
| `-ProfileName desktop` | Menentukan profil. Jika tidak diisi, skrip memakai `$env:DSH_PROFILE` bila valid; jika hanya ada satu profil, profil itu dipakai. |
| `-Force` | Menimpa file di `.agent-presets` yang isinya berbeda (file lama dibackup). Tidak menimpa `cordis.patch.yml`; duplikasi blok tetap ditolak. |

Contoh:

```powershell
.\scripts\install.ps1 -DshHome "D:\.dsh" -ProfileName desktop
```

Jika lupa lokasi DSH:

```powershell
.\scripts\install.ps1 -ProfileName web
```

## macOS / Linux (bash)

```bash
cd ~/dsh-orchestrator-presets
chmod +x scripts/install.sh
./scripts/install.sh
```

### Opsi bash

| Opsi | Arti |
|---|---|
| `--dsh-home "$HOME/.dsh"` | Menentukan folder DSH_HOME secara eksplisit. Default: `$DSH_HOME` atau `~/.dsh`. |
| `--profile desktop` | Menentukan profil (`desktop` atau `web`). Default: `$DSH_PROFILE` bila valid, atau satu-satunya profil yang terdeteksi. |
| `--force` | Menimpa file `.agent-presets` yang berbeda (file lama dibackup). Blok patch yang sudah ada tetap ditolak. |
| `-h`, `--help` | Menampilkan bantuan. |

Contoh:

```bash
./scripts/install.sh --dsh-home "$HOME/.dsh" --profile web
```

## Yang dilakukan installer

1. **Menemukan DSH_HOME** dari argumen → environment variable → lokasi default.
2. **Menemukan profil** dari argumen → `DSH_PROFILE` → deteksi otomatis. Jika ada beberapa profil dan tidak ada yang dipilih, installer berhenti dan meminta `-ProfileName`/`--profile`.
3. **Memeriksa bentrok file** di `.agent-presets` sebelum mengubah apa pun. File yang berbeda akan ditolak kecuali `-Force`/`--force`.
4. **Membuat backup** `cordis.patch.yml` dengan nama `cordis.patch.yml.bak-YYYYMMDD-HHMMSS` di folder profil yang sama.
5. **Menyalin 9 file preset** ke `DSH_HOME/.agent-presets/` (salinan referensi).
6. **Menambahkan blok patch** dari `patch/orchestrator.patch.yml` ke akhir `cordis.patch.yml`. Isi lama tidak diubah.
7. **Memverifikasi** bahwa isi lama masih menjadi prefix dan marker blok ada. Jika gagal, patch dikembalikan dari backup.
8. **Menolak pemasangan ganda** bila marker `# --- Orchestrator delegation setup (DSH 0.4.0-rc.1) ---` sudah ada di patch.

Installer tidak menjalankan `npm install` dan tidak memvalidasi skema plugin. Untuk validasi tambahan (opsional, perlu Node.js), lihat bagian berikut.

## Contoh output

```text
Setup orchestrator berhasil dipasang.
  Profil      : desktop
  Patch       : D:\.dsh\profiles\desktop\cordis.patch.yml
  Backup      : D:\.dsh\profiles\desktop\cordis.patch.yml.bak-20261229-104817
  Salinan     : D:\.dsh\.agent-presets

Langkah berikutnya:
  1. Tutup TOTAL DeepSeek Harness, lalu buka kembali.
  2. Buka Settings > Agent presets, pastikan Orchestrator ada dan menjadi New task default.
  3. Buat New Session dan kirim tugas seperti biasa.
```

## Validasi setelah installer

Dari folder repo, dengan Node.js 18+:

```bash
npm install
npm run validate -- --installed --dsh-home "D:/.dsh" --profile desktop
```

Di Windows PowerShell:

```powershell
npm install
npm run validate -- --installed --dsh-home "D:\.dsh" --profile desktop
```

Jika DSH memakai default `~/.dsh` dan profil `desktop`:

```bash
npm run validate -- --installed
```

## Jika ingin rollback

Gunakan file backup yang disebutkan installer:

```powershell
Copy-Item -LiteralPath "D:\.dsh\profiles\desktop\cordis.patch.yml.bak-YYYYMMDD-HHMMSS" `
  -Destination "D:\.dsh\profiles\desktop\cordis.patch.yml" -Force
```

```bash
cp "$HOME/.dsh/profiles/desktop/cordis.patch.yml.bak-YYYYMMDD-HHMMSS" \
  "$HOME/.dsh/profiles/desktop/cordis.patch.yml"
```

Lalu restart DSH. File `.agent-presets` boleh dibiarkan; file itu tidak memengaruhi pemuatan preset di `0.4.0-rc.1`.

## Jika installer menolak karena profil ganda

Misalnya muncul:

```text
ERROR: Ada beberapa profil (desktop, web). Jalankan ulang dengan -ProfileName desktop atau -ProfileName web.
```

Jawab dengan:

```powershell
.\scripts\install.ps1 -ProfileName desktop
```

atau:

```bash
./scripts/install.sh --profile web
```

## Jika PowerShell memblokir skrip

Pesan seperti `running scripts is disabled on this system` bisa diatasi untuk jendela ini saja:

```powershell
Set-ExecutionPolicy -Scope Process Bypass -Force
.\scripts\install.ps1
```

Jika kebijakan organisasi melarang perubahan kebijakan, gunakan [instalasi manual](03-instalasi-manual.md).

Lanjutkan ke [Cara mentrigger Orchestrator](05-cara-mentrigger.md).
