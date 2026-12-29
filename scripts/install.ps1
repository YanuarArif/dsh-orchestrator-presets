#Requires -Version 5.1
<#
.SYNOPSIS
  Memasang preset Orchestrator + 8 spesialis ke profil DeepSeek Harness (DSH).

.DESCRIPTION
  Skrip ini:
    1. Menemukan DSH_HOME dan profil aktif.
    2. Membuat backup cordis.patch.yml.
    3. Menyalin 9 file preset ke .agent-presets (salinan referensi).
    4. Menambahkan blok patch ke cordis.patch.yml tanpa mengubah isi lama.

  Skrip tidak memerlukan Node.js dan tidak mengubah package.json profil.

.EXAMPLE
  .\scripts\install.ps1
  .\scripts\install.ps1 -ProfileName web
  .\scripts\install.ps1 -DshHome "D:\.dsh" -ProfileName desktop
#>
[CmdletBinding()]
param(
  [string]$DshHome,
  [string]$ProfileName,
  [switch]$Force
)

$ErrorActionPreference = 'Stop'

$scriptDir = Split-Path -Parent $MyInvocation.MyCommand.Path
$repoRoot = Split-Path -Parent $scriptDir
$presetSource = Join-Path $repoRoot 'presets'
$patchSource = Join-Path $repoRoot 'patch\orchestrator.patch.yml'
$marker = '# --- Orchestrator delegation setup (DSH 0.4.0-rc.1) ---'

function Stop-WithError {
  param([string]$Message)
  Write-Host "ERROR: $Message" -ForegroundColor Red
  exit 1
}

if (-not $DshHome) {
  if ($env:DSH_HOME -and $env:DSH_HOME.Trim()) {
    $DshHome = $env:DSH_HOME.Trim()
  } elseif ($env:USERPROFILE) {
    $DshHome = Join-Path $env:USERPROFILE '.dsh'
  } elseif ($HOME) {
    $DshHome = Join-Path $HOME '.dsh'
  } else {
    Stop-WithError 'Folder DSH tidak diketahui. Jalankan ulang dengan -DshHome "C:\path\ke\.dsh".'
  }
}

if (-not (Test-Path -LiteralPath $DshHome -PathType Container)) {
  Stop-WithError "Folder DSH_HOME tidak ditemukan: $DshHome"
}
$profilesDir = Join-Path $DshHome 'profiles'
if (-not (Test-Path -LiteralPath $profilesDir -PathType Container)) {
  Stop-WithError "Folder profiles tidak ditemukan: $profilesDir"
}
if (-not (Test-Path -LiteralPath $patchSource -PathType Leaf)) {
  Stop-WithError "Blok patch repo tidak ditemukan: $patchSource"
}
if (-not (Test-Path -LiteralPath $presetSource -PathType Container)) {
  Stop-WithError "Folder preset repo tidak ditemukan: $presetSource"
}

$presetFiles = @(Get-ChildItem -LiteralPath $presetSource -Filter '*.yml' -File | Sort-Object Name)
if ($presetFiles.Count -ne 9) {
  Stop-WithError "Diharapkan 9 file preset di $presetSource, ditemukan $($presetFiles.Count)."
}

$available = @()
Get-ChildItem -LiteralPath $profilesDir -Directory | ForEach-Object {
  if (Test-Path -LiteralPath (Join-Path $_.FullName 'cordis.patch.yml') -PathType Leaf) {
    $available += $_.Name
  }
}
if ($available.Count -eq 0) {
  Stop-WithError "Tidak ada profil dengan cordis.patch.yml di $profilesDir"
}

if (-not $ProfileName) {
  if ($env:DSH_PROFILE -and ($available -contains $env:DSH_PROFILE)) {
    $ProfileName = $env:DSH_PROFILE
  } elseif ($available.Count -eq 1) {
    $ProfileName = $available[0]
  } else {
    Stop-WithError "Ada beberapa profil ($($available -join ', ')). Jalankan ulang dengan -ProfileName desktop atau -ProfileName web."
  }
}
if ($available -notcontains $ProfileName) {
  Stop-WithError "Profil '$ProfileName' tidak ditemukan. Profil yang tersedia: $($available -join ', ')"
}

$profileDir = Join-Path $profilesDir $ProfileName
$patchFile = Join-Path $profileDir 'cordis.patch.yml'
$original = [System.IO.File]::ReadAllText($patchFile)
if ($original.Contains($marker)) {
  Stop-WithError "Setup orchestrator sudah terpasang di $patchFile. Tidak ada perubahan yang dilakukan."
}

$presetTarget = Join-Path $DshHome '.agent-presets'
if (-not (Test-Path -LiteralPath $presetTarget -PathType Container)) {
  New-Item -ItemType Directory -Path $presetTarget | Out-Null
}

foreach ($file in $presetFiles) {
  $dest = Join-Path $presetTarget $file.Name
  if (Test-Path -LiteralPath $dest -PathType Leaf) {
    $same = (Get-FileHash -LiteralPath $dest -Algorithm SHA256).Hash -eq (Get-FileHash -LiteralPath $file.FullName -Algorithm SHA256).Hash
    if (-not $same -and -not $Force) {
      Stop-WithError "File preset sudah ada dan isinya berbeda: $dest. Pindahkan dulu atau jalankan ulang dengan -Force."
    }
  }
}

$timestamp = Get-Date -Format 'yyyyMMdd-HHmmss'
$backupFile = "$patchFile.bak-$timestamp"
Copy-Item -LiteralPath $patchFile -Destination $backupFile

foreach ($file in $presetFiles) {
  $dest = Join-Path $presetTarget $file.Name
  if ((Test-Path -LiteralPath $dest -PathType Leaf) -and $Force) {
    $same = (Get-FileHash -LiteralPath $dest -Algorithm SHA256).Hash -eq (Get-FileHash -LiteralPath $file.FullName -Algorithm SHA256).Hash
    if (-not $same) {
      Copy-Item -LiteralPath $dest -Destination "$dest.bak-$timestamp"
    }
  }
  Copy-Item -LiteralPath $file.FullName -Destination $dest -Force
}

$block = [System.IO.File]::ReadAllText($patchSource).TrimEnd()
$separator = if ($original.EndsWith("`n")) { "`n" } else { "`n`n" }
$newContent = $original + $separator + $block + "`n"
[System.IO.File]::WriteAllText($patchFile, $newContent, [System.Text.UTF8Encoding]::new($false))

$verify = [System.IO.File]::ReadAllText($patchFile)
if (-not ($verify.StartsWith($original) -and $verify.Contains($marker))) {
  Copy-Item -LiteralPath $backupFile -Destination $patchFile -Force
  Stop-WithError 'Verifikasi gagal. cordis.patch.yml telah dikembalikan dari backup.'
}

Write-Host ''
Write-Host 'Setup orchestrator berhasil dipasang.' -ForegroundColor Green
Write-Host "  Profil      : $ProfileName"
Write-Host "  Patch       : $patchFile"
Write-Host "  Backup      : $backupFile"
Write-Host "  Salinan     : $presetTarget"
Write-Host ''
Write-Host 'Langkah berikutnya:'
Write-Host '  1. Tutup TOTAL DeepSeek Harness, lalu buka kembali.'
Write-Host '  2. Buka Settings > Agent presets, pastikan Orchestrator ada dan menjadi New task default.'
Write-Host '  3. Buat New Session dan kirim tugas seperti biasa.'
Write-Host ''
