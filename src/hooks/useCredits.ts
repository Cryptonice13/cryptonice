import { useCallback } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { queryClient as appQueryClient } from '@/lib/queryClient';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';
import { useAccount } from 'wagmi';
import { useToast } from '@/hooks/use-toast';

const PLANS = {
  basic: { price: 5, credits: 150 },
  pro: { price: 25, credits: 800 },
  enterprise: { price: 100, credits: 3500 },
};

const COUPON_CODE = 'CryptoAI';
const COUPON_BONUS = 0.2; // 20% bonus credits

const CREDITS_KEY = 'credits';

// One listener for the whole app so several consumers share a single refresh.
if (typeof window !== 'undefined') {
  window.addEventListener('credits-updated', () => {
    appQueryClient.invalidateQueries({ queryKey: [CREDITS_KEY] });
  });
}

async function loadBalance(userId?: string, walletAddr?: string): Promise<number> {
  // Ensure account exists (idempotent) and get the current balance
  const { data: ensured, error: ensureErr } = await (supabase as any).rpc('ensure_credits_account', {
    _user_id: userId ?? null,
    _wallet: userId ? null : walletAddr,
  });
  if (ensureErr) {
    console.error('ensure_credits_account error:', ensureErr);
  }

  // Try daily login bonus (RPC is idempotent per UTC day)
  const { data: claimed } = await (supabase as any).rpc('claim_daily_bonus', {
    _user_id: userId ?? null,
    _wallet: userId ? null : walletAddr,
  });

  const finalBalance = typeof claimed === 'number' && claimed >= 0
    ? claimed
    : (typeof ensured === 'number' ? ensured : null);

  if (finalBalance !== null) return finalBalance;

  // Fallback: read directly (SELECT still allowed by RLS)
  let q = supabase.from('user_credits' as any).select('balance').limit(1);
  if (userId) q = q.eq('user_id', userId);
  else q = q.eq('wallet_address', walletAddr);
  const { data } = await q;
  const rows = data as any[];
  return rows?.[0]?.balance ?? 0;
}

export function useCredits() {
  const { user } = useAuth();
  const { address } = useAccount();
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const userId = user?.id;
  const walletAddr = address;
  const owner = userId ?? walletAddr ?? null;

  const { data, isLoading, refetch } = useQuery({
    queryKey: [CREDITS_KEY, owner],
    queryFn: () => loadBalance(userId, walletAddr),
    enabled: !!owner,
    retry: false,
  });
  const balance = data ?? null;

  const setBalance = useCallback((value: number) => {
    queryClient.setQueryData([CREDITS_KEY, owner], value);
  }, [queryClient, owner]);

  const fetchBalance = useCallback(async () => {
    if (owner) await refetch();
  }, [owner, refetch]);

  const deductCredits = useCallback(async (amount: number, description: string): Promise<boolean> => {
    if (!userId && !walletAddr) return false;

    const { data, error } = await (supabase as any).rpc('deduct_credits_atomic', {
      _user_id: userId ?? null,
      _wallet: userId ? null : walletAddr,
      _amount: amount,
      _description: description,
    });

    if (error) {
      console.error('deduct_credits_atomic error:', error);
      toast({
        title: 'Credit deduction failed',
        description: 'Please try again.',
        variant: 'destructive',
      });
      return false;
    }
    const newBalance = typeof data === 'number' ? data : -1;
    if (newBalance < 0) {
      toast({
        title: 'Insufficient Credits',
        description: "You don't have enough credits. Please purchase more.",
        variant: 'destructive',
      });
      return false;
    }
    setBalance(newBalance);
    return true;
  }, [userId, walletAddr, toast, setBalance]);

  const purchaseCredits = useCallback(async (plan: keyof typeof PLANS, couponCode?: string) => {
    if (!userId && !walletAddr) return false;
    const planDetails = PLANS[plan];
    if (!planDetails) return false;

    let credits = planDetails.credits;
    const validCoupon = couponCode?.trim().toUpperCase() === COUPON_CODE.toUpperCase();
    if (validCoupon) {
      credits = Math.floor(credits * (1 + COUPON_BONUS));
    }

    // Credits and purchase records are granted server-side only (trusted role)
    // after payment confirmation. The client can no longer mint credits directly.
    void plan; void planDetails;

    const { data, error } = await (supabase as any).functions.invoke('grant-purchase-credits', {
      body: { credits, plan, coupon: validCoupon ? COUPON_CODE : null },
    });

    if (error || data?.error) {
      console.error('purchase error:', error || data?.error);
      toast({ title: 'Purchase failed', description: 'Please try again.', variant: 'destructive' });
      return false;
    }
    if (typeof data?.balance === 'number') setBalance(data.balance);


    toast({
      title: 'Credits Purchased!',
      description: `${credits} credits added to your account${validCoupon ? ' (20% bonus applied!)' : ''}.`,
    });

    return true;
  }, [userId, walletAddr, toast, setBalance]);

  return {
    balance,
    isLoading,
    deductCredits,
    purchaseCredits,
    refreshBalance: fetchBalance,
    PLANS,
  };
}
