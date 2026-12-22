import React, { createContext, useContext } from "react";
const SelectContext = createContext({ value: "", onValueChange: () => {}, options: [] });
function collectItems(node, out = []) {
  React.Children.forEach(node, (child) => {
    if (!React.isValidElement(child)) return;
    if (child.type?.displayName === "SelectItem") out.push({ value: child.props.value, label: child.props.children });
    else if (child.props?.children) collectItems(child.props.children, out);
  });
  return out;
}
export function Select({ value, onValueChange, children }) {
  const options = collectItems(children);
  return <SelectContext.Provider value={{ value, onValueChange, options }}>{children}</SelectContext.Provider>;
}
export function SelectTrigger({ className = "", ...props }) {
  const { value, onValueChange, options } = useContext(SelectContext);
  return <select value={value} onChange={(e) => onValueChange?.(e.target.value)} className={`h-10 w-full rounded-lg border border-border bg-background px-3 text-sm ${className}`} {...props}>{options.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}</select>;
}
export function SelectValue({ placeholder }) { return <>{placeholder || "Select an option"}</>; }
export function SelectContent({ children }) { return <div className="hidden">{children}</div>; }
export function SelectItem({ value, children }) { return <option value={value}>{children}</option>; }
SelectItem.displayName = "SelectItem";
