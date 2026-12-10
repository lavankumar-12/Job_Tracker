export const JOB_TYPES = ["Internship", "Full-time"];

export const APPLICATION_STATUSES = [
  "Saved",
  "Applied",
  "Assessment",
  "Interview",
  "Offer",
  "Rejected",
];

export const EVENT_TYPES = [
  { value: "assessment", label: "Assessment" },
  { value: "interview", label: "Interview" },
  { value: "follow-up", label: "Follow-up" },
];

export const STATUS_STYLES = {
  Saved: "bg-slate-100 text-slate-700 border-slate-300",
  Applied: "bg-sky-50 text-sky-700 border-sky-200",
  Assessment: "bg-amber-50 text-amber-800 border-amber-200",
  Interview: "bg-violet-50 text-violet-700 border-violet-200",
  Offer: "bg-emerald-50 text-emerald-700 border-emerald-200",
  Rejected: "bg-rose-50 text-rose-700 border-rose-200",
};

export const EVENT_TYPE_STYLES = {
  assessment: "bg-amber-50 text-amber-800 border-amber-200",
  interview: "bg-violet-50 text-violet-700 border-violet-200",
  "follow-up": "bg-indigo-50 text-indigo-700 border-indigo-200",
};
