import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, AlertTriangle } from 'lucide-react';
import brandLogo from '@/assets/cryptonice-logo.png';
import Footer from '@/components/Footer';

export const MARKET_DISCLAIMER =
  'CryptoNice content, including AI-generated analysis, signals, price outlooks, and market data, is for informational purposes only and is not financial, investment, tax, or legal advice. Market data comes from third-party providers and may be delayed, incomplete, or inaccurate. Crypto assets are volatile and you can lose some or all of your investment. Make your own decisions and consult a qualified professional where appropriate.';

export function LegalSection({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="space-y-3">
      <h2 className="text-xl font-semibold text-foreground">{title}</h2>
      <div className="space-y-3 leading-relaxed text-foreground/75 [&_ul]:list-disc [&_ul]:space-y-2 [&_ul]:pl-5 [&_strong]:text-foreground [&_a]:text-primary [&_a]:underline-offset-4 hover:[&_a]:underline">
        {children}
      </div>
    </section>
  );
}

export default function LegalPage({ title, intro, children }: { title: string; intro: string; children: ReactNode }) {
  return (
    <div className="min-h-screen bg-background text-foreground">
      <header className="border-b border-border/50">
        <div className="container flex h-16 items-center justify-between gap-4 px-4">
          <Link to="/" className="flex items-center gap-2">
            <img src={brandLogo} alt="" className="h-7 w-7 rounded-md" />
            <span className="font-display font-bold">CryptoNice</span>
          </Link>
          <Link to="/" className="flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground">
            <ArrowLeft className="h-4 w-4" /> Back to home
          </Link>
        </div>
      </header>
      <main className="mx-auto max-w-3xl px-4 py-12 sm:py-16">
        <h1 className="text-3xl font-bold sm:text-4xl">{title}</h1>
        <p className="mt-4 text-lg leading-relaxed text-muted-foreground">{intro}</p>
        <div className="mt-8 flex gap-3 rounded-xl border border-primary/25 bg-primary/5 p-4 text-sm leading-relaxed text-foreground/80">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
          <p>{MARKET_DISCLAIMER}</p>
        </div>
        <div className="mt-10 space-y-10">{children}</div>
      </main>
      <Footer />
    </div>
  );
}
