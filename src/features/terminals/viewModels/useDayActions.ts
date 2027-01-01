import { useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { useAuth } from '../../auth/hooks/useAuth';
import { reopenTerminalDay, runZReading } from '../models/readingsApi';
import type { ZReading } from '../models/readingTypes';
import { fetchShiftReasons, forceCloseSession } from '../models/terminalsApi';

/** Everything on the Terminals page sits under this key, so one refresh covers it. */
export const TERMINALS_KEY = ['terminals'] as const;

/** What a manager can do with a day that has no Z-reading yet, from both tabs of the Terminals page. */
export const useDayActions = () => {
  const { session } = useAuth();
  const queryClient = useQueryClient();
  const reasons = useQuery({ queryKey: [...TERMINALS_KEY, 'shift-reasons'], queryFn: fetchShiftReasons, staleTime: 5 * 60_000 });

  const refresh = () => queryClient.invalidateQueries({ queryKey: TERMINALS_KEY });

  // apiRequest already toasts API errors for non-GET calls; these return false so the View keeps its dialog open.
  const run = async (work: () => Promise<unknown>, done: string): Promise<boolean> => {
    try {
      await work();
      toast.success(done);
      await refresh();
      return true;
    } catch {
      return false;
    }
  };

  /** The saved reading, or null when the server refused (the page is refreshed either way: the day may have moved on). */
  const runZ = async (terminalId: string, count?: Parameters<typeof runZReading>[1]): Promise<ZReading | null> => {
    try {
      return await runZReading(terminalId, count);
    } catch {
      return null;
    } finally {
      void refresh();
    }
  };

  return {
    run,
    refresh,
    businessName: session?.tenantName ?? '',
    userName: session ? `${session.firstName} ${session.lastName}`.trim() : '',
    shiftReasons: reasons.data ?? [],
    runZ,
    reopenDay: (id: string) => run(() => reopenTerminalDay(id), 'Selling reopened. The next shift can start on the tablet'),
    forceClose: (sessionId: string, reasonCodeId: string) => run(() => forceCloseSession(sessionId, reasonCodeId), 'Shift force-closed'),
  };
};

export type DayActions = Omit<ReturnType<typeof useDayActions>, 'run' | 'refresh'>;
