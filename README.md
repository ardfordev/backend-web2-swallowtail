# backend-web2-swallowtail

REST API untuk mengelola pengguna dan data gardu induk (*substation*). Dibangun dengan Express, TypeScript, Prisma, dan PostgreSQL.

## Status

- API pengguna dan gardu induk sudah berfungsi dan punya test.
- Model `Feeder` (penyulang) baru ada di skema database, belum punya endpoint.
- Belum ada entry point server. Aplikasi Express diekspor dari `src/application/web.ts`, tetapi belum ada berkas yang memanggil `web.listen()`, sehingga saat ini API dijalankan lewat test.

## Teknologi

| Kebutuhan | Pustaka |
| --- | --- |
| HTTP | Express 4 |
| Database | PostgreSQL, Prisma 5 |
| Validasi | Zod |
| Hash password | bcrypt |
| Log | Winston |
| Test | Jest, Supertest |

## Prasyarat

- Node.js
- pnpm
- PostgreSQL

## Persiapan

```bash
pnpm install
```

pnpm versi baru memblokir build script dependensi. Jika muncul `ERR_PNPM_IGNORED_BUILDS`, setujui `@prisma/client`, `@prisma/engines`, `bcrypt`, dan `prisma`:

```bash
pnpm approve-builds
```

Buat berkas `.env` di root proyek dan sesuaikan nilainya:

```env
DATABASE_URL="postgresql://USER:PASSWORD@localhost:5432/NAMA_DATABASE"
```

Terapkan migrasi dan buat Prisma Client:

```bash
pnpm exec prisma migrate deploy
pnpm exec prisma generate
```

## Test

```bash
pnpm test --runInBand
```

Opsi `--runInBand` wajib dipakai. Kedua berkas test memakai pengguna `test` yang sama di database, sehingga test gagal secara acak bila dijalankan paralel.

Test membaca `DATABASE_URL` serta menulis dan menghapus data di sana. Gunakan database khusus untuk test.

## API

Semua body memakai JSON. Endpoint yang butuh autentikasi membaca token dari header `X-API-TOKEN`. Token didapat dari endpoint login.

### Pengguna

| Method | Path | Autentikasi | Keterangan |
| --- | --- | --- | --- |
| `POST` | `/api/users` | Tidak | Daftar: `username`, `password`, `name`, `role` |
| `POST` | `/api/users/login` | Tidak | Login: `username`, `password`. Respons berisi `token` |
| `GET` | `/api/users/current` | Ya | Data pengguna yang sedang login |
| `PATCH` | `/api/users/current` | Ya | Ubah `name`, `role`, atau `password` |
| `DELETE` | `/api/users/current` | Ya | Logout (menghapus token, bukan akun) |

### Gardu induk

Semua endpoint berikut butuh autentikasi.

| Method | Path | Keterangan |
| --- | --- | --- |
| `POST` | `/api/substations` | Tambah gardu induk |
| `GET` | `/api/substations` | Cari gardu induk |
| `GET` | `/api/substations/:substationId` | Detail gardu induk |
| `PUT` | `/api/substations/:substationId` | Ubah gardu induk, semua field wajib diisi |
| `DELETE` | `/api/substations/:substationId` | Hapus gardu induk |

Body untuk `POST` dan `PUT`:

```json
{
  "name": "Ploso",
  "address": "Jalan Raya Tembelang",
  "contact": "085123456789",
  "ip_address": "10.1.0.1",
  "dcc": "Barat"
}
```

Pencarian menerima query `name`, `address`, `contact`, `ip_address`, dan `dcc` (mencocokkan sebagian teks), ditambah `page` (bawaan 1) dan `size` (bawaan 10, maksimal 100).

### Format respons

Respons berhasil berstatus `200` dengan isi di `data`. Hasil pencarian juga menyertakan `paging`:

```json
{
  "data": [],
  "paging": { "current_page": 1, "total_page": 0, "size": 10 }
}
```

Respons gagal berisi `errors`:

| Status | Penyebab |
| --- | --- |
| `400` | Validasi gagal atau username sudah dipakai |
| `401` | Token tidak valid, atau username/password salah |
| `404` | Gardu induk tidak ditemukan |
| `500` | Kesalahan lain di server |

## Struktur

```
prisma/           skema dan migrasi database
src/
  application/    Express, Prisma Client, dan logger
  controller/     menangani request dan response
  error/          kelas error dengan status HTTP
  middleware/     autentikasi dan penanganan error
  model/          tipe request dan response
  route/          rute publik dan rute yang butuh autentikasi
  service/        logika aplikasi
  type/           tipe request Express dengan data pengguna
  validation/     skema Zod
test/             test API
```
