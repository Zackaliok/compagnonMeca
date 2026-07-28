// Polyfills `indexedDB` globally so Dexie works under Vitest's Node
// environment, without needing a real browser.
import 'fake-indexeddb/auto';
