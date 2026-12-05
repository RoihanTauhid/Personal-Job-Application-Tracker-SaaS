"use client";

import { toast } from "sonner";
import { Dialog } from "@/components/ui/dialog";
import { LoadingState } from "@/components/shared/loading";
import {
  useApplication,
  useCreateApplication,
  useUpdateApplication,
} from "../hooks/use-applications";
import type { ApplicationMutationPayload } from "../types/application.types";
import { ApplicationForm, type CVOption } from "./application-form";

interface ApplicationFormModalProps {
  open: boolean;
  onClose: () => void;
  editId?: string | null;
  cvs?: CVOption[];
}

export function ApplicationFormModal({
  open,
  onClose,
  editId,
  cvs = [],
}: ApplicationFormModalProps) {
  const isEditing = Boolean(editId);
  const { data: detail, isLoading } = useApplication(editId ?? "");
  const createMutation = useCreateApplication();
  const updateMutation = useUpdateApplication(editId ?? "");

  const handleSubmit = async (payload: ApplicationMutationPayload) => {
    if (isEditing && editId) {
      await updateMutation.mutateAsync(payload);
      toast.success("Lamaran berhasil diperbarui");
    } else {
      await createMutation.mutateAsync(payload);
      toast.success("Lamaran berhasil ditambahkan");
    }
    onClose();
  };

  return (
    <Dialog
      open={open}
      onClose={onClose}
      title={isEditing ? "Ubah Lamaran" : "Tambah Lamaran"}
      maxWidthClassName="max-w-2xl"
    >
      {isEditing && isLoading ? (
        <div className="p-6">
          <LoadingState label="Memuat detail lamaran..." />
        </div>
      ) : (
        <ApplicationForm
          initialData={isEditing ? detail : null}
          cvs={cvs}
          onSubmitValues={handleSubmit}
          onCancel={onClose}
          submitLabel={isEditing ? "Perbarui Lamaran" : "Simpan Lamaran"}
          isModal
        />
      )}
    </Dialog>
  );
}
