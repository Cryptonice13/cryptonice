import { QueryClient } from '@tanstack/react-query';

export const DEFAULT_STALE_TIME = 60_000;

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: DEFAULT_STALE_TIME,
      refetchOnWindowFocus: false,
      retry: 1,
    },
  },
});
