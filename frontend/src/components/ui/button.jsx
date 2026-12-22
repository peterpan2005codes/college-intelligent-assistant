import React from "react";
export const Button = React.forwardRef(function Button({ className = "", variant = "default", size = "default", type = "button", ...props }, ref) {
  const base = "inline-flex items-center justify-center gap-2 rounded-lg font-medium transition-colors disabled:opacity-50 disabled:pointer-events-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring";
  const variants = { default: "bg-primary text-primary-foreground hover:opacity-90", ghost: "hover:bg-muted", outline: "border border-border bg-transparent hover:bg-muted", destructive: "bg-destructive text-white hover:opacity-90" };
  const sizes = { default: "px-4 py-2 text-sm", sm: "px-3 py-1.5 text-xs", lg: "px-5 py-3", icon: "h-9 w-9" };
  return <button ref={ref} type={type} className={`${base} ${variants[variant] || variants.default} ${sizes[size] || sizes.default} ${className}`} {...props} />;
});
