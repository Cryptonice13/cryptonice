import { Fragment, useState } from 'react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Trash2, ChevronDown, History } from 'lucide-react';
import { Strategy } from '@/hooks/useStrategyBuilder';
import { formatPrice } from '@/lib/format';
import { cn } from '@/lib/utils';
import { format } from 'date-fns';

interface StrategyTableProps {
  strategies: Strategy[];
  isLoading: boolean;
  onDelete: (id: string) => void;
  onSelect: (strategy: Strategy) => void;
}

const signalColors: Record<string, string> = {
  BUY: 'bg-green-500/15 text-green-400 border-green-500/30',
  SELL: 'bg-red-500/15 text-red-400 border-red-500/30',
  HOLD: 'bg-yellow-500/15 text-yellow-400 border-yellow-500/30',
};

const statusColors: Record<string, string> = {
  active: 'bg-primary/15 text-primary border-primary/30',
  completed: 'bg-muted text-muted-foreground',
  cancelled: 'bg-destructive/15 text-destructive border-destructive/30',
};

const pct = (v: number | null) => (v == null ? '—' : `${v}%`);
const price = (v: number | null) => (v == null ? '—' : formatPrice(Number(v)));
const typeLabel = (t: string) => (t || '').replace(/_/g, ' ');
const dateLabel = (d: string) => format(new Date(d), 'MMM d, HH:mm');

function SignalBadge({ signal }: { signal: string }) {
  return <Badge variant="outline" className={cn('text-[10px]', signalColors[signal])}>{signal}</Badge>;
}

function StatusBadge({ status }: { status: string }) {
  return <Badge variant="outline" className={cn('text-[10px] capitalize', statusColors[status])}>{status}</Badge>;
}

function Details({ s }: { s: Strategy }) {
  const levels = [
    ['Entry', price(s.entry_price)],
    ['Stop loss', price(s.stop_loss)],
    ['Take profit', s.take_profits?.length ? s.take_profits.map((t) => price(t)).join(', ') : '—'],
    ['Risk/reward', s.risk_reward == null ? '—' : String(s.risk_reward)],
  ];
  return (
    <div className="space-y-2 text-xs">
      <dl className="grid grid-cols-2 gap-2 @[480px]:grid-cols-4">
        {levels.map(([label, value]) => (
          <div key={label} className="min-w-0 rounded-md bg-muted/40 p-2">
            <dt className="text-[10px] text-muted-foreground">{label}</dt>
            <dd className="mt-0.5 break-words font-mono">{value}</dd>
          </div>
        ))}
      </dl>
      {s.reasoning && <p className="leading-relaxed text-muted-foreground">{s.reasoning}</p>}
    </div>
  );
}

export default function StrategyTable({ strategies, isLoading, onDelete, onSelect }: StrategyTableProps) {
  const [expandedId, setExpandedId] = useState<string | null>(null);

  const toggle = (s: Strategy) => {
    setExpandedId((id) => (id === s.id ? null : s.id));
    onSelect(s);
  };

  const deleteButton = (s: Strategy) => (
    <Button
      variant="ghost"
      size="icon"
      className="h-7 w-7 shrink-0 text-muted-foreground hover:text-destructive"
      aria-label={`Delete ${s.strategy_name}`}
      onClick={(e) => { e.stopPropagation(); onDelete(s.id); }}
    >
      <Trash2 className="w-3.5 h-3.5" />
    </Button>
  );

  if (strategies.length === 0 && !isLoading) {
    return (
      <Card className="border-border/50 bg-card/80">
        <CardContent className="py-12 text-center">
          <History className="w-10 h-10 mx-auto mb-3 text-muted-foreground/50" />
          <p className="text-muted-foreground">No strategies yet. Generate your first AI strategy above.</p>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="@container border-border/50 bg-card/80">
      <CardHeader className="p-4 pb-3">
        <CardTitle className="text-base flex items-center gap-2">
          <History className="w-5 h-5 text-primary" />
          Strategy History
          <Badge variant="secondary" className="ml-auto">{strategies.length}</Badge>
        </CardTitle>
      </CardHeader>
      <CardContent className="p-0">
        {isLoading && strategies.length === 0 ? (
          <div className="space-y-2 px-4 pb-4">
            {Array.from({ length: 3 }, (_, i) => <Skeleton key={i} className="h-16 w-full" />)}
          </div>
        ) : (
          <>
            {/* Compact list for narrow panels */}
            <ul className="space-y-2 px-3 pb-3 @[520px]:hidden">
              {strategies.map((s) => {
                const open = expandedId === s.id;
                return (
                  <li key={s.id} className="rounded-lg border border-border/50 bg-background/40">
                    <div className="flex items-start gap-1 p-3">
                      <button type="button" onClick={() => toggle(s)} aria-expanded={open} className="min-w-0 flex-1 text-left">
                        <span className="flex items-start gap-2">
                          <span className="min-w-0 flex-1 break-words text-sm font-medium leading-snug">{s.strategy_name}</span>
                          <ChevronDown className={cn('mt-0.5 h-4 w-4 shrink-0 text-muted-foreground transition-transform', open && 'rotate-180')} />
                        </span>
                        <span className="mt-2 flex flex-wrap items-center gap-1.5">
                          <span className="font-mono text-xs font-semibold">{s.asset_symbol}</span>
                          <SignalBadge signal={s.signal} />
                          <StatusBadge status={s.status} />
                          <span className="text-xs capitalize text-muted-foreground">{typeLabel(s.strategy_type)}</span>
                        </span>
                        <span className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-[11px] text-muted-foreground">
                          <span>Confidence <span className="font-mono text-foreground">{pct(s.confidence)}</span></span>
                          <span>Win rate <span className="font-mono text-foreground">{pct(s.win_rate)}</span></span>
                          <span>{dateLabel(s.created_at)}</span>
                        </span>
                      </button>
                      {deleteButton(s)}
                    </div>
                    {open && <div className="border-t border-border/40 p-3"><Details s={s} /></div>}
                  </li>
                );
              })}
            </ul>

            {/* Full table on wide containers */}
            <div className="hidden @[520px]:block">
              <Table className="[&_td]:px-2 [&_th]:px-2 [&_td:first-child]:pl-4 [&_th:first-child]:pl-4">
                <TableHeader>
                  <TableRow className="border-border/50">
                    <TableHead className="text-xs">Strategy</TableHead>
                    <TableHead className="text-xs">Signal</TableHead>
                    <TableHead className="text-xs">Conf.</TableHead>
                    <TableHead className="text-xs">Win</TableHead>
                    <TableHead className="text-xs">Date</TableHead>
                    <TableHead className="text-xs">Status</TableHead>
                    <TableHead className="w-10"><span className="sr-only">Actions</span></TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {strategies.map((s) => {
                    const open = expandedId === s.id;
                    return (
                      <Fragment key={s.id}>
                        <TableRow className="border-border/30 cursor-pointer hover:bg-muted/30 transition-colors" onClick={() => toggle(s)}>
                          <TableCell className="w-full break-words">
                            <button type="button" aria-expanded={open} className="text-left text-sm font-medium leading-snug">{s.strategy_name}</button>
                            <p className="mt-0.5 text-[11px] text-muted-foreground">
                              <span className="font-mono font-semibold text-foreground">{s.asset_symbol}</span> · <span className="capitalize">{typeLabel(s.strategy_type)}</span>
                            </p>
                          </TableCell>
                          <TableCell><SignalBadge signal={s.signal} /></TableCell>
                          <TableCell className="text-xs font-mono">{pct(s.confidence)}</TableCell>
                          <TableCell className="text-xs font-mono">{pct(s.win_rate)}</TableCell>
                          <TableCell className="whitespace-nowrap text-xs text-muted-foreground" title={dateLabel(s.created_at)}>{format(new Date(s.created_at), 'MMM d')}</TableCell>
                          <TableCell><StatusBadge status={s.status} /></TableCell>
                          <TableCell>{deleteButton(s)}</TableCell>
                        </TableRow>
                        {open && (
                          <TableRow className="border-border/30 hover:bg-transparent">
                            <TableCell colSpan={7}><Details s={s} /></TableCell>
                          </TableRow>
                        )}
                      </Fragment>
                    );
                  })}
                </TableBody>
              </Table>
            </div>
          </>
        )}
      </CardContent>
    </Card>
  );
}
