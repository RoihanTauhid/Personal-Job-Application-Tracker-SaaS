import { InteractiveWorkspacePreview } from "./interactive-workspace-preview";
import {
  LandingActionButtons,
  LandingFooterNav,
  LandingHeader,
} from "./landing-nav";

const WORKFLOW_STEPS = [
  {
    step: "1",
    title: "Catat lowongan atau simpan ke daftar tunggu",
    description:
      "Masukkan nama perusahaan, posisi, gaji, catatan pribadi, serta tempelkan deskripsi lowongan. Jika belum siap melamar, simpan dulu sebagai Disimpan tanpa tanggal melamar.",
  },
  {
    step: "2",
    title: "Perbarui status dan simpan riwayat otomatis",
    description:
      "Pindahkan lamaran melewati sembilan tahap rekrutmen mulai dari Sudah Dilamar hingga Diterima atau Ditolak. Setiap perubahan otomatis membentuk catatan riwayat waktu.",
  },
  {
    step: "3",
    title: "Kelola versi CV dan hubungkan ke lamaran",
    description:
      "Unggah beberapa versi CV berformat PDF, DOC, atau DOCX hingga 5 MB di penyimpanan privat. Jika suatu hari CV dihapus, lamaran terkait tetap menyimpan catatan versi yang pernah dipakai.",
  },
];

const CORE_CAPABILITIES = [
  {
    title: "Sembilan status lamaran terstruktur",
    detail:
      "Meliputi Disimpan, Sudah Dilamar, Seleksi Awal, Tes atau Asesmen, Wawancara, Penawaran Kerja, Diterima, Ditolak, dan Mengundurkan Diri lengkap dengan lini masa perubahan status.",
  },
  {
    title: "Pencarian dan filter multi-kriteria",
    detail:
      "Cari perusahaan atau posisi secara cepat, lalu gabungkan filter status, lokasi kerja (Dari Kantor, Dari Rumah, Kombinasi, Jarak Jauh), dan tipe pekerjaan (Penuh Waktu hingga Pekerja Lepas).",
  },
  {
    title: "Manajemen CV privat dengan riwayat snapshot",
    detail:
      "File CV disimpan secara terisolasi per akun tanpa tautan publik. Mengunduh CV melewati pemeriksaan kepemilikan, dan menghapus lamaran tidak akan menghapus file CV Anda.",
  },
  {
    title: "Trash 30 hari untuk mencegah kehilangan data",
    detail:
      "Lamaran yang dihapus masuk ke Trash terlebih dahulu selama 30 hari agar Anda bisa memulihkannya kapan saja sebelum dibersihkan secara permanen.",
  },
  {
    title: "Ruang kerja pribadi yang terisolasi penuh",
    detail:
      "Jejak Karir bukan portal lowongan atau media sosial. Seluruh catatan interview, rincian gaji, dan dokumen CV bersifat pribadi dan hanya dapat diakses oleh akun Anda.",
  },
];

export function LandingPage() {
  return (
    <div className="min-h-screen bg-background text-on-surface flex flex-col">
      <LandingHeader />

      <main className="flex-1">
        {/* Hero Section: Asymmetric editorial copy + interactive workspace preview */}
        <section className="mx-auto max-w-6xl px-4 sm:px-6 pt-12 pb-16 lg:pt-16 lg:pb-24">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-start">
            <div className="lg:col-span-5 flex flex-col gap-6 pt-2">
              <h1 className="text-3xl sm:text-4xl font-bold tracking-tight text-on-surface leading-[1.15] max-w-[18ch]">
                Semua lamaran kerja Anda tercatat rapi di satu ruang kerja.
              </h1>

              <p className="text-base leading-relaxed text-on-surface-subtle max-w-[52ch]">
                Berhenti mencari rincian lamaran di spreadsheet, email, dan
                folder CV yang terpisah. Jejak Karir membantu Anda melacak
                tahap rekrutmen, menyimpan catatan wawancara, dan menautkan
                versi CV untuk setiap posisi.
              </p>

              <div className="pt-1">
                <LandingActionButtons secondaryVariant="hero" />
              </div>

              <p className="text-xs leading-relaxed text-text-secondary border-t border-border pt-4 max-w-[48ch]">
                Dirancang untuk pencari kerja aktif, fresh graduate, mahasiswa
                tingkat akhir, dan career switcher. Seluruh data lamaran dan
                file CV bersifat privat per akun.
              </p>
            </div>

            <div className="lg:col-span-7">
              <InteractiveWorkspacePreview />
            </div>
          </div>
        </section>

        {/* Sequential Workflow (3 clear steps) */}
        <section className="border-y border-border bg-surface py-16">
          <div className="mx-auto max-w-6xl px-4 sm:px-6">
            <div className="max-w-2xl mb-10">
              <h2 className="text-2xl font-bold tracking-tight text-on-surface">
                Alur pencatatan yang mengikuti proses melamar Anda
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-on-surface-subtle">
                Tidak perlu mengubah cara Anda mencari lowongan. Cukup catat
                informasi penting agar progres setiap perusahaan tidak terlewat.
              </p>
            </div>

            <ol className="grid grid-cols-1 md:grid-cols-3 gap-8 border-t border-border pt-8">
              {WORKFLOW_STEPS.map((item) => (
                <li key={item.step} className="flex flex-col gap-3">
                  <span className="inline-flex h-7 w-7 items-center justify-center rounded-md bg-primary-soft text-xs font-semibold text-primary">
                    {item.step}
                  </span>
                  <h3 className="text-base font-semibold text-on-surface leading-snug">
                    {item.title}
                  </h3>
                  <p className="text-sm leading-relaxed text-text-secondary">
                    {item.description}
                  </p>
                </li>
              ))}
            </ol>
          </div>
        </section>

        {/* Core Capabilities Ledger (2-column asymmetric structure) */}
        <section className="mx-auto max-w-6xl px-4 sm:px-6 py-16 lg:py-20">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
            <div className="lg:col-span-4 lg:sticky lg:top-24">
              <h2 className="text-2xl font-bold tracking-tight text-on-surface">
                Fokus pada hal yang dibutuhkan saat melamar kerja
              </h2>
              <p className="mt-3 text-sm leading-relaxed text-on-surface-subtle">
                Setiap fitur dibuat langsung dari kebutuhan nyata pelamar agar
                tetap ringan, mudah dipahami, dan konsisten dari desktop hingga
                ponsel.
              </p>
            </div>

            <div className="lg:col-span-8 rounded-xl border border-border bg-surface divide-y divide-border">
              {CORE_CAPABILITIES.map((cap) => (
                <div key={cap.title} className="p-6 flex flex-col gap-1.5">
                  <h3 className="text-base font-semibold text-on-surface">
                    {cap.title}
                  </h3>
                  <p className="text-sm leading-relaxed text-text-secondary max-w-[68ch]">
                    {cap.detail}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Final Call to Action */}
        <section className="mx-auto max-w-6xl px-4 sm:px-6 pb-16 lg:pb-20">
          <div className="rounded-xl border border-border bg-surface p-8 sm:p-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
            <div className="max-w-xl">
              <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-on-surface">
                Mulai rapikan perjalanan pencarian kerja Anda hari ini
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-on-surface-subtle">
                Pilih paket yang sesuai kebutuhan Anda dan kelola seluruh
                lamaran serta dokumen CV di ruang kerja pribadi.
              </p>
            </div>
            <div className="shrink-0">
              <LandingActionButtons secondaryVariant="banner" />
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-border bg-surface">
        <div className="mx-auto flex max-w-6xl flex-col sm:flex-row items-center justify-between gap-3 px-4 sm:px-6 py-6 text-xs text-text-secondary">
          <span>Jejak Karir, pelacak lamaran kerja pribadi.</span>
          <LandingFooterNav />
        </div>
      </footer>
    </div>
  );
}
