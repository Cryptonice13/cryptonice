import { useState } from 'react';
import { Card } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Search, Star, BarChart3, Target, Waves } from 'lucide-react';
import { Skeleton } from '@/components/ui/skeleton';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { useMarketData, type CryptoAsset } from '@/hooks/useMarketData';
import { useWatchlistDb } from '@/hooks/useWatchlistDb';
import { useAuth } from '@/hooks/useAuth';
import { useAccount } from 'wagmi';
import { MiniSparkline } from '@/components/ai/MiniSparkline';
import { MarketInsightsPanel } from '@/components/ai/MarketInsightsPanel';
import { MarketPredictionCard } from '@/components/ai/MarketPredictionCard';
import { TradingSignalCard } from '@/components/ai/TradingSignalCard';
import { WhaleActivityCard } from '@/components/ai/WhaleActivityCard';
import { useAIInsights } from '@/hooks/useAIInsights';
import { formatPrice } from '@/lib/format';

interface Props {
  selectedAssetId: string | null;
  onSelectAsset: (asset: CryptoAsset | null) => void;
}

export default function MarketsTab({ selectedAssetId, onSelectAsset }: Props) {
  const { assets, isLoading, isFetching, isFallback, refresh } = useMarketData();
  const { user } = useAuth();
  const { address } = useAccount();
  const { addToWatchlist, removeFromWatchlist, isInWatchlist } = useWatchlistDb(address, user?.id);
  const { savePrediction, saveSignal, saveWhaleActivity } = useAIInsights();
  const [q, setQ] = useState('');

  const filtered = assets.filter(
    (a) => a.symbol.toLowerCase().includes(q.toLowerCase()) || a.name.toLowerCase().includes(q.toLowerCase())
  );

  const selected = selectedAssetId ? assets.find((a) => a.id === selectedAssetId) : null;

  return (
    <div className="@container space-y-3">
      <MarketInsightsPanel assets={assets} selectedAssetId={selectedAssetId} />

      {selected && (
        <Card className="glass-card p-3">
          <div className="flex items-center gap-2 mb-3">
            <img src={selected.logo} alt="" className="w-5 h-5 rounded-full" />
            <span className="text-sm font-semibold">{selected.symbol}</span>
            <span className="text-xs text-muted-foreground ml-auto">{formatPrice(selected.price)}</span>
          </div>
          <Tabs defaultValue="prediction" className="w-full">
            <TabsList className="grid w-full grid-cols-3 h-8">
              <TabsTrigger value="prediction" className="text-[11px] gap-1 px-1 min-w-0"><BarChart3 className="w-3 h-3" />Prediction</TabsTrigger>
              <TabsTrigger value="signal" className="text-[11px] gap-1 px-1 min-w-0"><Target className="w-3 h-3" />Signal</TabsTrigger>
              <TabsTrigger value="whales" className="text-[11px] gap-1 px-1 min-w-0"><Waves className="w-3 h-3" />Whales</TabsTrigger>
            </TabsList>
            <TabsContent value="prediction" className="mt-3">
              <MarketPredictionCard
                symbol={selected.symbol}
                name={selected.name}
                currentPrice={selected.price}
                logo={selected.logo}
                onSave={savePrediction}
              />
            </TabsContent>
            <TabsContent value="signal" className="mt-3">
              <TradingSignalCard
                symbol={selected.symbol}
                name={selected.name}
                price={selected.price}
                logo={selected.logo}
                onSave={saveSignal}
              />
            </TabsContent>
            <TabsContent value="whales" className="mt-3">
              <WhaleActivityCard
                symbol={selected.symbol}
                name={selected.name}
                price={selected.price}
                onSave={saveWhaleActivity}
              />
            </TabsContent>
          </Tabs>
        </Card>
      )}

      <div className="relative">
        <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-muted-foreground" />
        <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search asset…" aria-label="Search assets" autoComplete="off" className="pl-8 h-9 text-sm" />
      </div>
      {isFallback && (
        <div className="flex items-center justify-between gap-2 rounded-lg border border-yellow-500/30 bg-yellow-500/10 px-3 py-2 text-xs text-yellow-300">
          <span>Live prices are unavailable. Showing placeholder data.</span>
          <Button variant="outline" size="sm" className="h-7 shrink-0" onClick={refresh} disabled={isFetching}>Retry</Button>
        </div>
      )}
      <Card className="glass-card overflow-hidden">
        <div className="max-h-[480px] overflow-y-auto">
          {isLoading ? (
            <div className="space-y-2 p-3">
              {Array.from({ length: 6 }, (_, i) => <Skeleton key={i} className="h-9 w-full" />)}
            </div>
          ) : filtered.length === 0 ? (
            <p className="p-6 text-center text-sm text-muted-foreground">No assets match “{q}”.</p>
          ) : (
            <ul>
              {filtered.map((asset) => {
                const watched = isInWatchlist(asset.id);
                return (
                  <li
                    key={asset.id}
                    className={`flex items-center border-b border-border/30 last:border-b-0 hover:bg-muted/30 ${
                      selectedAssetId === asset.id ? 'bg-primary/5' : ''
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => onSelectAsset(asset)}
                      className="flex min-w-0 flex-1 items-center gap-2 py-2 pl-3 text-left"
                    >
                      <img src={asset.logo} alt="" loading="lazy" className="w-6 h-6 shrink-0 rounded-full" />
                      <span className="min-w-0 flex-1">
                        <span className="block truncate font-semibold text-xs">{asset.symbol}</span>
                        <span className="block truncate text-[10px] text-muted-foreground">{asset.name}</span>
                      </span>
                      <span className="hidden shrink-0 @[400px]:block">
                        <MiniSparkline data={asset.sparkline} positive={asset.priceChange24h >= 0} width={64} height={24} />
                      </span>
                      <span className="w-24 shrink-0 text-right font-mono">
                        <span className="block truncate text-xs">{formatPrice(asset.price)}</span>
                        <span className={`block text-[11px] ${asset.priceChange24h >= 0 ? 'text-green-400' : 'text-red-400'}`}>
                          {asset.priceChange24h >= 0 ? '+' : ''}{asset.priceChange24h.toFixed(1)}%
                        </span>
                      </span>
                    </button>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="mx-1.5 h-8 w-8 shrink-0"
                      aria-label={watched ? `Remove ${asset.symbol} from watchlist` : `Add ${asset.symbol} to watchlist`}
                      aria-pressed={watched}
                      onClick={async () => {
                        if (watched) await removeFromWatchlist(asset.id);
                        else await addToWatchlist(asset);
                      }}
                    >
                      <Star className={`w-3.5 h-3.5 ${watched ? 'fill-yellow-400 text-yellow-400' : 'text-muted-foreground'}`} />
                    </Button>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      </Card>
    </div>
  );
}
