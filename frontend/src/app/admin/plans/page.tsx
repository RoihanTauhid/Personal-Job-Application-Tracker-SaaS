"use client";

import { useState } from "react";
import { Check, Edit3, Plus, Sliders } from "lucide-react";
import { toast } from "sonner";
import { ErrorState } from "@/components/shared/error-state";
import { LoadingState } from "@/components/shared/loading";
import { Button } from "@/components/ui/button";
import { CustomSelect } from "@/components/ui/custom-select";
import { Dialog } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  useAdminPlans,
  useCreateAdminPlan,
  useUpdateAdminPlan,
  useUpdateAdminPlanFeatures,
} from "@/features/admin/hooks/use-admin";
import type { AdminPlanDTO } from "@/features/admin/types/admin.types";
import { formatIDR } from "@/features/admin/utils/admin-format";
import { parseApiError } from "@/lib/api/api-error";

export default function AdminPlansPage() {
  const { data: plans, isLoading, isError, error, refetch } = useAdminPlans();
  const createPlanMutation = useCreateAdminPlan();
  const updatePlanMutation = useUpdateAdminPlan();
  const updateFeaturesMutation = useUpdateAdminPlanFeatures();

  const [editingPlan, setEditingPlan] = useState<AdminPlanDTO | null>(null);
  const [creatingPlan, setCreatingPlan] = useState(false);
  const [matrixPlan, setMatrixPlan] = useState<AdminPlanDTO | null>(null);

  const [formState, setFormState] = useState({
    name: "",
    code: "",
    description: "",
    price: "0",
    billing_period: "monthly" as "free" | "monthly" | "yearly",
    max_active_applications: "",
    max_cvs: "",
    ai_monthly_quota: "0",
    is_active: true,
  });

  const [featureDraft, setFeatureDraft] = useState<
    Record<string, { is_enabled: boolean; usage_limit: string }>
  >({});

  const openCreateModal = () => {
    setFormState({
      name: "",
      code: "",
      description: "",
      price: "0",
      billing_period: "monthly",
      max_active_applications: "",
      max_cvs: "",
      ai_monthly_quota: "0",
      is_active: true,
    });
    setCreatingPlan(true);
  };

  const openEditModal = (plan: AdminPlanDTO) => {
    setFormState({
      name: plan.name,
      code: plan.code,
      description: plan.description ?? "",
      price: String(plan.price),
      billing_period: plan.billing_period,
      max_active_applications:
        plan.max_active_applications !== null
          ? String(plan.max_active_applications)
          : "",
      max_cvs: plan.max_cvs !== null ? String(plan.max_cvs) : "",
      ai_monthly_quota: String(plan.ai_monthly_quota),
      is_active: plan.is_active,
    });
    setEditingPlan(plan);
  };

  const openMatrixModal = (plan: AdminPlanDTO) => {
    const initial: Record<
      string,
      { is_enabled: boolean; usage_limit: string }
    > = {};
    plan.features.forEach((f) => {
      initial[f.feature_code] = {
        is_enabled: f.is_enabled,
        usage_limit: f.usage_limit !== null ? String(f.usage_limit) : "",
      };
    });
    setFeatureDraft(initial);
    setMatrixPlan(plan);
  };

  const parseOptionalInt = (raw: string): number | null => {
    const trimmed = raw.trim();
    if (trimmed === "") return null;
    const n = Number.parseInt(trimmed, 10);
    return Number.isNaN(n) ? null : n;
  };

  const handleSavePlan = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      if (creatingPlan) {
        await createPlanMutation.mutateAsync({
          name: formState.name,
          code: formState.code,
          description: formState.description || null,
          price: Number.parseInt(formState.price || "0", 10) || 0,
          billing_period: formState.billing_period,
          max_active_applications: parseOptionalInt(
            formState.max_active_applications
          ),
          max_cvs: parseOptionalInt(formState.max_cvs),
          ai_monthly_quota:
            Number.parseInt(formState.ai_monthly_quota || "0", 10) || 0,
          is_active: formState.is_active,
        });
        toast.success("Paket baru berhasil dibuat");
        setCreatingPlan(false);
      } else if (editingPlan) {
        await updatePlanMutation.mutateAsync({
          id: editingPlan.id,
          payload: {
            name: formState.name,
            description: formState.description || null,
            price: Number.parseInt(formState.price || "0", 10) || 0,
            billing_period: formState.billing_period,
            max_active_applications: parseOptionalInt(
              formState.max_active_applications
            ),
            max_cvs: parseOptionalInt(formState.max_cvs),
            ai_monthly_quota:
              Number.parseInt(formState.ai_monthly_quota || "0", 10) || 0,
            is_active: formState.is_active,
          },
        });
        toast.success("Paket langganan diperbarui");
        setEditingPlan(null);
      }
    } catch (err) {
      toast.error(parseApiError(err).message);
    }
  };

  const handleSaveMatrix = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!matrixPlan) return;
    try {
      const payload = matrixPlan.features.map((f) => {
        const draft = featureDraft[f.feature_code];
        return {
          feature_code: f.feature_code,
          is_enabled: draft?.is_enabled ?? f.is_enabled,
          usage_limit: parseOptionalInt(draft?.usage_limit ?? ""),
        };
      });
      await updateFeaturesMutation.mutateAsync({
        id: matrixPlan.id,
        features: payload,
      });
      toast.success(`Akses fitur untuk paket ${matrixPlan.name} disimpan`);
      setMatrixPlan(null);
    } catch (err) {
      toast.error(parseApiError(err).message);
    }
  };

  if (isLoading) {
    return <LoadingState label="Memuat daftar paket langganan..." />;
  }

  if (isError || !plans) {
    return (
      <ErrorState
        message={parseApiError(error).message}
        onRetry={() => void refetch()}
      />
    );
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-on-surface">
            Paket Langganan
          </h1>
          <p className="mt-1 text-sm text-text-secondary">
            Atur harga, periode, kuota lamaran/CV/AI, dan fitur per paket.
            Perubahan langsung sinkron ke halaman publik /berlangganan.
          </p>
        </div>
        <Button type="button" onClick={openCreateModal}>
          <Plus className="h-4 w-4" aria-hidden="true" />
          Tambah Paket
        </Button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {plans.map((plan) => (
          <article
            key={plan.id}
            className="rounded-xl border border-border bg-surface p-6 shadow-[0_1px_2px_rgba(23,32,51,0.04)] flex flex-col justify-between gap-5"
          >
            <div className="flex flex-col gap-4">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <div className="flex items-center gap-2">
                    <h2 className="text-xl font-bold text-on-surface">
                      {plan.name}
                    </h2>
                    <span className="rounded bg-surface-subtle border border-border px-2 py-0.5 font-mono text-xs text-text-secondary">
                      {plan.code}
                    </span>
                  </div>
                  <p className="mt-1 font-mono text-xl font-bold text-primary tabular-nums">
                    {formatIDR(plan.price)}{" "}
                    <span className="text-xs font-normal text-text-secondary">
                      / {plan.billing_period}
                    </span>
                  </p>
                </div>
                <span
                  className={
                    plan.is_active
                      ? "rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-medium text-emerald-700"
                      : "rounded-full bg-neutral-soft px-2.5 py-0.5 text-xs font-medium text-on-neutral-soft"
                  }
                >
                  {plan.is_active ? "Aktif" : "Nonaktif"}
                </span>
              </div>

              {plan.description ? (
                <p className="text-sm text-text-secondary">{plan.description}</p>
              ) : null}

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 rounded-lg border border-border bg-surface-subtle p-3 text-xs">
                <div>
                  <span className="text-text-secondary block">Pelanggan</span>
                  <span className="font-mono font-semibold text-on-surface">
                    {plan.subscribers_count}
                  </span>
                </div>
                <div>
                  <span className="text-text-secondary block">Maks Lamaran</span>
                  <span className="font-mono font-semibold text-on-surface">
                    {plan.max_active_applications ?? "Unlimited"}
                  </span>
                </div>
                <div>
                  <span className="text-text-secondary block">Maks CV</span>
                  <span className="font-mono font-semibold text-on-surface">
                    {plan.max_cvs ?? "Unlimited"}
                  </span>
                </div>
                <div>
                  <span className="text-text-secondary block">Kuota AI/bln</span>
                  <span className="font-mono font-semibold text-on-surface">
                    {plan.ai_monthly_quota}
                  </span>
                </div>
              </div>

              <div>
                <p className="text-xs font-semibold text-on-surface mb-2">
                  Fitur Terhubung ({plan.features.filter((f) => f.is_enabled).length}
                  /{plan.features.length})
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {plan.features
                    .filter((f) => f.is_enabled)
                    .map((f) => (
                      <span
                        key={f.feature_code}
                        className="inline-flex items-center gap-1 rounded-full bg-primary-soft px-2.5 py-0.5 text-xs font-medium text-primary"
                      >
                        <Check className="h-3 w-3" aria-hidden="true" />
                        {f.feature_name}
                      </span>
                    ))}
                </div>
              </div>
            </div>

            <div className="flex flex-wrap gap-2 border-t border-border pt-4">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => openEditModal(plan)}
              >
                <Edit3 className="h-3.5 w-3.5" aria-hidden="true" />
                Edit Paket &amp; Limit
              </Button>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => openMatrixModal(plan)}
              >
                <Sliders className="h-3.5 w-3.5" aria-hidden="true" />
                Atur Fitur Paket
              </Button>
            </div>
          </article>
        ))}
      </div>

      {/* Create / Edit Plan Dialog */}
      <Dialog
        open={creatingPlan || Boolean(editingPlan)}
        onClose={() => {
          setCreatingPlan(false);
          setEditingPlan(null);
        }}
        maxWidthClassName="max-w-lg"
      >
        <form onSubmit={handleSavePlan} className="p-6 flex flex-col gap-4">
          <h2 className="text-lg font-bold text-on-surface">
            {creatingPlan ? "Tambah Paket Baru" : `Edit Paket: ${editingPlan?.name}`}
          </h2>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <Label htmlFor="plan-name">Nama Paket</Label>
              <Input
                id="plan-name"
                required
                value={formState.name}
                onChange={(e) =>
                  setFormState((s) => ({ ...s, name: e.target.value }))
                }
              />
            </div>
            <div>
              <Label htmlFor="plan-code">Kode Paket</Label>
              <Input
                id="plan-code"
                required
                disabled={!creatingPlan}
                value={formState.code}
                onChange={(e) =>
                  setFormState((s) => ({ ...s, code: e.target.value }))
                }
                placeholder="pro-yearly"
              />
            </div>
          </div>

          <div>
            <Label htmlFor="plan-desc">Deskripsi</Label>
            <Input
              id="plan-desc"
              value={formState.description}
              onChange={(e) =>
                setFormState((s) => ({ ...s, description: e.target.value }))
              }
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label htmlFor="plan-price">Harga (IDR)</Label>
              <Input
                id="plan-price"
                type="number"
                min={0}
                value={formState.price}
                onChange={(e) =>
                  setFormState((s) => ({ ...s, price: e.target.value }))
                }
              />
            </div>
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="plan-period">Periode</Label>
              <CustomSelect
                id="plan-period"
                ariaLabel="Periode Tagihan"
                value={formState.billing_period}
                options={[
                  { value: "free", label: "free" },
                  { value: "monthly", label: "monthly" },
                  { value: "yearly", label: "yearly" },
                ]}
                onChange={(val) =>
                  setFormState((s) => ({
                    ...s,
                    billing_period: val as "free" | "monthly" | "yearly",
                  }))
                }
                menuClassName="w-full"
              />
            </div>
          </div>

          <div className="grid grid-cols-3 gap-3">
            <div>
              <Label htmlFor="plan-max-apps" className="text-xs">
                Maks Lamaran (kosong=∞)
              </Label>
              <Input
                id="plan-max-apps"
                type="number"
                min={0}
                value={formState.max_active_applications}
                onChange={(e) =>
                  setFormState((s) => ({
                    ...s,
                    max_active_applications: e.target.value,
                  }))
                }
              />
            </div>
            <div>
              <Label htmlFor="plan-max-cvs" className="text-xs">
                Maks CV (kosong=∞)
              </Label>
              <Input
                id="plan-max-cvs"
                type="number"
                min={0}
                value={formState.max_cvs}
                onChange={(e) =>
                  setFormState((s) => ({ ...s, max_cvs: e.target.value }))
                }
              />
            </div>
            <div>
              <Label htmlFor="plan-ai-quota" className="text-xs">
                Kuota AI/bulan
              </Label>
              <Input
                id="plan-ai-quota"
                type="number"
                min={0}
                value={formState.ai_monthly_quota}
                onChange={(e) =>
                  setFormState((s) => ({
                    ...s,
                    ai_monthly_quota: e.target.value,
                  }))
                }
              />
            </div>
          </div>

          <label className="flex items-center gap-2 text-sm text-on-surface cursor-pointer">
            <input
              type="checkbox"
              checked={formState.is_active}
              onChange={(e) =>
                setFormState((s) => ({ ...s, is_active: e.target.checked }))
              }
            />
            <span>Paket aktif dan tampil di halaman publik</span>
          </label>

          <div className="flex justify-end gap-2 pt-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => {
                setCreatingPlan(false);
                setEditingPlan(null);
              }}
            >
              Batal
            </Button>
            <Button
              type="submit"
              disabled={
                createPlanMutation.isPending || updatePlanMutation.isPending
              }
            >
              Simpan Paket
            </Button>
          </div>
        </form>
      </Dialog>

      {/* Plan Feature Matrix Dialog */}
      <Dialog
        open={Boolean(matrixPlan)}
        onClose={() => setMatrixPlan(null)}
        maxWidthClassName="max-w-lg"
      >
        <form onSubmit={handleSaveMatrix} className="p-6 flex flex-col gap-4">
          <h2 className="text-lg font-bold text-on-surface">
            Hak Akses Fitur — Paket {matrixPlan?.name}
          </h2>
          <p className="text-xs text-text-secondary">
            Centang fitur yang termasuk dalam paket ini. Ketersediaan rilis
            global tetap dikontrol di menu Manajemen Fitur.
          </p>

          <div className="max-h-80 overflow-y-auto divide-y divide-border border border-border rounded-lg">
            {matrixPlan?.features.map((f) => {
              const draft = featureDraft[f.feature_code];
              return (
                <div
                  key={f.feature_code}
                  className="p-3 flex items-center justify-between gap-3"
                >
                  <label className="flex items-center gap-2.5 text-sm cursor-pointer">
                    <input
                      type="checkbox"
                      checked={draft?.is_enabled ?? f.is_enabled}
                      onChange={(e) =>
                        setFeatureDraft((prev) => ({
                          ...prev,
                          [f.feature_code]: {
                            is_enabled: e.target.checked,
                            usage_limit: prev[f.feature_code]?.usage_limit ?? "",
                          },
                        }))
                      }
                    />
                    <span>
                      <span className="font-medium text-on-surface block">
                        {f.feature_name}
                      </span>
                      <span className="text-xs text-text-secondary">
                        {f.feature_code} • {f.availability_status}
                      </span>
                    </span>
                  </label>
                  <Input
                    type="number"
                    min={0}
                    placeholder="Limit (∞)"
                    className="w-24 h-8 text-xs"
                    value={draft?.usage_limit ?? ""}
                    onChange={(e) =>
                      setFeatureDraft((prev) => ({
                        ...prev,
                        [f.feature_code]: {
                          is_enabled:
                            prev[f.feature_code]?.is_enabled ?? f.is_enabled,
                          usage_limit: e.target.value,
                        },
                      }))
                    }
                  />
                </div>
              );
            })}
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => setMatrixPlan(null)}
            >
              Batal
            </Button>
            <Button type="submit" disabled={updateFeaturesMutation.isPending}>
              Simpan Hak Fitur
            </Button>
          </div>
        </form>
      </Dialog>
    </div>
  );
}
