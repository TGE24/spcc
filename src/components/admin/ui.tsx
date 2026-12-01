// Shared building blocks for the admin dashboard's dark, "premium" theme.
// Mostly plain presentational wrappers around native form elements so
// server-action forms (action={someServerAction}) keep working exactly as
// before — only the classNames change. AdminButton is the one exception:
// it needs to be a client component to read useFormStatus (see below), but
// that only moves the client/server boundary to this one leaf component —
// every admin page importing it stays a Server Component.
"use client";
import { useState } from "react";
import type {
  ButtonHTMLAttributes,
  ChangeEvent,
  ComponentProps,
  InputHTMLAttributes,
  LabelHTMLAttributes,
  ReactNode,
  SelectHTMLAttributes,
  TextareaHTMLAttributes,
} from "react";
import { useFormStatus } from "react-dom";
import { Spinner } from "@/components/submit-button";
import { compressImage } from "@/lib/compress-image";

const fieldBase =
  "w-full rounded-lg border border-white/10 bg-white/5 px-3 py-2 text-sm text-neutral-100 placeholder:text-neutral-500 outline-none transition focus:border-brand-700/50 focus:bg-white/[0.07] focus:ring-2 focus:ring-brand-700/20";

export function AdminInput({ className, ...rest }: InputHTMLAttributes<HTMLInputElement>) {
  return <input className={`${fieldBase} ${className ?? ""}`} {...rest} />;
}

export function AdminTextarea({ className, ...rest }: TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return <textarea className={`${fieldBase} ${className ?? ""}`} {...rest} />;
}

export function AdminSelect({ className, ...rest }: SelectHTMLAttributes<HTMLSelectElement>) {
  return <select className={`${fieldBase} ${className ?? ""}`} {...rest} />;
}

export function AdminLabel({ className, ...rest }: LabelHTMLAttributes<HTMLLabelElement>) {
  return <label className={`mb-1.5 block text-xs font-medium text-neutral-400 ${className ?? ""}`} {...rest} />;
}

const buttonBase =
  "inline-flex items-center justify-center gap-1.5 rounded-lg text-sm font-medium transition-all duration-200 active:scale-[0.97] disabled:cursor-not-allowed disabled:opacity-50 disabled:active:scale-100";
const buttonVariants = {
  primary:
    "bg-brand-600 px-4 py-2 text-white shadow-sm shadow-black/30 hover:bg-brand-700 hover:shadow-md hover:shadow-black/40",
  ghost:
    "border border-white/10 px-4 py-2 text-neutral-200 hover:border-white/20 hover:bg-white/5 hover:shadow-sm hover:shadow-black/20",
  subtle: "px-3 py-1.5 text-neutral-300 hover:bg-white/5 hover:text-neutral-100",
  danger: "px-0 py-0 text-red-400 hover:text-red-300 hover:underline",
} as const;

// useFormStatus reads the pending state of the nearest ancestor <form>, so
// this only reports anything meaningful when the button sits inside a
// server-action form (action={fn}) — a plain GET form (like the baptism
// records search) or a button outside any form just always gets
// pending: false, which is harmless: it never shows a spinner, never
// disables. type="submit" is still the default so every existing call site
// (which always renders inside a <form>) gets this for free.
export function AdminButton({
  variant = "primary",
  type = "submit",
  className,
  children,
  ...rest
}: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: keyof typeof buttonVariants }) {
  const { pending } = useFormStatus();
  return (
    <button
      type={type}
      disabled={pending || rest.disabled}
      aria-busy={pending}
      className={`${buttonBase} ${buttonVariants[variant]} ${className ?? ""}`}
      {...rest}
    >
      {pending && <Spinner className="size-3.5 shrink-0" />}
      {children}
    </button>
  );
}

export function AdminCard({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <div
      className={`rounded-2xl border border-white/10 bg-white/[0.03] p-5 shadow-[inset_0_1px_0_0_rgba(255,255,255,0.04)] md:p-6 ${className ?? ""}`}
    >
      {children}
    </div>
  );
}

export function AdminPageHeader({ title, description }: { title: string; description?: ReactNode }) {
  return (
    <div className="mb-8">
      <h1 className="text-2xl font-semibold tracking-tight text-white">{title}</h1>
      {description && <p className="mt-1.5 max-w-2xl text-sm text-neutral-400">{description}</p>}
    </div>
  );
}

export function AdminSectionLabel({ children, className }: { children: ReactNode; className?: string }) {
  return <h2 className={`mb-4 text-sm font-medium text-neutral-200 ${className ?? ""}`}>{children}</h2>;
}

const badgeTones = {
  neutral: "border-white/10 bg-white/5 text-neutral-300",
  success: "border-emerald-500/20 bg-emerald-500/10 text-emerald-300",
  warn: "border-amber-500/20 bg-amber-500/10 text-amber-300",
  danger: "border-red-500/20 bg-red-500/10 text-red-300",
  brand: "border-brand-700/25 bg-brand-700/15 text-brand-700",
} as const;

export function AdminBadge({
  tone = "neutral",
  children,
  className,
}: {
  tone?: keyof typeof badgeTones;
  children: ReactNode;
  className?: string;
}) {
  return (
    <span
      className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-medium capitalize ${badgeTones[tone]} ${className ?? ""}`}
    >
      {children}
    </span>
  );
}

// First error banner in the admin kit — needed once file uploads (image
// hero slides / event photos) introduced a real user-facing failure mode
// (wrong type, too large, upload rejected) that a plain insert/update
// never had.
export function AdminAlert({
  tone = "danger",
  children,
}: {
  tone?: "danger" | "success" | "warn";
  children: ReactNode;
}) {
  const toneClass = {
    success: "border-emerald-500/20 bg-emerald-500/10 text-emerald-300",
    warn: "border-amber-500/25 bg-amber-500/10 text-amber-200",
    danger: "border-red-500/20 bg-red-500/10 text-red-300",
  }[tone];
  return (
    <div role={tone === "success" ? "status" : "alert"} className={`mb-6 rounded-xl border px-4 py-3 text-sm ${toneClass}`}>
      {children}
    </div>
  );
}

// Native file inputs render their own OS button, so the shared `fieldBase`
// treatment (border/bg on the whole control) doesn't apply — style the
// pseudo-element button instead and leave the rest of the control bare.
//
// Picked images are shrunk in the browser (src/lib/compress-image.ts) and
// swapped back into the input, so the server action receives the smaller
// file. While that runs, a custom validity message blocks submission so
// the original, possibly too-large file can't be sent by accident.
export function AdminFileInput({
  className,
  onChange,
  ...rest
}: ComponentProps<"input">) {
  const [status, setStatus] = useState<"idle" | "working" | "done">("idle");

  async function handleChange(event: ChangeEvent<HTMLInputElement>) {
    onChange?.(event);
    const input = event.currentTarget;
    const files = Array.from(input.files ?? []);
    if (files.length === 0) {
      setStatus("idle");
      return;
    }

    setStatus("working");
    input.setCustomValidity("Optimizing image — one moment…");
    try {
      const compressed = await Promise.all(files.map(compressImage));
      if (compressed.some((file, i) => file !== files[i])) {
        const transfer = new DataTransfer();
        compressed.forEach((file) => transfer.items.add(file));
        input.files = transfer.files;
        setStatus("done");
      } else {
        setStatus("idle");
      }
    } catch {
      // Fall back to the original file; the server still enforces the limit.
      setStatus("idle");
    } finally {
      input.setCustomValidity("");
    }
  }

  return (
    <div className={className}>
      <input
        type="file"
        onChange={handleChange}
        className="block w-full text-sm text-neutral-400 file:mr-4 file:rounded-lg file:border-0 file:bg-white/10 file:px-4 file:py-2 file:text-sm file:font-medium file:text-white file:transition hover:file:bg-white/15"
        {...rest}
      />
      {status === "working" && (
        <p className="mt-1.5 text-xs text-neutral-400" aria-live="polite">
          Optimizing image…
        </p>
      )}
      {status === "done" && (
        <p className="mt-1.5 text-xs text-emerald-400" aria-live="polite">
          Image resized for the web — ready to upload.
        </p>
      )}
    </div>
  );
}

export function AdminEmptyState({ children }: { children: ReactNode }) {
  return (
    <p className="rounded-xl border border-dashed border-white/10 px-4 py-8 text-center text-sm text-neutral-500">
      {children}
    </p>
  );
}

// Thin wrapper that gives <table> the dark treatment consistently — header
// row, row dividers, and cell padding — without every admin page repeating
// the same handful of classes.
export function AdminTable({ children }: { children: ReactNode }) {
  return (
    <div className="overflow-x-auto rounded-2xl border border-white/10">
      <table className="w-full text-left text-sm">{children}</table>
    </div>
  );
}

export function AdminTHead({ children }: { children: ReactNode }) {
  return (
    <thead>
      <tr className="border-b border-white/10 bg-white/[0.03] text-xs font-medium uppercase tracking-wide text-neutral-500">
        {children}
      </tr>
    </thead>
  );
}
