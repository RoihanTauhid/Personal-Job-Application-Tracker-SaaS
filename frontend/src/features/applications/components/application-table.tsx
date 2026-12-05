"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { Eye, MoreVertical, Pencil, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { StatusBadge } from "@/components/shared/status-badge";
import {
  getEmploymentTypeLabel,
  getWorkLocationLabel,
} from "@/lib/constants/enums";
import { formatDisplayDate } from "@/lib/utils/format";
import type { PaginationMeta } from "@/types/api";
import type { ApplicationListItem } from "../types/application.types";

interface ApplicationTableProps {
  items: ApplicationListItem[];
  meta: PaginationMeta;
  onPageChange: (page: number) => void;
  onEdit: (id: string) => void;
  onDelete: (item: ApplicationListItem) => void;
}

function MobileCardActions({
  item,
  openUpward,
  onEdit,
  onDelete,
}: {
  item: ApplicationListItem;
  openUpward: boolean;
  onEdit: (id: string) => void;
  onDelete: (item: ApplicationListItem) => void;
}) {
  const [open, setOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("mousedown", handleOutside);
    document.addEventListener("keydown", handleEscape);
    return () => {
      document.removeEventListener("mousedown", handleOutside);
      document.removeEventListener("keydown", handleEscape);
    };
  }, []);

  return (
    <div ref={menuRef} className="relative shrink-0">
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-expanded={open}
        aria-haspopup="menu"
        aria-label={`Aksi untuk ${item.company_name}`}
        className="flex h-8 w-8 items-center justify-center rounded-lg text-text-secondary hover:bg-surface-subtle hover:text-on-surface transition-colors cursor-pointer"
      >
        <MoreVertical className="h-4 w-4" aria-hidden="true" />
      </button>

      {open ? (
        <div
          role="menu"
          className={`absolute right-0 w-40 rounded-lg border border-border bg-surface p-1 shadow-[0_10px_25px_-5px_rgba(23,32,51,0.14)] z-40 ${
            openUpward ? "bottom-full mb-1" : "top-full mt-1"
          }`}
        >
          <Link
            href={`/applications/${item.id}`}
            role="menuitem"
            onClick={() => setOpen(false)}
            className="flex items-center gap-2 rounded-md px-2.5 py-2 text-xs font-medium text-on-surface hover:bg-surface-subtle"
          >
            <Eye className="h-3.5 w-3.5 text-text-secondary" aria-hidden="true" />
            <span>Detail</span>
          </Link>
          <button
            type="button"
            role="menuitem"
            onClick={() => {
              setOpen(false);
              onEdit(item.id);
            }}
            className="flex w-full items-center gap-2 rounded-md px-2.5 py-2 text-left text-xs font-medium text-on-surface hover:bg-surface-subtle cursor-pointer"
          >
            <Pencil className="h-3.5 w-3.5 text-text-secondary" aria-hidden="true" />
            <span>Ubah</span>
          </button>
          <button
            type="button"
            role="menuitem"
            onClick={() => {
              setOpen(false);
              onDelete(item);
            }}
            className="flex w-full items-center gap-2 rounded-md px-2.5 py-2 text-left text-xs font-medium text-danger hover:bg-danger-soft cursor-pointer"
          >
            <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Hapus</span>
          </button>
        </div>
      ) : null}
    </div>
  );
}

export function ApplicationTable({
  items,
  meta,
  onPageChange,
  onEdit,
  onDelete,
}: ApplicationTableProps) {
  const start = meta.total === 0 ? 0 : (meta.page - 1) * meta.limit + 1;
  const end = Math.min(meta.page * meta.limit, meta.total);

  return (
    <section className="rounded-lg border border-border bg-surface shadow-[0_1px_2px_rgba(23,32,51,0.04)]">
      {/* Desktop & Tablet Table */}
      <div className="hidden md:block overflow-x-auto">
        <table className="w-full border-collapse text-left">
          <thead className="border-b border-border bg-surface-subtle">
            <tr>
              <th className="px-4 py-3 text-xs font-medium text-text-secondary">
                Perusahaan
              </th>
              <th className="px-4 py-3 text-xs font-medium text-text-secondary">
                Posisi Pekerjaan
              </th>
              <th className="px-4 py-3 text-xs font-medium text-text-secondary">
                Tanggal Melamar
              </th>
              <th className="px-4 py-3 text-xs font-medium text-text-secondary">
                Lokasi Kerja
              </th>
              <th className="px-4 py-3 text-xs font-medium text-text-secondary">
                Tipe Pekerjaan
              </th>
              <th className="px-4 py-3 text-xs font-medium text-text-secondary">
                Status
              </th>
              <th className="px-4 py-3 text-right text-xs font-medium text-text-secondary">
                Aksi
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {items.map((item) => (
              <tr
                key={item.id}
                className="hover:bg-surface-subtle transition-colors duration-150"
              >
                <td className="px-4 py-3 text-sm font-medium text-on-surface">
                  <Link
                    href={`/applications/${item.id}`}
                    className="hover:text-primary"
                  >
                    {item.company_name}
                  </Link>
                </td>
                <td className="px-4 py-3 text-sm text-on-surface">
                  {item.job_position}
                </td>
                <td className="px-4 py-3 font-mono text-xs text-text-secondary tabular-nums">
                  {formatDisplayDate(item.applied_at)}
                </td>
                <td className="px-4 py-3 text-xs text-text-secondary">
                  {getWorkLocationLabel(item.work_location)}
                </td>
                <td className="px-4 py-3 text-xs text-text-secondary">
                  {getEmploymentTypeLabel(item.employment_type)}
                </td>
                <td className="px-4 py-3">
                  <StatusBadge status={item.status} />
                </td>
                <td className="px-4 py-3">
                  <div className="flex items-center justify-end gap-1">
                    <Link
                      href={`/applications/${item.id}`}
                      aria-label={`Lihat ${item.company_name}`}
                      className="inline-flex h-8 w-8 items-center justify-center rounded-md text-text-secondary hover:bg-primary-soft hover:text-primary transition-colors"
                    >
                      <Eye className="h-4 w-4" aria-hidden="true" />
                    </Link>
                    <button
                      type="button"
                      onClick={() => onEdit(item.id)}
                      aria-label={`Ubah ${item.company_name}`}
                      className="inline-flex h-8 w-8 items-center justify-center rounded-md text-text-secondary hover:bg-neutral-soft hover:text-on-surface transition-colors cursor-pointer"
                    >
                      <Pencil className="h-4 w-4" aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onDelete(item)}
                      aria-label={`Hapus ${item.company_name}`}
                      className="inline-flex h-8 w-8 items-center justify-center rounded-md text-text-secondary hover:bg-danger-soft hover:text-danger transition-colors cursor-pointer"
                    >
                      <Trash2 className="h-4 w-4" aria-hidden="true" />
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Mobile Stacked Card List (< 768px) */}
      <div className="md:hidden divide-y divide-border">
        {items.map((item, idx) => (
          <div key={item.id} className="px-4 py-3.5 flex flex-col gap-2">
            <div className="flex items-start justify-between gap-2">
              <Link
                href={`/applications/${item.id}`}
                className="min-w-0 flex-1 group"
              >
                <p className="text-sm font-semibold text-on-surface truncate group-hover:text-primary transition-colors">
                  {item.job_position}
                </p>
                <p className="text-xs text-text-secondary truncate mt-0.5">
                  {item.company_name}
                  {item.work_location
                    ? ` · ${getWorkLocationLabel(item.work_location)}`
                    : ""}
                </p>
              </Link>

              <div className="flex items-center gap-1 shrink-0">
                <StatusBadge status={item.status} />
                <MobileCardActions
                  item={item}
                  openUpward={items.length > 1 && idx === items.length - 1}
                  onEdit={onEdit}
                  onDelete={onDelete}
                />
              </div>
            </div>

            <div className="flex items-center justify-between text-xs text-text-secondary">
              <span>{getEmploymentTypeLabel(item.employment_type)}</span>
              <span className="font-mono tabular-nums">
                {formatDisplayDate(item.applied_at)}
              </span>
            </div>
          </div>
        ))}
      </div>

      {/* Pagination Footer */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-3 rounded-b-lg border-t border-border bg-surface-subtle px-4 py-3">
        <span className="text-xs text-text-secondary">
          Menampilkan{" "}
          <strong className="font-semibold text-on-surface">
            {start}–{end}
          </strong>{" "}
          dari{" "}
          <strong className="font-semibold text-on-surface">{meta.total}</strong>{" "}
          lamaran
        </span>

        <div className="flex items-center gap-1">
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={meta.page <= 1}
            onClick={() => onPageChange(meta.page - 1)}
          >
            Sebelumnya
          </Button>
          <span className="px-3 text-xs font-medium text-on-surface tabular-nums">
            Halaman {meta.page} dari {meta.total_pages}
          </span>
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={meta.page >= meta.total_pages}
            onClick={() => onPageChange(meta.page + 1)}
          >
            Berikutnya
          </Button>
        </div>
      </div>
    </section>
  );
}
