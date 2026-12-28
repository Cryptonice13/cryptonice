import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route, Navigate, useLocation } from "react-router-dom";
import { AuthProvider } from "@/hooks/useAuth";
import { ProtectedRoute } from "@/components/ProtectedRoute";
import { WagmiProvider } from 'wagmi';
import { config } from '@/lib/wagmi';
import { queryClient } from '@/lib/queryClient';
import { lazy, Suspense, useEffect, type ReactNode } from 'react';
import { useWalletStore } from '@/state/walletStore';
import Index from "./pages/Index";
import Login from "./pages/Login";
import Privacy from "./pages/Privacy";
import Terms from "./pages/Terms";
import FloatingChatButton from "./components/FloatingChatButton";

const Alerts = lazy(() => import("./pages/Alerts"));
const UserProfile = lazy(() => import("./pages/UserProfile"));
const Settings = lazy(() => import("./pages/Settings"));
const AIInsights = lazy(() => import("./pages/AIInsights"));
const Chat = lazy(() => import("./pages/Chat"));
const Analysis = lazy(() => import("./pages/Analysis"));
const Credits = lazy(() => import("./pages/Credits"));
const ResetPassword = lazy(() => import("./pages/ResetPassword"));
const Community = lazy(() => import("./pages/Community"));
const Realtime = lazy(() => import("./pages/Realtime"));

const WalletInitializer = () => {
  const initialize = useWalletStore(state => state.initialize);
  
  useEffect(() => {
    initialize();
  }, [initialize]);
  
  return null;
};

const ScrollManager = () => {
  const { pathname, hash } = useLocation();

  useEffect(() => {
    if (hash) {
      const frame = requestAnimationFrame(() => {
        document.getElementById(hash.slice(1))?.scrollIntoView({ behavior: 'smooth' });
      });
      return () => cancelAnimationFrame(frame);
    }
    window.scrollTo(0, 0);
  }, [pathname, hash]);

  return null;
};

const PageFallback = () => (
  <div className="min-h-screen bg-background flex items-center justify-center" role="status" aria-label="Loading page">
    <div className="w-8 h-8 border-2 border-primary border-t-transparent rounded-full animate-spin" />
  </div>
);

const protect = (page: ReactNode) => <ProtectedRoute>{page}</ProtectedRoute>;

const App = () => (
  <WagmiProvider config={config}>
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <TooltipProvider>
          <div className="min-h-screen bg-background">
            <Toaster />
            <Sonner />
            <WalletInitializer />
            <BrowserRouter>
              <ScrollManager />
              <Suspense fallback={<PageFallback />}>
                <Routes>
                  <Route path="/" element={<Index />} />
                  <Route path="/login" element={<Login />} />
                  <Route path="/privacy" element={<Privacy />} />
                  <Route path="/terms" element={<Terms />} />
                  <Route path="/reset-password" element={<ResetPassword />} />
                  <Route path="/dashboard" element={<Navigate to="/chat" replace />} />
                  <Route path="/home" element={<Navigate to="/chat" replace />} />
                  <Route path="/portfolio" element={<Navigate to="/chat" replace />} />
                  <Route path="/safety" element={<Navigate to="/chat?tab=markets" replace />} />
                  <Route path="/markets" element={<Navigate to="/chat?tab=markets" replace />} />
                  <Route path="/realtime" element={protect(<Realtime />)} />
                  <Route path="/auto-trader" element={<Navigate to="/chat" replace />} />
                  <Route path="/strategy" element={<Navigate to="/chat?tab=strategy" replace />} />
                  <Route path="/alerts" element={protect(<Alerts />)} />
                  <Route path="/insights" element={protect(<AIInsights />)} />
                  <Route path="/analysis/:assetId" element={protect(<Analysis />)} />
                  <Route path="/chat" element={protect(<Chat />)} />
                  <Route path="/profile" element={protect(<UserProfile />)} />
                  <Route path="/settings" element={protect(<Settings />)} />
                  <Route path="/credits" element={protect(<Credits />)} />
                  <Route path="/community" element={protect(<Community />)} />
                  <Route path="*" element={<Navigate to="/" replace />} />
                </Routes>
              </Suspense>
              <FloatingChatButton />
            </BrowserRouter>
          </div>
        </TooltipProvider>
      </AuthProvider>
    </QueryClientProvider>
  </WagmiProvider>
);

export default App;
