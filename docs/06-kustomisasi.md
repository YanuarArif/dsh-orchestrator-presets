# 06 — Kustomisasi

Panduan ini untuk Anda yang ingin mengubah perilaku setelah setup berjalan. Untuk pemakaian biasa, Anda tidak perlu mengubah apa pun.

## Di mana konfigurasi yang benar-benar aktif?

Ada dua tempat yang sering membingungkan:

| Lokasi | Peran di `0.4.0-rc.1` |
|---|---|
| `DSH_HOME/profiles/<profil>/cordis.patch.yml` | **Aktif.** Baris preset inline dan baris host di sini yang dimuat DSH. |
| `DSH_HOME/.agent-presets/*.yml` dan `presets/*.yml` di repo | Salinan referensi. Tidak dipindai otomatis oleh registry DSH. |

Jadi, untuk mengubah perilaku yang sedang berjalan, edit baris yang sesuai di `cordis.patch.yml` (di dalam blok `# --- Orchestrator delegation setup (DSH 0.4.0-rc.1) ---`). Jika Anda memelihara repo, samakan juga file di `presets/` dan jalankan validator.

> Setelah mengubah konfigurasi, **restart total DSH** dan buat sesi baru. Sesi yang sudah berjalan mempertahankan komposisi lama.

## Mengubah persona

Cari baris preset berdasarkan `id: preset-<nama>` di dalam `insert` pada `cordis.patch.yml`. Di dalam `config.plugins`, temukan plugin `@deepseek-ai/dsh-persona`, lalu ubah `config.prefix`.

Contoh:

```yaml
      - id: preset-backend
        name: '@deepseek-ai/dsh-agent-preset'
        config:
          id: backend
          plugins:
            - id: persona
              name: '@deepseek-ai/dsh-persona'
              config:
                prefix: |-
                  You are the Backend specialist...
```

Jaga indentasi YAML. Setelah edit, jalankan validator atau restart dan cek apakah kartu preset masih aktif di **Settings → Agent presets**. Jika preset rusak, kartu akan menampilkan diagnostik.

## Mengubah allowlist tool

Allowlist ada di plugin `@deepseek-ai/dsh-tool-registry-native` di dalam preset:

```yaml
      - id: tool-registry-native
        name: '@deepseek-ai/dsh-tool-registry-native'
        config:
          allow:
            - read
            - glob
            - grep
```

Aturan praktis:

- Tool harus **dipasang sebagai plugin** di preset yang sama (atau tersedia di scope agent) **dan** tercantum di `allow` agar terlihat oleh model.
- Menghapus nama dari `allow` menyembunyikan tool dari agent tersebut.
- Menambah nama tool yang tidak pernah dipasang tidak membuat tool itu ada; ia hanya tetap tidak tersedia.
- Jangan menambah `write`, `edit`, atau `apply_patch` ke preset read-only kecuali Anda benar-benar ingin melonggarkan batasnya.
- Tool shell (`bash`/`pwsh`) adalah akses luas. Instruksi “jangan ubah file” bukan sandbox OS.

Contoh: memberi backend kemampuan `glob` dan `grep`.

1. Tambahkan plugin `@deepseek-ai/dsh-tool-fs-search` ke `config.plugins` preset backend (lihat contoh di `presets/architect.yml`).
2. Tambahkan `glob` dan `grep` ke `allow` backend.
3. Restart dan uji di sesi baru.

## Mengubah preset default

Ada dua cara:

1. **Lewat UI (paling mudah):** buka **Settings → Agent presets**, pilih preset yang Anda inginkan sebagai default untuk tugas baru. Pilihan UI dapat disimpan sebagai `selectedDefault` dan mengalahkan nilai `default` di patch.
2. **Lewat patch:** ubah baris berikut di `cordis.patch.yml`:

```yaml
- id: agent-preset-registry
  name: '@deepseek-ai/dsh-agent-preset-registry'
  config:
    default: standard   # sebelumnya: orchestrator
```

Lalu restart total DSH. Jika Anda memilih default lewat UI, periksa apakah hasilnya sesuai; bila tidak, reset pilihan default di UI.

## Mengubah kapasitas dan kedalaman delegasi

### `maxActiveSubagents`

Di blok patch:

```yaml
- id: subagent
  name: '@deepseek-ai/dsh-subagent'
  config:
    maxActiveSubagents: 8
```

Nilai harus bilangan bulat positif. Angka yang lebih kecil membatasi jumlah child aktif. Untuk memakai delapan spesialis sekaligus dalam mode default, biarkan `8`. Jika memanggil `orchestrator` sebagai child dari preset lain, anak orchestrator itu sendiri memakai satu slot.

### `maxDepth`

Ada di setiap baris `tool-subagent`:

```yaml
      config:
        provider: spawn
        toolName: specialist_backend
        agentPreset: backend
        maxDepth: 2
```

`maxDepth` adalah batas kedalaman absolut. Dengan `2`:

- root Orchestrator (0) → spesialis (1): boleh.
- root preset lain (0) → Orchestrator anak (1) → spesialis (2): boleh.
- spesialis (2) → spesialis lain: ditolak, tetapi preset spesialis memang tidak memasang tool delegasi.

Jangan menurunkan ke `1` jika Anda memakai pola “panggil tool `orchestrator` dari preset lain”, karena spesialis di depth 2 akan ditolak.

## Menambah spesialis baru

Misalkan Anda ingin menambah `specialist_devops`. Di `cordis.patch.yml`, tambahkan tiga hal:

### 1. Preset baru di dalam `insert`

Salin kerangka preset yang ada (misalnya backend) dan ubah `id`, `name`, `description`, `order`, persona, plugin, serta allowlist. Pastikan `config.id` unik dan hanya memakai huruf kecil, angka, serta tanda hubung.

> Preset baru juga wajib memuat paragraf keselamatan C: yang sama persis seperti preset lain. Cuplikan berikut menandai letaknya; salin paragraf lengkapnya dari preset yang sudah ada, jangan hanya menulis `[salin ...]` di bawah.

```yaml
    - id: preset-devops
      name: '@deepseek-ai/dsh-agent-preset'
      config:
        id: devops
        name: DevOps
        description: Spesialis konfigurasi deployment dan CI.
        order: 19
        plugins:
          - id: persona
            name: '@deepseek-ai/dsh-persona'
            config:
              prefix: |-
                [salin paragraf keselamatan C: lengkap dari preset lain di sini]

                You are the DevOps specialist...
          - id: tool-fs
            name: '@deepseek-ai/dsh-tool-fs'
            config:
              read: true
              readImage: false
              write: true
              edit: true
              applyPatch: true
          - id: tool-bash
            name: '@deepseek-ai/dsh-tool-bash'
            disabled: !!js process.platform === 'win32'
          - id: tool-pwsh
            name: '@deepseek-ai/dsh-tool-pwsh'
            disabled: !!js process.platform !== 'win32'
          - id: tool-registry-native
            name: '@deepseek-ai/dsh-tool-registry-native'
            config:
              allow:
                - read
                - write
                - edit
                - apply_patch
                - bash
                - pwsh
```

Jangan menambahkan `@deepseek-ai/dsh-agent-instructions` ke preset spesialis. Plugin itu hanya dipasang di preset Orchestrator; dengan begitu spesialis tidak auto-load seluruh `AGENTS.md` dan hanya menerima potongan aturan yang relevan dari Orchestrator. Jika Anda ingin mengubah aturan routing, edit bagian **“Project rule intake”** dan **“Rule slicing and conflict handling”** pada persona Orchestrator, lalu restart DSH.

### 2. Tool delegasi untuk spesialis baru

Tambahkan di `insert` yang sama (di luar `config.plugins` preset):

```yaml
    - id: tool-subagent-devops
      name: '@deepseek-ai/dsh-tool-subagent'
      config:
        provider: spawn
        toolName: specialist_devops
        agentPreset: devops
        maxDepth: 2
```

### 3. Tambahkan ke allowlist Orchestrator

Di preset `orchestrator`, pada `@deepseek-ai/dsh-tool-registry-native.config.allow`, tambahkan:

```yaml
            - specialist_devops
```

Restart DSH, lalu cek kartu **DevOps** di Settings dan uji di sesi baru. Jika Anda memelihara repo, tambahkan file `presets/devops.yml`, tempel baris yang sama di `patch/orchestrator.patch.yml`, dan perbarui `scripts/validate.mjs` (daftar `PRESET_IDS`, `ORDERS`, `SPECIALIST_TOOLS`, dan aturan allowlist) agar `npm run validate` tetap lulus.

## Menghapus atau menonaktifkan spesialis

1. Hapus baris tool delegasinya (`tool-subagent-...`) dari `insert`.
2. Hapus namanya dari `allow` Orchestrator.
3. Opsional: hapus baris preset-nya bila tidak dipakai lagi.
4. Jangan menyisakan baris tool dengan `agentPreset` yang tidak ada.
5. Restart dan buat sesi baru.

## Tentang model selection

Baris tool `orchestrator` memiliki `modelSelection: true`. Ini membuat tool tersebut menerima field opsional `provider`, `model`, dan `reasoning_effort`.

Kebijakan route mana yang boleh dipilih diatur oleh setting host `subagent-model-selection-settings`. Repo ini **tidak mengubah** setting tersebut. Pada profil yang diuji, setting itu dibiarkan nonaktif, sehingga pemilihan route eksplisit dibatasi pada route model parent saat ini. Jika Anda ingin mengaktifkan pemilihan lintas model, pelajari setting tersebut di dokumentasi DSH versi Anda dan isi `allowedModels` dengan benar; konfigurasi yang salah dapat membuat delegasi ditolak.

## Tentang `lsp`

Allowlist backend dan frontend sudah memuat `lsp`, tetapi paket `@deepseek-ai/dsh-tool-lsp` tidak terpasang di runtime Desktop `0.4.0-rc.1` yang diuji. Untuk mengaktifkannya nanti, Anda perlu memasang paket tool LSP beserta provider bahasa yang sesuai dengan DSH versi Anda. Sampai saat itu, gunakan type checker/build melalui shell.

## Setelah kustomisasi apa pun

1. Restart total DSH.
2. Buka **Settings → Agent presets** dan pastikan kartu preset tidak menampilkan error.
3. Buat **New Session** (sesi lama mungkin masih memakai komposisi lama).
4. Jika memelihara repo, jalankan:

```bash
npm run validate
```

Lanjutkan ke [Keamanan dan batasan](07-keamanan-dan-batasan.md).
