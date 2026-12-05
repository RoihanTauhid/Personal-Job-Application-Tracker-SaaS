# Jejak Karir

Platform SaaS pelacak lamaran kerja pribadi dan pengelolaan versi CV dalam satu ruang kerja terstruktur.

> Catat setiap proses rekrutmen, kelola versi CV yang dikirim, dan pantau progres karir Anda secara privat tanpa repot memakai spreadsheet terpisah.

## Overview

Pencari kerja sering kesulitan melacak lamaran yang tersebar di berbagai portal lowongan, email, catatan ponsel, dan folder CV yang terpisah-pisah. Kondisi ini membuat kandidat mudah lupa tahap wawancara, tautan lowongan, hingga versi CV mana yang dikirimkan ke suatu perusahaan.

**Jejak Karir** menyelesaikan masalah tersebut dengan menyediakan ruang kerja pribadi berbasis web untuk mencatat seluruh riwayat lamaran secara terpusat. Aplikasi ini berfokus pada pencatatan pribadi pengguna (bukan portal lowongan atau media sosial), dilengkapi dashboard progres, retensi Trash 30 hari, manajemen paket langganan dinamis, serta Admin Panel dengan kontrol akses berbasis peran (RBAC) dan *feature gating*.

## Key Features

- **Pelacakan Lamaran & Status Timeline**: Pencatatan lamaran lengkap (posisi, perusahaan, lokasi kerja, tipe pekerjaan, gaji, tautan/tempat melamar, deskripsi, dan catatan pribadi) dengan 9 status rekrutmen serta riwayat perubahannya.
- **Manajemen CV Privat**: Unggah dan simpan berbagai versi CV (`PDF`, `DOC`, `DOCX` hingga 5 MB) dalam penyimpanan privat per akun, lengkap dengan penautan langsung dan *snapshot* nama CV di setiap lamaran.
- **Dashboard & Pencarian Cepat**: Ringkasan jumlah lamaran aktif, wawancara, penawaran, diterima, dan ditolak beserta pencarian serta filter status, lokasi, dan tipe pekerjaan.
- **Trash dengan Retensi 30 Hari**: Lamaran yang dihapus dipindahkan sementara ke Trash selama 30 hari sebelum dibersihkan otomatis oleh scheduler harian.
- **Landing Page & Paket Langganan Dinamis**: Halaman publik (`/`) dengan pratinjau interaktif serta halaman paket (`/berlangganan`) yang memuat harga, batas kuota, dan status ketersediaan fitur langsung dari database.
- **RBAC, Feature Gating & Admin Panel**: Otorisasi terpisah (`user` dan `admin`), manajemen status akun (*active/suspended*), kontrol rilis fitur (*Active / Under Development / Coming Soon / Disabled*), paket, langganan, analitik agregat, dan log audit admin dengan privasi isi CV/catatan pengguna tetap terlindungi.

## Tech Stack

| Layer | Teknologi | Fungsi Utama |
| --- | --- | --- |
| **Frontend** | Next.js 16 (App Router), React 19, TypeScript | Rendering aplikasi web, routing, dan antarmuka responsif |
| **Styling & UI** | Tailwind CSS v4, Lucide React, Sonner | Desain komponen, ikon, tata letak adaptif, dan notifikasi toast |
| **State & Form** | TanStack Query, Axios, React Hook Form, Zod | Manajemen cache API, interceptor CSRF/token, dan validasi form |
| **Backend** | Go, Gin, GORM | REST API modular, middleware autentikasi, RBAC, dan *feature gating* |
| **Keamanan & Job** | JWT (`golang-jwt/v5`), bcrypt, `robfig/cron/v3` | Cookie `HttpOnly` + rotasi refresh token, hash password, dan pembersihan Trash |
| **Database** | PostgreSQL 15+, `golang-migrate` | Penyimpanan relasional terisolasi per pengguna dan migrasi SQL berversi |

## Project Structure

```text
.
├── backend/
│   ├── cmd/                # Entrypoint aplikasi: server API, CLI migrasi, dan seeder admin
│   ├── internal/
│   │   ├── app/            # Inisialisasi dependency container dan routing API v1
│   │   ├── config/         # Loader konfigurasi environment
│   │   ├── middleware/     # Auth JWT cookie, CSRF, AdminRequired, dan RequireFeature
│   │   ├── models/         # Entitas GORM (User, Application, CV, Plan, Feature, Subscription, Audit)
│   │   └── modules/        # Modul domain: auth, users, applications, cvs, dashboard, plans, features, admin
│   └── migrations/         # Skrip migrasi SQL up/down (000001–000008)
└── frontend/
    ├── public/             # Aset statis termasuk logo vektor Jejak Karir
    └── src/
        ├── app/            # Halaman App Router (landing, auth, workspace user, berlangganan, admin)
        ├── components/     # Komponen layout (Sidebar, Header, MobileNav) dan UI reusable
        ├── features/       # Modul fitur frontend (hooks, services, schemas, components)
        └── lib/            # Klien Axios + CSRF/refresh, konstanta enum, dan helper format
```

## Installation & Setup

### Persyaratan

- **Go** 1.22+ (proyek memakai Go `1.27` di `go.mod`)
- **Node.js** 20+ dan **npm**
- **PostgreSQL** 15+

### 1. Clone Repository

```bash
git clone https://github.com/RoihanTauhid/JejakKarir.git
cd JejakKarir
```

### 2. Konfigurasi Database & Backend

```bash
psql -d postgres -c "CREATE DATABASE personal_job_tracker;"
cd backend
cp .env.example .env
```

Sesuaikan nilai di `backend/.env` bila diperlukan (terutama `DB_USER`, `DB_PASSWORD`, `JWT_ACCESS_SECRET`, dan `JWT_REFRESH_SECRET` minimal 32 karakter). Lalu jalankan migrasi database dan server API:

```bash
go mod download
go run ./cmd/migrate up
go run ./cmd/api
```

*(Opsional)* Untuk membuat atau mempromosikan akun administrator pertama:

```bash
go run ./cmd/seed-admin -email 'admin@example.com' -password 'PasswordAdminKuat123' -name 'Admin Jejak Karir'
```

### 3. Konfigurasi & Menjalankan Frontend

Buka terminal baru dari root repository:

```bash
cd frontend
cp .env.example .env.local
npm install
npm run dev
```

Aplikasi dapat diakses di `http://localhost:3000` (backend API berjalan di `http://localhost:8080`).

### 4. Pengujian & Verifikasi Build

```bash
# Backend integration & unit tests (memerlukan database personal_job_tracker_test)
cd backend && go test -race -v ./...

# Frontend typecheck, lint, dan production build
cd frontend && npx tsc --noEmit && npm run lint && npm run build
```

## Author

- **Roihan Tauhid** — `roihanntauhidd@gmail.com`
