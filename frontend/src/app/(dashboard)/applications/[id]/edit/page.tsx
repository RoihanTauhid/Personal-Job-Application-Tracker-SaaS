"use client";

import { use } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { toast } from "sonner";
import { ErrorState } from "@/components/shared/error-state";
import { LoadingState } from "@/components/shared/loading";
import { ApplicationForm } from "@/features/applications/components/application-form";
import {
  useApplication,
  useUpdateApplication,
} from "@/features/applications/hooks/use-applications";
import type { ApplicationMutationPayload } from "@/features/applications/types/application.types";
import { useCvs } from "@/features/cvs/hooks/use-cvs";
import { parseApiError } from "@/lib/api/api-error";

export default function EditApplicationPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = use(params);
  const router = useRouter();
  const { data: detail, isLoading, isError, error, refetch } =
    useApplication(id);
  const { data: cvs = [] } = useCvs();
  const updateMutation = useUpdateApplication(id);

  const handleSubmit = async (payload: ApplicationMutationPayload) => {
    await updateMutation.mutateAsync(payload);
    toast.success("Lamaran berhasil diperbarui");
    router.push(`/applications/${id}`);
  };

  return (
    <div className="flex flex-col gap-6 max-w-3xl mx-auto">
      <div>
        <Link
          href={`/applications/${id}`}
          className="inline-flex items-center gap-2 text-sm font-medium text-text-secondary hover:text-on-surface transition-colors"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          Kembali ke Detail Lamaran
        </Link>
        <h1 className="mt-3 text-2xl font-bold tracking-tight text-on-surface">
          Ubah Lamaran
        </h1>
      </div>

      {isLoading ? (
        <LoadingState label="Memuat data lamaran..." />
      ) : isError || !detail ? (
        <ErrorState
          message={parseApiError(error).message}
          onRetry={() => refetch()}
        />
      ) : (
        <ApplicationForm
          initialData={detail}
          cvs={cvs}
          onSubmitValues={handleSubmit}
          onCancel={() => router.push(`/applications/${id}`)}
          submitLabel="Perbarui Lamaran"
        />
      )}
    </div>
  );
}
