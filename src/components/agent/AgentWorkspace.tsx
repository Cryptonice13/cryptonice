import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { LineChart, Cpu, Sparkles } from 'lucide-react';
import MarketsTab from './tabs/MarketsTab';
import StrategyTab from './tabs/StrategyTab';
import AgentRunTab from './tabs/AgentRunTab';
import type { CryptoAsset } from '@/hooks/useMarketData';

interface Props {
  tab: string;
  onTabChange: (t: string) => void;
  selectedAssetId: string | null;
  onSelectAsset: (asset: CryptoAsset | null) => void;
  onStrategyResult?: (markdown: string) => void;
}

export default function AgentWorkspace({
  tab,
  onTabChange,
  selectedAssetId,
  onSelectAsset,
  onStrategyResult,
}: Props) {
  // Guard: if a removed tab (e.g. "signals" or "realtime") was persisted, fall back to agent
  const safeTab = tab === 'signals' || tab === 'realtime' ? 'agent' : tab;
  return (
    <div className="h-full flex flex-col min-w-0">
      <Tabs value={safeTab} onValueChange={onTabChange} className="flex-1 flex flex-col min-h-0">
        <TabsList className="w-full grid grid-cols-3 h-9 mx-3 mt-3" style={{ width: 'calc(100% - 1.5rem)' }}>
          <TabsTrigger value="agent" className="text-[11px] sm:text-xs gap-1 px-1 min-w-0"><Sparkles className="w-3.5 h-3.5 flex-shrink-0" /><span className="truncate">Agent</span></TabsTrigger>
          <TabsTrigger value="markets" className="text-[11px] sm:text-xs gap-1 px-1 min-w-0"><LineChart className="w-3.5 h-3.5 flex-shrink-0" /><span className="truncate">Markets</span></TabsTrigger>
          <TabsTrigger value="strategy" className="text-[11px] sm:text-xs gap-1 px-1 min-w-0"><Cpu className="w-3.5 h-3.5 flex-shrink-0" /><span className="truncate">Strategy</span></TabsTrigger>
        </TabsList>
        <div className="flex-1 min-h-0 overflow-y-auto overflow-x-hidden p-3">
          <TabsContent value="agent" className="mt-0">
            <AgentRunTab selectedAssetId={selectedAssetId} onSelectAsset={onSelectAsset} onStrategyResult={onStrategyResult} />
          </TabsContent>
          <TabsContent value="markets" className="mt-0">
            <MarketsTab selectedAssetId={selectedAssetId} onSelectAsset={onSelectAsset} />
          </TabsContent>
          <TabsContent value="strategy" className="mt-0">
            <StrategyTab onResult={onStrategyResult} />
          </TabsContent>
        </div>
      </Tabs>
    </div>
  );
}
