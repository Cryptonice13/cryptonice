import { useState, useCallback, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';
import { useAccount } from 'wagmi';
import { useToast } from '@/hooks/use-toast';

export interface ConditionRule {
  asset_id: string;
  asset_symbol: string;
  metric: string;
  operator: string;
  value: number;
}

export interface ConditionalAlert {
  id: string;
  name: string;
  natural_language: string;
  conditions: ConditionRule[];
  logic: 'AND' | 'OR';
  assets_involved: string[];
  status: 'active' | 'paused' | 'triggered';
  triggered_at?: string;
  triggered_data?: any;
  last_evaluated_at?: string;
  created_at: string;
}

export function useConditionalAlerts() {
  const { user } = useAuth();
  const { address } = useAccount();
  const { toast } = useToast();
  const [alerts, setAlerts] = useState<ConditionalAlert[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [isParsing, setIsParsing] = useState(false);

  const load = useCallback(async () => {
    if (!user?.id && !address) return;
    setIsLoading(true);
    try {
      let q = supabase.from('conditional_alerts' as any).select('*').order('created_at', { ascending: false });
      if (user?.id) q = q.eq('user_id', user.id);
      else q = q.eq('wallet_address', address!).is('user_id', null);
      const { data } = await q;
      setAlerts((data || []) as any);
    } finally {
      setIsLoading(false);
    }
  }, [user?.id, address]);

  useEffect(() => { load(); }, [load]);

  const parsePrompt = useCallback(async (prompt: string) => {
    if (!user?.id) {
      toast({ title: 'Sign in required', description: 'Sign in to build a conditional alert.', variant: 'destructive' });
      return null;
    }
    setIsParsing(true);
    try {
      const { data, error } = await supabase.functions.invoke('parse-conditional-alert', {
        body: { prompt: prompt.trim() },
      });
      if (error || data?.error) {
        toast({ title: 'Parse failed', description: data?.error || 'Please try again.', variant: 'destructive' });
        return null;
      }
      return data.parsed as { name: string; logic: 'AND' | 'OR'; conditions: ConditionRule[] };
    } catch (e) {
      toast({ title: 'Network error', variant: 'destructive' });
      return null;
    } finally {
      setIsParsing(false);
    }
  }, [user?.id, toast]);

  const createAlert = useCallback(async (
    parsed: { name: string; logic: 'AND' | 'OR'; conditions: ConditionRule[] },
    naturalLanguage: string
  ) => {
    if (!user?.id) {
      toast({ title: 'Sign in required', variant: 'destructive' });
      return null;
    }
    const { data, error } = await supabase.functions.invoke('create-conditional-alert', {
      body: {
        name: parsed.name,
        naturalLanguage,
        conditions: parsed.conditions,
        logic: parsed.logic,
      },
    });
    if (error) {
      const detail = String(error.message || '').toLowerCase();
      toast({
        title: detail.includes('402') || detail.includes('insufficient') ? 'Insufficient credits' : 'Failed to create',
        description: detail.includes('402') || detail.includes('insufficient') ? '2 credits required.' : 'Please try again.',
        variant: 'destructive',
      });
      return null;
    }
    if (data?.error) {
      toast({ title: 'Failed to create', description: data.error, variant: 'destructive' });
      return null;
    }
    toast({ title: 'Conditional alert created', description: 'Will evaluate every 5 minutes.' });
    await load();
    window.dispatchEvent(new CustomEvent('credits-updated'));
    return data.alert as ConditionalAlert;
  }, [user?.id, toast, load]);

  const togglePause = useCallback(async (id: string, currentStatus: string) => {
    const newStatus = currentStatus === 'active' ? 'paused' : 'active';
    await (supabase.from('conditional_alerts' as any) as any).update({ status: newStatus }).eq('id', id);
    toast({ title: newStatus === 'paused' ? 'Alert paused' : 'Alert resumed' });
    await load();
  }, [toast, load]);

  const deleteAlert = useCallback(async (id: string) => {
    await (supabase.from('conditional_alerts' as any) as any).delete().eq('id', id);
    toast({ title: 'Alert deleted' });
    await load();
  }, [toast, load]);

  const resetTriggered = useCallback(async (id: string) => {
    await (supabase.from('conditional_alerts' as any) as any)
      .update({ status: 'active', triggered_at: null, triggered_data: null })
      .eq('id', id);
    toast({ title: 'Alert reactivated' });
    await load();
  }, [toast, load]);

  return { alerts, isLoading, isParsing, parsePrompt, createAlert, togglePause, deleteAlert, resetTriggered, reload: load };
}
