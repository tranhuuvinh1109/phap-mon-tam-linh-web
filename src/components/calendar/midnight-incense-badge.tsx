'use client';

import React from 'react';
import { Ban, Flame } from 'lucide-react';
import { cn } from '@/lib/utils';

export const formatMidnightIncenseText = (
  allowMidnightIncense?: boolean | null,
): string | null => {
  if (typeof allowMidnightIncense !== 'boolean') {
    return null;
  }
  return allowMidnightIncense
    ? 'Được phép Thắp đầu hương lúc 0 giờ'
    : 'Không được phép Thắp đầu hương lúc 0 giờ';
};

export interface MidnightIncenseBadgeProps {
  allowMidnightIncense?: boolean | null;
  variant?: 'modal' | 'widget';
  className?: string;
}

export const MidnightIncenseBadge: React.FC<MidnightIncenseBadgeProps> = ({
  allowMidnightIncense,
  variant = 'modal',
  className,
}) => {
  if (typeof allowMidnightIncense !== 'boolean') {
    return null;
  }

  const isAllowed = allowMidnightIncense;
  const statusLabel = isAllowed ? 'Được phép' : 'Không được phép';
  const Icon = isAllowed ? Flame : Ban;

  if (variant === 'widget') {
    return (
      <div
        className={cn(
          'flex items-start gap-1.5 text-[9.5px] lg:text-[10px] leading-snug',
          className,
        )}
      >
        <Icon
          className={cn(
            'mt-0.5 h-2.5 w-2.5 shrink-0',
            isAllowed ? 'text-emerald-600' : 'text-red-600',
          )}
        />
        <div className="min-w-0 flex-1 text-neutral-800">
          <span
            className={cn(
              'mr-1 inline-block rounded px-1.5 py-0.5 text-[9px] lg:text-[9.5px] font-extrabold leading-none border',
              isAllowed
                ? 'border-emerald-300 bg-emerald-100 text-emerald-800'
                : 'border-red-300 bg-red-100 text-red-700',
            )}
          >
            {statusLabel}
          </span>
          <span className="font-semibold text-neutral-800">
            Thắp đầu hương lúc 0 giờ
          </span>
        </div>
      </div>
    );
  }

  return (
    <div
      className={cn(
        'flex flex-wrap items-center gap-2 rounded-xl border px-3 py-2.5 text-xs',
        isAllowed
          ? 'border-emerald-200 bg-emerald-50/70'
          : 'border-red-200 bg-red-50/70',
        className,
      )}
    >
      <Icon
        className={cn(
          'h-4 w-4 shrink-0',
          isAllowed ? 'text-emerald-600' : 'text-red-600',
        )}
      />
      <div className="flex flex-wrap items-center gap-1.5 leading-relaxed">
        <span
          className={cn(
            'inline-flex items-center rounded-md border px-2 py-0.5 text-xs font-extrabold shadow-2xs',
            isAllowed
              ? 'border-emerald-300 bg-emerald-100 text-emerald-800'
              : 'border-red-300 bg-red-100 text-red-700',
          )}
        >
          {statusLabel}
        </span>
        <span className="font-semibold text-neutral-900">
          Thắp đầu hương lúc 0 giờ
        </span>
      </div>
    </div>
  );
};
