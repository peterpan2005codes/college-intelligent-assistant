import React from "react";
export const Input = React.forwardRef(function Input({ className = "", ...props }, ref) {
 return <input ref={ref} className={`flex h-10 w-full rounded-lg border border-border bg-background px-3 py-2 text-sm text-foreground placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-50 ${className}`} {...props} />;
});
