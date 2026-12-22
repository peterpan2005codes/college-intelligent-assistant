export function Skeleton({ className = "", ...props }) { return <div aria-hidden="true" className={`animate-pulse bg-muted ${className}`} {...props} />; }
