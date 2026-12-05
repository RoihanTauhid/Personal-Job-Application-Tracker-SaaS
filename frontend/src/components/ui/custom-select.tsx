"use client";

import { useEffect, useRef, useState } from "react";
import { Check, ChevronDown } from "lucide-react";
import { cn } from "@/lib/utils/cn";

export interface CustomSelectOption {
  value: string;
  label: string;
  dotClass?: string;
}

interface CustomSelectProps {
  id?: string;
  ariaLabel?: string;
  value: string;
  onChange: (value: string) => void;
  options: CustomSelectOption[];
  placeholder?: string;
  prefixLabel?: string;
  disabled?: boolean;
  align?: "left" | "right" | "center";
  size?: "sm" | "md";
  className?: string;
  menuClassName?: string;
}

export function CustomSelect({
  id,
  ariaLabel,
  value,
  onChange,
  options,
  placeholder = "Pilih...",
  prefixLabel,
  disabled = false,
  align = "left",
  size = "md",
  className,
  menuClassName,
}: CustomSelectProps) {
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(e.target as Node)
      ) {
        setOpen(false);
      }
    };
    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setOpen(false);
      }
    };
    document.addEventListener("mousedown", handleOutside);
    document.addEventListener("keydown", handleEscape);
    return () => {
      document.removeEventListener("mousedown", handleOutside);
      document.removeEventListener("keydown", handleEscape);
    };
  }, []);

  const selectedOption = options.find((opt) => opt.value === value);
  const displayText =
    value === "" && placeholder
      ? placeholder
      : selectedOption?.label ?? placeholder;
  const displayLabel = prefixLabel
    ? `${prefixLabel}${displayText}`
    : displayText;

  const alignClass =
    align === "right"
      ? "right-0"
      : align === "center"
      ? "left-1/2 -translate-x-1/2"
      : "left-0";

  return (
    <div ref={containerRef} className="relative w-full">
      <button
        id={id}
        type="button"
        aria-label={ariaLabel}
        aria-expanded={open}
        aria-haspopup="listbox"
        disabled={disabled}
        onClick={() => setOpen((prev) => !prev)}
        className={cn(
          "flex w-full items-center justify-between gap-1.5 rounded-lg border border-border bg-surface text-on-surface transition-colors focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary cursor-pointer disabled:cursor-not-allowed disabled:bg-neutral-soft disabled:opacity-60",
          size === "sm" ? "h-9 px-2.5 text-xs" : "h-10 px-3 text-sm",
          className
        )}
      >
        <span className="flex items-center gap-2 min-w-0">
          {selectedOption?.dotClass ? (
            <span
              className={cn("h-2 w-2 rounded-full shrink-0", selectedOption.dotClass)}
              aria-hidden="true"
            />
          ) : null}
          <span
            className={cn(
              "truncate",
              value === "" && placeholder ? "text-text-secondary" : "text-on-surface"
            )}
          >
            {displayLabel}
          </span>
        </span>
        <ChevronDown
          className={cn(
            "h-3.5 w-3.5 shrink-0 text-text-muted transition-transform duration-150",
            open && "rotate-180"
          )}
          aria-hidden="true"
        />
      </button>

      {open ? (
        <div
          role="listbox"
          aria-label={ariaLabel}
          className={cn(
            "absolute mt-1.5 w-52 max-w-[calc(100vw-2rem)] max-h-60 overflow-y-auto rounded-lg border border-border bg-surface p-1 shadow-[0_10px_25px_-5px_rgba(23,32,51,0.14)] z-50",
            alignClass,
            menuClassName
          )}
        >
          {options.map((opt) => {
            const isSelected = opt.value === value;
            return (
              <button
                key={opt.value || "__empty__"}
                type="button"
                role="option"
                aria-selected={isSelected}
                onClick={() => {
                  setOpen(false);
                  onChange(opt.value);
                }}
                className={cn(
                  "flex w-full items-center justify-between gap-2 rounded-md px-2.5 py-1.5 text-left text-xs sm:text-sm transition-colors cursor-pointer",
                  isSelected
                    ? "bg-primary-soft font-medium text-primary"
                    : "text-on-surface hover:bg-surface-subtle"
                )}
              >
                <span className="flex items-center gap-2 min-w-0">
                  {opt.dotClass ? (
                    <span
                      className={cn("h-2 w-2 rounded-full shrink-0", opt.dotClass)}
                      aria-hidden="true"
                    />
                  ) : null}
                  <span className="truncate">{opt.label}</span>
                </span>
                {isSelected ? (
                  <Check className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                ) : null}
              </button>
            );
          })}
        </div>
      ) : null}
    </div>
  );
}
