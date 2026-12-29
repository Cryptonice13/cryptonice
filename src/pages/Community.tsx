import { useCallback, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import AppHeader from '@/components/AppHeader';
import MobileBottomNav from '@/components/MobileBottomNav';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { UserProfileSheet } from '@/components/community/UserProfileSheet';
import { PredictionMarketsTab } from '@/components/community/PredictionMarketsTab';
import { CommunityFeed } from '@/components/community/CommunityFeed';
import { CommunityFriends } from '@/components/community/CommunityFriends';
import { CommunityMessages } from '@/components/community/CommunityMessages';

const TABS = ['markets', 'feed', 'friends', 'messages'] as const;
type CommunityTab = (typeof TABS)[number];

const TAB_COPY: Record<CommunityTab, { title: string; description: string }> = {
  markets: {
    title: 'Community markets',
    description: 'Trade crypto predictions with credits. Prices come from live market settlement rules.',
  },
  feed: {
    title: 'Community feed',
    description: 'Share strategies, comment on ideas, and follow what other members are watching.',
  },
  friends: {
    title: 'Friends',
    description: 'Find members by name, accept requests, and keep your circle in one place.',
  },
  messages: {
    title: 'Messages',
    description: 'Private conversations with people you have added as friends.',
  },
};

function isTab(value: string | null): value is CommunityTab {
  return !!value && (TABS as readonly string[]).includes(value);
}

export default function Community() {
  const [searchParams, setSearchParams] = useSearchParams();
  const tabParam = searchParams.get('tab');
  const tab: CommunityTab = isTab(tabParam) ? tabParam : 'markets';
  const highlightPostId = searchParams.get('post');
  const [profileUserId, setProfileUserId] = useState<string | null>(null);
  const [profileOpen, setProfileOpen] = useState(false);
  const [pendingChatFriend, setPendingChatFriend] = useState<{ id: string; name: string } | null>(null);

  const copy = TAB_COPY[tab];

  const setTab = useCallback((next: string) => {
    const params = new URLSearchParams(searchParams);
    if (next === 'markets') params.delete('tab');
    else params.set('tab', next);
    if (next !== 'feed') params.delete('post');
    setSearchParams(params, { replace: true });
  }, [searchParams, setSearchParams]);

  const handleOpenProfile = (userId: string) => {
    setProfileUserId(userId);
    setProfileOpen(true);
  };

  const handleMessageFromProfile = (friendId: string, name: string) => {
    setPendingChatFriend({ id: friendId, name });
    setTab('messages');
    setProfileOpen(false);
  };

  const consumePendingChat = useCallback(() => setPendingChatFriend(null), []);

  const heading = useMemo(() => copy, [copy]);

  return (
    <div className="min-h-screen bg-background overflow-x-hidden">
      <AppHeader activePage="community" />
      <main className="pt-16 pb-28 lg:pb-8 px-4 max-w-2xl mx-auto w-full">
        <div className="py-4">
          <h1 className="text-xl font-bold">{heading.title}</h1>
          <p className="text-sm text-muted-foreground">{heading.description}</p>
        </div>

        <Tabs value={tab} onValueChange={setTab} className="w-full">
          <TabsList className="w-full grid grid-cols-4 mb-4 h-auto p-1">
            <TabsTrigger value="markets" className="text-xs sm:text-sm px-1 sm:px-3">Markets</TabsTrigger>
            <TabsTrigger value="feed" className="text-xs sm:text-sm px-1 sm:px-3">Feed</TabsTrigger>
            <TabsTrigger value="friends" className="text-xs sm:text-sm px-1 sm:px-3">Friends</TabsTrigger>
            <TabsTrigger value="messages" className="text-xs sm:text-sm px-1 sm:px-3">Messages</TabsTrigger>
          </TabsList>

          <TabsContent value="markets">
            <PredictionMarketsTab />
          </TabsContent>
          <TabsContent value="feed">
            <CommunityFeed onOpenProfile={handleOpenProfile} highlightPostId={highlightPostId} />
          </TabsContent>
          <TabsContent value="friends">
            <CommunityFriends onOpenProfile={handleOpenProfile} onMessage={handleMessageFromProfile} />
          </TabsContent>
          <TabsContent value="messages">
            <CommunityMessages
              initialFriend={pendingChatFriend}
              onConsumeInitial={consumePendingChat}
              onFindFriends={() => setTab('friends')}
            />
          </TabsContent>
        </Tabs>

        <p className="mt-8 text-center text-[11px] text-muted-foreground">
          For informational purposes only — not financial advice
        </p>
      </main>
      <MobileBottomNav />

      <UserProfileSheet
        userId={profileUserId}
        open={profileOpen}
        onOpenChange={setProfileOpen}
        onMessage={handleMessageFromProfile}
      />
    </div>
  );
}
