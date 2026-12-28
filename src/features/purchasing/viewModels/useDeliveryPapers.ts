import { useState } from 'react';
import { uploadDeliveryPaper } from '../models/purchaseOrdersApi';
import type { DeliveryPapers, UploadedPaper } from '../models/purchaseOrderTypes';

export const PAPER_TYPES = 'image/jpeg,image/png,image/webp,application/pdf';
const MAX_MB = 10;

/** The DR number, the invoice number and the photo or PDF of one delivery. */
export const useDeliveryPapers = (orderId: string, saved?: { drNumber: string | null; invoiceNumber: string | null }) => {
  const [drNumber, setDrNumber] = useState(saved?.drNumber ?? '');
  const [invoiceNumber, setInvoiceNumber] = useState(saved?.invoiceNumber ?? '');
  const [file, setFile] = useState<File | null>(null);
  // kept, so trying again after another error does not send the file twice
  const [uploaded, setUploaded] = useState<UploadedPaper | null>(null);
  const [fileError, setFileError] = useState<string | null>(null);
  const [uploadFailed, setUploadFailed] = useState(false);

  const chooseFile = (next: File | null) => {
    setUploaded(null);
    setUploadFailed(false);
    const problem = !next
      ? null
      : !PAPER_TYPES.split(',').includes(next.type)
        ? 'Choose a JPG, PNG or WebP photo, or a PDF.'
        : next.size > MAX_MB * 1024 * 1024
          ? `This file is too big. The limit is ${MAX_MB} MB.`
          : null;
    setFileError(problem);
    setFile(problem ? null : next);
  };

  /** What to save with the delivery, or null when the file did not arrive at the server. */
  const collect = async (skipFile = false): Promise<DeliveryPapers | null> => {
    const numbers = { drNumber: drNumber.trim() || undefined, invoiceNumber: invoiceNumber.trim() || undefined };
    if (!file || skipFile) return numbers;
    try {
      const paper = uploaded ?? (await uploadDeliveryPaper(orderId, file));
      setUploaded(paper);
      setUploadFailed(false);
      return { ...numbers, filePath: paper.filePath, fileName: paper.fileName, fileType: paper.fileType };
    } catch {
      setUploadFailed(true);
      return null;
    }
  };

  const clear = () => {
    setDrNumber('');
    setInvoiceNumber('');
    chooseFile(null);
  };

  return { drNumber, setDrNumber, invoiceNumber, setInvoiceNumber, file, chooseFile, fileError, uploadFailed, collect, clear };
};
