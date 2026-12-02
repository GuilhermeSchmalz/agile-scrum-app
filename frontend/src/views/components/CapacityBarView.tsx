import { AlertTriangle, CheckCircle2, Gauge } from 'lucide-react';
import type { LoadStatus } from '../../models/types';

interface CapacityBarViewProps {
  title: string;
  subtitle?: string;
  usedPoints: number;
  capacityPoints: number;
  usedHours: number;
  capacityHours: number;
  utilizationPercent: number;
  status: LoadStatus;
  compact?: boolean;
}

const STATUS_STYLES: Record<
  LoadStatus,
  { bar: string; badge: string; label: string }
> = {
  UNDER: {
    bar: 'bg-sky-600',
    badge: 'bg-sky-50 text-sky-800 border-sky-200',
    label: 'Dentro da capacidade',
  },
  OPTIMAL: {
    bar: 'bg-emerald-600',
    badge: 'bg-emerald-50 text-emerald-800 border-emerald-200',
    label: 'Faixa ideal',
  },
  OVERLOADED: {
    bar: 'bg-rose-600',
    badge: 'bg-rose-50 text-rose-800 border-rose-200',
    label: 'Acima da capacidade',
  },
};

export function CapacityBarView({
  title,
  subtitle,
  usedPoints,
  capacityPoints,
  usedHours,
  capacityHours,
  utilizationPercent,
  status,
  compact = false,
}: CapacityBarViewProps) {
  const style = STATUS_STYLES[status];
  const clampedWidth = Math.min(100, Math.max(0, utilizationPercent));

  const StatusIcon =
    status === 'OVERLOADED'
      ? AlertTriangle
      : status === 'OPTIMAL'
        ? CheckCircle2
        : Gauge;

  return (
    <div
      className={`rounded-xl border border-slate-200 bg-white ${
        compact ? 'p-3' : 'p-4'
      } shadow-xs`}
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3
            className={`${
              compact ? 'text-sm' : 'text-base'
            } font-semibold text-slate-900`}
          >
            {title}
          </h3>
          {subtitle && <p className="text-xs text-slate-500">{subtitle}</p>}
        </div>

        <span
          className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-medium ${style.badge}`}
        >
          <StatusIcon className="h-3.5 w-3.5" aria-hidden="true" />
          <span>
            {utilizationPercent.toFixed(1)}% · {style.label}
          </span>
        </span>
      </div>

      <div
        className="mt-2.5 h-2.5 w-full overflow-hidden rounded-full bg-slate-100"
        role="progressbar"
        aria-label={`Carga de ${title}`}
        aria-valuenow={Math.round(utilizationPercent)}
        aria-valuemin={0}
        aria-valuemax={100}
      >
        <div
          className={`h-full rounded-full transition-all duration-200 ${style.bar}`}
          style={{ width: `${clampedWidth}%` }}
        />
      </div>

      <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-600">
        <span>
          <strong className="text-slate-900">{usedPoints}</strong> / {capacityPoints}{' '}
          pts
        </span>
        <span>
          <strong className="text-slate-900">{usedHours}h</strong> / {capacityHours}h
          focadas
        </span>
      </div>
    </div>
  );
}
