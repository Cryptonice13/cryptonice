import { Link, NavLink, useNavigate } from 'react-router-dom';
import { useAccount, useConnect, useDisconnect } from 'wagmi';
import { injected } from 'wagmi/connectors';
import { handleMobileDeepLink, hasInjectedProvider } from '@/lib/walletConnect';
import { Wallet, Settings, User, LogOut, Brain, Zap, Bell } from 'lucide-react';
import brandLogo from '@/assets/cryptonice-logo.png';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { useToast } from '@/hooks/use-toast';
import { useCredits } from '@/hooks/useCredits';

interface AppHeaderProps {
  activePage?: 'dashboard' | 'portfolio' | 'markets' | 'alerts' | 'strategy' | 'community';
  rightContent?: React.ReactNode;
}

const navItems = [
  { key: 'chat', label: 'Chat', path: '/chat?tab=agent' },
  { key: 'realtime', label: 'Realtime Market', path: '/realtime' },
  { key: 'community', label: 'Community', path: '/community' },
] as const;

export default function AppHeader({ rightContent }: AppHeaderProps) {
  const navigate = useNavigate();
  const { toast } = useToast();
  const { address, isConnected } = useAccount();
  const { connectAsync } = useConnect();
  const { disconnect } = useDisconnect();
  const { balance } = useCredits();

  const handleConnect = async () => {
    if (handleMobileDeepLink()) return;
    if (!hasInjectedProvider()) {
      toast({
        title: 'No Wallet Found',
        description: 'Please install MetaMask or use a Web3-enabled browser.',
        variant: 'destructive',
      });
      return;
    }
    try {
      await connectAsync({ connector: injected() });
      toast({ title: 'Wallet Connected', description: 'Your wallet has been connected successfully.' });
    } catch (error) {
      console.error('Wallet connection error:', error);
      toast({
        title: 'Connection Failed',
        description: (error as Error)?.message || 'Failed to connect wallet. Please try again.',
        variant: 'destructive',
      });
    }
  };

  const formatAddress = (addr: string) => `${addr.slice(0, 6)}...${addr.slice(-4)}`;

  return (
    <header className="fixed top-0 left-0 right-0 z-50 glass-card border-b border-border/50 safe-area-top">
      <div className="px-3 sm:px-4 py-2 flex items-center justify-between">
        <Link to="/chat?tab=agent" className="flex items-center gap-2 shrink-0" aria-label="CryptoNice">
          <img src={brandLogo} alt="" className="w-8 h-8 rounded-lg" />
          <span className="font-display text-lg font-bold gradient-text hidden sm:block">CryptoNice</span>
        </Link>

        <nav aria-label="Main menu" className="hidden lg:flex items-center gap-6 absolute left-1/2 -translate-x-1/2">
          {navItems.map((item) => (
            <NavLink
              key={item.key}
              to={item.path}
              className={({ isActive }) => `text-sm font-medium transition-colors ${
                isActive ? 'text-primary' : 'text-muted-foreground hover:text-foreground'
              }`}
            >
              {item.label}
            </NavLink>
          ))}
        </nav>

        <div className="flex items-center gap-1 sm:gap-2">
          {rightContent}

          {/* Credit Balance */}
          <Button
            variant="ghost"
            size="sm"
            onClick={() => navigate('/credits')}
            aria-label={`AI credits: ${balance ?? 'loading'}`}
            className="h-8 px-2 gap-1 text-xs"
          >
            <Zap className="w-3.5 h-3.5 text-primary" />
            <span className="font-semibold">{balance ?? '...'}</span>
          </Button>

          {/* Alerts Icon */}
          <Button
            variant="ghost"
            size="icon"
            onClick={() => navigate('/alerts')}
            aria-label="Alerts"
            title="Alerts"
            className="h-8 w-8"
          >
            <Bell className="w-4 h-4" />
          </Button>

          {/* AI Chat Icon */}
          <Button
            variant="ghost"
            size="icon"
            onClick={() => navigate('/insights')}
            aria-label="Saved AI insights"
            title="Saved AI insights"
            className="h-8 w-8 relative"
          >
            <Brain className="w-4 h-4 text-primary" />
            <span className="absolute top-1 right-1 w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
          </Button>


          {/* Profile Icon */}
          <Button
            variant="ghost"
            size="icon"
            onClick={() => navigate('/profile')}
            aria-label="Profile"
            title="Profile"
            className="h-8 w-8"
          >
            <User className="w-4 h-4" />
          </Button>

          {isConnected ? (
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="outline" size="sm" className="gap-1.5 h-8 px-2" aria-label="Wallet menu">
                  <Wallet className="w-3.5 h-3.5" />
                  <span className="text-xs hidden sm:inline">{formatAddress(address!)}</span>
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-48 bg-card border border-border">
                <DropdownMenuItem onClick={() => navigate('/profile')}>
                  <User className="w-4 h-4 mr-2" />
                  Profile
                </DropdownMenuItem>
                <DropdownMenuItem onClick={() => navigate('/settings')}>
                  <Settings className="w-4 h-4 mr-2" />
                  Settings
                </DropdownMenuItem>
                <DropdownMenuSeparator />
                <DropdownMenuItem onClick={() => disconnect()} className="text-destructive">
                  <LogOut className="w-4 h-4 mr-2" />
                  Disconnect
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          ) : (
            <Button onClick={handleConnect} size="sm" className="button-gradient h-8 px-2.5 sm:px-3 text-xs" aria-label="Connect wallet" title="Connect wallet">
              <Wallet className="w-3.5 h-3.5 sm:mr-1.5" />
              <span className="hidden sm:inline">Connect</span>
            </Button>
          )}
        </div>
      </div>
    </header>
  );
}
