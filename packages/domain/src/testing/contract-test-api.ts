/**
 * Minimal subset of the Vitest/Jest APIs the contract test suites need.
 * Both runners expose functions matching this shape (Vitest: `import {
 * describe, it, expect } from 'vitest'`, Jest: `from '@jest/globals'`),
 * so the contract suites stay framework-agnostic and each app wires in
 * its own runner rather than this package depending on either one.
 */
export interface ContractTestApi {
  describe: (name: string, fn: () => void) => void;
  it: (name: string, fn: () => void | Promise<void>) => void;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  expect: (actual: any) => any;
}
