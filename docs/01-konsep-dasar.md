# 01 — Konsep Dasar

Dokumen ini menjelaskan cara kerja setup tanpa mengandaikan Anda sudah pernah menulis konfigurasi DSH.

## Analogi sederhana

Bayangkan sebuah proyek yang dikerjakan sebuah tim:

- **Orchestrator** adalah manajer proyek. Ia tidak menulis kode sendiri; ia memecah pekerjaan, memberi instruksi, memantau siapa yang masih bekerja, dan menggabungkan hasil.
- **Delapan spesialis** adalah anggota tim: arsitek, backend, database, explorer, frontend, QA browser, security, dan tester.
- Setiap anggota hanya diberi alat yang sesuai dengan perannya. Arsitek tidak diberi alat tulis; backend tidak diberi akses database; Orchestrator tidak diberi alat file atau shell.

Di DSH, “anggota tim” ini adalah **agent** yang masing-masing memiliki **preset** sendiri. Mereka berkomunikasi lewat mekanisme **subagent**.

## Istilah DSH yang perlu dikenal

| Istilah | Arti sederhana |
|---|---|
| **DeepSeek Harness (DSH)** | Aplikasi yang menjalankan agent AI dengan tool, sesi, dan profil. |
| **DSH_HOME** | Folder data DSH. Default `~/.dsh` (Windows: `%USERPROFILE%\.dsh`), tetapi bisa diatur lewat environment variable `DSH_HOME`. Di komputer asal repo ini: `D:\.dsh`. |
| **Profil** | Folder di `DSH_HOME/profiles/<nama>`, misalnya `desktop` atau `web`. |
| **`cordis.patch.yml`** | Lapisan konfigurasi milik pengguna di dalam folder profil. File ini menimpa atau menambah baris plugin dari bundle DSH. Di sinilah setup ini dipasang. |
| **Plugin** | Paket yang menambah layanan atau tool ke DSH. Contoh: `@deepseek-ai/dsh-tool-fs`, `@deepseek-ai/dsh-tool-subagent`. |
| **Tool** | Fungsi yang bisa dipanggil model, misalnya `read`, `write`, `pwsh`, `web_search`. |
| **Agent preset** | Resep yang menentukan persona, tool, dan batasan seorang agent. Di `0.4.0-rc.1` preset dideklarasikan sebagai baris `@deepseek-ai/dsh-agent-preset` berisi daftar plugin anak. |
| **Subagent** | Agent anak yang berjalan dalam sesi terpisah dan memiliki konteks sendiri. |
| **`spawn`** | Provider subagent yang membuat agent anak baru dalam proses yang sama. |

## Komponen yang dipasang repo ini

### 1. Sembilan agent preset

Sembilan preset didefinisikan di folder [`presets/`](../presets/) dan disalin ke dalam blok patch aktif:

- `orchestrator`
- `architect`
- `backend`
- `database`
- `explorer`
- `frontend`
- `qa-browser`
- `security`
- `tester`

Setiap preset berisi:

- `@deepseek-ai/dsh-persona` — identitas dan aturan peran.
- `@deepseek-ai/dsh-tool-fs` dan tool lain sesuai peran.
- `@deepseek-ai/dsh-tool-registry-native` dengan daftar `allow` — hanya tool yang ada di daftar ini yang bisa dilihat dan dipanggil agent tersebut.
- **Orchestrator** memuat `@deepseek-ai/dsh-agent-instructions` untuk menerima instruksi workspace, serta grup `compaction` agar percakapan panjang bisa dipadatkan.
- **Delapan spesialis sengaja tidak memuat `@deepseek-ai/dsh-agent-instructions`.** Mereka tidak auto-load `AGENTS.md`; aturan proyek hanya masuk melalui potongan yang dikirim Orchestrator di prompt tugas.

### 2. Baris host untuk subagent

Selain preset, patch menambahkan atau mengatur baris tingkat host:

| Baris | Fungsi |
|---|---|
| `subagent` (`@deepseek-ai/dsh-subagent`) | Layanan subagent, dengan `maxActiveSubagents: 8`. |
| `subagent-spawn-in-process` | Backend `spawn`, dengan `providerName: spawn`. |
| `tool-subagent` | Tool `orchestrator` dengan `agentPreset: orchestrator`, `maxDepth: 2`, `modelSelection: true`. |
| Delapan baris `tool-subagent-*` | Tool `specialist_architect` sampai `specialist_tester`, masing-masing terikat ke preset-nya. |
| `tool-subagent-control` | Mengaktifkan `list_agents`, `wait_agent`, dan `send_message` (tanpa `interrupt_agent`). |
| `agent-preset-registry` | Mengatur preset default untuk sesi baru ke `orchestrator`. |

Semua baris itu berada di blok [`patch/orchestrator.patch.yml`](../patch/orchestrator.patch.yml). Installer menambahkan blok itu ke akhir `cordis.patch.yml` profil Anda tanpa menghapus baris yang sudah ada.

## Alur delegasi

```text
Anda
  │  menulis tugas di New Session (preset default: orchestrator)
  ▼
Orchestrator (root agent, depth 0)
  │  1. meminta specialist_explorer membaca AGENTS.md root + .agents/AGENTS.md
  │  2. menerima inventaris aturan, memilah per peran, menyelesaikan konflik
  │  3. memanggil specialist_* dengan tugas + slice aturan yang relevan
  ▼
Spesialis (child, depth 1)
  │  memakai tool yang diizinkan + slice aturan dari Orchestrator
  │  mengirim hasil akhir ke parent secara otomatis
  ▼
Orchestrator mengumpulkan hasil, menyelesaikan konflik
  ▼
Satu ringkasan akhir untuk Anda
```

### Routing aturan proyek

`AGENTS.md` biasanya berisi aturan untuk seluruh proyek, sedangkan setiap spesialis punya aturan bawaan sendiri. Karena itu Orchestrator mengikuti prosedur berikut:

1. **Rule intake wajib.** Sebelum delegasi pertama, Orchestrator meminta `specialist_explorer` membaca `AGENTS.md` di root proyek dan `.agents/AGENTS.md` (serta `.agents/agents.md` bila ada). Explorer melaporkan file yang dibaca dan inventaris aturan yang dikelompokkan per peran: architect, backend, database, explorer, frontend, qa-browser, security, tester, dan aturan lintas peran.
2. **Rule slicing.** Orchestrator tidak meneruskan seluruh `AGENTS.md` ke semua spesialis. Untuk setiap delegasi, ia menyusun bagian **“Project rules relevant to you”** yang hanya memuat aturan yang berlaku untuk peran dan tugas spesialis tersebut, lengkap dengan rujukan file/bagian.
3. **Tidak melonggarkan batas.** Aturan proyek tidak boleh memperluas izin tool atau mengalahkan batasan peran/preset. Jika ada aturan proyek yang bertentangan dengan batasan spesialis atau dengan aturan lain, Orchestrator mengikuti batas yang lebih ketat, tidak mengirim instruksi yang saling bertentangan, dan melaporkan konflik itu di ringkasan akhir.
4. **Fallback.** Jika kedua file tidak ada atau tidak bisa dibaca, Orchestrator menyatakannya dan melanjutkan hanya dengan aturan bawaan spesialis; ia tidak mengarang aturan proyek.

Spesialis tidak diperintahkan membaca seluruh `AGENTS.md` sendiri. Mereka mengikuti slice aturan yang diberikan Orchestrator.

### Peran tool kontrol

- **`list_agents`** — melihat daftar agent dalam pohon, status `running`/`inactive`, dan kapasitas slot.
- **`wait_agent`** — menunggu pesan/hasil berikutnya untuk pemanggil. Ini bukan polling berulang.
- **`send_message`** — mengirim instruksi lanjutan atau pertanyaan ke child yang masih/resident.

### Batas kedalaman (`maxDepth`)

Semua tool delegasi memakai `maxDepth: 2`:

- Dalam mode default, root adalah Orchestrator (depth 0). Spesialis dipanggil pada depth 1, jadi masih di bawah batas.
- Jika Anda memanggil tool `orchestrator` dari preset lain (misalnya Standard), Orchestrator anak berada di depth 1 dan spesialis berada di depth 2.
- Preset spesialis tidak memasang tool delegasi apa pun, sehingga mereka tidak bisa memanggil spesialis lain.

### Kapasitas (`maxActiveSubagents: 8`)

Delapan slot berlaku untuk pohon subagent di bawah satu root:

- Mode default: root adalah Orchestrator. Delapan spesialis bisa menempati delapan slot.
- Jika Orchestrator dipanggil sebagai child dari preset lain, Orchestrator anak itu memakai satu slot, sehingga tersisa tujuh slot untuk spesialis pada saat yang sama.

Agent yang sudah selesai tetap bisa tersimpan sebagai sesi; slot dihitung untuk aktivasi yang masih hidup/materializing.

## Kenapa `.agent-presets` saja tidak cukup?

Pada DSH `0.4.0-rc.1`, **registry preset tidak memindai folder `.agent-presets/`**. Preset yang benar-benar dimuat adalah baris `@deepseek-ai/dsh-agent-preset` di `cordis.patch.yml` (atau di bundle yang terpasang).

Karena itu repo ini:

1. Menyimpan definisi kanonik di [`presets/`](../presets/).
2. Menyertakan baris inline yang identik di [`patch/orchestrator.patch.yml`](../patch/orchestrator.patch.yml).
3. Menyalin file ke `DSH_HOME/.agent-presets/` hanya sebagai **salinan referensi/referensi manual**, bukan sumber yang dibaca otomatis.

Jika Anda mengubah isi `presets/` atau `.agent-presets/` tanpa mengubah baris inline di patch, perilaku agent tidak berubah. Lihat [Kustomisasi](06-kustomisasi.md).

## Perbedaan skema `0.4.0-rc.1`

| Hal | Perilaku versi ini | Keputusan repo |
|---|---|---|
| `backgroundMode` | Tidak ada di skema `dsh-tool-subagent` | Tidak digunakan |
| `enableRunInBackground` | Tidak ada di skema | Tidak digunakan; child `spawn` selalu dikelola sebagai background activation |
| `modelSelectionSettings` | Tidak ada di skema | Diganti `modelSelection: true` pada tool `orchestrator` |
| One-shot child | `spawn` selalu continuable | Spesialis tidak diberi tool delegasi dan diminta menyelesaikan tugas lalu melapor; ini bukan isolasi one-shot di level runtime |
| `.agent-presets` | Tidak dipindai | Definisi aktif ditulis inline di `cordis.patch.yml` |

## Apa yang tidak dilakukan setup ini

- Tidak mengubah `package.json` profil atau menginstal paket npm ke DSH.
- Tidak menyimpan API key atau kredensial.
- Tidak menjamin `lsp` tersedia (paket LSP belum terpasang di runtime `0.4.0-rc.1`).
- Tidak menjamin Playwright/browser-use tersedia (QA Browser memakai `cua_run_code` bila Computer Use aktif, dan shell untuk E2E runner proyek).
- Tidak membuat sandbox keamanan penuh. Batas read-only untuk peran tertentu berlaku pada tool file dan allowlist/instruksi, bukan isolasi OS. Baca [Keamanan dan batasan](07-keamanan-dan-batasan.md).

Lanjutkan ke [Persiapan](02-persiapan.md).
