import type { SVGProps } from 'react';

function common() {
  return {
    className: 'settings-section-icon',
    viewBox: '0 0 24 24' as const,
    width: 20,
    height: 20,
    fill: 'none' as const,
    stroke: 'currentColor' as const,
    strokeWidth: 1.6,
    strokeLinecap: 'round' as const,
    strokeLinejoin: 'round' as const,
    'aria-hidden': true,
  } as const;
}

/** SF Symbol–style: lines.measurement.horizontal (horizontal scale with tick marks) */
export function IconCalibrate(p: SVGProps<SVGSVGElement>) {
  return (
    <svg {...common()} {...p}>
      <path d="M2.5 14.5h19" />
      <path d="M2.5 14.5V9.5M5.5 14.5v-2.5M8.5 14.5V8M11.5 14.5v-2.5M14.5 14.5V8M17.5 14.5v-2.5M21.5 14.5V9.5" />
    </svg>
  );
}

export function IconTheme(p: SVGProps<SVGSVGElement>) {
  return (
    <svg {...common()} {...p}>
      <path d="M12 2v2M4.93 4.93l1.4 1.4M2 12h2M4.93 19.07l1.4-1.4M12 20v2M19.07 19.07l-1.4-1.4M22 12h-2M19.07 4.93l-1.4 1.4" />
      <circle cx="12" cy="12" r="4" />
    </svg>
  );
}

export function IconGrid(p: SVGProps<SVGSVGElement>) {
  return (
    <svg {...common()} {...p}>
      <rect x="3" y="3" width="7" height="7" rx="1" />
      <rect x="14" y="3" width="7" height="7" rx="1" />
      <rect x="3" y="14" width="7" height="7" rx="1" />
      <rect x="14" y="14" width="7" height="7" rx="1" />
    </svg>
  );
}

export function IconOrigin(p: SVGProps<SVGSVGElement>) {
  return (
    <svg {...common()} {...p}>
      <rect x="4" y="4" width="16" height="16" rx="2" />
      <path d="M12 8v8M8 12h8" />
    </svg>
  );
}

export function IconRulers(p: SVGProps<SVGSVGElement>) {
  return (
    <svg {...common()} {...p}>
      <path d="M4 4h16M4 4v10M4 4l3 0M4 7l2 0M4 10l2 0" />
    </svg>
  );
}

export function IconView(p: SVGProps<SVGSVGElement>) {
  return (
    <svg {...common()} {...p}>
      <path d="M2 12s4-5 10-5 10 5 10 5-4 5-10 5S2 12 2 12" />
      <circle cx="12" cy="12" r="2.5" />
    </svg>
  );
}

export function IconSave(p: SVGProps<SVGSVGElement>) {
  return (
    <svg {...common()} {...p}>
      <path d="M4 3h6l2 2h8a1 1 0 0 1 1 1v11a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1z" />
      <path d="M8 11h8M8 11v6h8v-6" />
    </svg>
  );
}

export function IconExportImage(p: SVGProps<SVGSVGElement>) {
  return (
    <svg {...common()} {...p}>
      <rect x="3" y="5" width="18" height="14" rx="2" />
      <path d="M3 16l3.5-3.5L10 16l2.5-2.5L21 19" />
    </svg>
  );
}
