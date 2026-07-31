import { describe, expect, it } from 'vitest';

import type { Attachment } from '../entities/attachment';

import { getInvoice, isPdfFile, withInvoice } from './invoice';

function attachment(overrides: Partial<Attachment> = {}): Attachment {
  return {
    id: 'attachment-1',
    uri: 'uri-1',
    kind: 'invoice',
    createdAt: '2026-01-01T00:00:00.000Z',
    ...overrides,
  };
}

describe('getInvoice', () => {
  it('finds the invoice among other attachments', () => {
    const invoice = attachment({ id: 'invoice', uri: 'uri-invoice' });
    const attachments = [attachment({ id: 'photo', uri: 'uri-photo', kind: 'photo' }), invoice];

    expect(getInvoice({ attachments })).toBe(invoice);
  });

  it('returns nothing when the record has no invoice', () => {
    expect(getInvoice({ attachments: [attachment({ kind: 'photo' })] })).toBeUndefined();
  });
});

describe('withInvoice', () => {
  it('replaces the previous invoice rather than adding a second one', () => {
    const previous = attachment({ id: 'old', uri: 'uri-old' });
    const next = attachment({ id: 'new', uri: 'uri-new' });

    const result = withInvoice([previous], next);

    expect(result).toEqual([next]);
  });

  it('removes the invoice when given nothing', () => {
    expect(withInvoice([attachment()], undefined)).toEqual([]);
  });

  it('leaves other attachments alone', () => {
    const photo = attachment({ id: 'photo', uri: 'uri-photo', kind: 'photo' });

    expect(withInvoice([photo, attachment()], undefined)).toEqual([photo]);
    expect(withInvoice([photo], attachment())).toEqual([photo, attachment()]);
  });
});

describe('isPdfFile', () => {
  it('accepts a file the picker reports as a PDF', () => {
    expect(isPdfFile({ mimeType: 'application/pdf', name: 'facture' })).toBe(true);
  });

  it('accepts a .pdf whose mime type the picker got wrong', () => {
    // Android pickers routinely report this for a real PDF.
    expect(isPdfFile({ mimeType: 'application/octet-stream', name: 'Facture Garage.PDF' })).toBe(
      true,
    );
  });

  it('rejects anything that claims to be neither', () => {
    expect(isPdfFile({ mimeType: 'image/jpeg', name: 'photo.jpg' })).toBe(false);
    expect(isPdfFile({})).toBe(false);
    expect(isPdfFile({ mimeType: null, name: null })).toBe(false);
  });
});
