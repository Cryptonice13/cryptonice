import { useState, useEffect, useCallback } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from './useAuth';
import { useToast } from './use-toast';

export interface Friendship {
  id: string;
  requester_id: string;
  addressee_id: string;
  status: string;
  created_at: string;
  friend_name?: string;
  friend_email?: string;
}

export function useFriends() {
  const { user } = useAuth();
  const { toast } = useToast();
  const [friends, setFriends] = useState<Friendship[]>([]);
  const [pending, setPending] = useState<Friendship[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchFriends = useCallback(async () => {
    if (!user) {
      setFriends([]);
      setPending([]);
      setLoading(false);
      return;
    }
    setLoading(true);
    setError(null);

    const { data, error: friendsError } = await supabase
      .from('friendships')
      .select('*')
      .or(`requester_id.eq.${user.id},addressee_id.eq.${user.id}`);

    if (friendsError) {
      console.error('Error fetching friends:', friendsError);
      setError('We could not load friends. Please try again.');
      setLoading(false);
      return;
    }

    const friendships = (data || []) as Friendship[];

    const friendIds = friendships.map(f =>
      f.requester_id === user.id ? f.addressee_id : f.requester_id
    );

    let profilesMap: Record<string, { name: string }> = {};
    if (friendIds.length > 0) {
      const { data: profiles, error: profileError } = await supabase
        .rpc('get_public_profiles', { _ids: friendIds });

      if (profileError) {
        console.error('Error fetching friend profiles:', profileError);
      }

      if (profiles) {
        (profiles as { user_id: string; name: string | null }[]).forEach((p) => {
          profilesMap[p.user_id] = { name: p.name || 'User' };
        });
      }
    }

    const enriched = friendships.map(f => {
      const friendId = f.requester_id === user.id ? f.addressee_id : f.requester_id;
      const profile = profilesMap[friendId];
      return {
        ...f,
        friend_name: profile?.name || 'User',
        friend_email: '',
      };
    });

    setFriends(enriched.filter(f => f.status === 'accepted'));
    setPending(enriched.filter(f => f.status === 'pending'));
    setLoading(false);
  }, [user]);

  useEffect(() => {
    fetchFriends();
  }, [fetchFriends]);

  const searchUsers = async (query: string) => {
    if (!query.trim() || !user) return { results: [] as { user_id: string; name: string | null }[], error: null as string | null };

    const { data, error: searchError } = await supabase
      .rpc('search_public_profiles', { _query: query });

    if (searchError) {
      console.error('Search error:', searchError);
      return { results: [], error: 'Search failed. Please try again.' };
    }
    return { results: (data as { user_id: string; name: string | null }[]) || [], error: null };
  };

  const sendRequest = async (addresseeId: string) => {
    if (!user) return;
    if (addresseeId === user.id) {
      toast({ title: 'You cannot add yourself' });
      return;
    }

    const { error: sendError } = await supabase.from('friendships').insert({
      requester_id: user.id,
      addressee_id: addresseeId,
    });

    if (sendError) {
      if (sendError.code === '23505') {
        toast({ title: 'Already sent', description: 'Friend request already exists.' });
      } else {
        toast({ title: 'Error', description: sendError.message, variant: 'destructive' });
      }
      return;
    }

    toast({ title: 'Request sent' });
    fetchFriends();
  };

  const acceptRequest = async (friendshipId: string) => {
    const { error: acceptError } = await supabase
      .from('friendships')
      .update({ status: 'accepted' })
      .eq('id', friendshipId);

    if (acceptError) {
      toast({ title: 'Error', description: acceptError.message, variant: 'destructive' });
      return;
    }

    toast({ title: 'Friend added' });
    fetchFriends();
  };

  const rejectRequest = async (friendshipId: string) => {
    const { error: rejectError } = await supabase
      .from('friendships')
      .update({ status: 'rejected' })
      .eq('id', friendshipId);

    if (rejectError) {
      toast({ title: 'Error', description: rejectError.message, variant: 'destructive' });
      return;
    }

    fetchFriends();
  };

  const cancelRequest = async (friendshipId: string) => {
    const { error: cancelError } = await supabase
      .from('friendships')
      .delete()
      .eq('id', friendshipId);

    if (cancelError) {
      toast({
        title: 'Could not cancel request',
        description: cancelError.message,
        variant: 'destructive',
      });
      return;
    }

    toast({ title: 'Request cancelled' });
    fetchFriends();
  };

  return {
    friends,
    pending,
    loading,
    error,
    searchUsers,
    sendRequest,
    acceptRequest,
    rejectRequest,
    cancelRequest,
    refetch: fetchFriends,
  };
}
