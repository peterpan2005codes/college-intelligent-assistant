import { useCallback, useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { Toaster } from "./components/ui/sonner";
import { Header } from "./components/app/Header";
import { StatsBar } from "./components/app/StatsBar";
import { NoticeFeed } from "./components/app/NoticeFeed";
import { SourcesPanel } from "./components/app/SourcesPanel";
import { LogsTable } from "./components/app/LogsTable";
import { ChatAssistant } from "./components/app/ChatAssistant";
import {
    getStats, getNotifications, setNoticeState, manualFetch, getSources, getLogs,
} from "./lib/api";

function App() {
    const [dark, setDark] = useState(true);
    const [tab, setTab] = useState("feed");
    const [stats, setStats] = useState(null);
    const [notices, setNotices] = useState([]);
    const [sources, setSources] = useState([]);
    const [logs, setLogs] = useState([]);
    const [loading, setLoading] = useState(true);
    const [fetching, setFetching] = useState(false);
    const [filters, setFilters] = useState({ q: "", category: "", state: "all" });
    const [chatOpen, setChatOpen] = useState(false);
    const [pinned, setPinned] = useState(null);
    const knownIds = useRef(null);

    useEffect(() => {
        document.documentElement.classList.toggle("dark", dark);
    }, [dark]);

    const loadNotices = useCallback(async () => {
        const data = await getNotifications({
            q: filters.q || undefined,
            category: filters.category || undefined,
            state: filters.state,
            limit: 120,
        });
        setNotices(data);
        const ids = new Set(data.map((n) => n.id));
        if (knownIds.current) {
            const fresh = data.filter((n) => !knownIds.current.has(n.id));
            if (fresh.length > 0) toast.success(`${fresh.length} new notice${fresh.length > 1 ? "s" : ""} received`);
        }
        knownIds.current = ids;
    }, [filters]);

    const loadAll = useCallback(async () => {
        try {
            const [s, src, lg] = await Promise.all([
                getStats(),
                getSources(),
                getLogs(50),
            ]);

            setStats(s);
            setSources(src);
            setLogs(lg);
        } catch (error) {
            console.error("Dashboard refresh failed:", error);
            toast.error("Unable to load dashboard data");
        }
    }, []);

    useEffect(() => {
        setLoading(true);
        loadNotices().finally(() => setLoading(false));
    }, [loadNotices]);

    useEffect(() => {
        loadAll();
        const poll = setInterval(() => {
            loadAll();
            loadNotices();
        }, 20000);
        return () => clearInterval(poll);
    }, [loadAll, loadNotices]);

    const onState = async (id, state) => {
        setNotices((ns) => ns.map((n) => (n.id === id ? { ...n, state } : n)).filter((n) => !(filters.state !== "all" && filters.state !== "archived" && state === "archived" && n.id === id)));
        try {
            await setNoticeState(id, state);
            loadAll();
        } catch {
            toast.error("Could not update notice");
            loadNotices();
        }
    };

    const onFetch = async () => {
        setFetching(true);
        try {
            const res = await manualFetch();
            if (res.status === "not_configured") toast.warning("No active sources configured");
            else if (res.status === "skipped") toast.info("A fetch cycle is already running");
            else toast.success(`Fetch complete — ${res.inserted || 0} new, ${res.found || 0} found`);
            await Promise.all([loadNotices(), loadAll()]);
        } catch {
            toast.error("Fetch failed");
        } finally {
            setFetching(false);
        }
    };

    return (
        <div className="min-h-screen bg-background text-foreground">
            <div className="fixed inset-0 grid-backdrop opacity-[0.4] pointer-events-none" />
            <div className="relative">
                <Header
                    tab={tab} setTab={setTab} dark={dark} toggleDark={() => setDark((d) => !d)}
                    onFetch={onFetch} fetching={fetching}
                />
                <main className="max-w-[1400px] mx-auto px-4 sm:px-6 py-6 space-y-6">
                    <StatsBar stats={stats} />
                    {tab === "feed" && (
                        <NoticeFeed
                            notices={notices} loading={loading} filters={filters} setFilters={setFilters}
                            onState={onState} onAsk={(n) => setPinned(n)}
                        />
                    )}
                    {tab === "sources" && <SourcesPanel sources={sources} reload={loadAll} />}
                    {tab === "logs" && <LogsTable logs={logs} />}
                </main>
            </div>
            <ChatAssistant open={chatOpen} setOpen={setChatOpen} pinned={pinned} clearPinned={() => setPinned(null)} />
            <Toaster position="top-right" richColors />
        </div>
    );
}

export default App;
