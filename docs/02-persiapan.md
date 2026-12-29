# 02 — Persiapan

Lakukan langkah ini sebelum mengubah file apa pun.

## 1. Tutup DeepSeek Harness

Tutup aplikasi **DeepSeek Harness Desktop sepenuhnya** (bukan hanya jendela sesi). Tujuannya:

- Menghindari file sedang ditulis bersamaan.
- Menghindari hot-reload yang bisa membuat toolset sesi yang sedang berjalan berubah.
- Memastikan perubahan terbaca bersih saat aplikasi dibuka lagi.

## 2. Temukan `DSH_HOME`

`DSH_HOME` adalah folder data DSH. Urutan penentuannya:

1. Nilai yang diberikan lewat konfigurasi/argumen aplikasi.
2. Environment variable `DSH_HOME`.
3. Default: folder `.dsh` di home pengguna.

**Windows PowerShell:**

```powershell
$dshHome = if ($env:DSH_HOME) { $env:DSH_HOME } else { Join-Path $HOME ".dsh" }
Write-Host "DSH_HOME = $dshHome"
Test-Path $dshHome
```

**macOS/Linux (bash):**

```bash
DSH_PATH="${DSH_HOME:-$HOME/.dsh}"
echo "DSH_HOME = $DSH_PATH"
test -d "$DSH_PATH" && echo "ditemukan"
```

Contoh di komputer asal repo ini, `DSH_HOME` adalah `D:\.dsh` karena dikonfigurasi lewat environment variable. Di banyak komputer lain nilainya `C:\Users\NAMA\.dsh` atau `~/.dsh`.

Jika folder tidak ditemukan, cari folder lain yang berisi `profiles/` atau jalankan ulang dengan `-DshHome` / `--dsh-home` pada installer.

## 3. Temukan profil yang ingin diubah

**Windows PowerShell:**

```powershell
Get-ChildItem (Join-Path $dshHome "profiles") -Directory |
  Select-Object Name, FullName
```

**macOS/Linux:**

```bash
ls -1 "$DSH_PATH/profiles"
```

Anda akan melihat profil seperti `desktop` atau `web`.

- **Aplikasi DeepSeek Harness Desktop** → biasanya `desktop`.
- **`dsh web` / profil web** → biasanya `web`.
- Jika Anda punya keduanya, pilih profil yang benar-benar Anda pakai. Installer akan meminta `-ProfileName`/`--profile` bila ada lebih dari satu profil.

Environment variable `DSH_PROFILE` (jika ada) menunjukkan profil aktif aplikasi yang sedang berjalan:

```powershell
Write-Host $env:DSH_PROFILE
```

```bash
echo "${DSH_PROFILE:-tidak diatur}"
```

Tentukan nama profil di variabel kerja:

```powershell
$profile = "desktop"   # ganti ke "web" jika perlu
$patch = Join-Path $dshHome "profiles\$profile\cordis.patch.yml"
Test-Path $patch
```

```bash
PROFILE="desktop"      # ganti ke "web" jika perlu
PATCH="$DSH_PATH/profiles/$PROFILE/cordis.patch.yml"
test -f "$PATCH" && echo "patch ditemukan"
```

## 4. Backup `cordis.patch.yml`

Backup wajib sebelum mengedit. Simpan di folder yang sama agar mudah dikembalikan.

**Windows PowerShell:**

```powershell
Copy-Item -LiteralPath $patch -Destination "$patch.bak-$(Get-Date -Format yyyyMMdd-HHmmss)"
Get-ChildItem (Split-Path $patch) -Filter "cordis.patch.yml*"
```

**macOS/Linux:**

```bash
cp "$PATCH" "$PATCH.bak-$(date +%Y%m%d-%H%M%S)"
ls -l "$PATCH"*
```

Jika nanti terjadi kesalahan, cukup salin file backup kembali ke `cordis.patch.yml`.

## 5. Cek versi DSH

Buka aplikasi DSH dan lihat informasi versi, atau — jika perintah `dsh` tersedia di PATH — jalankan:

```bash
dsh --version
```

Repo ini diuji pada **DSH `0.4.0-rc.1`**. Jika versi Anda berbeda jauh, skema baris `dsh-tool-subagent` atau `dsh-agent-preset` bisa berbeda. Jangan mencampur potongan konfigurasi dari versi lain tanpa memeriksa dokumentasi versi Anda.

## 6. Unduh repo

Pilih salah satu:

**Git clone (disarankan):**

```bash
git clone https://github.com/YanuarArif/dsh-orchestrator-presets.git
cd dsh-orchestrator-presets
```

**Atau unduh ZIP** dari halaman GitHub repo, ekstrak, lalu buka terminal di folder hasil ekstrak.

Di Windows, contoh variabel lokasi repo:

```powershell
$repo = "C:\path\ke\dsh-orchestrator-presets"
```

Di macOS/Linux:

```bash
REPO="$HOME/dsh-orchestrator-presets"
```

## Checklist sebelum lanjut

- [ ] DeepSeek Harness sudah ditutup total.
- [ ] `DSH_HOME` sudah diketahui dan foldernya ada.
- [ ] Profil (`desktop`/`web`) sudah ditentukan.
- [ ] `cordis.patch.yml` ada dan sudah dibackup.
- [ ] Versi DSH sudah dicek — idealnya `0.4.0-rc.1`.
- [ ] Repo sudah di-clone/diekstrak.

Lanjutkan ke [Instalasi manual](03-instalasi-manual.md) atau [Instalasi otomatis](04-instalasi-otomatis.md).
