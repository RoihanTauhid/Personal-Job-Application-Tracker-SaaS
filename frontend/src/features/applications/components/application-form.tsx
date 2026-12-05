"use client";

import { useEffect, useState } from "react";
import { Controller, useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { AlertCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { CustomSelect } from "@/components/ui/custom-select";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  APPLICATION_STATUSES,
  EMPLOYMENT_TYPES,
  getEmploymentTypeLabel,
  getStatusLabel,
  getWorkLocationLabel,
  STATUS_DOT_CLASSES,
  WORK_LOCATIONS,
} from "@/lib/constants/enums";
import { parseApiError } from "@/lib/api/api-error";
import {
  applicationSchema,
  type ApplicationFormValues,
} from "../schemas/application.schema";
import type {
  ApplicationDetail,
  ApplicationMutationPayload,
} from "../types/application.types";

export interface CVOption {
  id: string;
  label: string;
  original_filename: string;
}

interface ApplicationFormProps {
  initialData?: ApplicationDetail | null;
  cvs?: CVOption[];
  onSubmitValues: (payload: ApplicationMutationPayload) => Promise<void>;
  onCancel?: () => void;
  submitLabel?: string;
  isModal?: boolean;
}

function toMutationPayload(
  values: ApplicationFormValues
): ApplicationMutationPayload {
  return {
    company_name: values.company_name.trim(),
    job_position: values.job_position.trim(),
    location: values.location?.trim() || null,
    applied_at: values.applied_at?.trim() || null,
    salary: values.salary?.trim() || null,
    job_description: values.job_description?.trim() || null,
    qualifications: values.qualifications?.trim() || null,
    job_url: values.job_url?.trim() || null,
    work_location: values.work_location || null,
    employment_type: values.employment_type || null,
    status: values.status,
    personal_notes: values.personal_notes?.trim() || null,
    cv_id: values.cv_id || null,
  };
}

export function ApplicationForm({
  initialData,
  cvs = [],
  onSubmitValues,
  onCancel,
  submitLabel = "Simpan Lamaran",
  isModal = false,
}: ApplicationFormProps) {
  const [serverError, setServerError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    control,
    setError,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<ApplicationFormValues>({
    resolver: zodResolver(applicationSchema),
    defaultValues: {
      company_name: initialData?.company_name ?? "",
      job_position: initialData?.job_position ?? "",
      location: initialData?.location ?? "",
      applied_at:
        initialData?.applied_at ??
        new Date().toISOString().slice(0, 10),
      salary: initialData?.salary ?? "",
      job_description: initialData?.job_description ?? "",
      qualifications: initialData?.qualifications ?? "",
      job_url: initialData?.job_url ?? "",
      work_location:
        (initialData?.work_location as ApplicationFormValues["work_location"]) ??
        "",
      employment_type:
        (initialData?.employment_type as ApplicationFormValues["employment_type"]) ??
        "",
      status:
        (initialData?.status as ApplicationFormValues["status"]) ?? "Applied",
      personal_notes: initialData?.personal_notes ?? "",
      cv_id: initialData?.cv_id ?? "",
    },
  });

  useEffect(() => {
    if (initialData) {
      reset({
        company_name: initialData.company_name,
        job_position: initialData.job_position,
        location: initialData.location ?? "",
        applied_at: initialData.applied_at ?? "",
        salary: initialData.salary ?? "",
        job_description: initialData.job_description ?? "",
        qualifications: initialData.qualifications ?? "",
        job_url: initialData.job_url ?? "",
        work_location:
          (initialData.work_location as ApplicationFormValues["work_location"]) ??
          "",
        employment_type:
          (initialData.employment_type as ApplicationFormValues["employment_type"]) ??
          "",
        status: initialData.status as ApplicationFormValues["status"],
        personal_notes: initialData.personal_notes ?? "",
        cv_id: initialData.cv_id ?? "",
      });
    }
  }, [initialData, reset]);

  const currentStatus = useWatch({ control, name: "status" });
  const isAppliedDateRequired = currentStatus !== "Wishlist";

  const onSubmit = async (values: ApplicationFormValues) => {
    setServerError(null);
    try {
      await onSubmitValues(toMutationPayload(values));
    } catch (err) {
      const apiErr = parseApiError(err);
      if (apiErr.fields) {
        Object.entries(apiErr.fields).forEach(([field, msg]) => {
          setError(field as keyof ApplicationFormValues, { message: msg });
        });
      }
      setServerError(apiErr.message);
    }
  };

  return (
    <form
      onSubmit={handleSubmit(onSubmit)}
      className={
        isModal
          ? "flex flex-col overflow-hidden flex-1"
          : "flex flex-col gap-6"
      }
      noValidate
    >
      <div
        className={
          isModal
            ? "overflow-y-auto p-6 flex flex-col gap-6"
            : "rounded-lg border border-border bg-surface p-6 shadow-[0_1px_2px_rgba(23,32,51,0.04)] flex flex-col gap-6"
        }
      >
        {serverError ? (
          <div
            role="alert"
            className="flex items-start gap-2.5 rounded-lg bg-danger-soft p-3 text-on-danger-soft"
          >
            <AlertCircle
              className="mt-0.5 h-4 w-4 shrink-0"
              aria-hidden="true"
            />
            <span className="text-sm">{serverError}</span>
          </div>
        ) : null}

        {/* Bagian 1: Posisi & Perusahaan */}
        <fieldset className="flex flex-col gap-4">
          <legend className="text-sm font-medium text-primary mb-1">
            1. Posisi &amp; Perusahaan
          </legend>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="app-company">Nama Perusahaan *</Label>
              <Input
                id="app-company"
                placeholder="cth. GoTo Financial"
                {...register("company_name")}
              />
              {errors.company_name ? (
                <p className="text-xs text-danger">
                  {errors.company_name.message}
                </p>
              ) : null}
            </div>

            <div className="flex flex-col gap-1.5">
              <Label htmlFor="app-position">Posisi Pekerjaan *</Label>
              <Input
                id="app-position"
                placeholder="cth. Frontend Engineer"
                {...register("job_position")}
              />
              {errors.job_position ? (
                <p className="text-xs text-danger">
                  {errors.job_position.message}
                </p>
              ) : null}
            </div>

            <div className="flex flex-col gap-1.5">
              <Label htmlFor="app-location">Lokasi</Label>
              <Input
                id="app-location"
                placeholder="cth. Jakarta Selatan"
                {...register("location")}
              />
              {errors.location ? (
                <p className="text-xs text-danger">{errors.location.message}</p>
              ) : null}
            </div>

            <div className="flex flex-col gap-1.5">
              <Label htmlFor="app-work-location">Lokasi Kerja</Label>
              <Controller
                control={control}
                name="work_location"
                render={({ field }) => (
                  <CustomSelect
                    id="app-work-location"
                    ariaLabel="Lokasi Kerja"
                    value={field.value ?? ""}
                    onChange={field.onChange}
                    options={[
                      { value: "", label: "Tidak ditentukan" },
                      ...WORK_LOCATIONS.map((loc) => ({
                        value: loc,
                        label: getWorkLocationLabel(loc),
                      })),
                    ]}
                    menuClassName="w-full min-w-[180px]"
                  />
                )}
              />
              {errors.work_location ? (
                <p className="text-xs text-danger">
                  {errors.work_location.message}
                </p>
              ) : null}
            </div>

            <div className="flex flex-col gap-1.5">
              <Label htmlFor="app-employment-type">Tipe Pekerjaan</Label>
              <Controller
                control={control}
                name="employment_type"
                render={({ field }) => (
                  <CustomSelect
                    id="app-employment-type"
                    ariaLabel="Tipe Pekerjaan"
                    value={field.value ?? ""}
                    onChange={field.onChange}
                    options={[
                      { value: "", label: "Tidak ditentukan" },
                      ...EMPLOYMENT_TYPES.map((type) => ({
                        value: type,
                        label: getEmploymentTypeLabel(type),
                      })),
                    ]}
                    menuClassName="w-full min-w-[180px]"
                  />
                )}
              />
              {errors.employment_type ? (
                <p className="text-xs text-danger">
                  {errors.employment_type.message}
                </p>
              ) : null}
            </div>

            <div className="flex flex-col gap-1.5">
              <Label htmlFor="app-salary">Gaji</Label>
              <Input
                id="app-salary"
                placeholder="cth. Rp12–16 juta/bulan atau Negotiable"
                {...register("salary")}
              />
              {errors.salary ? (
                <p className="text-xs text-danger">{errors.salary.message}</p>
              ) : null}
            </div>
          </div>
        </fieldset>

        {/* Bagian 2: Pelacakan & CV */}
        <fieldset className="flex flex-col gap-4 border-t border-border pt-5">
          <legend className="text-sm font-medium text-primary mb-1">
            2. Pelacakan &amp; CV
          </legend>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="app-status">Status *</Label>
              <Controller
                control={control}
                name="status"
                render={({ field }) => (
                  <CustomSelect
                    id="app-status"
                    ariaLabel="Status Lamaran"
                    value={field.value}
                    onChange={field.onChange}
                    options={APPLICATION_STATUSES.map((status) => ({
                      value: status,
                      label: getStatusLabel(status),
                      dotClass: STATUS_DOT_CLASSES[status],
                    }))}
                    menuClassName="w-full min-w-[200px]"
                  />
                )}
              />
              {errors.status ? (
                <p className="text-xs text-danger">{errors.status.message}</p>
              ) : null}
            </div>

            <div className="flex flex-col gap-1.5">
              <Label htmlFor="app-applied-at">
                Tanggal Melamar{" "}
                {isAppliedDateRequired ? "*" : "(Opsional untuk Disimpan)"}
              </Label>
              <Input
                id="app-applied-at"
                type="date"
                {...register("applied_at")}
              />
              {errors.applied_at ? (
                <p className="text-xs text-danger">
                  {errors.applied_at.message}
                </p>
              ) : null}
            </div>

            <div className="flex flex-col gap-1.5">
              <Label htmlFor="app-cv">CV yang Digunakan</Label>
              <Controller
                control={control}
                name="cv_id"
                render={({ field }) => (
                  <CustomSelect
                    id="app-cv"
                    ariaLabel="CV yang Digunakan"
                    value={field.value ?? ""}
                    onChange={field.onChange}
                    options={[
                      { value: "", label: "Tidak ada CV tertaut" },
                      ...cvs.map((cv) => ({
                        value: cv.id,
                        label: `${cv.label} (${cv.original_filename})`,
                      })),
                    ]}
                    menuClassName="w-full min-w-[220px]"
                  />
                )}
              />
              {initialData &&
              !initialData.cv_id &&
              initialData.cv_name_snapshot ? (
                <p className="text-xs text-text-secondary">
                  CV sebelumnya (sudah dihapus): {initialData.cv_name_snapshot}
                </p>
              ) : null}
            </div>

            <div className="flex flex-col gap-1.5">
              <Label htmlFor="app-url">Tempat Melamar / URL Lowongan</Label>
              <Input
                id="app-url"
                type="text"
                placeholder="Cth : aplikasi jobstreet atau https:linkPostinganloker"
                {...register("job_url")}
              />
              {errors.job_url ? (
                <p className="text-xs text-danger">{errors.job_url.message}</p>
              ) : null}
            </div>
          </div>
        </fieldset>

        {/* Bagian 3: Deskripsi & Catatan */}
        <fieldset className="flex flex-col gap-4 border-t border-border pt-5">
          <legend className="text-sm font-medium text-primary mb-1">
            3. Deskripsi &amp; Catatan
          </legend>

          <div className="flex flex-col gap-1.5">
            <div className="flex items-center justify-between">
              <Label htmlFor="app-description">
                Tempel Deskripsi / Deskripsi Pekerjaan
              </Label>
              <span className="text-xs text-text-secondary">
                Disimpan sebagai teks biasa
              </span>
            </div>
            <Textarea
              id="app-description"
              rows={4}
              placeholder="Tempelkan teks deskripsi lowongan di sini..."
              {...register("job_description")}
            />
          </div>

          <div className="flex flex-col gap-1.5">
            <Label htmlFor="app-qualifications">Kualifikasi</Label>
            <Textarea
              id="app-qualifications"
              rows={3}
              placeholder="Keahlian yang dibutuhkan, pengalaman, tech stack..."
              {...register("qualifications")}
            />
          </div>

          <div className="flex flex-col gap-1.5">
            <Label htmlFor="app-notes">Catatan Pribadi</Label>
            <Textarea
              id="app-notes"
              rows={3}
              placeholder="Kontak rekruter, catatan persiapan interview, info referral..."
              {...register("personal_notes")}
            />
          </div>
        </fieldset>
      </div>

      <div
        className={
          isModal
            ? "border-t border-border bg-surface-subtle px-6 py-4 flex items-center justify-end gap-3"
            : "flex items-center justify-end gap-3"
        }
      >
        {onCancel ? (
          <Button
            type="button"
            variant="outline"
            onClick={onCancel}
            disabled={isSubmitting}
          >
            Batal
          </Button>
        ) : null}
        <Button type="submit" disabled={isSubmitting}>
          {isSubmitting ? "Menyimpan..." : submitLabel}
        </Button>
      </div>
    </form>
  );
}
