"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { toast } from "sonner";
import { ApplicationForm } from "@/features/applications/components/application-form";
import { useCreateApplication } from "@/features/applications/hooks/use-applications";
import type { ApplicationMutationPayload } from "@/features/applications/types/application.types";
import { useCvs } from "@/features/cvs/hooks/use-cvs";

export default function NewApplicationPage() {
  const router = useRouter();
  const createMutation = useCreateApplication();
  const { data: cvs = [] } = useCvs();

  const handleSubmit = async (payload: ApplicationMutationPayload) => {
    const created = await createMutation.mutateAsync(payload);
    toast.success("Lamaran berhasil ditambahkan");
    router.push(`/applications/${created.id}`);
  };

  return (
    <div className="flex flex-col gap-6 max-w-3xl mx-auto">
      <div>
        <Link
          href="/applications"
          className="inline-flex items-center gap-2 text-sm font-medium text-text-secondary hover:text-on-surface transition-colors"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          Kembali ke Daftar Lamaran
        </Link>
        <h1 className="mt-3 text-2xl font-bold tracking-tight text-on-surface">
          Tambah Lamaran
        </h1>
        <p className="mt-1 text-sm text-on-surface-subtle">
          Catat lamaran baru atau simpan lowongan menarik ke dalam Wishlist.
        </p>
      </div>

      <ApplicationForm
        cvs={cvs}
        onSubmitValues={handleSubmit}
        onCancel={() => router.push("/applications")}
        submitLabel="Simpan Lamaran"
      />
    </div>
  );
}
