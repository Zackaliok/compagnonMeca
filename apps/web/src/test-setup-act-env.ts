declare global {
  var IS_REACT_ACT_ENVIRONMENT: boolean;
}

// Must run before anything imports '@testing-library/react' — it reads
// this flag at module-evaluation time, not lazily — hence this being its
// own setup file loaded first, rather than living in test-setup.ts (which
// itself imports '@testing-library/react' for `cleanup`).
globalThis.IS_REACT_ACT_ENVIRONMENT = true;

export {};
