import { cn } from "@/lib/utils";

export function Image({ src, alt = "", className, ...props }) {
  return <img src={src} alt={alt} className={cn("object-cover", className)} {...props} />;
}
