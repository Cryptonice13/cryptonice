import { useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Loader2, RefreshCw, TrendingUp, TrendingDown, Minus, ArrowUpRight, ArrowDownRight, Activity } from 'lucide-react';
import { motion } from 'framer-motion';
import { Button } from '@/components/ui/button';

interface FearGreedData {
  value: number;
  classification: string;
  timestamp: string;
  history: { value: number; timestamp: string }[];
}

function getGaugeColor(value: number): string {
  if (value <= 25) return 'hsl(var(--sentiment-fear))';
  if (value <= 55) return 'hsl(var(--sentiment-caution))';
  if (value <= 75) return 'hsl(var(--sentiment-greed))';
  return 'hsl(var(--sentiment-extreme))';
}

function getChangeClass(value: number): string {
  return value >= 0 ? 'text-sentiment-extreme' : 'text-sentiment-fear';
}

function getLabel(value: number): string {
  if (value <= 20) return 'Extreme Fear';
  if (value <= 40) return 'Fear';
  if (value <= 60) return 'Neutral';
  if (value <= 80) return 'Greed';
  return 'Extreme Greed';
}

function getAnalysis(value: number, change: number): string {
  if (value <= 20) return 'Markets are in panic. Historically, extreme fear can signal buying opportunities as assets become oversold.';
  if (value <= 40) return change < -5 
    ? 'Sentiment is declining rapidly. Investors are cautious — watch for potential capitulation or reversal signals.'
    : 'Moderate fear in the market. Smart money often accumulates during fearful periods.';
  if (value <= 60) return 'Market sentiment is balanced. Neither fear nor greed dominates — consolidation phase likely.';
  if (value <= 80) return change > 5
    ? 'Greed is accelerating. Consider taking partial profits as overextended rallies often face corrections.'
    : 'Bullish sentiment prevails. Markets are optimistic but not yet euphoric.';
  return 'Extreme greed signals potential market top. Exercise caution — euphoria often precedes sharp corrections.';
}

const WEEKDAYS = ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'];

function entryDate(timestamp: string, daysAgo: number): Date {
  const seconds = Number(timestamp);
  if (seconds > 0) return new Date(seconds * 1000);
  return new Date(Date.now() - daysAgo * 86_400_000);
}

async function fetchFearGreed(): Promise<FearGreedData> {
  const response = await fetch('https://api.alternative.me/fng/?limit=8&format=json');
  if (!response.ok) throw new Error('API error');
  const json = await response.json();
  const entries = json.data || [];
  if (!entries.length) throw new Error('No sentiment data');
  return {
    value: parseInt(entries[0].value),
    classification: entries[0].value_classification || 'Neutral',
    timestamp: entries[0].timestamp || '',
    history: entries.map((e: any) => ({ value: parseInt(e.value), timestamp: e.timestamp })),
  };
}

export function FearGreedGauge() {
  const { data, isLoading, isFetching, refetch } = useQuery({
    queryKey: ['fear-greed'],
    queryFn: fetchFearGreed,
    staleTime: 300_000,
    refetchInterval: 300_000,
    retry: false,
  });

  const analytics = useMemo(() => {
    if (!data || data.history.length < 2) return null;
    const current = data.value;
    const yesterday = data.history[1]?.value ?? current;
    const weekAgo = data.history[data.history.length - 1]?.value ?? current;
    const dailyChange = current - yesterday;
    const weeklyChange = current - weekAgo;
    const avg = Math.round(data.history.reduce((sum, h) => sum + h.value, 0) / data.history.length);
    const high = Math.max(...data.history.map(h => h.value));
    const low = Math.min(...data.history.map(h => h.value));
    return { dailyChange, weeklyChange, avg, high, low };
  }, [data]);

  if (isLoading) {
    return (
      <div className="flex h-[260px] items-center justify-center" aria-label="Loading market sentiment">
        <Loader2 className="h-5 w-5 animate-spin text-primary" />
      </div>
    );
  }

  if (!data) {
    return (
      <div className="flex flex-col items-center gap-2 px-4 py-10 text-center">
        <p className="text-sm text-muted-foreground">Market sentiment is unavailable right now.</p>
        <Button variant="outline" size="sm" onClick={() => refetch()} disabled={isFetching}>
          <RefreshCw className={`mr-2 h-3.5 w-3.5 ${isFetching ? 'animate-spin' : ''}`} /> Try again
        </Button>
      </div>
    );
  }

  const week = data.history.slice(0, 7).reverse();

  const gaugeColor = getGaugeColor(data.value);
  const label = getLabel(data.value);
  const maxVal = Math.max(...week.map(h => h.value));
  const minVal = Math.min(...week.map(h => h.value));
  const range = Math.max(maxVal - minVal, 1);

  return (
    <div className="@container overflow-hidden p-3 sm:p-4">
      <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="mb-1 flex items-center gap-1.5 text-[10px] font-semibold uppercase text-muted-foreground">
            <Activity className="h-3 w-3 text-primary" /> Live market mood
          </p>
          <h3 className="text-base font-semibold">
            Fear &amp; Greed Index
          </h3>
          <p className="mt-0.5 text-[11px] text-muted-foreground">Updated daily from broad crypto-market signals</p>
        </div>
        <div className="flex shrink-0 items-center gap-1.5 rounded-md border border-border bg-muted/40 px-2.5 py-1.5 text-xs font-semibold" style={{ color: gaugeColor }}>
          {data.value <= 40 ? <TrendingDown className="h-3.5 w-3.5" /> : data.value <= 60 ? <Minus className="h-3.5 w-3.5" /> : <TrendingUp className="h-3.5 w-3.5" />}
          {label}
        </div>
      </div>

      <div className="grid grid-cols-1 gap-3 @[640px]:grid-cols-[minmax(0,0.8fr)_minmax(0,1.2fr)]">
        <div className="flex flex-col items-center justify-center rounded-lg border border-border/60 bg-muted/20 px-4 py-5">
          <div className="relative h-[126px] w-full max-w-[238px]">
            <svg viewBox="0 0 220 126" className="h-full w-full overflow-visible font-mono" aria-label={`Market sentiment score ${data.value} out of 100`} role="img">
              {[
                { start: 0, end: 0.19, color: 'hsl(var(--sentiment-fear))' },
                { start: 0.21, end: 0.39, color: 'hsl(var(--sentiment-caution))' },
                { start: 0.41, end: 0.59, color: 'hsl(var(--muted-foreground))' },
                { start: 0.61, end: 0.79, color: 'hsl(var(--sentiment-greed))' },
                { start: 0.81, end: 1, color: 'hsl(var(--sentiment-extreme))' },
              ].map((seg, i) => {
                const startAngle = Math.PI + seg.start * Math.PI;
                const endAngle = Math.PI + seg.end * Math.PI;
                const x1 = 110 + 86 * Math.cos(startAngle);
                const y1 = 104 + 86 * Math.sin(startAngle);
                const x2 = 110 + 86 * Math.cos(endAngle);
                const y2 = 104 + 86 * Math.sin(endAngle);
                return (
                  <path
                    key={i}
                    d={`M ${x1} ${y1} A 86 86 0 0 1 ${x2} ${y2}`}
                    fill="none"
                    stroke={seg.color}
                    strokeWidth="14"
                    strokeLinecap="round"
                    opacity={data.value / 100 >= seg.start ? 1 : 0.22}
                  />
                );
              })}
              <motion.line
                x1="110"
                y1="104"
                stroke="hsl(var(--foreground))"
                strokeWidth="3"
                strokeLinecap="round"
                initial={{ x2: 45, y2: 104 }}
                animate={{
                  x2: 110 + 65 * Math.cos(Math.PI + (data.value / 100) * Math.PI),
                  y2: 104 + 65 * Math.sin(Math.PI + (data.value / 100) * Math.PI),
                }}
                transition={{ duration: 0.8, ease: 'easeOut' }}
              />
              <circle cx="110" cy="104" r="8" fill={gaugeColor} />
              <circle cx="110" cy="104" r="3" fill="hsl(var(--background))" />
              <text x="18" y="124" fontSize="9" fill="hsl(var(--muted-foreground))" fontWeight="600">0</text>
              <text x="188" y="124" fontSize="9" fill="hsl(var(--muted-foreground))" fontWeight="600">100</text>
              <text x="110" y="6" textAnchor="middle" fontSize="8" fill="hsl(var(--muted-foreground))" fontWeight="600">50</text>
            </svg>
          </div>
          <div className="-mt-1 flex items-baseline gap-1.5 font-mono">
            <motion.p className="text-4xl font-bold tabular-nums" style={{ color: gaugeColor }} initial={{ opacity: 0, scale: 0.8 }} animate={{ opacity: 1, scale: 1 }}>{data.value}</motion.p>
            <span className="text-[10px] uppercase text-muted-foreground">score</span>
          </div>
          <p className="mt-1 font-mono text-[10px] uppercase text-muted-foreground">Fear <span className="mx-1.5 text-border">•</span> Neutral <span className="mx-1.5 text-border">•</span> Greed</p>
          {analytics && (
            <div className="mt-2 flex flex-wrap items-center justify-center gap-x-3 gap-y-1">
              <span className={`flex items-center gap-0.5 text-[11px] font-medium ${getChangeClass(analytics.dailyChange)}`}>
                {analytics.dailyChange >= 0 ? <ArrowUpRight className="h-3 w-3" /> : <ArrowDownRight className="h-3 w-3" />}
                {analytics.dailyChange >= 0 ? '+' : ''}{analytics.dailyChange} 24h
              </span>
              <span className={`flex items-center gap-0.5 text-[11px] font-medium ${getChangeClass(analytics.weeklyChange)}`}>
                {analytics.weeklyChange >= 0 ? <ArrowUpRight className="h-3 w-3" /> : <ArrowDownRight className="h-3 w-3" />}
                {analytics.weeklyChange >= 0 ? '+' : ''}{analytics.weeklyChange} 7d
              </span>
            </div>
          )}
        </div>

        <div className="min-w-0 rounded-lg border border-border/60 bg-muted/20 p-3.5">
          {week.length > 1 && (
            <div>
              <div className="mb-3 flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
                <p className="text-xs font-medium">7-day momentum</p>
                <span className="whitespace-nowrap text-[10px] text-muted-foreground">Oldest → Today</span>
              </div>
              <div className="grid grid-cols-7 gap-1.5">
                {week.map((h, i) => {
                  const barHeight = ((h.value - minVal) / range) * 44 + 12;
                  const isToday = i === week.length - 1;
                  const date = entryDate(h.timestamp, week.length - 1 - i);
                  return (
                    <div key={h.timestamp || i} className="flex min-w-0 flex-col items-center gap-1.5" title={`${date.toLocaleDateString('en', { weekday: 'long', timeZone: 'UTC' })}: ${h.value}`}>
                      <div className="flex h-14 w-full items-end">
                        <motion.div
                          className="w-full rounded-sm"
                          style={{ backgroundColor: getGaugeColor(h.value), opacity: isToday ? 1 : 0.48 }}
                          initial={{ height: 0 }}
                          animate={{ height: barHeight }}
                          transition={{ delay: i * 0.05, type: 'spring', stiffness: 100 }}
                        />
                      </div>
                      <span className={`text-[10px] leading-none ${isToday ? 'font-semibold text-foreground' : 'text-muted-foreground'}`}>
                        {WEEKDAYS[date.getUTCDay()]}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {analytics && (
            <div className="mt-3 grid grid-cols-3 divide-x divide-border/60 border-t border-border/60 pt-3">
              {[['Average', analytics.avg], ['High', analytics.high], ['Low', analytics.low]].map(([name, value]) => (
                <div className="text-center" key={name}>
                  <p className="text-[9px] uppercase text-muted-foreground">{name}</p>
                  <p className="mt-0.5 text-sm font-bold" style={{ color: getGaugeColor(Number(value)) }}>{value}</p>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {analytics && (
        <div className="mt-4 rounded-lg border border-primary/20 bg-primary/5 p-3">
          <p className="mb-1 text-[10px] font-semibold uppercase text-primary">Market read</p>
          <p className="text-xs leading-relaxed text-muted-foreground">
            {getAnalysis(data.value, analytics.weeklyChange)}
          </p>
        </div>
      )}
    </div>
  );
}
