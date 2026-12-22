import { Shield, Sun, Moon, RefreshCw, Activity } from "lucide-react";
import { Button } from "../ui/button";

const TABS = [
    { key: "feed", label: "Notices" },
    { key: "sources", label: "Sources" },
    { key: "logs", label: "Fetch Logs" },
];

export function Header({ tab, setTab, dark, toggleDark, onFetch, fetching }) {
    return (
        <header className="sticky top-0 z-40 glass border-b border-border">
            <div className="max-w-[1400px] mx-auto px-4 sm:px-6 py-3 flex items-center gap-4">
                <div className="flex items-center gap-3 shrink-0">
                    <div className="relative grid place-items-center h-10 w-10 rounded-xl bg-primary/15 border border-primary/30">
                        <Shield className="h-5 w-5 text-primary" />
                    </div>
                    <div className="leading-tight">
                        <h1 className="font-display text-base sm:text-lg font-bold tracking-wide text-foreground">
                            TN NOTICE WATCH
                        </h1>
                        <div className="flex items-center gap-1.5 text-[11px] text-muted-foreground font-mono">
                            <span className="live-dot inline-block h-1.5 w-1.5 rounded-full bg-emerald-400" />
                            <span>SCRAPER ONLINE</span>
                        </div>
                    </div>
                </div>

                <nav className="hidden md:flex items-center gap-1 ml-6">
                    {TABS.map((t) => (
                        <button
                            key={t.key}
                            data-testid={`tab-${t.key}`}
                            onClick={() => setTab(t.key)}
                            className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${tab === t.key
                                    ? "bg-primary/15 text-primary"
                                    : "text-muted-foreground hover:text-foreground hover:bg-secondary"
                                }`}
                        >
                            {t.label}
                        </button>
                    ))}
                </nav>

                <div className="flex items-center gap-2 ml-auto">
                    <Button
                        data-testid="fetch-now-button"
                        onClick={onFetch}
                        disabled={fetching}
                        className="gap-2 bg-primary hover:bg-primary/90 text-primary-foreground"
                        size="sm"
                    >
                        {fetching ? <RefreshCw className="h-4 w-4 animate-spin" /> : <Activity className="h-4 w-4" />}
                        <span className="hidden sm:inline">{fetching ? "Fetching…" : "Fetch Now"}</span>
                    </Button>
                    <Button
                        data-testid="theme-toggle"
                        onClick={toggleDark}
                        variant="outline"
                        size="icon"
                        className="border-border"
                    >
                        {dark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
                    </Button>
                </div>
            </div>

            <div className="md:hidden flex items-center gap-1 px-4 pb-2 overflow-x-auto">
                {TABS.map((t) => (
                    <button
                        key={t.key}
                        data-testid={`tab-mobile-${t.key}`}
                        onClick={() => setTab(t.key)}
                        className={`px-3 py-1.5 rounded-lg text-sm whitespace-nowrap ${tab === t.key ? "bg-primary/15 text-primary" : "text-muted-foreground"
                            }`}
                    >
                        {t.label}
                    </button>
                ))}
            </div>
        </header>
    );
}
