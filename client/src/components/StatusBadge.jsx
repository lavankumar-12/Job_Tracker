import { EVENT_TYPE_STYLES, STATUS_STYLES } from "../utils/constants.js";

const STATUS_DOT_COLORS = {
  Saved: "bg-slate-400",
  Applied: "bg-sky-500",
  Assessment: "bg-amber-500",
  Interview: "bg-violet-500",
  Offer: "bg-emerald-500",
  Rejected: "bg-rose-500",
};

export function StatusBadge({ status }) {
  const cls =
    STATUS_STYLES[status] || "bg-slate-100 text-slate-700 border-slate-300";
  const dot = STATUS_DOT_COLORS[status] || "bg-slate-400";

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-semibold ${cls}`}
    >
      <span className={`h-1.5 w-1.5 rounded-full ${dot}`} aria-hidden="true" />
      <span>{status}</span>
    </span>
  );
}

export function EventTypeBadge({ type }) {
  const cls =
    EVENT_TYPE_STYLES[type] || "bg-slate-100 text-slate-700 border-slate-300";
  const label =
    type === "follow-up"
      ? "Follow-up"
      : type
        ? type.charAt(0).toUpperCase() + type.slice(1)
        : "Event";

  return (
    <span
      className={`inline-flex items-center rounded-md border px-2 py-0.5 text-[11px] font-semibold tracking-wide uppercase ${cls}`}
    >
      {label}
    </span>
  );
}

const AVATAR_TONES = [
  "bg-indigo-50 text-indigo-700 ring-indigo-200/80",
  "bg-sky-50 text-sky-700 ring-sky-200/80",
  "bg-violet-50 text-violet-700 ring-violet-200/80",
  "bg-amber-50 text-amber-800 ring-amber-200/80",
  "bg-emerald-50 text-emerald-700 ring-emerald-200/80",
  "bg-rose-50 text-rose-700 ring-rose-200/80",
];

export function CompanyAvatar({ company, size = "md" }) {
  const clean = (company || "?").trim();
  const letter = clean.charAt(0).toUpperCase() || "?";
  let hash = 0;
  for (let i = 0; i < clean.length; i += 1) {
    hash = (hash * 31 + clean.charCodeAt(i)) % AVATAR_TONES.length;
  }
  const tone = AVATAR_TONES[Math.abs(hash) % AVATAR_TONES.length];
  const sizeClass =
    size === "lg"
      ? "h-12 w-12 rounded-xl text-lg"
      : size === "sm"
        ? "h-8 w-8 rounded-lg text-xs"
        : "h-10 w-10 rounded-xl text-sm";

  return (
    <div
      className={`flex shrink-0 items-center justify-center font-bold ring-1 ${tone} ${sizeClass}`}
      aria-hidden="true"
    >
      {letter}
    </div>
  );
}
