# 05 — Cara Mentrigger Orchestrator

Setelah restart, Anda tidak perlu menjalankan perintah khusus. Trigger dilakukan dengan **menulis tugas di sesi baru**.

## Alur dasar (mode default)

1. **Tutup total dan buka kembali DeepSeek Harness.**
2. Buka **Settings → Agent presets** untuk memastikan:
   - Kartu **Orchestrator** ada.
   - Kartu **Orchestrator** bertanda **New task default**.
3. Klik **New Session**.
4. Tulis tugas seperti biasa. Karena preset default adalah Orchestrator, sesi baru langsung memakai peran ini.
5. Kirim pesan. Sebelum delegasi pertama, Orchestrator meminta `specialist_explorer` membaca `AGENTS.md` root proyek dan `.agents/AGENTS.md`, lalu mengembalikan inventaris aturan per peran.
6. Orchestrator memilah aturan itu dan memanggil tool `specialist_*` dengan tugas plus potongan aturan yang relevan untuk masing-masing.

Tidak ada slash command `/orchestrator`. Orchestrator adalah **agent preset default**, dan `specialist_*` adalah **tool** yang dipanggil model.

## Yang terjadi sebelum delegasi pertama

1. Orchestrator meminta `specialist_explorer` membaca:
   - `AGENTS.md` di root proyek;
   - `.agents/AGENTS.md` di root proyek (atau `.agents/agents.md` bila nama itu yang ada).
2. Explorer mengembalikan daftar file yang dibaca dan inventaris aturan yang dikelompokkan per spesialis, termasuk aturan lintas peran.
3. Orchestrator memilah aturan: spesialis backend hanya mendapat aturan backend dan aturan lintas peran yang relevan; frontend hanya aturan frontend; demikian seterusnya.
4. Jika ada aturan yang bentrok dengan batas peran spesialis, Orchestrator mengikuti batas yang lebih ketat dan melaporkan konfliknya.
5. Spesialis **tidak** auto-load `AGENTS.md`; mereka mengikuti bagian “Project rules relevant to you” yang dikirim Orchestrator.

Jika ingin melihat prosesnya, tambahkan dalam prompt: “Tampilkan juga file aturan yang dibaca dan ringkasan pembagian aturan per spesialis.”

## Contoh prompt untuk memulai delegasi

Ganti bagian dalam kurung siku sesuai tugas Anda.

### Fitur end-to-end

```text
Gunakan Orchestrator untuk mengerjakan [nama fitur].

Mulai dengan specialist_architect untuk merancang kontrak API, batas modul,
dan kepemilikan file. Lalu:
- specialist_explorer: cari pola dan komponen terkait yang sudah ada di repo.
- specialist_backend: implementasikan perubahan server pada path [path backend].
- specialist_frontend: implementasikan UI pada path [path frontend].
- specialist_tester: tulis dan jalankan unit/integration test.
- specialist_security: audit auth, validasi input, dan penanganan secret.
- specialist_qa_browser: verifikasi flow utama di UI.

Jangan menugaskan dua penulis ke file yang sama secara bersamaan.
Kembalikan satu ringkasan akhir berisi perubahan, hasil verifikasi,
dan risiko yang tersisa.
```

### Investigasi tanpa mengubah kode

```text
Gunakan specialist_explorer untuk menjelaskan bagaimana [fitur/alur] bekerja
di repo ini. Cari bukti di kode dan dokumentasi, sebutkan path dan barisnya.
Jangan mengubah file apa pun. Kembalikan ringkasan yang bisa saya gunakan
untuk merencanakan perubahan.
```

### Audit keamanan

```text
Gunakan specialist_security untuk mengaudit [modul/endpoint] di repo ini.
Fokus pada autentikasi, otorisasi, validasi input, injeksi, penanganan secret,
dan risiko dependensi. Jangan mengubah file. Sajikan temuan berprioritas
dengan bukti file:baris dan rekomendasi perbaikan. Jika tidak ada temuan,
sebutkan apa yang sudah diperiksa dan risiko residualnya.
```

### Bug fix + tes

```text
Gunakan Orchestrator untuk memperbaiki bug [deskripsi bug dan langkah reproduksi].
- specialist_explorer: telusuri sumber bug dan kode terkait.
- specialist_backend: perbaiki di [path] dan jangan ubah file lain tanpa izin.
- specialist_tester: tambahkan tes regresi dan jalankan suite yang relevan.
Kembalikan ringkasan perubahan dan output pass/fail tes.
```

### Desain saja

```text
Gunakan specialist_architect untuk merancang [fitur/perubahan]. Hasilkan
module boundaries, kontrak API/type, alur data, peta kepemilikan file,
urutan rollout, risiko, dan acceptance criteria. Jangan mengubah file.
```

### Verifikasi UI / QA

```text
Gunakan specialist_qa_browser untuk memverifikasi flow [nama flow] di UI.
Periksa layout, error console, network error, aksesibilitas keyboard/label,
dan bandingkan dengan acceptance criteria berikut: [kriteria].
Jangan ubah source. Laporkan langkah yang diuji, bukti, dan defect beserta
langkah reproduksinya.
```

Lebih banyak contoh ada di [`examples/prompts.md`](../examples/prompts.md).

## Dari sesi lama atau preset lain

Sesi yang sudah berjalan **tidak otomatis berpindah preset**. Ada dua pilihan:

1. **Buat New Session** — cara paling sederhana untuk memakai Orchestrator sebagai root agent.
2. **Panggil tool `orchestrator` dari preset lain** (misalnya Standard, Creator, atau PTC). Tool ini tersedia di host untuk sesi yang tidak membatasi allowlist-nya. Contoh prompt:

```text
Gunakan tool orchestrator untuk membuat rencana dan mendelegasikan
pengerjaan [tugas] ke spesialis yang sesuai. Kembalikan satu ringkasan akhir.
```

Pada mode ini, Orchestrator berjalan sebagai child agent (depth 1), lalu memanggil spesialis (depth 2). Ingat bahwa Orchestrator child memakai satu slot dari delapan slot subagent.

## Apa yang akan terlihat di percakapan

- Tool call ke `specialist_architect`, `specialist_explorer`, `specialist_backend`, dan seterusnya.
- `list_agents` untuk melihat nama, status, dan kapasitas child.
- `wait_agent` saat Orchestrator menunggu pesan/hasil.
- Completion notice saat child selesai; Orchestrator lalu mengintegrasikan hasil.
- Satu jawaban akhir dari Orchestrator.

Anda tidak perlu memanggil `specialist_*` secara manual. Biarkan Orchestrator yang memilih dan menyusun urutannya.

## Tips agar delegasi benar-benar terjadi

1. **Tulis kata kerja delegasi secara eksplisit.** Contoh: “Delegasikan ke specialist_explorer…”, “Minta specialist_tester…”. Model tetap mengambil keputusan memanggil tool, dan instruksi eksplisit membantu.
2. **Beri scope dan acceptance criteria.** Sebutkan path, file, atau area yang boleh disentuh; hasil apa yang dianggap selesai.
3. **Jangan menugaskan dua penulis ke file yang sama.** Misalnya backend dan frontend biasanya aman dipisah; database dan backend yang mengubah file yang sama perlu diurutkan.
4. **Mulai dari peran yang tepat.** Tugas desain → arsitek dulu. Pencarian → explorer. Perubahan server → backend. UI → frontend. Tes → tester. UI live → QA browser. Audit → security.
5. **Tidak semua tugas butuh delapan spesialis.** Tugas kecil bisa memakai satu atau dua spesialis; Orchestrator memilih yang relevan.
6. **Jika model menjawab langsung tanpa delegasi**, ulangi dengan instruksi yang lebih tegas, misalnya: “Jangan jawab dari pengetahuan umum. Delegasikan pencarian ke specialist_explorer dan kembalikan bukti path/baris.”

## Jika Anda ingin menonaktifkan Orchestrator sebagai default

Buka **Settings → Agent presets**, pilih preset lain sebagai default, atau ubah `default: orchestrator` di `cordis.patch.yml` menjadi `default: standard` lalu restart. Lihat [Kustomisasi](06-kustomisasi.md).

Lanjutkan ke [Kustomisasi](06-kustomisasi.md) atau [Troubleshooting](08-troubleshooting.md).
