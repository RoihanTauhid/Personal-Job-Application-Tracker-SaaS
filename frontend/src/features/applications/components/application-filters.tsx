"use client";

import { useEffect, useState } from "react";
import { RotateCcw, Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import { CustomSelect } from "@/components/ui/custom-select";
import { Input } from "@/components/ui/input";
import {
  APPLICATION_STATUSES,
  EMPLOYMENT_TYPES,
  getEmploymentTypeLabel,
  getStatusLabel,
  getWorkLocationLabel,
  STATUS_DOT_CLASSES,
  WORK_LOCATIONS,
} from "@/lib/constants/enums";
import type { ApplicationFilters } from "../types/application.types";

interface ApplicationFiltersBarProps {
  filters: ApplicationFilters;
  onChange: (next: Partial<ApplicationFilters>) => void;
  onReset: () => void;
}

function SearchInput({
  initialValue,
  onSearch,
}: {
  initialValue: string;
  onSearch: (val?: string) => void;
}) {
  const [searchText, setSearchText] = useState(initialValue);

  useEffect(() => {
    const timer = setTimeout(() => {
      const normalized = searchText.trim() || undefined;
      const initialNormalized = initialValue || undefined;
      if (normalized !== initialNormalized) {
        onSearch(normalized);
      }
    }, 300);
    return () => clearTimeout(timer);
  }, [searchText, initialValue, onSearch]);

  return (
    <div className="relative flex-1 min-w-0">
      <span
        aria-hidden="true"
        className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-text-muted"
      >
        <Search className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
      </span>
      <Input
        id="filter-search"
        type="search"
        aria-label="Cari lamaran"
        value={searchText}
        onChange={(e) => setSearchText(e.target.value)}
        placeholder="Cari perusahaan atau posisi..."
        className="h-9 pl-8 sm:pl-9 text-xs sm:text-sm bg-surface-subtle"
      />
    </div>
  );
}

const statusOptions = [
  { value: "", label: "Semua status" },
  ...APPLICATION_STATUSES.map((s) => ({
    value: s,
    label: getStatusLabel(s),
    dotClass: STATUS_DOT_CLASSES[s],
  })),
];

const workLocationOptions = [
  { value: "", label: "Semua lokasi" },
  ...WORK_LOCATIONS.map((loc) => ({
    value: loc,
    label: getWorkLocationLabel(loc),
  })),
];

const employmentTypeOptions = [
  { value: "", label: "Semua tipe" },
  ...EMPLOYMENT_TYPES.map((type) => ({
    value: type,
    label: getEmploymentTypeLabel(type),
  })),
];

export function ApplicationFiltersBar({
  filters,
  onChange,
  onReset,
}: ApplicationFiltersBarProps) {
  const hasFilter = Boolean(
    filters.search ||
      filters.status ||
      filters.work_location ||
      filters.employment_type
  );

  return (
    <section
      aria-label="Filter lamaran"
      className="flex flex-col lg:flex-row lg:items-center gap-2 rounded-lg border border-border bg-surface p-2.5 sm:p-3 shadow-[0_1px_2px_rgba(23,32,51,0.04)]"
    >
      {/* Row 1 on mobile / Left on desktop: Search + mobile compact reset */}
      <div className="flex items-center gap-1.5 lg:flex-1 min-w-0">
        <SearchInput
          key={filters.search ?? ""}
          initialValue={filters.search ?? ""}
          onSearch={(val) => onChange({ search: val, page: 1 })}
        />
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={onReset}
          disabled={!hasFilter}
          aria-label="Reset filter"
          title="Reset filter"
          className="lg:hidden h-9 w-9 p-0 shrink-0"
        >
          <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
        </Button>
      </div>

      {/* Row 2 on mobile (single 3-col strip) / Right on desktop */}
      <div className="grid grid-cols-3 gap-1.5 lg:flex lg:items-center lg:gap-2">
        <div className="lg:w-40">
          <CustomSelect
            id="filter-status"
            ariaLabel="Filter status lamaran"
            size="sm"
            align="left"
            placeholder="Status"
            value={filters.status ?? ""}
            options={statusOptions}
            onChange={(val) => onChange({ status: val || undefined, page: 1 })}
            className="bg-surface-subtle"
          />
        </div>

        <div className="lg:w-36">
          <CustomSelect
            id="filter-work-location"
            ariaLabel="Filter lokasi kerja"
            size="sm"
            align="center"
            placeholder="Lokasi"
            value={filters.work_location ?? ""}
            options={workLocationOptions}
            onChange={(val) =>
              onChange({ work_location: val || undefined, page: 1 })
            }
            className="bg-surface-subtle"
          />
        </div>

        <div className="lg:w-36">
          <CustomSelect
            id="filter-employment-type"
            ariaLabel="Filter tipe pekerjaan"
            size="sm"
            align="right"
            placeholder="Tipe"
            value={filters.employment_type ?? ""}
            options={employmentTypeOptions}
            onChange={(val) =>
              onChange({ employment_type: val || undefined, page: 1 })
            }
            className="bg-surface-subtle"
          />
        </div>

        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={onReset}
          disabled={!hasFilter}
          className="hidden lg:inline-flex h-9 shrink-0"
        >
          <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
          Reset
        </Button>
      </div>
    </section>
  );
}
