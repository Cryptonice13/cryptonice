import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { CheckCircle2, Circle, Loader2 } from 'lucide-react';

const STEPS = [
  { label: 'Fetching live market snapshot…', at: 0 },
  { label: 'Running technical indicators…', at: 6 },
  { label: 'Generating price outlook…', at: 14 },
];

/** Estimated progress for the single-response crypto-ai call. Holds on the last step until unmounted. */
export function AnalysisProgress() {
  const [elapsed, setElapsed] = useState(0);

  useEffect(() => {
    const start = Date.now();
    const timer = setInterval(() => setElapsed(Math.floor((Date.now() - start) / 1000)), 1000);
    return () => clearInterval(timer);
  }, []);

  const current = STEPS.reduce((idx, step, i) => (elapsed >= step.at ? i : idx), 0);
  const progress = Math.min(92, 8 + (elapsed / 30) * 84);

  return (
    <div className="w-full max-w-sm rounded-2xl bg-muted/50 px-3 py-3 sm:px-4" role="status" aria-live="polite">
      <ol className="space-y-2">
        {STEPS.map((step, i) => {
          const done = i < current;
          const active = i === current;
          return (
            <motion.li
              key={step.label}
              initial={false}
              animate={{ opacity: done || active ? 1 : 0.45 }}
              className="flex items-center gap-2 text-xs sm:text-sm"
            >
              {done ? (
                <CheckCircle2 className="h-4 w-4 shrink-0 text-primary" />
              ) : active ? (
                <Loader2 className="h-4 w-4 shrink-0 animate-spin text-primary" />
              ) : (
                <Circle className="h-4 w-4 shrink-0 text-muted-foreground" />
              )}
              <span className={active ? 'font-medium text-foreground animate-pulse' : 'text-muted-foreground'}>{step.label}</span>
            </motion.li>
          );
        })}
      </ol>
      <div className="mt-3 h-1 overflow-hidden rounded-full bg-background/60" aria-hidden="true">
        <motion.div
          className="h-full rounded-full bg-gradient-to-r from-primary to-accent"
          initial={{ width: '4%' }}
          animate={{ width: `${progress}%` }}
          transition={{ duration: 1, ease: 'linear' }}
        />
      </div>
      <p className="mt-2 flex justify-between gap-2 text-[10px] text-muted-foreground" aria-hidden="true">
        <span>{elapsed >= 40 ? 'Still working — this is taking longer than usual' : 'Estimated progress · usually 25–35s'}</span>
        <span className="font-mono">{elapsed}s</span>
      </p>
    </div>
  );
}
