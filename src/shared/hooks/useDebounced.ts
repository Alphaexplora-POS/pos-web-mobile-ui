import { useEffect, useState } from 'react';

/** The value once it has stopped changing, so a search box does not send a request per letter. */
export const useDebounced = <T,>(value: T, delayMs = 350): T => {
  const [settled, setSettled] = useState(value);
  useEffect(() => {
    const id = setTimeout(() => setSettled(value), delayMs);
    return () => clearTimeout(id);
  }, [value, delayMs]);
  return settled;
};
