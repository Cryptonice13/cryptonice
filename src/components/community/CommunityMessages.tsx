import { useEffect, useRef, useState } from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Skeleton } from '@/components/ui/skeleton';
import { Send, ArrowLeft } from 'lucide-react';
import { useFriends } from '@/hooks/useFriends';
import { useDirectMessages } from '@/hooks/useDirectMessages';
import { useAuth } from '@/hooks/useAuth';
import { cn } from '@/lib/utils';
import { formatDistanceToNow } from 'date-fns';

export function CommunityMessages({
  initialFriend,
  onConsumeInitial,
  onFindFriends,
}: {
  initialFriend: { id: string; name: string } | null;
  onConsumeInitial: () => void;
  onFindFriends: () => void;
}) {
  const { friends, loading: friendsLoading } = useFriends();
  const { user } = useAuth();
  const [activeFriend, setActiveFriend] = useState<{ id: string; name: string } | null>(null);
  const {
    conversations, messages, loading, conversationsLoading, error, fetchConversations, sendMessage,
  } = useDirectMessages(activeFriend?.id);
  const [msgText, setMsgText] = useState('');
  const [sending, setSending] = useState(false);
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (initialFriend) {
      setActiveFriend(initialFriend);
      onConsumeInitial();
    }
  }, [initialFriend, onConsumeInitial]);

  useEffect(() => {
    if (user) {
      const friendsList = friends.map(f => ({
        friendId: f.requester_id === user.id ? f.addressee_id : f.requester_id,
        friendName: f.friend_name || 'User',
      }));
      fetchConversations(friendsList);
    }
  }, [friends, user, fetchConversations]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const handleSend = async () => {
    if (!activeFriend || !msgText.trim() || sending) return;
    setSending(true);
    const ok = await sendMessage(activeFriend.id, msgText);
    if (ok) setMsgText('');
    setSending(false);
  };

  if (activeFriend) {
    return (
      <div className="flex flex-col h-[calc(100dvh-19rem)] lg:h-[calc(100vh-15rem)] min-h-[280px]">
        <div className="flex items-center gap-2 pb-3 border-b border-border/50">
          <Button variant="ghost" size="sm" onClick={() => setActiveFriend(null)} aria-label="Back to conversations">
            <ArrowLeft className="w-4 h-4" />
          </Button>
          <Avatar className="w-8 h-8">
            <AvatarFallback className="text-xs bg-primary/20 text-primary">
              {activeFriend.name.slice(0, 2).toUpperCase()}
            </AvatarFallback>
          </Avatar>
          <p className="text-sm font-medium truncate">{activeFriend.name}</p>
        </div>

        <div className="flex-1 overflow-y-auto py-3">
          {loading ? (
            <p className="text-xs text-muted-foreground text-center py-6">Loading conversation...</p>
          ) : error ? (
            <p className="text-xs text-destructive text-center py-6">{error}</p>
          ) : messages.length === 0 ? (
            <p className="text-xs text-muted-foreground text-center py-6">No messages yet. Say hello.</p>
          ) : (
            <div className="space-y-2">
              {messages.map(msg => (
                <div
                  key={msg.id}
                  className={cn(
                    'max-w-[75%] p-2.5 rounded-xl text-xs break-words',
                    msg.sender_id === user?.id
                      ? 'ml-auto bg-primary text-primary-foreground rounded-br-sm'
                      : 'bg-muted rounded-bl-sm'
                  )}
                >
                  {msg.content}
                  <p className={cn(
                    'text-[9px] mt-1',
                    msg.sender_id === user?.id ? 'text-primary-foreground/60' : 'text-muted-foreground'
                  )}>
                    {formatDistanceToNow(new Date(msg.created_at), { addSuffix: true })}
                  </p>
                </div>
              ))}
              <div ref={bottomRef} />
            </div>
          )}
        </div>

        <div className="flex gap-2 pt-3 border-t border-border/50">
          <Input
            placeholder="Type a message..."
            value={msgText}
            onChange={e => setMsgText(e.target.value)}
            onKeyDown={e => e.key === 'Enter' && handleSend()}
            className="h-9"
          />
          <Button size="sm" onClick={handleSend} disabled={sending || !msgText.trim()} aria-label="Send message">
            <Send className="w-4 h-4" />
          </Button>
        </div>
      </div>
    );
  }

  if (friendsLoading || conversationsLoading) {
    return (
      <div className="space-y-2" role="status" aria-label="Loading messages">
        <Skeleton className="h-16 w-full" />
        <Skeleton className="h-16 w-full" />
      </div>
    );
  }

  if (error) {
    return <p className="text-sm text-destructive text-center py-8">{error}</p>;
  }

  if (friends.length === 0) {
    return (
      <div className="text-center py-8 space-y-3">
        <p className="text-sm text-muted-foreground">Add a friend to start a private conversation.</p>
        <Button size="sm" variant="outline" onClick={onFindFriends}>Find people</Button>
      </div>
    );
  }

  return (
    <div className="space-y-2">
      {conversations.map(c => (
        <Card
          key={c.friendId}
          className="border-border/50 cursor-pointer hover:bg-muted/50 transition-colors"
          onClick={() => setActiveFriend({ id: c.friendId, name: c.friendName })}
        >
          <CardContent className="p-3 flex items-center gap-3">
            <Avatar className="w-10 h-10">
              <AvatarFallback className="text-xs bg-primary/20 text-primary">
                {c.friendName.slice(0, 2).toUpperCase()}
              </AvatarFallback>
            </Avatar>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-medium truncate">{c.friendName}</p>
              <p className="text-xs text-muted-foreground truncate">
                {c.lastMessage || 'No messages yet'}
              </p>
            </div>
            {c.unreadCount > 0 && (
              <Badge className="bg-primary text-primary-foreground text-[10px] px-1.5 min-w-[20px] flex justify-center">
                {c.unreadCount}
              </Badge>
            )}
          </CardContent>
        </Card>
      ))}
    </div>
  );
}
