import { useState, useRef, useEffect } from "react";
import { Sparkles, X, Send, Loader2, Bot, User, FileText, ExternalLink } from "lucide-react";
import ReactMarkdown from "react-markdown";
import { Button } from "../ui/button";
import { Input } from "../ui/input";
import { sendChat } from "../../lib/api";

function safeExternalUrl(value) {
    try {
        const url = new URL(value);
        return url.protocol === "http:" || url.protocol === "https:" ? url.href : null;
    } catch {
        return null;
    }
}

function answerWithoutDuplicateSources(content) {
    return (content || "")
        .replace(/(?:^|\n)\s*(?:#{1,6}\s*)?(?:sources|references)\s*:?\s*\n[\s\S]*$/i, "")
        .replace(/\[([^\]]+)\]\(https?:\/\/[^)\s]+\)/gi, "$1")
        .replace(/https?:\/\/[^\s)]+/gi, "")
        .replace(/^\s*(?:[-*]\s*)?(?:\*\*)?(?:source\s+)?url(?:\*\*)?\s*:?\s*$/gim, "")
        .replace(/\n{3,}/g, "\n\n")
        .trim();
}

const markdownComponents = {
    a: ({ href, children }) => {
        const safeHref = safeExternalUrl(href);
        return safeHref
            ? <a href={safeHref} target="_blank" rel="noopener noreferrer">{children}</a>
            : <span>{children}</span>;
    },
};

const SUGGESTIONS = [
    "Summarize the TNPSC Group 4 recruitment notice",
    "Show Anna University revaluation dates",
    "Any new exam results published?",
];

const SESSION = "web-" + Math.random().toString(36).slice(2, 10);

export function ChatAssistant({ open, setOpen, pinned, clearPinned }) {
    const [messages, setMessages] = useState([
        { role: "assistant", content: "Hi! 👋 I'm CIA. Ask me about TNPSC & Tamil Nadu university notices, exams, results or deadlines." },
    ]);
    const [input, setInput] = useState("");
    const [loading, setLoading] = useState(false);
    const endRef = useRef(null);

    useEffect(() => { endRef.current?.scrollIntoView({ behavior: "smooth" }); }, [messages, loading]);

    useEffect(() => {
        if (pinned) {
            setOpen(true);
            ask(`Tell me about this notice: "${pinned.title}"`, pinned.id);
            clearPinned();
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [pinned]);

    const ask = async (question, noticeId) => {
        if (!question.trim() || loading) return;
        setMessages((m) => [...m, { role: "user", content: question }]);
        setInput("");
        setLoading(true);
        try {
            const res = await sendChat({ session_id: SESSION, question, notice_id: noticeId });
            setMessages((m) => [...m, { role: "assistant", content: res.answer, sources: res.sources, confidence: res.confidence }]);
        } catch (error) {
            const detail = error.response?.data?.detail;
            const message = error.code === "ECONNABORTED"
                ? "The answer is taking longer than expected. Please try again."
                : typeof detail === "string"
                    ? detail
                    : "I couldn't reach the chat service. Check that the backend and Ollama are running, then try again.";
            setMessages((m) => [...m, { role: "assistant", content: message }]);
        } finally {
            setLoading(false);
        }
    };

    return (
        <>
            <button
                data-testid="chat-toggle"
                onClick={() => setOpen((o) => !o)}
                className="fixed bottom-6 right-6 z-50 grid place-items-center h-14 w-14 rounded-full bg-cyan-500 text-slate-950 shadow-[0_0_30px_-4px] shadow-cyan-500/60 hover:scale-105 transition-transform"
                aria-label="Toggle AI Assistant"
            >
                {open ? <X className="h-6 w-6" /> : <Sparkles className="h-6 w-6" />}
            </button>

            {open && (
                <div
                    data-testid="chat-panel"
                    className="fade-up fixed bottom-24 right-6 z-50 flex flex-col w-[min(560px,calc(100vw-2rem))] h-[600px] max-h-[calc(100vh-8rem)] rounded-2xl border border-cyan-500/30 glass glow-ring overflow-hidden"
                >
                    <div className="flex items-center gap-2 px-4 py-3 border-b border-border bg-cyan-500/10">
                        <div className="grid place-items-center h-8 w-8 rounded-lg bg-cyan-500/20 text-cyan-400">
                            <Bot className="h-4 w-4" />
                        </div>
                        <div className="leading-tight">
                            <p className="text-sm font-bold">CIA Assistant</p>
                            <p className="text-[10px] font-mono text-cyan-400">RAG over live notices</p>
                        </div>
                    </div>

                    <div className="flex-1 overflow-y-auto p-4 space-y-4">
                        {messages.map((m, i) => (
                            <div key={i} className={`flex ${m.role === "user" ? "justify-end" : ""}`}>
                                {m.role === "user" ? (
                                    <div className="flex max-w-[88%] items-start gap-2 flex-row-reverse">
                                        <div className="grid h-7 w-7 shrink-0 place-items-center rounded-lg bg-primary/20 text-primary">
                                            <User className="h-4 w-4" />
                                        </div>
                                        <div className="rounded-2xl bg-primary px-4 py-3 text-sm text-primary-foreground">
                                            <p className="whitespace-pre-wrap leading-relaxed">{m.content}</p>
                                        </div>
                                    </div>
                                ) : (
                                    <article className="chat-response-card">
                                        <header className="chat-response-header">
                                            <div className="chat-response-identity">
                                                <span className="chat-response-icon"><Bot aria-hidden="true" /></span>
                                                <span>CIA Assistant</span>
                                            </div>
                                            <span className="chat-response-badge">AI Response</span>
                                        </header>
                                        <div className="chat-response-content">
                                            <div className="chat-answer">
                                                <ReactMarkdown components={markdownComponents}>
                                                    {answerWithoutDuplicateSources(m.content)}
                                                </ReactMarkdown>
                                            </div>
                                            {m.sources?.length > 0 && (
                                                <section className="chat-sources" aria-label="Sources">
                                                    <h3>Sources</h3>
                                                    <ul>
                                                        {m.sources.map((source, sourceIndex) => {
                                                            const safeUrl = safeExternalUrl(source.url);
                                                            return (
                                                                <li key={source.id || `${source.url}-${sourceIndex}`}>
                                                                    {safeUrl ? (
                                                                        <a href={safeUrl} target="_blank" rel="noopener noreferrer">
                                                                            <FileText aria-hidden="true" />
                                                                            <span>{source.title || "Official document source"}</span>
                                                                            <ExternalLink aria-hidden="true" />
                                                                        </a>
                                                                    ) : (
                                                                        <span className="chat-source-label">
                                                                            <FileText aria-hidden="true" />
                                                                            {source.title || "Source"}
                                                                        </span>
                                                                    )}
                                                                </li>
                                                            );
                                                        })}
                                                    </ul>
                                                </section>
                                            )}
                                        </div>
                                    </article>
                                )}
                            </div>
                        ))}
                        {loading && (
                            <div className="flex gap-2">
                                <div className="grid place-items-center h-7 w-7 rounded-lg bg-cyan-500/20 text-cyan-400">
                                    <Bot className="h-4 w-4" />
                                </div>
                                <div className="rounded-2xl px-3 py-2 bg-secondary">
                                    <Loader2 className="h-4 w-4 animate-spin text-cyan-400" />
                                </div>
                            </div>
                        )}
                        <div ref={endRef} />
                    </div>

                    {messages.length <= 1 && (
                        <div className="px-3 pb-2 flex flex-wrap gap-1.5">
                            {SUGGESTIONS.map((s) => (
                                <button key={s} data-testid="chat-suggestion" onClick={() => ask(s)}
                                    className="text-[11px] px-2.5 py-1 rounded-full border border-cyan-500/30 text-cyan-400 hover:bg-cyan-500/10">
                                    {s}
                                </button>
                            ))}
                        </div>
                    )}

                    <div className="p-3 border-t border-border flex gap-2">
                        <Input
                            data-testid="chat-input"
                            value={input}
                            onChange={(e) => setInput(e.target.value)}
                            onKeyDown={(e) => e.key === "Enter" && ask(input)}
                            placeholder="Ask about any notice…"
                            className="bg-card border-border"
                        />
                        <Button data-testid="chat-send" onClick={() => ask(input)} disabled={loading || !input.trim()}
                            size="icon" className="bg-cyan-500 hover:bg-cyan-600 text-slate-950 shrink-0">
                            <Send className="h-4 w-4" />
                        </Button>
                    </div>
                </div>
            )}
        </>
    );
}
