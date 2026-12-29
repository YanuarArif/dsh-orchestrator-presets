# Kontribusi

Terima kasih sudah ingin memperbaiki repo ini.

## Sebelum membuka PR

1. Pastikan perubahan hanya menyangkut preset, patch, skrip, atau dokumentasi.
2. Jangan pernah memasukkan:
   - API key, token GitHub, kredensial, atau isi `.credentials.yaml`
   - `cordis.patch.yml` pribadi yang berisi konfigurasi/provider Anda
   - path absolut atau nama pengguna pribadi sebagai nilai wajib
3. Jika mengubah preset atau patch, perubahan harus konsisten di:
   - `presets/*.yml`
   - blok preset inline di `patch/orchestrator.patch.yml`
   - allowlist `orchestrator`
   - `scripts/validate.mjs` bila aturan baru perlu divalidasi
4. Jalankan:

```bash
npm install
npm run validate
bash -n scripts/install.sh
```

5. Jika mengubah installer, uji di `DSH_HOME` sementara, bukan profil utama:

```powershell
.\scripts\install.ps1 -DshHome "C:\temp\dsh-test" -ProfileName desktop
```

## Gaya dokumentasi

- Gunakan bahasa Indonesia yang jelas dan hindari asumsi bahwa pembaca sudah mengenal DSH.
- Tulis perintah untuk Windows PowerShell dan macOS/Linux bila berbeda.
- Sebutkan versi DSH yang diuji.
- Jelaskan batasan dengan jujur; jangan mengklaim isolasi sandbox jika yang ada hanya allowlist/prompt.
- Gunakan link relatif untuk file di dalam repo.

## Melaporkan masalah

Buka issue dengan menyertakan:

- Versi DSH (`0.4.0-rc.1`, dan seterusnya)
- OS dan shell
- Profil yang dipakai (`desktop`/`web`)
- Pesan error yang relevan
- Sudah menjalankan `npm run validate -- --installed ...` atau belum

Jangan menempelkan secret atau seluruh isi profil pribadi.
