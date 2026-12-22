import React, { createContext, useContext } from "react";
const DialogContext = createContext({ open: false, setOpen: () => {} });
export function Dialog({ open, onOpenChange, children }) { return <DialogContext.Provider value={{ open: !!open, setOpen: onOpenChange || (() => {}) }}>{children}</DialogContext.Provider>; }
export function DialogTrigger({ asChild, children }) {
 const { setOpen } = useContext(DialogContext);
 if (asChild && React.isValidElement(children)) return React.cloneElement(children, { onClick: (e) => { children.props.onClick?.(e); setOpen(true); } });
 return <button type="button" onClick={() => setOpen(true)}>{children}</button>;
}
export function DialogContent({ children, className = "" }) {
 const { open, setOpen } = useContext(DialogContext);
 if (!open) return null;
 return <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4" onMouseDown={(e) => { if (e.target === e.currentTarget) setOpen(false); }}><section role="dialog" aria-modal="true" className={`w-full max-w-lg rounded-xl border bg-card p-6 shadow-xl ${className}`}><div className="flex justify-end"><button type="button" aria-label="Close dialog" className="rounded px-2 py-1 text-muted-foreground hover:bg-muted" onClick={() => setOpen(false)}>✕</button></div>{children}</section></div>;
}
export function DialogHeader({ children }) { return <div className="mb-4">{children}</div>; }
export function DialogTitle({ children }) { return <h2 className="text-lg font-semibold">{children}</h2>; }
export function DialogFooter({ children }) { return <div className="mt-5 flex justify-end gap-2">{children}</div>; }
