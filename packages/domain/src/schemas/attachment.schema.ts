import { z } from 'zod';

import { isoDateTimeSchema } from './primitives';

export const ATTACHMENT_KINDS = ['photo', 'invoice'] as const;
export type AttachmentKind = (typeof ATTACHMENT_KINDS)[number];

export const attachmentSchema = z.object({
  id: z.string(),
  /**
   * Opaque reference into platform-specific storage (see AttachmentStorage).
   * Web: a key into the Dexie blob table. Mobile: a file:// path.
   */
  uri: z.string(),
  kind: z.enum(ATTACHMENT_KINDS),
  /**
   * The name the file had when the user picked it. Kept only to show and
   * to re-share it under a name they recognize — the stored file is named
   * after its uri, which means nothing to a human.
   */
  fileName: z.string().optional(),
  createdAt: isoDateTimeSchema,
});
