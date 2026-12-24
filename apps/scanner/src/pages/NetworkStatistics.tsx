import { useQuery } from '@tanstack/react-query';
import { Activity, BarChart3, Clock, type LucideIcon, Network, Zap } from 'lucide-react';
import { useMemo } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import {
  fetchBlockHeadersSeq,
  fetchConnectedPeers,
  fetchHeight,
  fetchNodeStatus,
  fetchNodeVersion,
  type IAllConnectedResponse,
  type IBlockHeader,
  type INodeStatus,
  type INodeVersion,
} from '@/lib/api';
import { pageMeta } from '@/lib/page-meta';
import { useLanguage } from '../components/contexts/LanguageContext';

const StatCard = ({
  title,
  value,
  icon: Icon,
  color,
  badge,
  loading,
}: {
  title: string;
  value: string | number;
  icon: LucideIcon;
  color: string;
  badge?: string;
  loading: boolean;
}) => (
  <Card className="border-none shadow-lg">
    <CardContent className="p-6">
      <div className="flex items-start justify-between">
        <div className="flex-1">
          <p className="text-sm text-muted-foreground mb-2">{title}</p>
          {loading ? (
            <Skeleton className="h-8 w-24" />
          ) : (
            <p className="text-2xl font-bold">{value}</p>
          )}
          {badge && <Badge className="mt-2">{badge}</Badge>}
        </div>
        <div className={`p-3 ${color} bg-opacity-20 rounded-xl`}>
          <Icon className={`w-6 h-6 ${color}`} />
        </div>
      </div>
    </CardContent>
  </Card>
);

export const meta = () => pageMeta('Network Statistics');

export default function NetworkStatistics() {
  const { t } = useLanguage();

  const { data: height } = useQuery<{ height: number }>({
    queryFn: () => fetchHeight(),
    queryKey: ['height'],
  });

  const { data: nodeStatus } = useQuery<INodeStatus>({
    queryFn: () => fetchNodeStatus(),
    queryKey: ['nodeStatus'],
  });

  const { data: nodeVersion } = useQuery<INodeVersion>({
    queryFn: () => fetchNodeVersion(),
    queryKey: ['nodeVersion'],
  });

  const { data: connectedPeers } = useQuery<IAllConnectedResponse>({
    queryFn: () => fetchConnectedPeers(),
    queryKey: ['peers', 'connected'],
  });

  const currentHeight = height?.height || 0;

  const { data: recentBlocks, isLoading: blocksLoading } = useQuery<IBlockHeader[]>({
    enabled: currentHeight > 0,
    queryFn: async () => {
      const from = Math.max(1, currentHeight - 99);
      return fetchBlockHeadersSeq(from, currentHeight);
    },
    queryKey: ['recentBlocks', currentHeight],
  });

  // Calculate analytics
  const analytics = useMemo(() => {
    if (!recentBlocks || recentBlocks.length < 2) return null;

    const sorted = [...recentBlocks].sort((a, b) => a.height - b.height);

    // Block time analysis
    const blockTimes: number[] = [];
    for (let i = 1; i < sorted.length; i++) {
      const current = sorted[i];
      const previous = sorted[i - 1];
      if (!current || !previous) continue;
      const timeDiff = (current.timestamp - previous.timestamp) / 1000;
      if (timeDiff > 0) blockTimes.push(timeDiff);
    }

    const avgBlockTime = blockTimes.reduce((a, b) => a + b, 0) / blockTimes.length;

    // Transaction analysis
    const totalTxs = sorted.reduce((sum, block) => sum + (block.transactionCount || 0), 0);
    const avgTxPerBlock = totalTxs / sorted.length;

    // TPS calculation
    const firstBlock = sorted[0];
    const lastBlock = sorted[sorted.length - 1];
    if (!firstBlock || !lastBlock) return null;
    const totalTime = (lastBlock.timestamp - firstBlock.timestamp) / 1000;
    const tps = totalTime > 0 ? totalTxs / totalTime : 0;

    // Chart data for last 50 blocks
    const chartData = sorted.slice(-50).map((block) => ({
      height: block.height,
      timestamp: block.timestamp,
      txCount: block.transactionCount || 0,
    }));

    // Block time chart data
    const blockTimeData: Array<{ height: number; time: number }> = [];
    for (let i = 1; i < Math.min(sorted.length, 50); i++) {
      const current = sorted[sorted.length - 50 + i];
      const prev = sorted[sorted.length - 50 + i - 1];
      if (!current || !prev) continue;
      const timeDiff = (current.timestamp - prev.timestamp) / 1000;
      blockTimeData.push({
        height: current.height,
        time: timeDiff,
      });
    }

    // Transaction Volume Trend (hourly aggregation for last 24h estimate)
    const volumeTrendData: Array<{ hour: string; transactions: number; avgPerBlock: number }> = [];
    const hoursToShow = 24;
    const blocksPerInterval = Math.floor(sorted.length / hoursToShow);

    for (let i = 0; i < hoursToShow && i * blocksPerInterval < sorted.length; i++) {
      const start = i * blocksPerInterval;
      const end = Math.min(start + blocksPerInterval, sorted.length);
      const intervalBlocks = sorted.slice(start, end);
      const intervalTxs = intervalBlocks.reduce((sum, b) => sum + (b.transactionCount || 0), 0);

      volumeTrendData.push({
        avgPerBlock: intervalTxs / intervalBlocks.length,
        hour: `${i}h ago`,
        transactions: intervalTxs,
      });
    }

    // Network Utilization (block size analysis)
    const blockSizeData = sorted.slice(-50).map((block) => ({
      height: block.height,
      size: block.blocksize || 0,
    }));

    const avgBlockSize = sorted.reduce((sum, b) => sum + (b.blocksize || 0), 0) / sorted.length;
    const maxBlockSize = Math.max(...sorted.map((b) => b.blocksize || 0));

    return {
      avgBlockSize: avgBlockSize.toFixed(0),
      avgBlockTime: avgBlockTime.toFixed(2),
      avgTxPerBlock: avgTxPerBlock.toFixed(2),
      blockSizeData,
      blockTimeData,
      chartData,
      maxBlockSize,
      totalTxs,
      tps: tps.toFixed(3),
      volumeTrendData: volumeTrendData.reverse(),
    };
  }, [recentBlocks]);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl sm:text-3xl lg:text-4xl font-bold text-foreground mb-2">
          {t('networkStatisticsTitle')}
        </h1>
        <p className="text-muted-foreground">{t('advancedAnalytics')}</p>
      </div>

      {/* Key Metrics */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <StatCard
          loading={blocksLoading}
          title={t('avgBlockTime')}
          value={analytics ? `${analytics.avgBlockTime}s` : '...'}
          icon={Clock}
          color="text-info"
        />
        <StatCard
          loading={blocksLoading}
          title={t('transactionsPerSecond')}
          value={analytics ? analytics.tps : '...'}
          icon={Zap}
          color="text-purple-600"
        />
        <StatCard
          loading={blocksLoading}
          title={t('avgTxPerBlock')}
          value={analytics ? analytics.avgTxPerBlock : '...'}
          icon={BarChart3}
          color="text-success"
        />
        <StatCard
          loading={blocksLoading}
          title={t('connectedPeers')}
          value={connectedPeers?.peers?.length || 0}
          icon={Network}
          color="text-warning"
        />
      </div>

      {/* Node Information */}
      <Card className="border-none shadow-lg">
        <CardHeader className="bg-gradient-to-r from-blue-600 to-blue-700 text-white">
          <CardTitle className="flex items-center gap-2">
            <Activity className="w-5 h-5" />
            {t('nodeInformation')}
          </CardTitle>
        </CardHeader>
        <CardContent className="p-6">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div>
              <p className="text-sm text-muted-foreground mb-2">{t('nodeVersion')}</p>
              <p className="font-semibold text-lg">{nodeVersion?.version || 'N/A'}</p>
            </div>
            <div>
              <p className="text-sm text-muted-foreground mb-2">{t('currentHeight')}</p>
              <p className="font-semibold text-lg">{currentHeight.toLocaleString()}</p>
            </div>
            <div>
              <p className="text-sm text-muted-foreground mb-2">{t('blockGeneratorStatus')}</p>
              <Badge
                variant={nodeStatus?.blockGeneratorStatus === 'active' ? 'default' : 'secondary'}
              >
                {nodeStatus?.blockGeneratorStatus || 'N/A'}
              </Badge>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Charts */}
      {analytics && (
        <>
          <Card className="border-none shadow-lg">
            <CardHeader>
              <CardTitle>{t('transactionVolumeTrend')}</CardTitle>
            </CardHeader>
            <CardContent>
              <ResponsiveContainer width="100%" height={300}>
                <BarChart data={analytics.volumeTrendData}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="hour" tick={{ fontSize: 12 }} />
                  <YAxis label={{ angle: -90, position: 'insideLeft', value: t('transactions') }} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: 'white',
                      border: '1px solid #ccc',
                      borderRadius: '8px',
                    }}
                  />
                  <Bar dataKey="transactions" fill="#8b5cf6" />
                </BarChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>

          <Card className="border-none shadow-lg">
            <CardHeader>
              <CardTitle>{t('transactionsPerBlock')}</CardTitle>
            </CardHeader>
            <CardContent>
              <ResponsiveContainer width="100%" height={300}>
                <BarChart data={analytics.chartData}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis
                    dataKey="height"
                    tick={{ fontSize: 12 }}
                    label={{ offset: -5, position: 'insideBottom', value: t('blockHeight') }}
                  />
                  <YAxis label={{ angle: -90, position: 'insideLeft', value: t('transactions') }} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: 'white',
                      border: '1px solid #ccc',
                      borderRadius: '8px',
                    }}
                  />
                  <Bar dataKey="txCount" fill="#3b82f6" />
                </BarChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>

          <Card className="border-none shadow-lg">
            <CardHeader>
              <CardTitle>{t('blockTime')}</CardTitle>
            </CardHeader>
            <CardContent>
              <ResponsiveContainer width="100%" height={300}>
                <LineChart data={analytics.blockTimeData}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis
                    dataKey="height"
                    tick={{ fontSize: 12 }}
                    label={{ offset: -5, position: 'insideBottom', value: t('blockHeight') }}
                  />
                  <YAxis label={{ angle: -90, position: 'insideLeft', value: t('seconds') }} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: 'white',
                      border: '1px solid #ccc',
                      borderRadius: '8px',
                    }}
                  />
                  <Line
                    type="monotone"
                    dataKey="time"
                    stroke="#8b5cf6"
                    strokeWidth={2}
                    dot={false}
                  />
                </LineChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>

          <Card className="border-none shadow-lg">
            <CardHeader>
              <CardTitle>{t('networkUtilization')}</CardTitle>
            </CardHeader>
            <CardContent>
              <ResponsiveContainer width="100%" height={300}>
                <LineChart data={analytics.blockSizeData}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis
                    dataKey="height"
                    tick={{ fontSize: 12 }}
                    label={{ offset: -5, position: 'insideBottom', value: t('blockHeight') }}
                  />
                  <YAxis label={{ angle: -90, position: 'insideLeft', value: t('bytes') }} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: 'white',
                      border: '1px solid #ccc',
                      borderRadius: '8px',
                    }}
                  />
                  <Line
                    type="monotone"
                    dataKey="size"
                    stroke="#10b981"
                    strokeWidth={2}
                    dot={false}
                  />
                </LineChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>
        </>
      )}

      {/* Summary Statistics */}
      <Card className="border-none shadow-lg">
        <CardHeader>
          <CardTitle>{t('summaryStats')}</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            <div>
              <p className="text-sm text-muted-foreground mb-2">{t('totalTransactions')}</p>
              <p className="text-2xl font-bold">{analytics?.totalTxs.toLocaleString() || '...'}</p>
            </div>
            <div>
              <p className="text-sm text-muted-foreground mb-2">{t('blocksAnalyzed')}</p>
              <p className="text-2xl font-bold">{recentBlocks?.length || 0}</p>
            </div>
            <div>
              <p className="text-sm text-muted-foreground mb-2">{t('avgBlockSize')}</p>
              <p className="text-2xl font-bold">
                {analytics?.avgBlockSize ? `${analytics.avgBlockSize} ${t('bytes')}` : '...'}
              </p>
            </div>
            <div>
              <p className="text-sm text-muted-foreground mb-2">{t('maxBlockSize')}</p>
              <p className="text-2xl font-bold">
                {analytics?.maxBlockSize
                  ? `${analytics.maxBlockSize.toLocaleString()} ${t('bytes')}`
                  : '...'}
              </p>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
