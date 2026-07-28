import { z } from 'zod';

import { isoDateTimeSchema } from './primitives';

export const ATTACHMENT_KINDS = ['photo', 'receipt'] as const;
export type AttachmentKind = (typeof ATTACHMENT_KINDS)[number];

export const attachmentSchema = z.object({
  id: z.string(),
  /**
   * Opaque reference into platform-specific storage (see AttachmentStorage).
   * Web: a key into the Dexie blob table. Mobile: a file:// path.
   */
  uri: z.string(),
  kind: z.enum(ATTACHMENT_KINDS),
  createdAt: isoDateTimeSchema,
});
