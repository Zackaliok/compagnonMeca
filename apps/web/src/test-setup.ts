import '@testing-library/jest-dom/vitest';
import { cleanup } from '@testing-library/react';
import { createElement, type AnchorHTMLAttributes } from 'react';
import { afterEach, vi } from 'vitest';

// Explicit rather than relying on @testing-library/react's auto-cleanup
// detection, so an unmounted-but-still-effecting component from one test
// never bleeds into the next.
afterEach(cleanup);

// next/link pulls in Next's App Router context, which isn't set up when
// components render under plain Vitest (no Next server/bundler involved).
// A plain <a> is enough for component tests that only assert on rendered
// text/roles, not real client-side navigation.
vi.mock('next/link', () => ({
  default: ({
    href,
    children,
    ...rest
  }: AnchorHTMLAttributes<HTMLAnchorElement> & { href: string }) =>
    createElement('a', { href, ...rest }, children),
}));
