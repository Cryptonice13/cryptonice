import { motion } from "framer-motion";
import { ArrowRight, Brain, TrendingUp, Shield, BarChart3, Bot, ChevronDown, Check, LineChart, Bell, UserPlus, Cpu, FlaskConical } from "lucide-react";
import brandLogo from "@/assets/cryptonice-logo.png";
import { Button } from "@/components/ui/button";
import { Link, useNavigate } from "react-router-dom";
import { useEffect, useState } from "react";
import Navigation from "@/components/Navigation";
import Footer from "@/components/Footer";
import MarketPreview from "@/components/landing/MarketPreview";
import SampleSignalPreview from "@/components/landing/SampleSignalPreview";
import ContactSalesDialog from "@/components/landing/ContactSalesDialog";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { useAuth } from "@/hooks/useAuth";
import { DEFAULT_AUTH_REDIRECT, loginPath } from "@/lib/redirect";

const cryptoIcons = [
  { symbol: "BTC", color: "#F7931A" },
  { symbol: "ETH", color: "#627EEA" },
  { symbol: "SOL", color: "#9945FF" },
  { symbol: "ADA", color: "#0033AD" },
  { symbol: "AVAX", color: "#E84142" },
];

const capabilities = [
  { title: "Real-time CoinGecko data", description: "Live prices, volume, and market cap for the top 50 crypto assets.", icon: LineChart },
  { title: "Multi-indicator technical analysis", description: "Momentum, trend, and support and resistance context for each asset.", icon: BarChart3 },
  { title: "Read-only portfolio intelligence", description: "Analysis of your saved holdings without access to your funds.", icon: Shield },
  { title: "Strategy & paper trading", description: "Generate strategies, backtest them, and simulate trades on paper.", icon: FlaskConical },
];

const steps = [
  {
    step: "01",
    title: "Create an Account",
    description: "Sign up with email or Google and receive free starter credits. Connecting a wallet is optional.",
    icon: UserPlus,
  },
  {
    step: "02",
    title: "Ask the AI Agent",
    description: "Request a market snapshot, technical analysis, price outlook, or trading signal in plain language.",
    icon: Brain,
  },
  {
    step: "03",
    title: "Test Your Ideas",
    description: "Turn insights into strategies, backtest them on historical data, and try them with paper trading.",
    icon: TrendingUp,
  },
];

const faqs = [
  {
    question: "How does the AI analyze crypto markets?",
    answer: "CryptoNice pulls live market data from CoinGecko and news headlines from CryptoCompare. An AI model then uses analysis tools for price momentum, technical indicators, fundamentals, and your saved portfolio to explain what it finds.",
  },
  {
    question: "What kind of trading signals do you provide?",
    answer: "Signals are labeled BUY, SELL, or HOLD and include an entry range, a stop-loss level, and take-profit targets, along with the reasoning behind them.",
  },
  {
    question: "How reliable are the AI predictions?",
    answer: "Price outlooks and signals are estimates based on recent market data. They can be wrong, and CryptoNice does not guarantee any level of accuracy. Treat them as one input for your own research.",
  },
  {
    question: "How is read-only portfolio analysis different from the strategy features?",
    answer: "Connecting a wallet only shares your public address, and portfolio analysis only reads the holdings saved in your CryptoNice account. The strategy features go a step further: you can generate strategies, backtest them on historical prices, and activate them so they open and close positions in a simulated paper-trading account when you run a tick. None of these features places real trades or moves funds from your wallet.",
  },
  {
    question: "Is my wallet information secure?",
    answer: "CryptoNice never asks for your private keys or recovery phrase. Wallet connection is optional and is used only to identify your public address.",
  },
  {
    question: "What cryptocurrencies do you analyze?",
    answer: "The workspace covers the top 50 cryptocurrencies by market cap on CoinGecko, including Bitcoin, Ethereum, and Solana.",
  },
  {
    question: "How do credits work?",
    answer: "Each AI request uses a small number of credits, for example 3 credits for an agent chat message. New accounts start with 100 free credits and receive 10 more each day they sign in. You can add more with one-time credit packs.",
  },
];

const features = [
  { title: "Portfolio Analysis", description: "Allocation, concentration, and risk insights for your saved holdings", icon: BarChart3 },
  { title: "Market Outlooks", description: "Short and medium-term price outlooks with support and resistance levels", icon: LineChart },
  { title: "Trading Signals", description: "BUY/SELL/HOLD signals with entry, stop-loss, and take-profit levels", icon: TrendingUp },
  { title: "Price Alerts", description: "In-app alerts when assets reach your target prices or conditions", icon: Bell },
];

const plans = [
  {
    name: "Free",
    price: "$0",
    unit: "",
    credits: "100 starter credits",
    features: ["10 bonus credits each day you sign in", "Live market data and watchlist", "Access to all AI analysis tools", "Strategy builder and paper trading"],
    cta: "Start for free",
    to: "/login?mode=signup",
  },
  {
    name: "Basic",
    price: "$5",
    unit: "one-time",
    credits: "150 credits",
    features: ["Everything in Free", "150 additional AI credits", "About 50 agent chat messages"],
    cta: "Get Basic credits",
    to: loginPath("/credits"),
  },
  {
    name: "Pro",
    price: "$25",
    unit: "one-time",
    credits: "800 credits",
    features: ["Everything in Free", "800 additional AI credits", "About 260 agent chat messages"],
    cta: "Get Pro credits",
    to: loginPath("/credits"),
    featured: true,
  },
  {
    name: "Enterprise",
    price: "$100",
    unit: "one-time",
    credits: "3,500 credits",
    features: ["Everything in Free", "3,500 additional AI credits", "Lowest cost per credit"],
    cta: "Contact Sales",
    to: null,
  },
];

const heading = "text-3xl sm:text-4xl md:text-5xl font-bold";

const Index = () => {
  const navigate = useNavigate();
  const { user, loading } = useAuth();
  const [contactOpen, setContactOpen] = useState(false);

  useEffect(() => {
    if (!loading && user) {
      navigate(DEFAULT_AUTH_REDIRECT, { replace: true });
    }
  }, [user, loading, navigate]);

  return (
    <div id="top" className="min-h-screen bg-background text-foreground overflow-x-clip">
      <Navigation />

      <main>
        {/* Hero Section */}
        <section className="relative min-h-screen flex items-center justify-center pt-28 pb-24 grid-pattern">
          <div className="radial-gradient-overlay absolute inset-0" />

          <div className="absolute inset-0 overflow-hidden">
            <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-primary/10 rounded-full blur-3xl animate-pulse-glow" />
            <div className="absolute bottom-1/4 right-1/4 w-96 h-96 bg-accent/10 rounded-full blur-3xl animate-pulse-glow" style={{ animationDelay: "1.5s" }} />
          </div>

          <div className="container px-4 relative z-10">
            <div className="grid lg:grid-cols-2 gap-12 items-center">
              <motion.div
                initial={{ opacity: 0, y: 24 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.7 }}
                className="text-left"
              >
                <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full glass mb-6">
                  <span className="w-2 h-2 bg-primary rounded-full animate-pulse" />
                  <span className="text-sm font-medium text-muted-foreground">AI-Powered Analysis</span>
                </div>

                <h1 className="text-4xl sm:text-5xl md:text-6xl lg:text-7xl font-bold leading-tight mb-6">
                  Your <span className="text-gradient">AI Crypto</span>
                  <br />
                  Advisor & <span className="text-muted-foreground">Analyzer</span>
                </h1>

                <p className="text-lg sm:text-xl text-muted-foreground mb-8 max-w-xl">
                  Real-time CoinGecko & multi-indicator technical analysis, with read-only portfolio & strategy intelligence in one AI workspace.
                </p>

                <div className="flex flex-wrap gap-3 sm:gap-4">
                  <Button asChild size="lg" className="button-gradient text-base sm:text-lg px-6 sm:px-8 py-6 h-auto">
                    <Link to="/login">
                      <Bot className="mr-2 h-5 w-5" />
                      Start AI Analysis
                    </Link>
                  </Button>
                  <Button asChild size="lg" variant="outline" className="text-base sm:text-lg px-6 sm:px-8 py-6 h-auto border-border/50 hover:bg-secondary">
                    <a
                      href="#market-preview"
                      onClick={(e) => {
                        e.preventDefault();
                        document.getElementById("market-preview")?.scrollIntoView({ behavior: "smooth" });
                      }}
                    >
                      View Markets
                      <ArrowRight className="ml-2 h-5 w-5" />
                    </a>
                  </Button>
                </div>

                <div className="flex flex-wrap items-center gap-x-6 gap-y-3 mt-10 pt-8 border-t border-border/30">
                  <div className="flex items-center gap-2">
                    <Shield className="h-5 w-5 text-primary" />
                    <span className="text-sm text-muted-foreground">Read-Only Access</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <Cpu className="h-5 w-5 text-primary" />
                    <span className="text-sm text-muted-foreground">Paper Trading Only</span>
                  </div>
                </div>
              </motion.div>

              <motion.div
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ duration: 0.8, delay: 0.2 }}
                className="relative h-[500px] hidden lg:flex items-center justify-center"
                aria-hidden="true"
              >
                <div className="absolute w-[300px] h-[300px] rounded-full border border-border/40" />
                <div className="absolute w-[400px] h-[400px] rounded-full border border-border/20" />

                <div className="absolute w-40 h-40 rounded-2xl glass glow-primary flex items-center justify-center animate-float">
                  <img src={brandLogo} alt="" className="w-24 h-24 rounded-xl" />
                </div>

                {cryptoIcons.map((token, index) => (
                  <div
                    key={token.symbol}
                    className="absolute w-14 h-14 rounded-full flex items-center justify-center shadow-lg"
                    style={{
                      animation: "orbit 30s linear infinite",
                      animationDelay: `${-(index * 30) / cryptoIcons.length}s`,
                      backgroundColor: token.color,
                    }}
                  >
                    <span className="text-white font-bold text-xs">{token.symbol}</span>
                  </div>
                ))}
              </motion.div>
            </div>
          </div>

          <div className="absolute bottom-6 left-1/2 -translate-x-1/2" aria-hidden="true">
            <ChevronDown className="w-8 h-8 text-muted-foreground animate-bounce" />
          </div>
        </section>

        {/* Capabilities */}
        <section className="py-16 border-y border-border/30 bg-card/50">
          <div className="container px-4">
            <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-8">
              {capabilities.map((item, index) => (
                <motion.div
                  key={item.title}
                  initial={{ opacity: 0, y: 20 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  transition={{ delay: index * 0.08 }}
                  viewport={{ once: true }}
                  className="text-center"
                >
                  <item.icon className="w-8 h-8 text-primary mx-auto mb-4" />
                  <h2 className="text-lg font-semibold mb-2">{item.title}</h2>
                  <p className="text-sm text-muted-foreground">{item.description}</p>
                </motion.div>
              ))}
            </div>
          </div>
        </section>

        {/* Features Section */}
        <section id="features" className="py-20 sm:py-24 relative">
          <div className="container px-4">
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              className="text-center mb-12 sm:mb-16"
            >
              <h2 className={`${heading} mb-4`}>
                AI-Powered <span className="text-gradient">Features</span>
              </h2>
              <p className="text-lg sm:text-xl text-muted-foreground max-w-2xl mx-auto">
                The tools you need to research crypto markets with more context.
              </p>
            </motion.div>

            <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-6">
              {features.map((feature, index) => (
                <motion.div
                  key={feature.title}
                  initial={{ opacity: 0, y: 30 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  transition={{ delay: index * 0.1 }}
                  viewport={{ once: true }}
                >
                  <div className="glass rounded-2xl p-6 h-full transition-all duration-300 hover:bg-white/10 gradient-border">
                    <div className="w-14 h-14 rounded-xl bg-gradient-to-br from-primary/20 to-accent/20 flex items-center justify-center mb-4">
                      <feature.icon className="w-7 h-7 text-primary" />
                    </div>
                    <h3 className="text-xl font-bold mb-2">{feature.title}</h3>
                    <p className="text-muted-foreground">{feature.description}</p>
                  </div>
                </motion.div>
              ))}
            </div>
          </div>
        </section>

        <MarketPreview />

        {/* How It Works */}
        <section id="how-it-works" className="py-20 sm:py-24 bg-card/30 relative overflow-hidden">
          <div className="absolute inset-0 grid-pattern opacity-50" />
          <div className="container px-4 relative z-10">
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              className="text-center mb-12 sm:mb-16"
            >
              <h2 className={`${heading} mb-4`}>
                How It <span className="text-gradient">Works</span>
              </h2>
              <p className="text-lg sm:text-xl text-muted-foreground max-w-2xl mx-auto">
                Get started with AI-powered crypto analysis in three simple steps.
              </p>
            </motion.div>

            <div className="grid md:grid-cols-3 gap-8">
              {steps.map((step, index) => (
                <motion.div
                  key={step.step}
                  initial={{ opacity: 0, y: 30 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  transition={{ delay: index * 0.15 }}
                  viewport={{ once: true }}
                >
                  <div className="glass rounded-2xl p-8 h-full transition-all duration-300 hover:bg-white/10 gradient-border">
                    <div className="font-mono text-5xl font-bold text-gradient opacity-40 mb-4">{step.step}</div>
                    <div className="w-16 h-16 rounded-xl bg-gradient-to-br from-primary/20 to-accent/20 flex items-center justify-center mb-6">
                      <step.icon className="w-8 h-8 text-primary" />
                    </div>
                    <h3 className="text-2xl font-bold mb-3">{step.title}</h3>
                    <p className="text-muted-foreground">{step.description}</p>
                  </div>
                </motion.div>
              ))}
            </div>
          </div>
        </section>

        {/* Signals */}
        <section id="signals" className="py-20 sm:py-24 relative overflow-hidden">
          <div className="container px-4 relative z-10">
            <div className="grid lg:grid-cols-2 gap-12 lg:gap-16 items-center">
              <motion.div initial={{ opacity: 0, y: 24 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }}>
                <h2 className={`${heading} mb-6`}>
                  AI <span className="text-gradient">Trading Signals</span>
                </h2>
                <p className="text-lg sm:text-xl text-muted-foreground mb-8">
                  Ask for a buy, sell, or hold signal grounded in current market prices and recent momentum.
                </p>

                <div className="space-y-4 mb-8">
                  {[
                    "Entry range and exit targets",
                    "Risk/reward context",
                    "Stop-loss and take-profit levels",
                    "Reasoning behind every signal",
                  ].map((feature) => (
                    <div key={feature} className="flex items-center gap-3">
                      <div className="w-6 h-6 shrink-0 rounded-full bg-primary/20 flex items-center justify-center">
                        <Check className="w-4 h-4 text-primary" />
                      </div>
                      <span>{feature}</span>
                    </div>
                  ))}
                </div>

                <Button asChild size="lg" className="button-gradient">
                  <Link to={loginPath("/chat?tab=markets")}>
                    <TrendingUp className="mr-2 h-5 w-5" />
                    Generate a Signal
                  </Link>
                </Button>
              </motion.div>

              <motion.div initial={{ opacity: 0, y: 24 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} className="min-w-0">
                <SampleSignalPreview />
              </motion.div>
            </div>
          </div>
        </section>

        {/* Pricing Section */}
        <section id="pricing" className="py-20 sm:py-24 bg-card/30">
          <div className="container px-4">
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              className="text-center mb-12 sm:mb-16"
            >
              <h2 className={`${heading} mb-4`}>
                Simple <span className="text-gradient">Pricing</span>
              </h2>
              <p className="text-lg sm:text-xl text-muted-foreground max-w-2xl mx-auto">
                Start for free and add one-time credit packs when you need more AI analysis.
              </p>
            </motion.div>

            <div className="grid sm:grid-cols-2 xl:grid-cols-4 gap-6 max-w-6xl mx-auto">
              {plans.map((plan, index) => (
                <motion.div
                  key={plan.name}
                  initial={{ opacity: 0, y: 30 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  transition={{ delay: index * 0.08 }}
                  viewport={{ once: true }}
                  className={`glass rounded-2xl p-6 sm:p-7 flex flex-col relative ${plan.featured ? "glow-primary" : ""}`}
                >
                  {plan.featured && (
                    <div className="absolute -top-3 left-1/2 -translate-x-1/2 px-4 py-1 rounded-full bg-primary text-primary-foreground text-xs font-bold whitespace-nowrap">
                      Recommended
                    </div>
                  )}
                  <h3 className="text-2xl font-bold mb-2">{plan.name}</h3>
                  <div className="text-4xl font-bold mb-1">
                    {plan.price}
                    {plan.unit && <span className="ml-2 text-sm font-medium text-muted-foreground">{plan.unit}</span>}
                  </div>
                  <p className="text-sm font-medium text-primary mb-6">{plan.credits}</p>
                  <ul className="space-y-3 mb-8 flex-1">
                    {plan.features.map((feature) => (
                      <li key={feature} className="flex items-start gap-2 text-sm">
                        <Check className="w-4 h-4 mt-0.5 shrink-0 text-primary" />
                        <span>{feature}</span>
                      </li>
                    ))}
                  </ul>
                  {plan.to ? (
                    <Button asChild variant={plan.featured ? "default" : "outline"} className={`w-full ${plan.featured ? "button-gradient" : ""}`}>
                      <Link to={plan.to}>{plan.cta}</Link>
                    </Button>
                  ) : (
                    <Button variant="outline" className="w-full" onClick={() => setContactOpen(true)}>
                      {plan.cta}
                    </Button>
                  )}
                </motion.div>
              ))}
            </div>

            <p className="mt-10 text-center text-sm text-muted-foreground">
              For informational purposes only — not financial advice
            </p>
          </div>
        </section>

        {/* FAQ Section */}
        <section id="faq" className="py-20 sm:py-24">
          <div className="container px-4">
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              className="text-center mb-12 sm:mb-16"
            >
              <h2 className={`${heading} mb-4`}>
                Frequently Asked <span className="text-gradient">Questions</span>
              </h2>
            </motion.div>

            <div className="max-w-3xl mx-auto">
              <Accordion type="single" collapsible className="space-y-4">
                {faqs.map((faq, index) => (
                  <AccordionItem key={faq.question} value={`item-${index}`} className="glass rounded-xl px-5 sm:px-6 border-none">
                    <AccordionTrigger className="text-left hover:no-underline py-5 gap-4">{faq.question}</AccordionTrigger>
                    <AccordionContent className="text-muted-foreground pb-6 leading-relaxed">{faq.answer}</AccordionContent>
                  </AccordionItem>
                ))}
              </Accordion>
            </div>
          </div>
        </section>

        {/* CTA Section */}
        <section className="py-12 sm:py-20">
          <div className="container px-4">
            <motion.div
              initial={{ opacity: 0, y: 30 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              className="glass rounded-3xl px-6 py-12 md:p-16 text-center relative overflow-hidden"
            >
              <div className="absolute inset-0 bg-gradient-to-r from-primary/10 to-accent/10" />
              <div className="relative z-10">
                <h2 className={`${heading} mb-6`}>
                  Ready to Research <span className="text-gradient">Smarter?</span>
                </h2>
                <p className="text-lg sm:text-xl text-muted-foreground mb-8 max-w-2xl mx-auto">
                  Create a free CryptoNice account and start with 100 AI credits.
                </p>
                <Button asChild size="lg" className="button-gradient text-base sm:text-lg px-8 sm:px-10 py-6 h-auto">
                  <Link to="/login?mode=signup">
                    <Bot className="mr-2 h-5 w-5" />
                    Start AI Analysis Free
                  </Link>
                </Button>
              </div>
            </motion.div>
          </div>
        </section>
      </main>

      <Footer />
      <ContactSalesDialog open={contactOpen} onOpenChange={setContactOpen} />
    </div>
  );
};

export default Index;
