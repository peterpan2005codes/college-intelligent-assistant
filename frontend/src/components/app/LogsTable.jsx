import { CheckCircle2, XCircle, MinusCircle, Loader2 } from "lucide-react";
import { Badge } from "../ui/badge";

const fmt = (iso) => (iso ? new Date(iso).toLocaleString() : "—");

const statusMeta = (status) => {
    if (status === "success_with_notices") return { icon: CheckCircle2, cls: "text-emerald-400", label: "SUCCESS" };
    if (status === "success_no_new_notices") return { icon: MinusCircle, cls: "text-slate-400", label: "NO NEW" };
    if (status === "fetch_failed") return { icon: XCircle, cls: "text-rose-400", label: "FAILED" };
    if (status === "running") return { icon: Loader2, cls: "text-blue-400 animate-spin", label: "RUNNING" };
    return { icon: MinusCircle, cls: "text-slate-400", label: (status || "").toUpperCase() };
};

export function LogsTable({ logs }) {
    return (
        <div className="space-y-4">
            <div>
                <h2 className="text-xl font-bold tracking-tight">Fetch History</h2>
                <p className="text-sm text-muted-foreground">Structured scraper run logs with outcomes and errors.</p>
            </div>
            <div className="rounded-2xl border border-border bg-card overflow-hidden">
                <div className="overflow-x-auto">
                    <table className="w-full text-sm" data-testid="logs-table">
                        <thead>
                            <tr className="border-b border-border text-left text-xs uppercase tracking-wider text-muted-foreground font-mono">
                                <th className="px-4 py-3">Status</th>
                                <th className="px-4 py-3">Source</th>
                                <th className="px-4 py-3 text-right">Found</th>
                                <th className="px-4 py-3 text-right">New</th>
                                <th className="px-4 py-3 text-right">Dup</th>
                                <th className="px-4 py-3">Started</th>
                                <th className="px-4 py-3">Detail</th>
                            </tr>
                        </thead>
                        <tbody>
                            {logs.length === 0 ? (
                                <tr><td colSpan={7} className="px-4 py-12 text-center text-muted-foreground">No fetch runs yet. Trigger "Fetch Now".</td></tr>
                            ) : (
                                logs.map((l) => {
                                    const m = statusMeta(l.status);
                                    return (
                                        <tr key={l.id} data-testid={`log-row-${l.id}`} className="border-b border-border/50 hover:bg-secondary/40">
                                            <td className="px-4 py-3">
                                                <span className={`inline-flex items-center gap-1.5 font-mono text-xs ${m.cls}`}>
                                                    <m.icon className="h-4 w-4" /> {m.label}
                                                </span>
                                            </td>
                                            <td className="px-4 py-3 font-medium">{l.source_name}</td>
                                            <td className="px-4 py-3 text-right font-mono">{l.found_count}</td>
                                            <td className="px-4 py-3 text-right font-mono text-emerald-400">{l.inserted_count}</td>
                                            <td className="px-4 py-3 text-right font-mono text-muted-foreground">{l.duplicate_count}</td>
                                            <td className="px-4 py-3 font-mono text-xs text-muted-foreground">{fmt(l.started_at)}</td>
                                            <td className="px-4 py-3 max-w-[260px]">
                                                {l.error ? (
                                                    <span className="text-xs text-rose-400 line-clamp-2 font-mono">{l.error}</span>
                                                ) : (
                                                    <Badge variant="outline" className="text-[10px]">OK</Badge>
                                                )}
                                            </td>
                                        </tr>
                                    );
                                })
                            )}
                        </tbody>
                    </table>
                </div>
            </div>
        </div>
    );
}
