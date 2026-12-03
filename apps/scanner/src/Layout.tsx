import {
  ArrowUpDown,
  Box,
  Coins,
  Droplets,
  Gauge,
  Languages,
  LayoutDashboard,
  type LucideIcon,
  Menu,
  Moon,
  Network,
  Receipt,
  Sun,
  Wallet,
  X,
} from 'lucide-react';
import { useTheme } from 'next-themes';
import { Dialog } from 'radix-ui';
import { useEffect, useState } from 'react';
import { Link, Outlet, useLocation, useRouteLoaderData } from 'react-router';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { createPageUrl } from '@/utils';
import { useLanguage } from './components/contexts/LanguageContext';
import SearchBar from './components/shared/SearchBar';
import { type loader as rootLoader } from './root';

// Stub: wire up real analytics (e.g. Sentry breadcrumb) when ready
const AnalyticsTracker = () => null;

/** Derives the network name from the node URL for the badge. */
function getNetworkLabel(nodeUrl: string): 'mainnet' | 'testnet' | 'stagenet' {
  if (nodeUrl.includes('testnet')) return 'testnet';
  if (nodeUrl.includes('stagenet')) return 'stagenet';
  return 'mainnet';
}

/**
 * Small pill badge shown in the header when the scanner is connected to
 * a non-mainnet network. Mainnet deployments show nothing (clean UI).
 */
function NetworkBadge() {
  const config = useRouteLoaderData<typeof rootLoader>('root');
  if (!config) return null;

  const network = getNetworkLabel(config.nodeUrl);
  if (network === 'mainnet') return null;

  const styles =
    network === 'testnet'
      ? 'bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400'
      : 'bg-purple-100 text-purple-700 dark:bg-purple-900/30 dark:text-purple-400';

  return (
    <span className={`text-xs font-semibold px-2 py-0.5 rounded-full ${styles}`}>
      {network === 'testnet' ? 'Testnet' : 'Stagenet'}
    </span>
  );
}

interface NavigationItem {
  title: string;
  url: string;
  icon: LucideIcon;
}

/**
 * Fullscreen navigation overlay for viewports without the desktop tab row. Radix Dialog
 * supplies the dialog role, focus trap, Esc-to-close and focus return.
 */
function MobileNav({ items }: { items: NavigationItem[] }) {
  const [open, setOpen] = useState(false);
  const location = useLocation();
  const { t } = useLanguage();

  return (
    <Dialog.Root open={open} onOpenChange={setOpen}>
      <Dialog.Trigger asChild>
        <Button
          variant="ghost"
          size="icon"
          className="lg:hidden"
          aria-label={t('uiToggleNavigationMenu')}
        >
          <Menu className="w-5 h-5" aria-hidden="true" />
        </Button>
      </Dialog.Trigger>
      <Dialog.Portal>
        <Dialog.Content
          aria-describedby={undefined}
          className="fixed inset-0 z-[60] overflow-y-auto bg-background p-4 lg:hidden"
        >
          <div className="flex h-10 items-center justify-between">
            <Dialog.Title className="text-lg font-bold">{t('uiMobileNavigation')}</Dialog.Title>
            <Dialog.Close asChild>
              <Button variant="ghost" size="icon" aria-label={t('uiClose')}>
                <X className="w-5 h-5" aria-hidden="true" />
              </Button>
            </Dialog.Close>
          </div>
          <nav aria-label={t('uiMobileNavigation')} className="mt-4 flex flex-col gap-2">
            {items.map((item) => (
              <Link
                key={item.url}
                to={item.url}
                onClick={() => setOpen(false)}
                aria-current={location.pathname === item.url ? 'page' : undefined}
                className={`flex items-center gap-3 rounded-lg px-4 py-3 text-base font-medium transition-colors ${
                  location.pathname === item.url
                    ? 'bg-accent text-accent-foreground'
                    : 'text-muted-foreground hover:bg-accent hover:text-accent-foreground'
                }`}
              >
                <item.icon className="w-5 h-5" aria-hidden="true" />
                <span>{item.title}</span>
              </Link>
            ))}
          </nav>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

function LayoutContent() {
  const location = useLocation();
  const [scrolled, setScrolled] = useState(false);
  const { language, changeLanguage, t } = useLanguage();
  const { theme, setTheme } = useTheme();
  const rootConfig = useRouteLoaderData<typeof rootLoader>('root');
  const isTestnet = rootConfig ? getNetworkLabel(rootConfig.nodeUrl) !== 'mainnet' : false;

  const navigationItems: NavigationItem[] = [
    { icon: LayoutDashboard, title: t('dashboard'), url: createPageUrl('Dashboard') },
    { icon: Box, title: t('blocks'), url: createPageUrl('Blocks') },
    { icon: Receipt, title: t('transactions'), url: createPageUrl('Transaction') },
    { icon: Wallet, title: t('address'), url: createPageUrl('Address') },
    { icon: Coins, title: t('assets'), url: createPageUrl('Asset') },
    { icon: ArrowUpDown, title: t('dexPairs'), url: createPageUrl('DexPairs') },
    { icon: Network, title: t('uiNetwork'), url: createPageUrl('Network') },
    { icon: Gauge, title: t('uiStress'), url: createPageUrl('Stress') },
    ...(isTestnet ? [{ icon: Droplets, title: t('uiFaucet'), url: '/faucet' }] : []),
  ];

  useEffect(() => {
    const handleScroll = () => {
      setScrolled(window.scrollY > 20);
    };
    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  return (
    <div className="min-h-screen bg-background">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:absolute focus:z-[100] focus:p-4 focus:bg-background focus:text-foreground"
      >
        {t('uiSkipToMainContent')}
      </a>
      {/* Analytics Tracker - invisible component that tracks page views */}
      <AnalyticsTracker />

      {/* Header */}
      <header
        className={`sticky top-0 z-50 border-b transition-all duration-300 ${
          scrolled
            ? 'bg-background/95 backdrop-blur-lg shadow-sm'
            : 'bg-background/80 backdrop-blur-md'
        }`}
      >
        {/* Top Row - Logo, Search, and Controls */}
        <div className="container mx-auto px-4">
          <div className="flex items-center justify-between h-16">
            {/* Logo */}
            <Link to={createPageUrl('Dashboard')} className="flex items-center gap-3 group">
              <div className="w-10 h-10 rounded-xl flex items-center justify-center shadow-lg group-hover:shadow-xl transition-shadow overflow-hidden flex-shrink-0">
                <img
                  src="/favicon.png?v=2"
                  alt={t('uiDecentralchainLogo')}
                  className="w-full h-full object-cover"
                />
              </div>
              <div className="hidden sm:block">
                <span className="text-lg font-bold tracking-tight">
                  Decentral
                  <span className="text-[#392CB7]">Scan</span>
                </span>
              </div>
              <NetworkBadge />
            </Link>

            {/* Search Bar - Desktop */}
            <div className="hidden md:flex flex-1 mx-8 max-w-2xl">
              <SearchBar />
            </div>

            {/* User Menu / Sign In Button, Language Switcher & Mobile Menu Button */}
            <div className="flex items-center gap-2">
              {/* Dark Mode Toggle */}
              <Button
                variant="ghost"
                size="icon"
                onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}
              >
                <Sun className="w-5 h-5 rotate-0 scale-100 transition-all dark:-rotate-90 dark:scale-0" />
                <Moon className="absolute w-5 h-5 rotate-90 scale-0 transition-all dark:rotate-0 dark:scale-100" />
                <span className="sr-only">{t('uiToggleTheme')}</span>
              </Button>

              {/* Language Switcher */}
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="ghost" size="icon">
                    <Languages className="w-5 h-5" />
                    <span className="sr-only">{t('uiChangeLanguage')}</span>
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end">
                  <DropdownMenuItem
                    onClick={() => changeLanguage('en')}
                    className={language === 'en' ? 'bg-accent' : ''}
                  >
                    <span aria-hidden="true">🇺🇸</span> English
                  </DropdownMenuItem>
                  <DropdownMenuItem
                    onClick={() => changeLanguage('es')}
                    className={language === 'es' ? 'bg-accent' : ''}
                  >
                    <span aria-hidden="true">🇪🇸</span> Español
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>

              <MobileNav items={navigationItems} />
            </div>
          </div>

          {/* Mobile Search */}
          <div className="md:hidden pb-3">
            <SearchBar />
          </div>
        </div>

        {/* Navigation Tabs Row - Desktop */}
        <div className="hidden lg:block border-t bg-background/50">
          <div className="container mx-auto px-4">
            <nav
              aria-label={t('uiMainNavigation')}
              className="flex items-center gap-1 overflow-x-auto py-2"
            >
              {navigationItems.map((item) => (
                <Link
                  key={item.title}
                  to={item.url}
                  className={`flex items-center gap-2 px-3 py-2 rounded-lg text-sm font-medium transition-colors whitespace-nowrap ${
                    location.pathname === item.url
                      ? 'bg-accent text-accent-foreground'
                      : 'text-muted-foreground hover:bg-accent hover:text-accent-foreground'
                  }`}
                >
                  <item.icon className="w-4 h-4" />
                  <span>{item.title}</span>
                </Link>
              ))}
            </nav>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main id="main-content" className="container mx-auto px-4 py-8">
        <Outlet />
      </main>

      {/* Footer */}
      <footer className="border-t bg-background mt-16">
        <div className="container mx-auto px-4 py-8">
          <div className="flex flex-col md:flex-row justify-between items-center gap-4">
            <div className="flex items-center gap-2 text-sm text-muted-foreground">
              <img src="/favicon.png?v=2" alt="" className="w-5 h-5 rounded" />
              <span className="font-semibold">
                Decentral<span className="text-[#392CB7]">Scan</span>
              </span>
            </div>
            <p className="text-sm text-muted-foreground">
              {t('uiPoweredByDecentralchainPublicApi')}
            </p>
          </div>
        </div>
      </footer>
    </div>
  );
}

export default function Layout() {
  return <LayoutContent />;
}
