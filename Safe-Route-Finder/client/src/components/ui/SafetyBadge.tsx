import { ShieldCheck, ShieldAlert, Zap } from "lucide-react";
import { cn } from "@/lib/utils";

interface SafetyBadgeProps {
  score: number;
}

export function SafetyBadge({ score }: SafetyBadgeProps) {
  let colorClass = "bg-green-100 text-green-700 border-green-200";
  let icon = <ShieldCheck size={16} />;
  let label = "Safe";

  if (score < 50) {
    colorClass = "bg-red-100 text-red-700 border-red-200";
    icon = <ShieldAlert size={16} />;
    label = "Risk High";
  } else if (score < 80) {
    colorClass = "bg-yellow-100 text-yellow-700 border-yellow-200";
    icon = <Zap size={16} />;
    label = "Caution";
  }

  return (
    <div className={cn(
      "flex items-center gap-2 px-3 py-1.5 rounded-full border text-sm font-semibold shadow-sm backdrop-blur-sm",
      colorClass
    )}>
      {icon}
      <span>{score}% Safety Score</span>
    </div>
  );
}
