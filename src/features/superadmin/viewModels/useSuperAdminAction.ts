import { useCallback, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';

// Approving, suspending or changing a business shows on every one of these lists.
// BUSINESS_KEY is one opened business, 'terminals' the list of changes on a terminal.
export const BUSINESS_KEY = 'business';
const LISTS = ['owner-approvals', 'businesses', 'superadmin-activity', 'analytics-sync', BUSINESS_KEY, 'terminals'];

/** Runs one change at a time and refreshes the lists. Returns false if it failed, so the dialog can stay open. */
export const useSuperAdminAction = () => {
  const queryClient = useQueryClient();
  const [busyId, setBusyId] = useState<string | null>(null);

  const run = useCallback(
    async (id: string, change: () => Promise<void>, done: string): Promise<boolean> => {
      setBusyId(id);
      try {
        await change();
        toast.success(done);
        await Promise.all(LISTS.map((key) => queryClient.invalidateQueries({ queryKey: [key] })));
        return true;
      } catch {
        return false; // apiRequest already showed the server's message
      } finally {
        setBusyId(null);
      }
    },
    [queryClient],
  );

  return { busyId, run };
};
