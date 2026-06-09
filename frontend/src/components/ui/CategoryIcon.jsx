import * as Lucide from "lucide-react";

export default function CategoryIcon({ name, className = "w-4 h-4", strokeWidth = 1.8 }) {
  // Try to find the icon by name, case-sensitive (e.g. Gamepad2, Flame, Music, Cpu)
  // Fallback to Tag icon if not found or empty
  const IconComponent = Lucide[name] || Lucide.Tag;
  return <IconComponent className={className} strokeWidth={strokeWidth} />;
}
