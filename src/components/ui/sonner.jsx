import { Toaster as Sonner } from "sonner";
import { useTheme } from "@/lib/theme";

export function Toaster(props) {
  const { theme } = useTheme();
  return <Sonner theme={theme} richColors position="bottom-right" {...props} />;
}
