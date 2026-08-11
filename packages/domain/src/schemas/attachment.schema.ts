import { z } from 'zod';

import { isoDateTimeSchema } from './primitives';

/**
 * `invoice` is the garage's bill for a maintenance record; `inspection-report`
 * is the procès-verbal handed over at a contrôle technique. Both are PDFs the
 * user did not author, kept apart because they hang off different entities and
 * are offered under different names.
 */
export const ATTACHMENT_KINDS = ['photo', 'invoice', 'inspection-report'] as const;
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
