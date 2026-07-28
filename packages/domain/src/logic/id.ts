import { nanoid } from 'nanoid';

/**
 * UUID-style ids from day one, generated client-side, even though v1 has
 * no backend. Autoincrement ids collide across devices once multi-device
 * sync is eventually added; nanoid ids never need renumbering later.
 */
export function generateId(): string {
  return nanoid();
}
