import { Link } from "react-router-dom";
import { ArrowRight, RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { MiniSparkline } from "@/components/ai/MiniSparkline";
import { useMarketData } from "@/hooks/useMarketData";
import { formatPrice } from "@/lib/format";
import { loginPath } from "@/lib/redirect";

export function MarketDataError({ onRetry, retrying }: { onRetry: () => void; retrying: boolean }) {
  return (
    <div className="flex flex-col items-center gap-3 py-8 text-center" role="status">
      <p className="font-medium">Live market data is unavailable right now.</p>
      <p className="text-sm text-muted-foreground">We couldn't reach CoinGecko. Please try again in a moment.</p>
      <Button variant="outline" size="sm" onClick={onRetry} disabled={retrying}>
        <RefreshCw className={`mr-2 h-4 w-4 ${retrying ? "animate-spin" : ""}`} />
        {retrying ? "Retrying…" : "Try again"}
      </Button>
    </div>
  );
}

export default function MarketPreview() {
  const { assets, isLoading, isFetching, isFallback, refresh } = useMarketData();

  return (
    <section id="market-preview" className="py-20 sm:py-24">
      <div className="container px-4">
        <div className="mb-10 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h2 className="text-3xl sm:text-4xl md:text-5xl font-bold mb-3">
              Live <span className="text-gradient">Markets</span>
            </h2>
            <p className="text-lg text-muted-foreground">Top assets by market cap, powered by CoinGecko.</p>
          </div>
          <Button asChild variant="outline" className="self-start sm:self-auto">
            <Link to={loginPath("/chat?tab=markets")}>
              Open full markets <ArrowRight className="ml-2 h-4 w-4" />
            </Link>
          </Button>
        </div>

        {isFallback ? (
          <div className="glass rounded-2xl px-6"><MarketDataError onRetry={refresh} retrying={isFetching} /></div>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {isLoading
              ? Array.from({ length: 6 }, (_, i) => <Skeleton key={i} className="h-[84px] rounded-2xl" />)
              : assets.slice(0, 6).map((asset) => (
                <div key={asset.id} className="glass flex items-center gap-3 rounded-2xl p-4">
                  <img src={asset.logo} alt="" loading="lazy" className="h-9 w-9 shrink-0 rounded-full" />
                  <div className="min-w-0 flex-1">
                    <p className="font-semibold">{asset.symbol}</p>
                    <p className="truncate text-sm text-muted-foreground">{asset.name}</p>
                  </div>
                  <div className="hidden min-[380px]:block shrink-0">
                    <MiniSparkline data={asset.sparkline} positive={asset.priceChange24h >= 0} width={64} />
                  </div>
                  <div className="shrink-0 text-right">
                    <p className="font-mono text-sm font-semibold">{formatPrice(asset.price)}</p>
                    <p className={`font-mono text-xs ${asset.priceChange24h >= 0 ? "text-green-400" : "text-red-400"}`}>
                      {asset.priceChange24h >= 0 ? "+" : ""}{asset.priceChange24h.toFixed(2)}%
                    </p>
                  </div>
                </div>
              ))}
          </div>
        )}
      </div>
    </section>
  );
}
