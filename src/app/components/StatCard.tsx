import type { LucideIcon } from "lucide-react";

const COLORS = {
  orange: "bg-panel-menta/15 text-panel-menta",
  green: "bg-green-400/20 text-green-300",
  blue: "bg-blue-400/20 text-blue-300",
  purple: "bg-purple-400/20 text-purple-300",
  yellow: "bg-yellow-400/20 text-yellow-300",
};

interface StatCardProps {
  label: string;
  value: number | string;
  icon: LucideIcon;
  color: keyof typeof COLORS;
}

/** Tarjeta de estadística: el número una sola vez, acompañado de un ícono. */
export function StatCard({ label, value, icon: Icon, color }: StatCardProps) {
  return (
    <div className="bg-panel-tarjeta rounded-lg p-5 shadow-md border border-panel-linea">
      <div className="flex items-center justify-between gap-3">
        <div>
          <p className="text-sm text-panel-texto">{label}</p>
          <p className="text-2xl font-bold text-white">{value}</p>
        </div>
        <div className={`w-11 h-11 rounded-lg flex items-center justify-center shrink-0 ${COLORS[color]}`}>
          <Icon className="w-5 h-5" />
        </div>
      </div>
    </div>
  );
}
