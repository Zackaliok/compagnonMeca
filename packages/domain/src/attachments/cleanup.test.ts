import { describe, expect, it } from 'vitest';

import type { Attachment } from '../entities/attachment';
import { InMemoryAttachmentStorage } from '../testing/in-memory-attachment-storage';

import { deleteAttachmentBytes, orphanedUris } from './cleanup';

function attachment(uri: string, kind: Attachment['kind'] = 'invoice'): Attachment {
  return { id: `id-${uri}`, uri, kind, createdAt: '2026-01-01T00:00:00.000Z' };
}

describe('orphanedUris', () => {
  it('reports what an edit dropped', () => {
    const kept = attachment('kept');

    expect(orphanedUris([kept, attachment('removed')], [kept])).toEqual(['removed']);
  });

  it('reports the replaced file when an invoice is swapped', () => {
    expect(orphanedUris([attachment('old')], [attachment('new')])).toEqual(['old']);
  });

  it('reports nothing when the attachments are unchanged', () => {
    const attachments = [attachment('a'), attachment('b')];

    expect(orphanedUris(attachments, attachments)).toEqual([]);
  });

  it('never reports a uri the record still points at', () => {
    // Same bytes referenced by two entries: dropping one must not delete them.
    const shared = 'shared-uri';

    expect(orphanedUris([attachment(shared), attachment(shared)], [attachment(shared)])).toEqual(
      [],
    );
  });
});

describe('deleteAttachmentBytes', () => {
  it('drops the bytes it is given and ignores the rest', async () => {
    const storage = new InMemoryAttachmentStorage();
    const kept = await storage.save({ uri: 'kept' }, 'photo');
    const dropped = await storage.save({ uri: 'dropped' }, 'invoice');

    await deleteAttachmentBytes(storage, [dropped.uri]);

    expect(await storage.read(dropped.uri)).toBeNull();
    expect(await storage.read(kept.uri)).not.toBeNull();
  });

  it('skips undefined, so callers can pass an optional photoUri straight in', async () => {
    const storage = new InMemoryAttachmentStorage();

    await expect(deleteAttachmentBytes(storage, [undefined])).resolves.toBeUndefined();
  });

  it('never rejects: leftover bytes are wasted space, not a failed deletion', async () => {
    const failing = {
      ...new InMemoryAttachmentStorage(),
      delete: () => Promise.reject(new Error('disk is gone')),
    } as unknown as InMemoryAttachmentStorage;

    await expect(deleteAttachmentBytes(failing, ['whatever'])).resolves.toBeUndefined();
  });
});
