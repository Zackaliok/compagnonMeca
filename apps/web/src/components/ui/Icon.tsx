import type { ReactNode } from 'react';

/**
 * The maquette's icon set, drawn rather than imported: a dozen glyphs at
 * a single weight, all on the same 24-grid, is less than one icon package
 * would cost to load — and none of them are anybody's standard shapes.
 */
const paths: Record<string, ReactNode> = {
  dashboard: <path d="M4 10.5 12 4l8 6.5V20H4z" />,
  garage: (
    <>
      <rect x="3" y="10" width="18" height="7" rx="2.5" />
      <path d="M6 10l2-4h8l2 4" />
      <circle cx="7.5" cy="17.5" r="1.6" />
      <circle cx="16.5" cy="17.5" r="1.6" />
    </>
  ),
  agenda: (
    <>
      <rect x="3.5" y="5" width="17" height="15" rx="3" />
      <path d="M3.5 10h17M8 3v4M16 3v4" />
    </>
  ),
  journal: (
    <>
      <path d="M5 4h11l3 3v13H5z" />
      <path d="M8.5 10.5h7M8.5 14.5h7" />
    </>
  ),
  bell: (
    <>
      <path d="M7 10a5 5 0 0 1 10 0v5l1.5 2.5h-13L7 15z" />
      <path d="M10.5 20h3" />
    </>
  ),
  settings: (
    <>
      <circle cx="12" cy="12" r="3.2" />
      <path d="M12 3.5v2.2M12 18.3v2.2M20.5 12h-2.2M5.7 12H3.5M17.8 6.2l-1.6 1.6M7.8 16.2l-1.6 1.6M17.8 17.8l-1.6-1.6M7.8 7.8 6.2 6.2" />
    </>
  ),
  plus: <path d="M12 5v14M5 12h14" />,
  check: <path d="m5 12.5 4.5 4.5L19 7" />,
  close: <path d="m6 6 12 12M18 6 6 18" />,
  chevron: <path d="m9 5 7 7-7 7" />,
  back: <path d="m15 5-7 7 7 7" />,
  search: (
    <>
      <circle cx="11" cy="11" r="6" />
      <path d="m16 16 4 4" />
    </>
  ),
  edit: (
    <>
      <path d="M4 20h4l10-10-4-4L4 16z" />
      <path d="m13.5 6.5 4 4" />
    </>
  ),
  trash: (
    <>
      <path d="M5 7h14M9 7V5h6v2M7 7l1 13h8l1-13" />
    </>
  ),
  download: <path d="M12 4v11m0 0 4-4m-4 4-4-4M5 19h14" />,
  upload: <path d="M12 20V9m0 0 4 4M12 9l-4 4M5 5h14" />,
  invoice: (
    <>
      <path d="M6 3h9l3 3v15l-2.5-1.5L13 21l-2.5-1.5L8 21l-2-1.5z" />
      <path d="M9 9h6M9 13h6" />
    </>
  ),
  /** Le contrôle technique : la planchette du contrôleur, et son verdict. */
  inspection: (
    <>
      <path d="M8 5H6.5A1.5 1.5 0 0 0 5 6.5v13A1.5 1.5 0 0 0 6.5 21h11a1.5 1.5 0 0 0 1.5-1.5v-13A1.5 1.5 0 0 0 17.5 5H16" />
      <rect x="8" y="3" width="8" height="3.5" rx="1" />
      <path d="m9 14 2.2 2.2L15.5 12" />
    </>
  ),
  /** Les trajets : une route qui s'éloigne, et le point d'où l'on part. */
  route: (
    <>
      <path d="M9 20V8a3 3 0 0 1 3-3h1.5a3 3 0 0 1 0 6H12" />
      <circle cx="9" cy="20" r="1.6" />
      <circle cx="15" cy="4" r="1.6" />
    </>
  ),
  wrench: (
    <path d="M15.5 4.5a4.5 4.5 0 0 0-5.9 5.6L4 15.7 6.3 18l5.6-5.6a4.5 4.5 0 0 0 5.6-5.9l-2.6 2.6-2.1-2.1z" />
  ),
};

export type IconName = keyof typeof paths;

export function Icon({
  name,
  size = 18,
  className,
}: {
  name: IconName;
  size?: number;
  className?: string;
}) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden
      className={className}
    >
      {paths[name]}
    </svg>
  );
}
