export function Badge({ className = "", variant = "default", ...props }) {
 const style = variant === "outline" ? "border border-border bg-transparent" : "bg-primary text-primary-foreground";
 return <span className={`inline-flex items-center rounded-full px-2 py-0.5 text-xs font-semibold ${style} ${className}`} {...props} />;
}
