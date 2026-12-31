import { useState } from 'react';

/** Keeps showing the last thing that was loaded while the next one is on its way. */
export function useLastData(data) {
  const [last, setLast] = useState(data);
  if (data && data !== last) setLast(data);
  return data ?? last;
}
