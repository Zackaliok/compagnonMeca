import { useEffect, useState } from 'react';

import { useRepositories } from '@/data/repository-context';

/**
 * Resolves an Attachment's opaque `uri` (a Dexie blob-table key on web) to
 * a displayable object URL, and revokes it on cleanup. Vehicle/record
 * photoUri fields aren't directly usable as an <img src> — they only
 * become one through the AttachmentStorage that wrote them.
 */
export function useAttachmentUrl(uri: string | undefined): string | undefined {
  const { attachmentStorage } = useRepositories();
  // Keyed by the uri it was resolved for, so a stale result from a
  // previous uri never renders — render time falls back to `undefined`
  // instead of the effect calling setState synchronously to reset it.
  const [resolved, setResolved] = useState<{ forUri: string; url: string } | null>(null);

  useEffect(() => {
    if (!uri) return;
    let objectUrl: string | undefined;
    let cancelled = false;

    attachmentStorage.get(uri).then((result) => {
      if (cancelled || !result) return;
      if (result instanceof Blob) {
        objectUrl = URL.createObjectURL(result);
        setResolved({ forUri: uri, url: objectUrl });
      } else {
        setResolved({ forUri: uri, url: result.uri });
      }
    });

    return () => {
      cancelled = true;
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [uri, attachmentStorage]);

  return resolved && resolved.forUri === uri ? resolved.url : undefined;
}
