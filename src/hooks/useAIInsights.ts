import { useState, useCallback, useRef } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';
import { useAccount } from 'wagmi';
import { useUserTable } from '@/hooks/useUserTable';

interface SavedPrediction {
  id: string;
  asset_symbol: string;
  asset_name: string;
  current_price: number;
  prediction_data: any;
  created_at: string;
}

interface SavedSignal {
  id: string;
  asset_symbol: string;
  asset_name: string;
  current_price: number;
  signal_data: any;
  created_at: string;
}

interface SavedWhaleActivity {
  id: string;
  asset_symbol: string;
  asset_name: string;
  current_price: number;
  whale_data: any;
  created_at: string;
}

interface SavedPortfolioAnalysis {
  id: string;
  health_score: number;
  risk_level: string;
  diversification: string;
  portfolio_snapshot: any;
  analysis_data: any;
  created_at: string;
}

export function useAIInsights() {
  const { user } = useAuth();
  const { address } = useAccount();
  const [loaded, setLoaded] = useState<Record<string, boolean>>({});
  const loadedRef = useRef<Record<string, boolean>>({});
  const predictionsQ = useUserTable('ai_predictions', user?.id, address, !!loaded.ai_predictions);
  const signalsQ = useUserTable('ai_signals', user?.id, address, !!loaded.ai_signals);
  const whaleQ = useUserTable('ai_whale_activity', user?.id, address, !!loaded.ai_whale_activity);
  const portfolioQ = useUserTable('ai_portfolio_analysis', user?.id, address, !!loaded.ai_portfolio_analysis);
  const { invalidate: invalidatePredictions, ensure: ensurePredictions, setRows: setPredictions } = predictionsQ;
  const { invalidate: invalidateSignals, ensure: ensureSignals, setRows: setSignals } = signalsQ;
  const { invalidate: invalidateWhale, ensure: ensureWhale, setRows: setWhaleActivities } = whaleQ;
  const { invalidate: invalidatePortfolio, ensure: ensurePortfolio, setRows: setPortfolioAnalyses } = portfolioQ;

  const savePrediction = useCallback(async (
    symbol: string, name: string, price: number, data: any
  ) => {
    try {
      await supabase.from('ai_predictions' as any).insert({
        user_id: user?.id || null,
        wallet_address: address || null,
        asset_symbol: symbol,
        asset_name: name,
        current_price: price,
        prediction_data: data,
      });
      invalidatePredictions();
    } catch (err) {
      console.error('Failed to save prediction:', err);
    }
  }, [user, address, invalidatePredictions]);

  const saveSignal = useCallback(async (
    symbol: string, name: string, price: number, data: any
  ) => {
    try {
      await supabase.from('ai_signals' as any).insert({
        user_id: user?.id || null,
        wallet_address: address || null,
        asset_symbol: symbol,
        asset_name: name,
        current_price: price,
        signal_data: data,
      });
      invalidateSignals();
    } catch (err) {
      console.error('Failed to save signal:', err);
    }
  }, [user, address, invalidateSignals]);

  const saveWhaleActivity = useCallback(async (
    symbol: string, name: string, price: number, data: any
  ) => {
    try {
      await supabase.from('ai_whale_activity' as any).insert({
        user_id: user?.id || null,
        wallet_address: address || null,
        asset_symbol: symbol,
        asset_name: name,
        current_price: price,
        whale_data: data,
      });
      invalidateWhale();
    } catch (err) {
      console.error('Failed to save whale activity:', err);
    }
  }, [user, address, invalidateWhale]);

  const savePortfolioAnalysis = useCallback(async (
    healthScore: number, riskLevel: string, diversification: string, 
    portfolioSnapshot: any, analysisData: any
  ) => {
    try {
      await supabase.from('ai_portfolio_analysis' as any).insert({
        user_id: user?.id || null,
        wallet_address: address || null,
        health_score: healthScore,
        risk_level: riskLevel,
        diversification: diversification,
        portfolio_snapshot: portfolioSnapshot,
        analysis_data: analysisData,
      });
      invalidatePortfolio();
    } catch (err) {
      console.error('Failed to save portfolio analysis:', err);
    }
  }, [user, address, invalidatePortfolio]);

  const load = useCallback(async (table: string, ensure: () => Promise<unknown>, invalidate: () => Promise<void>) => {
    try {
      if (loadedRef.current[table]) await invalidate();
      else {
        loadedRef.current[table] = true;
        setLoaded({ ...loadedRef.current });
        await ensure();
      }
    } catch (err) {
      console.error(`Failed to load ${table}:`, err);
    }
  }, []);

  const loadPredictions = useCallback(() => load('ai_predictions', ensurePredictions, invalidatePredictions), [load, ensurePredictions, invalidatePredictions]);
  const loadSignals = useCallback(() => load('ai_signals', ensureSignals, invalidateSignals), [load, ensureSignals, invalidateSignals]);
  const loadWhaleActivities = useCallback(() => load('ai_whale_activity', ensureWhale, invalidateWhale), [load, ensureWhale, invalidateWhale]);
  const loadPortfolioAnalyses = useCallback(() => load('ai_portfolio_analysis', ensurePortfolio, invalidatePortfolio), [load, ensurePortfolio, invalidatePortfolio]);

  const loadAll = useCallback(async () => {
    await Promise.all([loadPredictions(), loadSignals(), loadWhaleActivities(), loadPortfolioAnalyses()]);
  }, [loadPredictions, loadSignals, loadWhaleActivities, loadPortfolioAnalyses]);

  const deletePrediction = useCallback(async (id: string) => {
    await supabase.from('ai_predictions' as any).delete().eq('id', id);
    setPredictions(prev => prev.filter(p => p.id !== id));
    invalidatePredictions();
  }, [setPredictions, invalidatePredictions]);

  const deleteSignal = useCallback(async (id: string) => {
    await supabase.from('ai_signals' as any).delete().eq('id', id);
    setSignals(prev => prev.filter(s => s.id !== id));
    invalidateSignals();
  }, [setSignals, invalidateSignals]);

  const deleteWhaleActivity = useCallback(async (id: string) => {
    await supabase.from('ai_whale_activity' as any).delete().eq('id', id);
    setWhaleActivities(prev => prev.filter(w => w.id !== id));
    invalidateWhale();
  }, [setWhaleActivities, invalidateWhale]);

  const deletePortfolioAnalysis = useCallback(async (id: string) => {
    await supabase.from('ai_portfolio_analysis' as any).delete().eq('id', id);
    setPortfolioAnalyses(prev => prev.filter(p => p.id !== id));
    invalidatePortfolio();
  }, [setPortfolioAnalyses, invalidatePortfolio]);

  const predictions = predictionsQ.rows as SavedPrediction[];
  const signals = signalsQ.rows as SavedSignal[];
  const whaleActivities = whaleQ.rows as SavedWhaleActivity[];
  const portfolioAnalyses = portfolioQ.rows as SavedPortfolioAnalysis[];
  const isLoading = [predictionsQ, signalsQ, whaleQ, portfolioQ].some(q => q.isFetching);

  return {
    predictions, signals, whaleActivities, portfolioAnalyses, isLoading,
    savePrediction, saveSignal, saveWhaleActivity, savePortfolioAnalysis,
    loadAll, loadPredictions, loadSignals, loadWhaleActivities, loadPortfolioAnalyses,
    deletePrediction, deleteSignal, deleteWhaleActivity, deletePortfolioAnalysis,
  };
}
