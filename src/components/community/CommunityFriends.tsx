import { useState } from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Skeleton } from '@/components/ui/skeleton';
import { Search, UserPlus, Check, X, MessageCircle } from 'lucide-react';
import { useFriends } from '@/hooks/useFriends';
import { useAuth } from '@/hooks/useAuth';

export function CommunityFriends({
  onOpenProfile,
  onMessage,
}: {
  onOpenProfile: (userId: string) => void;
  onMessage: (friendId: string, name: string) => void;
}) {
  const {
    friends, pending, loading, error, searchUsers, sendRequest, acceptRequest, rejectRequest, cancelRequest, refetch,
  } = useFriends();
  const { user } = useAuth();
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState<{ user_id: string; name: string | null }[]>([]);
  const [searching, setSearching] = useState(false);
  const [searched, setSearched] = useState(false);
  const [searchError, setSearchError] = useState<string | null>(null);

  const incoming = pending.filter(f => f.addressee_id === user?.id);
  const outgoing = pending.filter(f => f.requester_id === user?.id);

  const handleSearch = async () => {
    if (!searchQuery.trim()) return;
    setSearching(true);
    setSearchError(null);
    const { results, error: nextError } = await searchUsers(searchQuery);
    setSearchResults(results);
    setSearchError(nextError);
    setSearched(true);
    setSearching(false);
  };

  const friendIdOf = (f: { requester_id: string; addressee_id: string }) =>
    f.requester_id === user?.id ? f.addressee_id : f.requester_id;

  return (
    <div className="space-y-4">
      <Card className="border-border/50">
        <CardContent className="p-4">
          <div className="flex gap-2">
            <Input
              placeholder="Search by name..."
              value={searchQuery}
              onChange={e => setSearchQuery(e.target.value)}
              onKeyDown={e => e.key === 'Enter' && handleSearch()}
              className="h-9"
            />
            <Button size="sm" onClick={handleSearch} disabled={searching} aria-label="Search members">
              <Search className="w-4 h-4" />
            </Button>
          </div>
          {searchError && <p className="mt-3 text-sm text-destructive">{searchError}</p>}
          {searched && !searchError && searchResults.length === 0 && (
            <p className="mt-3 text-sm text-muted-foreground">No members matched that name.</p>
          )}
          {searchResults.length > 0 && (
            <div className="mt-3 space-y-2">
              {searchResults.map(u => (
                <div key={u.user_id} className="flex items-center justify-between gap-2 p-2 rounded-lg bg-muted/50">
                  <button type="button" className="text-left min-w-0" onClick={() => onOpenProfile(u.user_id)}>
                    <p className="text-sm font-medium truncate">{u.name || 'User'}</p>
                  </button>
                  <Button size="sm" variant="outline" onClick={() => sendRequest(u.user_id)}>
                    <UserPlus className="w-3.5 h-3.5 mr-1" />
                    Add
                  </Button>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {error ? (
        <div className="text-center py-6 space-y-3">
          <p className="text-sm text-destructive">{error}</p>
          <Button size="sm" variant="outline" onClick={refetch}>Try again</Button>
        </div>
      ) : loading ? (
        <div className="space-y-2" role="status" aria-label="Loading friends">
          <Skeleton className="h-14 w-full" />
          <Skeleton className="h-14 w-full" />
        </div>
      ) : (
        <>
          {incoming.length > 0 && (
            <div>
              <h3 className="text-sm font-semibold mb-2 text-muted-foreground">Pending requests</h3>
              {incoming.map(f => (
                <Card key={f.id} className="border-border/50 mb-2">
                  <CardContent className="p-3 flex items-center justify-between gap-2">
                    <button type="button" className="flex items-center gap-2 min-w-0 text-left" onClick={() => onOpenProfile(friendIdOf(f))}>
                      <Avatar className="w-8 h-8">
                        <AvatarFallback className="text-xs bg-primary/20 text-primary">
                          {(f.friend_name || 'U').slice(0, 2).toUpperCase()}
                        </AvatarFallback>
                      </Avatar>
                      <p className="text-sm font-medium truncate">{f.friend_name}</p>
                    </button>
                    <div className="flex gap-1">
                      <Button size="sm" variant="outline" className="h-7 w-7 p-0" onClick={() => acceptRequest(f.id)} aria-label="Accept request">
                        <Check className="w-3.5 h-3.5 text-emerald-400" />
                      </Button>
                      <Button size="sm" variant="outline" className="h-7 w-7 p-0" onClick={() => rejectRequest(f.id)} aria-label="Reject request">
                        <X className="w-3.5 h-3.5 text-red-400" />
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}

          {outgoing.length > 0 && (
            <div>
              <h3 className="text-sm font-semibold mb-2 text-muted-foreground">Sent requests</h3>
              {outgoing.map(f => (
                <Card key={f.id} className="border-border/50 mb-2">
                  <CardContent className="p-3 flex items-center justify-between gap-2">
                    <p className="text-sm font-medium truncate">{f.friend_name}</p>
                    <Button size="sm" variant="outline" onClick={() => cancelRequest(f.id)}>Cancel</Button>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}

          <div>
            <h3 className="text-sm font-semibold mb-2 text-muted-foreground">Friends ({friends.length})</h3>
            {friends.length === 0 ? (
              <p className="text-sm text-muted-foreground">No friends yet. Search by name to send a request.</p>
            ) : (
              friends.map(f => {
                const id = friendIdOf(f);
                return (
                  <Card key={f.id} className="border-border/50 mb-2">
                    <CardContent className="p-3 flex items-center gap-2">
                      <button type="button" className="flex items-center gap-2 min-w-0 flex-1 text-left" onClick={() => onOpenProfile(id)}>
                        <Avatar className="w-8 h-8">
                          <AvatarFallback className="text-xs bg-primary/20 text-primary">
                            {(f.friend_name || 'U').slice(0, 2).toUpperCase()}
                          </AvatarFallback>
                        </Avatar>
                        <p className="text-sm font-medium truncate">{f.friend_name}</p>
                      </button>
                      <Button
                        size="sm"
                        variant="outline"
                        className="h-8"
                        onClick={() => onMessage(id, f.friend_name || 'User')}
                      >
                        <MessageCircle className="w-3.5 h-3.5 mr-1" />
                        Message
                      </Button>
                    </CardContent>
                  </Card>
                );
              })
            )}
          </div>
        </>
      )}
    </div>
  );
}
