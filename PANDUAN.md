# Menjalankan dan menguji ONKNET (Sandbox)

## 1. Siapkan
Perlu Node 20.12+, database PostgreSQL/Supabase **kosong**, dan alamat HTTPS publik agar webhook bisa masuk. Untuk uji dari komputer sendiri, pakai tunnel:
`cloudflared tunnel --url http://localhost:3000`

```bash
npm install
cp .env.example .env
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"   # MASTER_ENCRYPTION_KEY
node -e "console.log(require('./backend/middlewares/authMiddleware').hashPassword(process.argv[1]))" 'password-anda'   # ADMIN_PASSWORD_HASH
```
Isi `.env`: `APP_BASE_URL` (URL tunnel/domain, tanpa path), `MASTER_ENCRYPTION_KEY`, `DATABASE_URL`, `ADMIN_USERNAME`, `ADMIN_PASSWORD_HASH`, `TRUST_PROXY=1` (jika lewat tunnel/proxy).

```bash
npm test
npm run migrate
npm run build
npm start
```
- Jika Supabase menolak dengan error sertifikat SSL, unduh sertifikat CA dari dashboard Supabase lalu tambahkan `?sslmode=verify-full&sslrootcert=/path/ca.crt` ke `DATABASE_URL`.
- Jangan ganti `MASTER_ENCRYPTION_KEY` setelah key gateway disimpan; key lama tidak bisa dibaca lagi.

Setelah memperbarui kode, jalankan lagi `npm run migrate` (ada migrasi 003).

Batas order per IP diatur `ORDER_MAX_PENDING_PER_IP` dan `ORDER_MAX_UNPAID_PER_HOUR`. Pelanggan hotspot yang keluar lewat satu IP publik berbagi batas ini, jadi naikkan bila perlu. Sebelum skenario uji berulang, naikkan juga sementara.

## 2. Data uji
Buka `APP_BASE_URL/admin/login`. Di **Stok**, pilih **1 MINGGU**, isi `TEST001` sampai `TEST005`.

## 3. Poketo Sandbox
1. Di dashboard Poketo buat merchant, API key `sk_test_…`, dan webhook `APP_BASE_URL/api/webhooks/poketo` (salin `whsec_…`).
2. Di **Pengaturan**: isi kedua key pada bagian Sandbox, biaya `0.3 / 200 / 1000 / 1110 / 0.777`, pilih gateway aktif Poketo, Simpan.
3. Pastikan banner kuning muncul di Ringkasan.

## 4. DOKU Sandbox
1. Daftar di https://sandbox.doku.com, ambil Client ID dan Secret Key, aktifkan QRIS.
2. Set Notification URL QRIS ke `APP_BASE_URL/api/webhooks/doku`.
3. Di **Pengaturan**: isi key Sandbox DOKU dan kelima angka biaya sesuai tarif akun Anda, pilih DOKU, Simpan.
4. Simulasikan pembayaran di https://sandbox.doku.com/integration/simulator/

## 5. Skenario (ulangi untuk tiap gateway)
| Uji | Cara | Hasil yang benar |
|---|---|---|
| Bayar berhasil | Beli 1 MINGGU, simulasikan lunas | Kode voucher tampil; order PAID; 1 SOLD |
| Webhook ganda | Kirim ulang webhook dari dashboard gateway | Tetap 1 SOLD |
| Kedaluwarsa | Beli, jangan bayar, tunggu 12 menit, buka halaman order | EXPIRED; voucher kembali READY |
| Bayar telat | Beli, jalankan SQL di bawah, buka halaman order, lalu simulasikan lunas | NEEDS_MANUAL_REVIEW; banner merah |
| Signature palsu | `curl -i -X POST APP_BASE_URL/api/webhooks/poketo -d '{}'` (atau `/doku`) | HTTP 401 |
| Duplikat stok | Input `TEST001` lagi | 0 ditambahkan, 1 duplikat |
| Batas order | Buat 4 order tanpa bayar dari HP yang sama | Order ke-4 ditolak (429) |
| Berikan Voucher | Pada order NEEDS_MANUAL_REVIEW, klik tombolnya | PAID; 1 SOLD; banner hilang; kode tampil di halaman order |
| Tandai Refund | Pada order NEEDS_MANUAL_REVIEW lain | Banner hilang; stok tidak berkurang |
| Tanpa login | Buka `/admin` di jendela privat | Pindah ke `/admin/login` |

SQL untuk mempercepat uji bayar telat (**hanya di database uji**):
```sql
UPDATE vouchers SET reserved_until = now() - interval '1 second' WHERE status = 'RESERVED';
```
Simulasi Poketo tanpa tombol di halaman bayar:
```bash
curl -X POST https://poketo.id/api/v1/invoices/REFERENCE_ID/simulate \
  -H "Authorization: Bearer sk_test_..." -H "Content-Type: application/json" \
  -d '{"result":"paid","paymentMethod":"QRIS"}'
```
