"use client";

import { useState } from "react";
import { Check, FileText, MapPin } from "lucide-react";
import { StatusBadge } from "@/components/shared/status-badge";
import {
  getEmploymentTypeLabel,
  getStatusLabel,
  getWorkLocationLabel,
  STATUS_DOT_CLASSES,
  type ApplicationStatus,
} from "@/lib/constants/enums";
import { cn } from "@/lib/utils/cn";

interface PreviewApplication {
  id: string;
  company: string;
  position: string;
  location: string;
  workLocation: string;
  employmentType: string;
  appliedDate: string;
  source: string;
  cvLabel: string;
  notes: string;
  status: ApplicationStatus;
  timeline: { status: ApplicationStatus; timestamp: string }[];
}

const SAMPLE_APPLICATIONS: PreviewApplication[] = [
  {
    id: "goto",
    company: "GoTo Financial",
    position: "Frontend Engineer",
    location: "Jakarta Selatan",
    workLocation: "Hybrid",
    employmentType: "Full-time",
    appliedDate: "02 Des 2026",
    source: "Aplikasi LinkedIn",
    cvLabel: "CV Frontend v3 (PDF)",
    notes:
      "HR screening selesai. Jadwal wawancara teknis membahas state management dan aksesibilitas UI.",
    status: "Interview",
    timeline: [
      { status: "Interview", timestamp: "04 Des 2026" },
      { status: "Screening", timestamp: "03 Des 2026" },
      { status: "Applied", timestamp: "02 Des 2026" },
    ],
  },
  {
    id: "traveloka",
    company: "Traveloka",
    position: "UI Engineer",
    location: "Tangerang",
    workLocation: "Remote",
    employmentType: "Full-time",
    appliedDate: "28 Nov 2026",
    source: "Situs Karir Resmi",
    cvLabel: "CV Product & UI (PDF)",
    notes:
      "Penawaran kerja diterima lewat email. Sedang meninjau detail kompensasi dan jadwal mulai bekerja.",
    status: "Offering",
    timeline: [
      { status: "Offering", timestamp: "04 Des 2026" },
      { status: "Interview", timestamp: "01 Des 2026" },
      { status: "Applied", timestamp: "28 Nov 2026" },
    ],
  },
  {
    id: "xendit",
    company: "Xendit",
    position: "Software Engineer Intern",
    location: "Jakarta",
    workLocation: "WFO",
    employmentType: "Internship",
    appliedDate: "Belum dilamar",
    source: "Aplikasi JobStreet",
    cvLabel: "CV Fresh Graduate (DOCX)",
    notes:
      "Disimpan ke daftar tunggu sambil merapikan portofolio proyek backend Golang.",
    status: "Wishlist",
    timeline: [{ status: "Wishlist", timestamp: "04 Des 2026" }],
  },
];

const QUICK_PREVIEW_STATUSES: ApplicationStatus[] = [
  "Applied",
  "Screening",
  "Interview",
  "Offering",
];

export function InteractiveWorkspacePreview() {
  const [selectedId, setSelectedId] = useState<string>(SAMPLE_APPLICATIONS[0].id);
  const [statusOverrides, setStatusOverrides] = useState<
    Record<string, ApplicationStatus>
  >({});

  const activeItem =
    SAMPLE_APPLICATIONS.find((item) => item.id === selectedId) ??
    SAMPLE_APPLICATIONS[0];
  const currentStatus = statusOverrides[activeItem.id] ?? activeItem.status;

  const timelineItems =
    statusOverrides[activeItem.id] &&
    statusOverrides[activeItem.id] !== activeItem.status
      ? [
          { status: statusOverrides[activeItem.id], timestamp: "Baru saja" },
          ...activeItem.timeline,
        ]
      : activeItem.timeline;

  return (
    <div
      aria-label="Pratinjau interaktif ruang kerja Jejak Karir"
      className="rounded-xl border border-border bg-surface shadow-[0_10px_25px_-5px_rgba(23,32,51,0.06)] overflow-hidden"
    >
      {/* Window Bar */}
      <div className="flex items-center justify-between border-b border-border bg-surface-subtle px-4 py-3">
        <div className="flex items-center gap-2">
          <span className="h-2.5 w-2.5 rounded-full bg-border-strong" />
          <span className="h-2.5 w-2.5 rounded-full bg-border-strong" />
          <span className="h-2.5 w-2.5 rounded-full bg-border-strong" />
          <span className="ml-2 text-xs font-medium text-text-secondary">
            Contoh Ruang Kerja
          </span>
        </div>
        <span className="text-xs text-text-secondary">
          Pilih baris atau ubah status untuk melihat riwayat
        </span>
      </div>

      {/* Application List Selector */}
      <div className="divide-y divide-border border-b border-border">
        {SAMPLE_APPLICATIONS.map((item) => {
          const itemStatus = statusOverrides[item.id] ?? item.status;
          const isSelected = item.id === activeItem.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setSelectedId(item.id)}
              className={cn(
                "w-full flex items-center justify-between gap-3 px-4 py-3 text-left transition-colors duration-150 cursor-pointer",
                isSelected
                  ? "bg-primary-soft/45"
                  : "bg-surface hover:bg-surface-subtle"
              )}
            >
              <div className="min-w-0">
                <p className="truncate text-sm font-semibold text-on-surface">
                  {item.company}
                </p>
                <p className="truncate text-xs text-text-secondary mt-0.5">
                  {item.position}
                </p>
              </div>
              <div className="flex items-center gap-3 shrink-0">
                <span className="hidden sm:inline text-xs text-text-secondary">
                  {getWorkLocationLabel(item.workLocation)}
                </span>
                <StatusBadge status={itemStatus} />
              </div>
            </button>
          );
        })}
      </div>

      {/* Focused Detail + Status Timeline */}
      <div className="grid grid-cols-1 md:grid-cols-12 divide-y md:divide-y-0 md:divide-x divide-border">
        <div className="md:col-span-7 p-5 flex flex-col gap-4">
          <div className="flex items-start justify-between gap-3">
            <div>
              <h3 className="text-base font-semibold text-on-surface">
                {activeItem.position}
              </h3>
              <p className="text-xs text-text-secondary mt-0.5 flex items-center gap-1.5">
                <MapPin className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span>
                  {activeItem.company}, {activeItem.location}
                </span>
              </p>
            </div>
            <StatusBadge status={currentStatus} />
          </div>

          <dl className="grid grid-cols-2 gap-3 text-xs border-y border-border py-3">
            <div>
              <dt className="text-text-secondary">Tanggal Melamar</dt>
              <dd className="mt-0.5 font-mono text-on-surface tabular-nums">
                {activeItem.appliedDate}
              </dd>
            </div>
            <div>
              <dt className="text-text-secondary">Tipe Pekerjaan</dt>
              <dd className="mt-0.5 text-on-surface">
                {getEmploymentTypeLabel(activeItem.employmentType)}
              </dd>
            </div>
            <div>
              <dt className="text-text-secondary">Tempat Melamar</dt>
              <dd className="mt-0.5 text-on-surface">{activeItem.source}</dd>
            </div>
            <div>
              <dt className="text-text-secondary">CV Digunakan</dt>
              <dd className="mt-0.5 inline-flex items-center gap-1 text-primary font-medium">
                <FileText className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span>{activeItem.cvLabel}</span>
              </dd>
            </div>
          </dl>

          <div>
            <p className="text-xs font-medium text-text-secondary mb-1">
              Catatan Pribadi
            </p>
            <p className="text-xs leading-relaxed text-on-surface bg-surface-subtle border border-border rounded-lg p-3">
              {activeItem.notes}
            </p>
          </div>
        </div>

        {/* Interactive Status Timeline */}
        <div className="md:col-span-5 p-5 flex flex-col justify-between gap-4 bg-surface-subtle/50">
          <div>
            <p className="text-xs font-semibold text-on-surface mb-3">
              Riwayat Status
            </p>
            <ol className="flex flex-col gap-3 border-l-2 border-border pl-4 ml-1">
              {timelineItems.map((entry, index) => {
                const dotClass =
                  STATUS_DOT_CLASSES[entry.status] ?? "bg-primary";
                return (
                  <li
                    key={`${entry.status}-${entry.timestamp}-${index}`}
                    className="relative"
                  >
                    <span
                      className={cn(
                        "absolute -left-[22px] top-1 h-2.5 w-2.5 rounded-full border-2 border-surface",
                        dotClass
                      )}
                    />
                    <p className="text-xs font-medium text-on-surface">
                      {getStatusLabel(entry.status)}
                    </p>
                    <p className="font-mono text-[11px] text-text-secondary tabular-nums">
                      {entry.timestamp}
                    </p>
                  </li>
                );
              })}
            </ol>
          </div>

          <div className="border-t border-border pt-3">
            <p className="text-[11px] font-medium text-text-secondary mb-2">
              Coba perbarui status:
            </p>
            <div className="flex flex-wrap gap-1.5">
              {QUICK_PREVIEW_STATUSES.map((st) => {
                const active = st === currentStatus;
                return (
                  <button
                    key={st}
                    type="button"
                    onClick={() =>
                      setStatusOverrides((prev) => ({
                        ...prev,
                        [activeItem.id]: st,
                      }))
                    }
                    className={cn(
                      "inline-flex items-center gap-1 rounded-md border px-2 py-1 text-[11px] font-medium transition-colors cursor-pointer",
                      active
                        ? "border-primary bg-primary text-on-primary"
                        : "border-border bg-surface text-on-surface hover:bg-surface-subtle"
                    )}
                  >
                    {active ? (
                      <Check className="h-3 w-3" aria-hidden="true" />
                    ) : null}
                    {getStatusLabel(st)}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
