import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { CONTACT } from '../models/landingContent';
import { contactSchema, EMPTY_CONTACT, submitContact, type ContactValues } from '../models/contactModel';

/** idle → sending → held (sending not switched on) | sent. */
export type ContactStatus = 'idle' | 'sending' | 'held' | 'sent';

export const useContactViewModel = () => {
  const form = useForm<ContactValues>({
    resolver: zodResolver(contactSchema),
    defaultValues: EMPTY_CONTACT,
    mode: 'onTouched',
  });
  const [status, setStatus] = useState<ContactStatus>('idle');
  const [error, setError] = useState<string | null>(null);

  const onSubmit = form.handleSubmit(async (values) => {
    setStatus('sending');
    setError(null);
    try {
      const result = await submitContact(values);
      setStatus(result.delivered ? 'sent' : 'held');
      if (result.delivered) form.reset(EMPTY_CONTACT);
    } catch (err) {
      setStatus('idle');
      setError(err instanceof Error ? err.message : 'Something went wrong. Please try again.');
    }
  });

  return {
    data: CONTACT,
    form,
    onSubmit,
    status,
    isTyping: form.formState.isDirty,
    isLoading: status === 'sending',
    error,
  };
};
