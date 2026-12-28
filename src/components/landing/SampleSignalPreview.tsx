import { Skeleton } from "@/components/ui/skeleton";
import { useMarketData } from "@/hooks/useMarketData";
import { MarketDataError } from "./MarketPreview";

const usd = (n: number) => `$${Math.round(n).toLocaleString("en-US")}`;

export default function SampleSignalPreview() {
  const { assets, isLoading, isFetching, isFallback, refresh } = useMarketData();
  const btc = isFallback ? undefined : assets.find((a) => a.id === "bitcoin");

  return (
    <div className="glass rounded-2xl p-5 sm:p-8 glow-primary">
      <p className="mb-4 inline-flex rounded-full border border-primary/30 bg-primary/10 px-3 py-1 text-xs font-semibold uppercase tracking-wide text-primary">
        Sample AI Signal Preview
      </p>

      {isLoading ? (
        <div className="space-y-4" aria-label="Loading Bitcoin price">
          <Skeleton className="h-12 w-full" />
          <Skeleton className="h-20 w-full" />
          <Skeleton className="h-10 w-2/3" />
        </div>
      ) : !btc || btc.price <= 0 ? (
        <MarketDataError onRetry={refresh} retrying={isFetching} />
      ) : (
        <SignalLevels price={btc.price} change24h={btc.priceChange24h} change7d={btc.priceChange7d} logo={btc.logo} />
      )}
    </div>
  );
}

function SignalLevels({ price, change24h, change7d, logo }: { price: number; change24h: number; change7d: number; logo: string }) {
  const bearish = change7d < 0;
  const dir = bearish ? -1 : 1;
  const stop = price * (1 - dir * 0.05);
  const targets = [0.05, 0.1, 0.15].map((t) => price * (1 + dir * t));

  return (
    <>
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <img src={logo} alt="" loading="lazy" className="h-12 w-12 rounded-full" />
          <div>
            <h3 className="text-lg font-bold">Bitcoin</h3>
            <p className="text-sm text-muted-foreground">BTC/USD</p>
          </div>
        </div>
        <div className="text-right">
          <p className="font-mono text-xl font-bold">{usd(price)}</p>
          <p className={`font-mono text-xs ${change24h >= 0 ? "text-green-400" : "text-red-400"}`}>
            {change24h >= 0 ? "+" : ""}{change24h.toFixed(2)}% 24h
          </p>
        </div>
      </div>

      <div className="mb-4 flex items-center gap-2 text-sm text-muted-foreground">
        <span className={`rounded-full px-3 py-1 text-xs font-bold ${bearish ? "bg-red-500/20 text-red-400" : "bg-green-500/20 text-green-400"}`}>
          Sample {bearish ? "SELL" : "BUY"}
        </span>
        <span>7-day change {change7d >= 0 ? "+" : ""}{change7d.toFixed(2)}%</span>
      </div>

      <div className="mb-6 grid gap-3 min-[420px]:grid-cols-2">
        <div className="rounded-lg bg-secondary/50 p-4">
          <div className="mb-1 text-sm text-muted-foreground">Entry Range</div>
          <div className="font-mono text-sm font-bold">{usd(price * 0.99)} – {usd(price * 1.01)}</div>
        </div>
        <div className="rounded-lg bg-secondary/50 p-4">
          <div className="mb-1 text-sm text-muted-foreground">Stop Loss</div>
          <div className="font-mono text-sm font-bold text-red-400">{usd(stop)}</div>
        </div>
      </div>

      <div className="mb-6">
        <div className="mb-2 text-sm text-muted-foreground">Take Profit Targets</div>
        <div className="flex flex-wrap gap-2">
          {targets.map((t) => (
            <span key={t} className="rounded bg-green-500/20 px-3 py-1 font-mono text-sm text-green-400">{usd(t)}</span>
          ))}
        </div>
      </div>

      <p className="border-t border-border/50 pt-4 text-xs leading-relaxed text-muted-foreground">
        Illustrative levels calculated from the current CoinGecko price. This is not a live recommendation.
      </p>
    </>
  );
}
