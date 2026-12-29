# Contoh Prompt Siap Pakai

Salin, ganti bagian dalam `[...]`, lalu kirim di sesi baru dengan preset **Orchestrator**. Anda juga bisa memanggil tool `orchestrator` dari preset lain.

> Tips: semakin jelas scope, path, batasan, dan acceptance criteria, semakin baik hasil delegasinya. Jangan menugaskan dua penulis ke file yang sama pada saat bersamaan.

---

## 1. Fitur end-to-end

```text
Gunakan Orchestrator untuk mengerjakan [nama fitur].

Mulai dengan specialist_architect untuk merancang batas modul, kontrak API/type,
alur data, dan kepemilikan file.

Lalu delegasikan:
- specialist_explorer: cari pola, komponen, dan tes terkait yang sudah ada.
- specialist_backend: implementasikan [path backend] sesuai kontrak.
- specialist_database: ubah skema/migrasi di [path database] bila diperlukan,
  tanpa menjalankan perintah destruktif.
- specialist_frontend: implementasikan UI di [path frontend].
- specialist_tester: tambahkan unit/integration test dan jalankan.
- specialist_security: audit perubahan untuk auth, validasi input, dan secret.
- specialist_qa_browser: verifikasi flow [flow] di UI.

Jangan menugaskan penulis yang berbeda ke file yang sama tanpa mengurutkannya.
Kembalikan satu ringkasan akhir: perubahan, keputusan desain, hasil tes,
temuan keamanan, dan risiko yang tersisa.
```

## 2. Investigasi kode tanpa perubahan

```text
Delegasikan ke specialist_explorer untuk menjelaskan bagaimana [fitur/alur]
bekerja di repo ini. Cari bukti di kode dan dokumentasi. Sebutkan path file
dan nomor baris. Jangan mengubah file apa pun.

Kembalikan ringkasan: alur utama, file penting, pola yang dipakai, dan
bagian yang belum jelas.
```

## 3. Audit keamanan read-only

```text
Gunakan specialist_security untuk mengaudit [modul/endpoint/area] di repo ini.
Fokus pada autentikasi, otorisasi, validasi input, injeksi, penanganan secret,
dan risiko dependensi. Jangan mengubah file dan jangan mencetak nilai secret.

Sajikan temuan berprioritas dengan:
- severity,
- bukti path:baris,
- dampak/eksploitasi,
- rekomendasi perbaikan.
Sebutkan juga area yang sudah diperiksa dan risiko residual.
```

## 4. Perbaikan bug + tes regresi

```text
Gunakan Orchestrator untuk memperbaiki bug berikut:
[deskripsi bug]
Langkah reproduksi: [langkah]
Hasil yang diharapkan: [hasil]

Delegasikan:
- specialist_explorer: telusuri sumber bug dan kode terkait.
- specialist_backend atau specialist_frontend: perbaiki hanya di [path].
- specialist_tester: tambahkan tes regresi dan jalankan suite yang relevan.

Kembalikan ringkasan: akar masalah, perubahan, output tes pass/fail,
dan dampak ke bagian lain.
```

## 5. Verifikasi UI / E2E

```text
Gunakan specialist_qa_browser untuk memverifikasi flow [nama flow].
Acceptance criteria:
- [kriteria 1]
- [kriteria 2]

Periksa layout, error console, network error, aksesibilitas keyboard/label,
dan reproduksi langkah. Jangan ubah source atau file tes. Laporkan langkah
yang diuji, lingkungan, bukti (screenshot/trace), defect beserta reproduksi,
dan hal yang tidak bisa diverifikasi.
```

## 6. Desain dan kontrak saja

```text
Gunakan specialist_architect untuk merancang [fitur/perubahan].
Hasilkan:
- module boundaries dan dependency direction,
- kontrak API/type dan data flow,
- peta kepemilikan file (satu penulis per file),
- urutan implementasi/migrasi,
- risiko, asumsi, dan acceptance criteria.

Jangan mengubah file. Tandai fakta vs asumsi.
```

## 7. Database/migrasi (read-only execution)

```text
Gunakan specialist_database untuk meninjau [perubahan skema/query].
Lihat file ORM/migrasi yang ada terlebih dahulu.

Rancang perubahan skema dan file migrasi di [path database], tetapi jangan
menjalankan migrasi atau perintah destruktif apa pun. Jelaskan:
- perubahan skema dan alasannya,
- dampak ke query/aplikasi,
- strategi backfill, locking, dan rollback,
- perintah migrasi yang perlu saya jalankan sendiri.
```

## 8. Memanggil Orchestrator dari sesi Standard/Creator

```text
Gunakan tool orchestrator untuk mengerjakan [tugas].
Minta ia memilih spesialis yang relevan, membagi kepemilikan file,
mengumpulkan hasil, dan mengembalikan satu ringkasan akhir.
```

Ingat: dalam mode ini, Orchestrator anak memakai satu slot subagent.

## 9. Instruksi lanjutan untuk child yang sudah bekerja

Jika Orchestrator sudah memulai spesialis dan Anda perlu perubahan arah:

```text
Kirim instruksi lanjutan lewat send_message ke specialist_tester:
fokus dulu pada [skenario], jalankan [perintah], lalu laporkan pass/fail.
Jangan mengubah production source.
```

## 10. Template minimal

```text
Gunakan Orchestrator untuk [tujuan].
Batasan: [file/path yang boleh disentuh], [hal yang dilarang].
Alur: [spesialis 1] → [spesialis 2] → [spesialis 3].
Acceptance criteria: [kriteria terukur].
Kembalikan satu ringkasan akhir berisi bukti dan risiko.
```

## 11. Jika model tidak mau mendelegasikan

Coba prompt yang lebih tegas:

```text
Jangan jawab dari pengetahuan umum dan jangan kerjakan sendiri.
Delegasikan pencarian ke specialist_explorer dan implementasi ke
specialist_backend. Kembalikan bukti path/baris dan hasil tes.
```

Jika masih tidak ada tool call, lihat [Troubleshooting](../docs/08-troubleshooting.md#tidak-ada-delegasi-ke-spesialis).
