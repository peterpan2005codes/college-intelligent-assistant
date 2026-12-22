import { FileText, Radio, Bookmark, Clock } from "lucide-react";

const fmt = (iso) => {
    if (!iso) return "No runs yet";
    const d = new Date(iso);
    return d.toLocaleString(undefined, { day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit" });
};

function Stat({ icon: Icon, label, value, sub, accent, testid }) {
    return (
        <div
            data-testid={testid}
            className="fade-up relative overflow-hidden rounded-2xl border border-border bg-card p-5 hover:glow-ring transition-shadow"
        >
            <div className="flex items-start justify-between">
                <div>
                    <p className="text-xs font-medium uppercase tracking-wider text-muted-foreground">{label}</p>
                    <p className="mt-2 text-3xl font-extrabold tracking-tight text-foreground">{value}</p>
                    <p className="mt-1 text-xs text-muted-foreground font-mono">{sub}</p>
                </div>
                <div className={`grid place-items-center h-10 w-10 rounded-xl ${accent}`}>
                    <Icon className="h-5 w-5" />
                </div>
            </div>
        </div>
    );
}

export function StatsBar({ stats }) {
    if (!stats) return null;
    return (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <Stat testid="stat-total" icon={FileText} label="Total Notices" value={stats.total_notices}
                sub={`${stats.unread} unread`} accent="bg-blue-500/15 text-blue-400" />
            <Stat testid="stat-sources" icon={Radio} label="Active Sources" value={stats.active_sources}
                sub={`${stats.total_sources} configured`} accent="bg-emerald-500/15 text-emerald-400" />
            <Stat testid="stat-saved" icon={Bookmark} label="Saved" value={stats.saved}
                sub={`${stats.archived} archived`} accent="bg-amber-500/15 text-amber-400" />
            <Stat testid="stat-lastfetch" icon={Clock} label="Last Fetch"
                value={stats.last_fetch ? (stats.last_fetch.inserted_count ?? 0) + " new" : "—"}
                sub={fmt(stats.last_fetch?.started_at)} accent="bg-cyan-500/15 text-cyan-400" />
        </div>
    );
}
