import type { z } from 'zod';

import type { attachmentSchema } from '../schemas/attachment.schema';

export type Attachment = z.infer<typeof attachmentSchema>;
export type { AttachmentKind } from '../schemas/attachment.schema';
