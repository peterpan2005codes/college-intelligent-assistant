import { useState } from "react";
import { toast } from "sonner";
import { Plus, ShieldCheck, ShieldAlert, Trash2, PlayCircle, Globe, Loader2 } from "lucide-react";
import { Button } from "../ui/button";
import { Input } from "../ui/input";
import { Switch } from "../ui/switch";
import { Badge } from "../ui/badge";
import {
    Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogFooter,
} from "../ui/dialog";
import {
    Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "../ui/select";
import { createSource, updateSource, deleteSource, testSource } from "../../lib/api";

const statusBadge = (s) => {
    const map = {
        active: "bg-emerald-500/15 text-emerald-400 border-emerald-500/30",
        failed: "bg-rose-500/15 text-rose-400 border-rose-500/30",
        pending: "bg-slate-500/15 text-slate-400 border-slate-500/30",
    };
    return map[s] || map.pending;
};

export function SourcesPanel({ sources, reload }) {
    const [open, setOpen] = useState(false);
    const [busy, setBusy] = useState(null);

    const emptyForm = {
        name: "",
        url: "",
        scrape_mode: "auto",
        list_selector: "",
        title_selector: "",
        link_selector: "",
    };

    const [form, setForm] = useState(emptyForm);



    const add = async () => {
        if (!form.name.trim() || !form.url.trim()) {
            toast.error("Enter a source name and URL");
            return;
        }

        if (form.scrape_mode === "html") {
            if (
                !form.list_selector.trim() ||
                !form.title_selector.trim() ||
                !form.link_selector.trim()
            ) {
                toast.error("Enter all three CSS selectors for HTML mode");
                return;
            }
        }

        try {
            await createSource({
                ...form,
                name: form.name.trim(),
                url: form.url.trim(),
                list_selector: form.list_selector.trim() || null,
                title_selector: form.title_selector.trim() || null,
                link_selector: form.link_selector.trim() || null,
            });

            toast.success("Source added");
            setOpen(false);
            setForm({ ...emptyForm });
            reload();
        } catch (e) {
            toast.error(
                e?.response?.data?.detail || "Could not add source"
            );
        }
    };

    const toggle = async (s) => {
        try {
            await updateSource(s.id, { active: !s.active });
            reload();
        } catch {
            toast.error("Update failed");
        }
    };

    const test = async (s) => {
        setBusy(s.id);
        try {
            const res = await testSource(s.id);
            if (res.ok) toast.success(`${s.name}: found ${res.found} notices — verified`);
            else toast.error(`${s.name}: ${res.error}`);
            reload();
        } catch (e) {
            toast.error(e?.response?.data?.detail || "Test failed");
        } finally {
            setBusy(null);
        }
    };

    const remove = async (s) => {
        try {
            await deleteSource(s.id);
            toast.success("Source removed");
            reload();
        } catch {
            toast.error("Delete failed");
        }
    };

    return (
        <div className="space-y-4">
            <div className="flex items-center justify-between">
                <div>
                    <h2 className="text-xl font-bold tracking-tight">Source Management</h2>
                    <p className="text-sm text-muted-foreground">Only trusted official domains (gov.in / nic.in / allowlisted) are accepted.</p>
                </div>
                <Dialog open={open} onOpenChange={setOpen}>
                    <DialogTrigger asChild>
                        <Button data-testid="add-source-button" className="gap-2">
                            <Plus className="h-4 w-4" /> Add Source
                        </Button>
                    </DialogTrigger>
                    <DialogContent className="bg-card border-border">
                        <DialogHeader><DialogTitle>Add a trusted source</DialogTitle></DialogHeader>
                        <div className="space-y-3">
                            <Input data-testid="source-name-input" placeholder="Source name" value={form.name}
                                onChange={(e) => setForm({ ...form, name: e.target.value })} />
                            <Input data-testid="source-url-input" placeholder="https://www.tnpsc.gov.in/..." value={form.url}
                                onChange={(e) => setForm({ ...form, url: e.target.value })} />
                            <Select value={form.scrape_mode} onValueChange={(v) => setForm({ ...form, scrape_mode: v })}>
                                <SelectTrigger data-testid="source-mode-select"><SelectValue /></SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="auto">Auto discovery</SelectItem>
                                    <SelectItem value="html">HTML selectors</SelectItem>
                                </SelectContent>
                            </Select>

                            {form.scrape_mode === "html" && (
                                <div className="space-y-3 rounded-lg border border-border p-3">
                                    <p className="text-sm font-medium">
                                        HTML CSS Selectors
                                    </p>

                                    <div className="space-y-1">
                                        <label className="text-xs text-muted-foreground">
                                            Notice list selector
                                        </label>
                                        <Input
                                            placeholder="Example: .notice-list li"
                                            value={form.list_selector}
                                            onChange={(e) =>
                                                setForm({
                                                    ...form,
                                                    list_selector: e.target.value,
                                                })
                                            }
                                        />
                                    </div>

                                    <div className="space-y-1">
                                        <label className="text-xs text-muted-foreground">
                                            Notice title selector
                                        </label>
                                        <Input
                                            placeholder="Example: a.notice-link"
                                            value={form.title_selector}
                                            onChange={(e) =>
                                                setForm({
                                                    ...form,
                                                    title_selector: e.target.value,
                                                })
                                            }
                                        />
                                    </div>

                                    <div className="space-y-1">
                                        <label className="text-xs text-muted-foreground">
                                            Notice link selector
                                        </label>
                                        <Input
                                            placeholder="Example: a.notice-link"
                                            value={form.link_selector}
                                            onChange={(e) =>
                                                setForm({
                                                    ...form,
                                                    link_selector: e.target.value,
                                                })
                                            }
                                        />
                                    </div>

                                    <p className="text-xs text-muted-foreground">
                                        These selectors must match the actual HTML of
                                        the official notice listing page.
                                    </p>
                                </div>
                            )}
                        </div>
                        <DialogFooter>
                            <Button data-testid="source-submit-button" onClick={add} disabled={!form.name || !form.url}>Add Source</Button>
                        </DialogFooter>
                    </DialogContent>
                </Dialog>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                {sources.map((s) => (
                    <div key={s.id} data-testid={`source-card-${s.id}`}
                        className="fade-up rounded-2xl border border-border bg-card p-5 space-y-3">
                        <div className="flex items-start justify-between gap-3">
                            <div className="min-w-0">
                                <div className="flex items-center gap-2">
                                    <h3 className="font-semibold truncate">{s.name}</h3>
                                    {s.verified ? (
                                        <ShieldCheck className="h-4 w-4 text-emerald-400 shrink-0" title="Verified" />
                                    ) : (
                                        <ShieldAlert className="h-4 w-4 text-amber-400 shrink-0" title="Unverified" />
                                    )}
                                </div>
                                <a href={s.url} target="_blank" rel="noopener noreferrer"
                                    className="mt-1 flex items-center gap-1 text-xs text-muted-foreground font-mono truncate hover:text-primary">
                                    <Globe className="h-3 w-3 shrink-0" /> {s.url}
                                </a>
                            </div>
                            <Switch data-testid={`source-toggle-${s.id}`} checked={s.active} onCheckedChange={() => toggle(s)} />
                        </div>
                        <div className="flex items-center justify-between">
                            <div className="flex items-center gap-2">
                                <Badge variant="outline" className={`capitalize text-[11px] ${statusBadge(s.last_status)}`}>
                                    {s.last_status || "pending"}
                                </Badge>
                                <Badge variant="outline" className="text-[11px] font-mono capitalize">{s.scrape_mode}</Badge>
                            </div>
                            <div className="flex items-center gap-1">
                                <Button data-testid={`source-test-${s.id}`} onClick={() => test(s)} disabled={busy === s.id}
                                    variant="ghost" size="sm" className="gap-1 text-cyan-400 hover:text-cyan-300">
                                    {busy === s.id ? <Loader2 className="h-4 w-4 animate-spin" /> : <PlayCircle className="h-4 w-4" />}
                                    Test
                                </Button>
                                <Button data-testid={`source-delete-${s.id}`} onClick={() => remove(s)}
                                    variant="ghost" size="icon" className="h-8 w-8 text-muted-foreground hover:text-rose-400">
                                    <Trash2 className="h-4 w-4" />
                                </Button>
                            </div>
                        </div>
                    </div>
                ))}
            </div>
        </div>
    );
}
