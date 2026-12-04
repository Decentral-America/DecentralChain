import { Activity, ArrowRight, BarChart3, Box, Coins, Globe, Search } from 'lucide-react';
import { Link } from 'react-router';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { pageMeta } from '@/lib/page-meta';
import { createPageUrl } from '@/utils';
import { useLanguage } from '../components/contexts/LanguageContext';
import SearchBar from '../components/shared/SearchBar';

const features = [
  {
    descKey: 'uiBrowseBlocksTransactionsAndAddresses',
    icon: Box,
    link: 'Blocks',
    titleKey: 'uiBlockExplorer',
  },
  {
    descKey: 'uiWatchNewBlocksBeingForged',
    icon: Activity,
    link: 'BlockFeed',
    titleKey: 'uiLiveBlockFeed',
  },
  {
    descKey: 'uiExploreTokensNftsAndAsset',
    icon: Coins,
    link: 'Asset',
    titleKey: 'uiAssetExplorer',
  },
  {
    descKey: 'uiDetailedChartsOnBlockTimes',
    icon: BarChart3,
    link: 'NetworkStatistics',
    titleKey: 'uiNetworkStatistics',
  },
  {
    descKey: 'uiVisualizeTheGlobalDistributionOf',
    icon: Globe,
    link: 'NetworkMap',
    titleKey: 'uiNetworkMap',
  },
  {
    descKey: 'uiAnalyzeTokenHolderDistributionWith',
    icon: Search,
    link: 'DistributionTool',
    titleKey: 'uiDistributionTool',
  },
];

export const meta = () => pageMeta('Home');

export default function Home() {
  const { t } = useLanguage();

  return (
    <div className="space-y-16">
      {/* Hero */}
      <section className="text-center py-16 space-y-6">
        <h1 className="text-2xl sm:text-3xl lg:text-5xl font-bold text-foreground">
          {t('appName')}
        </h1>
        <p className="text-lg text-muted-foreground dark:text-muted-foreground max-w-2xl mx-auto">
          {t('appSubtitle')} {t('uiSearchBlocksTransactionsAddressesAnd')}
        </p>
        <div className="max-w-xl mx-auto">
          <SearchBar />
        </div>
        <div className="flex gap-3 justify-center pt-2">
          <Button asChild size="lg">
            <Link to={createPageUrl('Dashboard')}>
              {t('uiOpenDashboard')}
              <ArrowRight className="w-4 h-4 ml-2" aria-hidden="true" />
            </Link>
          </Button>
        </div>
      </section>

      {/* Features grid */}
      <section className="grid md:grid-cols-2 lg:grid-cols-3 gap-6 max-w-5xl mx-auto">
        <h2 className="sr-only">{t('uiFeatures')}</h2>
        {features.map((f) => (
          <Link key={f.link} to={createPageUrl(f.link)} className="group">
            <Card className="h-full hover:shadow-lg transition-shadow">
              <CardContent className="p-6 space-y-3">
                <div className="w-10 h-10 rounded-lg bg-info/10 flex items-center justify-center">
                  <f.icon className="w-5 h-5 text-info" aria-hidden="true" />
                </div>
                <h3 className="font-semibold text-foreground group-hover:text-info transition-colors">
                  {t(f.titleKey)}
                </h3>
                <p className="text-sm text-muted-foreground dark:text-muted-foreground">
                  {t(f.descKey)}
                </p>
              </CardContent>
            </Card>
          </Link>
        ))}
      </section>
    </div>
  );
}
