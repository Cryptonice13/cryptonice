import { useCallback, useMemo } from 'react';
import { useUserTable } from '@/hooks/useUserTable';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';
import { CryptoAsset } from './useMarketData';

export interface PortfolioPosition {
  id: string;
  asset_id: string;
  asset_symbol: string;
  asset_name: string;
  asset_logo: string | null;
  amount: number;
  avg_buy_price: number;
  created_at: string;
  updated_at: string;
}

export interface PortfolioTransaction {
  id: string;
  asset_id: string;
  asset_symbol: string;
  transaction_type: 'buy' | 'sell';
  amount: number;
  price_per_unit: number;
  total_value: number;
  notes: string | null;
  created_at: string;
}

export function usePortfolioDb(walletAddress: string | undefined, userId?: string) {
  const { rows: portfolioRows, isLoading, invalidate: fetchPortfolio } = useUserTable('user_portfolio', userId, walletAddress);
  const { rows: transactionRows, invalidate: fetchTransactions } = useUserTable('portfolio_transactions', userId, walletAddress);
  const { toast } = useToast();

  const hasIdentifier = !!(userId || walletAddress);

  // Build a query filter helper
  const applyFilter = useCallback((query: any) => {
    if (userId) return query.eq('user_id', userId);
    if (walletAddress) return query.eq('wallet_address', walletAddress);
    return query;
  }, [userId, walletAddress]);

  // Build insert data with identifiers
  const withIdentifiers = useCallback((data: Record<string, any>) => {
    return {
      ...data,
      wallet_address: walletAddress || '',
      ...(userId ? { user_id: userId } : {}),
    };
  }, [userId, walletAddress]);

  const portfolio = useMemo<PortfolioPosition[]>(() => portfolioRows.map(p => ({
    ...p,
    amount: Number(p.amount),
    avg_buy_price: Number(p.avg_buy_price),
  })), [portfolioRows]);

  const transactions = useMemo<PortfolioTransaction[]>(() => transactionRows.map(t => ({
    ...t,
    amount: Number(t.amount),
    price_per_unit: Number(t.price_per_unit),
    total_value: Number(t.total_value),
    transaction_type: t.transaction_type as 'buy' | 'sell',
  })), [transactionRows]);

  // Add or update a position
  const addPosition = useCallback(async (
    asset: CryptoAsset,
    amount: number,
    buyPrice: number,
    purchaseDate?: Date
  ) => {
    if (!hasIdentifier) return false;

    try {
      const existing = portfolio.find(p => p.asset_id === asset.id);

      if (existing) {
        const newAmount = existing.amount + amount;
        const newAvgPrice = (existing.avg_buy_price * existing.amount + buyPrice * amount) / newAmount;

        const { error } = await supabase
          .from('user_portfolio')
          .update({
            amount: newAmount,
            avg_buy_price: newAvgPrice,
          })
          .eq('id', existing.id);

        if (error) throw error;
      } else {
        const { error } = await supabase
          .from('user_portfolio')
          .insert(withIdentifiers({
            asset_id: asset.id,
            asset_symbol: asset.symbol,
            asset_name: asset.name,
            asset_logo: asset.logo,
            amount,
            avg_buy_price: buyPrice,
          }) as any);

        if (error) throw error;
      }

      // Record transaction
      await supabase
        .from('portfolio_transactions')
        .insert(withIdentifiers({
          asset_id: asset.id,
          asset_symbol: asset.symbol,
          transaction_type: 'buy',
          amount,
          price_per_unit: buyPrice,
          total_value: amount * buyPrice,
          purchase_date: purchaseDate ? purchaseDate.toISOString() : new Date().toISOString(),
        }) as any);

      await fetchPortfolio();
      await fetchTransactions();
      return true;
    } catch (error) {
      console.error('Error adding position:', error);
      toast({
        title: 'Error',
        description: 'Failed to add position. Please try again.',
        variant: 'destructive',
      });
      return false;
    }
  }, [hasIdentifier, portfolio, fetchPortfolio, fetchTransactions, toast, withIdentifiers]);

  // Sell/reduce a position
  const sellPosition = useCallback(async (
    assetId: string,
    amount: number,
    sellPrice: number
  ) => {
    if (!hasIdentifier) return false;

    try {
      const existing = portfolio.find(p => p.asset_id === assetId);
      if (!existing) return false;

      const newAmount = existing.amount - amount;

      if (newAmount <= 0) {
        const { error } = await supabase
          .from('user_portfolio')
          .delete()
          .eq('id', existing.id);
        if (error) throw error;
      } else {
        const { error } = await supabase
          .from('user_portfolio')
          .update({ amount: newAmount })
          .eq('id', existing.id);
        if (error) throw error;
      }

      await supabase
        .from('portfolio_transactions')
        .insert(withIdentifiers({
          asset_id: assetId,
          asset_symbol: existing.asset_symbol,
          transaction_type: 'sell',
          amount,
          price_per_unit: sellPrice,
          total_value: amount * sellPrice,
        }) as any);

      await fetchPortfolio();
      await fetchTransactions();
      return true;
    } catch (error) {
      console.error('Error selling position:', error);
      toast({
        title: 'Error',
        description: 'Failed to sell position. Please try again.',
        variant: 'destructive',
      });
      return false;
    }
  }, [hasIdentifier, portfolio, fetchPortfolio, fetchTransactions, toast, withIdentifiers]);

  // Remove a position completely
  const removePosition = useCallback(async (assetId: string) => {
    if (!hasIdentifier) return false;

    try {
      let query = supabase
        .from('user_portfolio')
        .delete()
        .eq('asset_id', assetId);

      query = applyFilter(query);
      const { error } = await query;

      if (error) throw error;

      await fetchPortfolio();
      return true;
    } catch (error) {
      console.error('Error removing position:', error);
      toast({
        title: 'Error',
        description: 'Failed to remove position. Please try again.',
        variant: 'destructive',
      });
      return false;
    }
  }, [hasIdentifier, applyFilter, fetchPortfolio, toast]);

  // Calculate totals
  const getTotalValue = useCallback((currentPrices: Map<string, number>) => {
    return portfolio.reduce((total, p) => {
      const currentPrice = currentPrices.get(p.asset_id) || 0;
      return total + p.amount * currentPrice;
    }, 0);
  }, [portfolio]);

  const getTotalPnL = useCallback((currentPrices: Map<string, number>) => {
    return portfolio.reduce((total, p) => {
      const currentPrice = currentPrices.get(p.asset_id) || 0;
      const currentValue = p.amount * currentPrice;
      const costBasis = p.amount * p.avg_buy_price;
      return total + (currentValue - costBasis);
    }, 0);
  }, [portfolio]);

  return {
    portfolio,
    transactions,
    isLoading,
    addPosition,
    sellPosition,
    removePosition,
    getTotalValue,
    getTotalPnL,
    refresh: fetchPortfolio,
  };
}
