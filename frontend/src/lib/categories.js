export const CATEGORIES = [
    { key: "exam", label: "Exams", color: "bg-blue-500/15 text-blue-400 border-blue-500/30" },
    { key: "recruitment", label: "Recruitment", color: "bg-emerald-500/15 text-emerald-400 border-emerald-500/30" },
    { key: "admission", label: "Admissions", color: "bg-amber-500/15 text-amber-400 border-amber-500/30" },
    { key: "circular", label: "Circulars", color: "bg-violet-500/15 text-violet-400 border-violet-500/30" },
    { key: "scholarship", label: "Scholarship", color: "bg-cyan-500/15 text-cyan-400 border-cyan-500/30" },
    { key: "event", label: "Events", color: "bg-pink-500/15 text-pink-400 border-pink-500/30" },
    { key: "notification", label: "General", color: "bg-slate-500/15 text-slate-400 border-slate-500/30" },
];

export const catStyle = (key) =>
    (CATEGORIES.find((c) => c.key === key) || CATEGORIES[6]).color;

export const catLabel = (key) =>
    (CATEGORIES.find((c) => c.key === key) || CATEGORIES[6]).label;
