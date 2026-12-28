import { useCallback, useMemo } from 'react';
import { queryOptions, useQuery, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { DEFAULT_STALE_TIME } from '@/lib/queryClient';

interface TableConfig {
  order: string;
  limit?: number;
  /** Wallet-only rows for this table are stored with a null user_id. */
  walletOnly?: boolean;
}

const TABLES = {
  user_portfolio: { order: 'created_at' },
  portfolio_transactions: { order: 'created_at', limit: 50 },
  user_watchlist: { order: 'created_at' },
  alert_history: { order: 'triggered_at', limit: 50 },
  strategies: { order: 'created_at', walletOnly: true },
  chat_conversations: { order: 'updated_at' },
  ai_predictions: { order: 'created_at', limit: 50 },
  ai_signals: { order: 'created_at', limit: 50 },
  ai_whale_activity: { order: 'created_at', limit: 50 },
  ai_portfolio_analysis: { order: 'created_at', limit: 50 },
} satisfies Record<string, TableConfig>;

export type UserTable = keyof typeof TABLES;

export interface DataOwner {
  column: 'user_id' | 'wallet_address';
  value: string;
}

export function dataOwner(userId?: string | null, walletAddress?: string | null): DataOwner | null {
  if (userId) return { column: 'user_id', value: userId };
  if (walletAddress) return { column: 'wallet_address', value: walletAddress };
  return null;
}

export const userTableKey = (table: UserTable, owner: DataOwner | null) =>
  ['user-data', table, owner?.column ?? 'none', owner?.value ?? 'none'] as const;

export const EMPTY_ROWS: never[] = [];

export function userTableQuery(table: UserTable, owner: DataOwner | null) {
  return queryOptions({
    queryKey: userTableKey(table, owner),
    enabled: !!owner,
    staleTime: DEFAULT_STALE_TIME,
    refetchOnWindowFocus: false,
    queryFn: async (): Promise<any[]> => {
      if (!owner) return [];
      const config: TableConfig = TABLES[table];
      let query = (supabase.from(table) as any)
        .select('*')
        .eq(owner.column, owner.value)
        .order(config.order, { ascending: false });
      if (config.walletOnly && owner.column === 'wallet_address') query = query.is('user_id', null);
      if (config.limit) query = query.limit(config.limit);
      const { data, error } = await query;
      if (error) throw error;
      return data ?? [];
    },
  });
}

/** Shared, user-scoped reader for a Supabase table. Every consumer of the same table shares one request. */
export function useUserTable(table: UserTable, userId?: string | null, walletAddress?: string | null, enabled = true) {
  const queryClient = useQueryClient();
  const owner = useMemo(() => dataOwner(userId, walletAddress), [userId, walletAddress]);
  const options = useMemo(() => userTableQuery(table, owner), [table, owner]);
  const query = useQuery({ ...options, enabled: !!owner && enabled });

  const invalidate = useCallback(
    () => queryClient.invalidateQueries({ queryKey: options.queryKey }),
    [queryClient, options],
  );

  const ensure = useCallback(
    () => (owner ? queryClient.fetchQuery(options) : Promise.resolve([] as any[])),
    [queryClient, options, owner],
  );

  const setRows = useCallback(
    (update: (rows: any[]) => any[]) => {
      queryClient.setQueryData<any[]>(options.queryKey, (prev) => update(prev ?? []));
    },
    [queryClient, options],
  );

  return {
    rows: (query.data ?? EMPTY_ROWS) as any[],
    isLoading: query.isLoading,
    isFetching: query.isFetching,
    error: query.error,
    invalidate,
    ensure,
    setRows,
  };
}
