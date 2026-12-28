import { useState, useEffect, useMemo, useCallback } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useAccount } from 'wagmi';
import { Plus, PanelRight, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Sheet, SheetContent, SheetHeader, SheetTitle } from '@/components/ui/sheet';
import { ScrollArea } from '@/components/ui/scroll-area';
import { ChatInterface } from '@/components/ai/ChatInterface';
import { ChatSidebar } from '@/components/ai/ChatSidebar';
import AgentWorkspace from '@/components/agent/AgentWorkspace';
import { useChatHistory } from '@/hooks/useChatHistory';
import { useAuth } from '@/hooks/useAuth';
import { useMarketData, type CryptoAsset } from '@/hooks/useMarketData';
import { usePortfolioDb } from '@/hooks/usePortfolioDb';
import { useUserTable } from '@/hooks/useUserTable';
import AppHeader from '@/components/AppHeader';
import MobileBottomNav from '@/components/MobileBottomNav';

const VALID_TABS = ['agent', 'markets', 'strategy'];
const DESKTOP_QUERY = '(min-width: 1024px)';

function useIsDesktop() {
  const [isDesktop, setIsDesktop] = useState(() => window.matchMedia(DESKTOP_QUERY).matches);
  useEffect(() => {
    const mql = window.matchMedia(DESKTOP_QUERY);
    const onChange = () => setIsDesktop(mql.matches);
    onChange();
    mql.addEventListener('change', onChange);
    return () => mql.removeEventListener('change', onChange);
  }, []);
  return isDesktop;
}

export default function Chat() {
  const { user } = useAuth();
  const { address } = useAccount();
  const userId = user?.id;
  const isDesktop = useIsDesktop();
  const [searchParams, setSearchParams] = useSearchParams();
  const tabParam = searchParams.get('tab') || '';
  const workspaceTab = VALID_TABS.includes(tabParam) ? tabParam : 'agent';
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [workspaceOpen, setWorkspaceOpen] = useState(true);
  const [mobileHistoryOpen, setMobileHistoryOpen] = useState(false);
  // Deep links to a workspace tab open the workspace sheet on small screens.
  const [mobileWorkspaceOpen, setMobileWorkspaceOpen] = useState(
    () => !window.matchMedia(DESKTOP_QUERY).matches && (tabParam === 'markets' || tabParam === 'strategy'),
  );
  const [selectedAsset, setSelectedAsset] = useState<CryptoAsset | null>(null);

  const { assets } = useMarketData();
  const { portfolio, transactions } = usePortfolioDb(address, userId);
  const { rows: watchlist } = useUserTable('user_watchlist', userId, address);
  const { rows: strategies } = useUserTable('strategies', userId, address);
  const { rows: alertHistory } = useUserTable('alert_history', userId, address);
  const { rows: aiPredictions } = useUserTable('ai_predictions', userId, address);
  const { rows: aiSignals } = useUserTable('ai_signals', userId, address);
  const { rows: whaleActivity } = useUserTable('ai_whale_activity', userId, address);
  const { rows: portfolioAnalysis } = useUserTable('ai_portfolio_analysis', userId, address);

  const {
    conversations,
    currentConversationId,
    messages,
    fetchMessages,
    createConversation,
    saveMessageToDb,
    deleteConversation,
    startNewChat,
    setMessages,
  } = useChatHistory(address, userId);

  const setWorkspaceTab = useCallback((tab: string) => {
    setSearchParams((prev) => {
      const next = new URLSearchParams(prev);
      next.set('tab', tab);
      return next;
    }, { replace: true });
  }, [setSearchParams]);

  useEffect(() => {
    if (tabParam !== workspaceTab) setWorkspaceTab(workspaceTab);
  }, [tabParam, workspaceTab, setWorkspaceTab]);

  // Allow mobile bottom nav (or any global control) to open the workspace sheet
  useEffect(() => {
    const handler = () => setMobileWorkspaceOpen(true);
    window.addEventListener('open-agent-workspace', handler);
    return () => window.removeEventListener('open-agent-workspace', handler);
  }, []);

  const enrichedContext = useMemo(() => {
    const priceById = new Map(assets.map((a) => [a.id, a.price]));
    return {
      portfolio: portfolio.map((p) => ({
        ...p,
        symbol: p.asset_symbol,
        price: priceById.get(p.asset_id) ?? p.avg_buy_price,
      })),
      watchlist: watchlist.slice(0, 50),
      strategies: strategies.slice(0, 20),
      alertHistory: alertHistory.slice(0, 20),
      aiPredictions: aiPredictions.slice(0, 10),
      aiSignals: aiSignals.slice(0, 10),
      whaleActivity: whaleActivity.slice(0, 10),
      portfolioAnalysis: portfolioAnalysis.slice(0, 5),
      transactions: transactions.slice(0, 30),
      marketData: assets.slice(0, 20).map((a) => ({
        symbol: a.symbol,
        name: a.name,
        price: a.price,
        change24h: a.priceChange24h,
        marketCap: a.marketCap,
      })),
      activeAsset: selectedAsset
        ? {
            id: selectedAsset.id,
            symbol: selectedAsset.symbol,
            name: selectedAsset.name,
            price: selectedAsset.price,
            change24h: selectedAsset.priceChange24h,
          }
        : null,
    };
  }, [assets, portfolio, transactions, watchlist, strategies, alertHistory, aiPredictions, aiSignals, whaleActivity, portfolioAnalysis, selectedAsset]);

  const handleNewChat = () => { startNewChat(); setMobileHistoryOpen(false); };
  const handleSelectConversation = (id: string) => { fetchMessages(id); setMobileHistoryOpen(false); };
  const handleSaveMessage = async (role: 'user' | 'assistant', content: string, conversationId: string) => {
    return await saveMessageToDb(role, content, conversationId);
  };

  // Inject strategy results into chat as assistant message
  const handleStrategyResult = async (markdown: string) => {
    setMobileWorkspaceOpen(false);
    let convId = currentConversationId;
    if (!convId) {
      const conv = await createConversation('Strategy result');
      if (conv) convId = conv.id;
    }
    setMessages((prev: any[]) => [...prev, { role: 'assistant', content: markdown }]);
    if (convId) await saveMessageToDb('assistant', markdown, convId);
  };

  const workspace = (
    <AgentWorkspace
      tab={workspaceTab}
      onTabChange={setWorkspaceTab}
      selectedAssetId={selectedAsset?.id || null}
      onSelectAsset={setSelectedAsset}
      onStrategyResult={handleStrategyResult}
    />
  );

  const headerRight = (
    <>
      {/* Mobile history sheet (opened from ChatInterface header) */}
      <Sheet open={mobileHistoryOpen} onOpenChange={setMobileHistoryOpen}>
        <SheetContent side="left" className="w-[85%] max-w-sm p-0 flex flex-col" aria-describedby={undefined}>
          <SheetHeader className="p-4 border-b border-border/50 text-left">
            <SheetTitle>Chat History</SheetTitle>
          </SheetHeader>
          <div className="px-3">
            <Button onClick={handleNewChat} className="w-full button-gradient">
              <Plus className="w-4 h-4 mr-2" />
              New Chat
            </Button>
          </div>
          <ScrollArea className="flex-1 min-h-0 [&_[data-radix-scroll-area-viewport]>div]:!block">
            <div className="p-3 space-y-2">
              {conversations.length === 0 ? (
                <div className="text-center py-8 text-muted-foreground text-sm">
                  <p>No conversations yet</p>
                </div>
              ) : (
                conversations.map((conv) => (
                  <button
                    key={conv.id}
                    onClick={() => handleSelectConversation(conv.id)}
                    className={`w-full text-left p-3 rounded-lg transition-colors ${
                      currentConversationId === conv.id ? 'bg-primary/10 text-primary' : 'hover:bg-muted/50'
                    }`}
                  >
                    <p className="text-sm font-medium truncate">{conv.title}</p>
                    <p className="text-xs text-muted-foreground mt-0.5">
                      {new Date(conv.updated_at).toLocaleDateString()}
                    </p>
                  </button>
                ))
              )}
            </div>
          </ScrollArea>
        </SheetContent>
      </Sheet>

      {/* Mobile workspace sheet */}
      {!isDesktop && (
        <Sheet open={mobileWorkspaceOpen} onOpenChange={setMobileWorkspaceOpen}>
          <SheetContent side="bottom" className="h-[90dvh] gap-0 p-0 flex flex-col rounded-t-2xl" aria-describedby={undefined}>
            <SheetHeader className="px-4 py-3 border-b border-border/50 text-left">
              <SheetTitle className="text-base">Agent Workspace</SheetTitle>
            </SheetHeader>
            <div className="flex-1 min-h-0 overflow-hidden">{workspace}</div>
          </SheetContent>
        </Sheet>
      )}

      {/* Desktop workspace toggle */}
      <Button
        variant="ghost"
        size="icon"
        className="hidden lg:inline-flex h-8 w-8"
        onClick={() => setWorkspaceOpen((v) => !v)}
        title={workspaceOpen ? 'Hide workspace' : 'Show workspace'}
        aria-label={workspaceOpen ? 'Hide workspace' : 'Show workspace'}
      >
        <PanelRight className="w-4 h-4" />
      </Button>
    </>
  );

  return (
    <div className="h-[100dvh] bg-background flex flex-col overflow-hidden">
      <AppHeader rightContent={headerRight} />

      <main className="flex-1 min-h-0 flex flex-col pt-[calc(3rem+1px+env(safe-area-inset-top))] pb-[calc(4rem+env(safe-area-inset-bottom))] lg:pb-0">
        <div className="flex-1 min-h-0 flex">
          {/* Left: Conversations */}
          {isDesktop && (
            <div className="h-full shrink-0">
              <ChatSidebar
                conversations={conversations}
                currentConversationId={currentConversationId}
                onSelectConversation={handleSelectConversation}
                onNewChat={handleNewChat}
                onDeleteConversation={deleteConversation}
                isCollapsed={sidebarCollapsed}
                onToggleCollapse={() => setSidebarCollapsed(!sidebarCollapsed)}
              />
            </div>
          )}

          {/* Center: Chat */}
          <div className="flex-1 flex flex-col min-w-0 min-h-0 overflow-hidden">
            {selectedAsset && (
              <div className="flex items-center gap-2 px-4 py-1.5 border-b border-border/30 bg-muted/20">
                <Badge variant="outline" className="gap-1.5 text-xs">
                  <img src={selectedAsset.logo} alt="" className="w-3.5 h-3.5 rounded-full" />
                  Context: {selectedAsset.symbol}
                </Badge>
                <Button variant="ghost" size="icon" className="h-5 w-5" onClick={() => setSelectedAsset(null)} aria-label="Clear asset context">
                  <X className="w-3 h-3" />
                </Button>
                <span className="hidden sm:inline text-[10px] text-muted-foreground ml-auto">
                  Sent with each message to the agent
                </span>
              </div>
            )}
            <ChatInterface
              messages={messages}
              onSaveMessage={handleSaveMessage}
              currentConversationId={currentConversationId}
              onCreateConversation={createConversation}
              setMessages={setMessages}
              portfolioContext={enrichedContext}
              hideHeader={false}
              onOpenHistory={() => setMobileHistoryOpen(true)}
              onNewChat={handleNewChat}
              onOpenWorkspace={() => setMobileWorkspaceOpen(true)}
              className="flex-1 rounded-none border-0"
            />
          </div>

          {/* Right: Agent Workspace (desktop) */}
          {isDesktop && workspaceOpen && (
            <aside className="flex flex-col shrink-0 w-[clamp(400px,40vw,640px)] h-full border-l border-border/50 bg-background">
              {workspace}
            </aside>
          )}
        </div>
      </main>

      <MobileBottomNav />
    </div>
  );
}
