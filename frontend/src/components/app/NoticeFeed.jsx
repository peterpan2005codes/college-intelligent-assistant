import { useState } from "react";
import { Search, BookmarkPlus, Bookmark, Archive, Check, ExternalLink, Sparkles, Inbox } from "lucide-react";
import { Input } from "../ui/input";
import { Button } from "../ui/button";
import { Badge } from "../ui/badge";
import { Skeleton } from "../ui/skeleton";
import { CATEGORIES, catStyle, catLabel } from "../../lib/categories";

const STATES = ["all", "unread", "read", "saved", "archived"];

function NoticeCard({ n, onState, onAsk, idx }) {
    return (
        <div
            data-testid={`notice-card-${n.id}`}
            className="fade-up group relative flex flex-col rounded-2xl border border-border bg-card p-5 hover:glow-ring hover:border-primary/40 transition-all"
            style={{ animationDelay: `${Math.min(idx * 40, 300)}ms` }}
        >
            <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-2 flex-wrap">
                    <Badge variant="outline" className={`text-[11px] font-medium capitalize ${catStyle(n.category)}`}>
                        {catLabel(n.category)}
                    </Badge>
                    {n.state === "unread" && (
                        <span className="inline-flex items-center gap-1 text-[10px] font-mono text-primary">
                            <span className="h-1.5 w-1.5 rounded-full bg-primary" /> NEW
                        </span>
                    )}
                    {n.state === "saved" && <Bookmark className="h-3.5 w-3.5 text-amber-400 fill-amber-400" />}
                </div>
                <span className="shrink-0 text-[10px] font-mono text-muted-foreground">{n.source_name}</span>
            </div>

            <h3 className="mt-3 text-base font-bold leading-snug text-foreground line-clamp-2">{n.title}</h3>
            <p className="mt-2 text-sm text-muted-foreground leading-relaxed line-clamp-3 flex-1">{n.content}</p>

            <div className="mt-4 flex items-center justify-between gap-2 border-t border-border pt-3">
                <div className="flex items-center gap-1">
                    <Button data-testid={`notice-read-${n.id}`} onClick={() => onState(n.id, n.state === "read" ? "unread" : "read")}
                        variant="ghost" size="icon" className="h-8 w-8 text-muted-foreground hover:text-emerald-400" title="Mark read">
                        <Check className="h-4 w-4" />
                    </Button>
                    <Button data-testid={`notice-save-${n.id}`} onClick={() => onState(n.id, n.state === "saved" ? "unread" : "saved")}
                        variant="ghost" size="icon" className="h-8 w-8 text-muted-foreground hover:text-amber-400" title="Save">
                        {n.state === "saved" ? <Bookmark className="h-4 w-4 fill-amber-400 text-amber-400" /> : <BookmarkPlus className="h-4 w-4" />}
                    </Button>
                    <Button data-testid={`notice-archive-${n.id}`} onClick={() => onState(n.id, "archived")}
                        variant="ghost" size="icon" className="h-8 w-8 text-muted-foreground hover:text-rose-400" title="Archive">
                        <Archive className="h-4 w-4" />
                    </Button>
                    <Button data-testid={`notice-ask-${n.id}`} onClick={() => onAsk(n)}
                        variant="ghost" size="icon" className="h-8 w-8 text-muted-foreground hover:text-cyan-400" title="Ask AI">
                        <Sparkles className="h-4 w-4" />
                    </Button>
                </div>
                {n.url && (
                    <a data-testid={`notice-link-${n.id}`} href={n.url} target="_blank" rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 text-xs font-medium text-primary hover:underline">
                        Source <ExternalLink className="h-3 w-3" />
                    </a>
                )}
            </div>
        </div>
    );
}

export function NoticeFeed({ notices, loading, filters, setFilters, onState, onAsk }) {
    const [term, setTerm] = useState(filters.q || "");

    const submitSearch = () => setFilters((f) => ({ ...f, q: term.trim() }));

    return (
        <div className="space-y-5">
            <div className="flex flex-col lg:flex-row gap-3">
                <div className="relative flex-1">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                    <Input
                        data-testid="notice-search-input"
                        value={term}
                        onChange={(e) => setTerm(e.target.value)}
                        onKeyDown={(e) => e.key === "Enter" && submitSearch()}
                        placeholder="Search notices, exams, results, recruitment…"
                        className="pl-9 h-11 bg-card border-border"
                    />
                </div>
                <div className="flex gap-1 rounded-xl bg-card border border-border p-1 overflow-x-auto">
                    {STATES.map((s) => (
                        <button
                            key={s}
                            data-testid={`state-filter-${s}`}
                            onClick={() => setFilters((f) => ({ ...f, state: s }))}
                            className={`px-3 py-1.5 rounded-lg text-xs font-medium capitalize whitespace-nowrap transition-colors ${filters.state === s ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:text-foreground"
                                }`}
                        >
                            {s}
                        </button>
                    ))}
                </div>
            </div>

            <div className="flex gap-2 flex-wrap">
                <button
                    data-testid="category-chip-all"
                    onClick={() => setFilters((f) => ({ ...f, category: "" }))}
                    className={`px-3 py-1.5 rounded-full text-xs font-medium border transition-colors ${!filters.category ? "bg-foreground text-background border-foreground" : "border-border text-muted-foreground hover:text-foreground"
                        }`}
                >
                    All
                </button>
                {CATEGORIES.map((c) => (
                    <button
                        key={c.key}
                        data-testid={`category-chip-${c.key}`}
                        onClick={() => setFilters((f) => ({ ...f, category: f.category === c.key ? "" : c.key }))}
                        className={`px-3 py-1.5 rounded-full text-xs font-medium border transition-colors ${filters.category === c.key ? c.color : "border-border text-muted-foreground hover:text-foreground"
                            }`}
                    >
                        {c.label}
                    </button>
                ))}
            </div>

            {loading ? (
                <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
                    {Array.from({ length: 6 }).map((_, i) => (
                        <Skeleton key={i} className="h-52 rounded-2xl" />
                    ))}
                </div>
            ) : notices.length === 0 ? (
                <div data-testid="empty-state" className="grid place-items-center rounded-2xl border border-dashed border-border py-20 text-center">
                    <Inbox className="h-10 w-10 text-muted-foreground mb-3" />
                    <p className="text-muted-foreground">No notices match your filters.</p>
                    <p className="text-xs text-muted-foreground mt-1">Try "Fetch Now" or clear the filters.</p>
                </div>
            ) : (
                <div data-testid="notice-grid" className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
                    {notices.map((n, i) => (
                        <NoticeCard key={n.id} n={n} idx={i} onState={onState} onAsk={onAsk} />
                    ))}
                </div>
            )}
        </div>
    );
}
