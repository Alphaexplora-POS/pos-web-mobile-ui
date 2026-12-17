import { z } from 'zod';

export const contactSchema = z.object({
  name: z.string().trim().min(2, 'Please enter your name.'),
  business: z.string().trim().min(2, 'Please enter your business name.'),
  branches: z.string().min(1, 'Please choose how many branches you have.'),
  reply: z
    .string()
    .trim()
    .min(5, 'Please enter an email or mobile number.')
    .refine(
      (v) => /^\S+@\S+\.\S+$/.test(v) || /^(\+?63|0)9\d{2}[\s-]?\d{3}[\s-]?\d{4}$/.test(v),
      'Enter a valid email or a PH mobile number (09XX XXX XXXX).',
    ),
  message: z.string().trim().max(1000, 'Please keep it under 1,000 characters.').optional().or(z.literal('')),
});

export type ContactValues = z.infer<typeof contactSchema>;

export const EMPTY_CONTACT: ContactValues = { name: '', business: '', branches: '', reply: '', message: '' };

export interface ContactResult {
  delivered: boolean;
}

/**
 * Sending is not switched on yet (owner's decision): the form validates and then tells the
 * visitor to use the contact details instead. Replace the body with an API call when ready.
 */
export const submitContact = async (_values: ContactValues): Promise<ContactResult> => ({ delivered: false });
