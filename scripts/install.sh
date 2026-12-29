#!/usr/bin/env bash
set -euo pipefail

SCRIPT_DIR="$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")" && pwd)"
REPO_ROOT="$(cd -- "$SCRIPT_DIR/.." && pwd)"
PRESET_SOURCE="$REPO_ROOT/presets"
PATCH_SOURCE="$REPO_ROOT/patch/orchestrator.patch.yml"
MARKER='# --- Orchestrator delegation setup (DSH 0.4.0-rc.1) ---'

DSH_HOME_ARG=""
PROFILE_ARG=""
FORCE=0

usage() {
  cat <<'EOF'
Memasang preset Orchestrator + 8 spesialis ke profil DeepSeek Harness (DSH).

Pemakaian:
  ./scripts/install.sh
  ./scripts/install.sh --profile web
  ./scripts/install.sh --dsh-home "$HOME/.dsh" --profile desktop
  ./scripts/install.sh --force

Opsi:
  --dsh-home PATH   Lokasi DSH_HOME (default: $DSH_HOME atau ~/.dsh)
  --profile NAME    Nama profil (desktop/web). Default: deteksi otomatis
  --force           Timpa file .agent-presets yang berbeda (file lama dibackup)
  -h, --help        Tampilkan bantuan ini
EOF
}

fail() {
  printf 'ERROR: %s\n' "$1" >&2
  exit 1
}

while [ "$#" -gt 0 ]; do
  case "$1" in
    --dsh-home)
      [ "$#" -ge 2 ] || fail "--dsh-home memerlukan sebuah path."
      DSH_HOME_ARG="$2"
      shift 2
      ;;
    --dsh-home=*)
      DSH_HOME_ARG="${1#*=}"
      shift
      ;;
    --profile)
      [ "$#" -ge 2 ] || fail "--profile memerlukan nama profil."
      PROFILE_ARG="$2"
      shift 2
      ;;
    --profile=*)
      PROFILE_ARG="${1#*=}"
      shift
      ;;
    --force)
      FORCE=1
      shift
      ;;
    -h|--help)
      usage
      exit 0
      ;;
    *)
      fail "Argumen tidak dikenal: $1. Jalankan dengan --help untuk melihat opsi."
      ;;
  esac
done

if [ -n "$DSH_HOME_ARG" ]; then
  DSH_PATH="$DSH_HOME_ARG"
elif [ -n "${DSH_HOME:-}" ] && [ -n "${DSH_HOME//[[:space:]]/}" ]; then
  DSH_PATH="$DSH_HOME"
else
  DSH_PATH="$HOME/.dsh"
fi

case "$DSH_PATH" in
  "~") DSH_PATH="$HOME" ;;
  "~/"*) DSH_PATH="$HOME/${DSH_PATH#\~/}" ;;
esac

[ -d "$DSH_PATH" ] || fail "Folder DSH_HOME tidak ditemukan: $DSH_PATH"
PROFILES_DIR="$DSH_PATH/profiles"
[ -d "$PROFILES_DIR" ] || fail "Folder profiles tidak ditemukan: $PROFILES_DIR"
[ -f "$PATCH_SOURCE" ] || fail "Blok patch repo tidak ditemukan: $PATCH_SOURCE"
[ -d "$PRESET_SOURCE" ] || fail "Folder preset repo tidak ditemukan: $PRESET_SOURCE"

PRESET_FILES=("$PRESET_SOURCE"/*.yml)
[ -e "${PRESET_FILES[0]}" ] || fail "Tidak ada file preset di $PRESET_SOURCE"
[ "${#PRESET_FILES[@]}" -eq 9 ] || fail "Diharapkan 9 file preset, ditemukan ${#PRESET_FILES[@]}."

AVAILABLE=()
for dir in "$PROFILES_DIR"/*; do
  [ -d "$dir" ] || continue
  if [ -f "$dir/cordis.patch.yml" ]; then
    AVAILABLE+=("$(basename "$dir")")
  fi
done
[ "${#AVAILABLE[@]}" -gt 0 ] || fail "Tidak ada profil dengan cordis.patch.yml di $PROFILES_DIR"

is_available() {
  local wanted="$1"
  local item
  for item in "${AVAILABLE[@]}"; do
    [ "$item" = "$wanted" ] && return 0
  done
  return 1
}

PROFILE_NAME="$PROFILE_ARG"
if [ -z "$PROFILE_NAME" ]; then
  if [ -n "${DSH_PROFILE:-}" ] && is_available "$DSH_PROFILE"; then
    PROFILE_NAME="$DSH_PROFILE"
  elif [ "${#AVAILABLE[@]}" -eq 1 ]; then
    PROFILE_NAME="${AVAILABLE[0]}"
  else
    fail "Ada beberapa profil (${AVAILABLE[*]}). Jalankan ulang dengan --profile desktop atau --profile web."
  fi
fi
is_available "$PROFILE_NAME" || fail "Profil '$PROFILE_NAME' tidak ditemukan. Profil yang tersedia: ${AVAILABLE[*]}"

PATCH_FILE="$PROFILES_DIR/$PROFILE_NAME/cordis.patch.yml"
if grep -Fq -- "$MARKER" "$PATCH_FILE"; then
  fail "Setup orchestrator sudah terpasang di $PATCH_FILE. Tidak ada perubahan yang dilakukan."
fi

PRESET_TARGET="$DSH_PATH/.agent-presets"
mkdir -p "$PRESET_TARGET"

for file in "${PRESET_FILES[@]}"; do
  dest="$PRESET_TARGET/$(basename "$file")"
  if [ -f "$dest" ] && ! cmp -s "$dest" "$file" && [ "$FORCE" -ne 1 ]; then
    fail "File preset sudah ada dan isinya berbeda: $dest. Pindahkan dulu atau jalankan ulang dengan --force."
  fi
done

TIMESTAMP="$(date +%Y%m%d-%H%M%S)"
BACKUP_FILE="$PATCH_FILE.bak-$TIMESTAMP"
cp "$PATCH_FILE" "$BACKUP_FILE"

for file in "${PRESET_FILES[@]}"; do
  dest="$PRESET_TARGET/$(basename "$file")"
  if [ -f "$dest" ] && [ "$FORCE" -eq 1 ] && ! cmp -s "$dest" "$file"; then
    cp "$dest" "$dest.bak-$TIMESTAMP"
  fi
  cp "$file" "$dest"
done

printf '\n\n' >> "$PATCH_FILE"
cat "$PATCH_SOURCE" >> "$PATCH_FILE"
printf '\n' >> "$PATCH_FILE"

if ! grep -Fq -- "$MARKER" "$PATCH_FILE"; then
  cp "$BACKUP_FILE" "$PATCH_FILE"
  fail "Verifikasi gagal. cordis.patch.yml telah dikembalikan dari backup."
fi

printf '\nSetup orchestrator berhasil dipasang.\n'
printf '  Profil      : %s\n' "$PROFILE_NAME"
printf '  Patch       : %s\n' "$PATCH_FILE"
printf '  Backup      : %s\n' "$BACKUP_FILE"
printf '  Salinan     : %s\n' "$PRESET_TARGET"
printf '\nLangkah berikutnya:\n'
printf '  1. Tutup TOTAL DeepSeek Harness, lalu buka kembali.\n'
printf '  2. Buka Settings > Agent presets, pastikan Orchestrator ada dan menjadi New task default.\n'
printf '  3. Buat New Session dan kirim tugas seperti biasa.\n\n'
