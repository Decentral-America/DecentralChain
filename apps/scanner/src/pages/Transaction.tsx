import { useQuery } from '@tanstack/react-query';
import {
  AlertCircle,
  ArrowLeft,
  CheckCircle,
  Clock,
  Receipt,
  RefreshCw,
  Search,
} from 'lucide-react';
import { type FormEvent, useState } from 'react';
import { data, Link, useLoaderData, useNavigate, useSearchParams } from 'react-router';
import { ClientNumber } from '@/components/ClientNumber';
import { ClientTimeAgo } from '@/components/ClientTimeAgo';
import RouteError from '@/components/RouteError';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Skeleton } from '@/components/ui/skeleton';
import { Switch } from '@/components/ui/switch';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { useTransaction } from '@/hooks/useTransactions';
import {
  fetchBatchAssetDetails,
  fetchTransactionInfo,
  fetchUnconfirmedTransactionInfo,
  fetchUnconfirmedTransactions,
} from '@/lib/api';
import {
  type AssetMeta,
  amountAssetIdOf,
  assetIdsOf,
  formatAssetAmount,
  toAssetMetaMap,
} from '@/lib/assetAmount';
import { txTypeLabel, txTypeName } from '@/lib/transactionTypes';
import { type Transaction as TransactionType } from '@/types';
import { createPageUrl } from '@/utils';
import { useLanguage } from '../components/contexts/LanguageContext';
import CopyButton from '../components/shared/CopyButton';
import { formatAmount, fromUnix, truncate } from '../components/utils/formatters';

interface LoaderData {
  tx: TransactionType | null;
  /** Decimals and names for the tx's amount and fee assets, resolved server-side. */
  assets: Record<string, AssetMeta>;
}

export async function loader({ request }: { request: Request }): Promise<LoaderData> {
  const id = new URL(request.url).searchParams.get('id');
  if (!id) return { assets: {}, tx: null };
  // Basic sanity check: must be non-empty base58 — let the node API decide validity.
  if (!/^[1-9A-HJ-NP-Za-km-z]{10,}$/.test(id)) {
    throw data('Transaction not found', { status: 404 });
  }

  // Run confirmed + unconfirmed lookups in parallel — avoid two sequential round-trips.
  const [confirmed, unconfirmed] = await Promise.allSettled([
    fetchTransactionInfo(id),
    fetchUnconfirmedTransactionInfo(id),
  ]);

  const tx =
    (confirmed.status === 'fulfilled' ? (confirmed.value as TransactionType | null) : null) ??
    (unconfirmed.status === 'fulfilled' ? (unconfirmed.value as TransactionType | null) : null);

  if (!tx) {
    throw data('Transaction not found', { status: 404 });
  }
  const ids = assetIdsOf(amountAssetIdOf(tx), tx.feeAssetId);
  const assets =
    ids.length > 0
      ? toAssetMetaMap(
          await fetchBatchAssetDetails(ids).catch((error: unknown) => {
            // Amounts then render as raw units; the page itself still loads.
            // biome-ignore lint/suspicious/noConsole: debug-level trace of a swallowed lookup failure
            console.debug('[transaction] asset metadata lookup failed', error);
            return new Map();
          }),
        )
      : {};
  return { assets, tx };
}

export function ErrorBoundary() {
  return (
    <RouteError
      notFoundTitle="uiTransactionNotFoundTitle"
      notFoundDescription="uiTransactionNotFoundText"
    />
  );
}

export function meta({ loaderData: data }: { loaderData?: LoaderData }) {
  if (!data?.tx) return [{ title: 'Transaction — DecentralScan' }];
  const shortId = data.tx.id.slice(0, 12);
  const title = `Tx ${shortId}… — DecentralScan`;
  const description = `Transaction ${data.tx.id} (${txTypeName(data.tx.type)}) on DecentralChain at block height ${(data.tx as TransactionType & { height?: number }).height ?? 'mempool'}.`;
  return [
    { title },
    { content: description, name: 'description' },
    { content: title, property: 'og:title' },
    { content: description, property: 'og:description' },
    { content: 'website', property: 'og:type' },
    { content: '/og-image.png', property: 'og:image' },
    { content: 'summary', name: 'twitter:card' },
    { content: title, name: 'twitter:title' },
    { content: description, name: 'twitter:description' },
  ];
}

export default function Transaction() {
  const { t } = useLanguage();
  const navigate = useNavigate();
  const { assets, tx: serverTx } = useLoaderData() as LoaderData;
  const [searchParams] = useSearchParams();
  const txId = searchParams.get('id') ?? '';

  const [searchTxId, setSearchTxId] = useState(txId);

  const { data: tx, isLoading, error } = useTransaction(txId ?? null);

  // Merge server-fetched data as initial data when query key matches
  const displayTx = tx ?? serverTx ?? null;

  const handleSearch = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (searchTxId.trim()) {
      void navigate(createPageUrl('Transaction', `?id=${searchTxId.trim()}`));
    }
  };

  const isConfirmed = displayTx?.height && displayTx.height > 0;

  // Mempool state (second tab)
  const [mempoolAutoRefresh, setMempoolAutoRefresh] = useState(true);
  const [mempoolSearch, setMempoolSearch] = useState('');
  const { data: unconfirmedTxs, isLoading: mempoolLoading } = useQuery({
    queryFn: () => fetchUnconfirmedTransactions(),
    queryKey: ['unconfirmedTransactions'],
    refetchInterval: mempoolAutoRefresh ? 5_000 : false,
  });
  const filteredMempool = unconfirmedTxs?.filter((tx) => {
    if (!mempoolSearch) return true;
    const s = mempoolSearch.toLowerCase();
    return (
      tx.id?.toLowerCase().includes(s) ||
      tx.sender?.toLowerCase().includes(s) ||
      tx.recipient?.toLowerCase().includes(s)
    );
  });

  // Default to "mempool" tab if no txId and ?tab=mempool
  const defaultTab = searchParams.get('tab') === 'mempool' ? 'mempool' : 'lookup';

  return (
    <div className="space-y-6">
      <Tabs defaultValue={defaultTab}>
        <TabsList className="h-auto flex-wrap justify-start">
          <TabsTrigger value="lookup">
            <Receipt className="w-4 h-4 mr-2" />
            {t('transactions')}
          </TabsTrigger>
          <TabsTrigger value="mempool">
            <Clock className="w-4 h-4 mr-2" />
            {t('uiMempool')}
          </TabsTrigger>
        </TabsList>

        {/* ── Lookup tab ──────────────────────────────────────────── */}
        <TabsContent value="lookup" className="space-y-6">
          {/* Search Bar */}
          <Card className="border-none shadow-lg">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Search className="w-5 h-5" />
                {t('searchTransaction')}
              </CardTitle>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleSearch} className="flex gap-2">
                <div className="relative flex-1">
                  <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                  <Input
                    type="text"
                    placeholder={t('enterTransactionId')}
                    value={searchTxId}
                    onChange={(e) => setSearchTxId(e.target.value)}
                    className="pl-10"
                  />
                </div>
                <Button type="submit" disabled={!searchTxId.trim()}>
                  {t('search')}
                </Button>
              </form>
            </CardContent>
          </Card>

          {/* Results */}
          {txId && (
            <>
              <div className="flex items-center gap-4">
                <Button variant="ghost" onClick={() => navigate(-1)} className="gap-2">
                  <ArrowLeft className="w-4 h-4" />
                  {t('back')}
                </Button>
                <div>
                  <h1 className="text-2xl sm:text-3xl lg:text-4xl font-bold text-foreground">
                    {t('transactionDetails')}
                  </h1>
                  {displayTx && (
                    <div className="flex items-center gap-2 mt-2">
                      <Badge variant={isConfirmed ? 'default' : 'secondary'}>
                        {isConfirmed ? (
                          <>
                            <CheckCircle className="w-3 h-3 mr-1" />
                            {t('confirmed')}
                          </>
                        ) : (
                          <>
                            <Clock className="w-3 h-3 mr-1" />
                            {t('unconfirmed')}
                          </>
                        )}
                      </Badge>
                    </div>
                  )}
                </div>
              </div>

              {error && (
                <Alert variant="destructive">
                  <AlertCircle className="h-4 w-4" />
                  <AlertDescription>
                    {error.message || t('failedToLoadTransaction')}
                  </AlertDescription>
                </Alert>
              )}

              {isLoading && !displayTx ? (
                <Card>
                  <CardContent className="p-6">
                    <div className="space-y-4">
                      {Array.from(
                        { length: 8 },
                        (_, skeletonIndex) => `skeleton-${skeletonIndex}`,
                      ).map((skeletonKey) => (
                        <div key={skeletonKey}>
                          <Skeleton className="h-4 w-24 mb-2" />
                          <Skeleton className="h-6 w-full" />
                        </div>
                      ))}
                    </div>
                  </CardContent>
                </Card>
              ) : displayTx ? (
                <>
                  {/* Transaction Summary */}
                  <Card className="border-none shadow-lg">
                    <CardHeader className="bg-gradient-to-r from-purple-600 to-purple-700 text-white">
                      <CardTitle className="flex items-center gap-2">
                        <Receipt className="w-5 h-5" />
                        {t('transactionInformation')}
                      </CardTitle>
                    </CardHeader>
                    <CardContent className="p-6">
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                        <div className="md:col-span-2">
                          <p className="text-sm text-muted-foreground mb-2">{t('transactionId')}</p>
                          <div className="flex items-center gap-2">
                            <code className="min-w-0 flex-1 break-all rounded bg-muted p-2 text-sm">
                              {displayTx.id}
                            </code>
                            <CopyButton text={displayTx.id} label={t('copyTransactionId')} />
                          </div>
                        </div>
                        <div>
                          <p className="text-sm text-muted-foreground mb-2">{t('type')}</p>
                          <Badge variant="secondary" className="text-base">
                            {txTypeLabel(t, displayTx.type)}
                          </Badge>
                        </div>
                        <div>
                          <p className="text-sm text-muted-foreground mb-2">{t('version')}</p>
                          <p className="font-semibold">{displayTx.version}</p>
                        </div>
                        <div>
                          <p className="text-sm text-muted-foreground mb-2">{t('timestamp')}</p>
                          <p className="font-semibold">{fromUnix(displayTx.timestamp)}</p>
                          <ClientTimeAgo
                            timestamp={displayTx.timestamp}
                            className="text-sm text-muted-foreground"
                          />
                        </div>
                        <div>
                          <p className="text-sm text-muted-foreground mb-2">{t('fee')}</p>
                          <p className="font-semibold">
                            {formatAssetAmount(displayTx.fee, displayTx.feeAssetId, assets)}
                          </p>
                        </div>
                        {displayTx.height && (
                          <div>
                            <p className="text-sm text-muted-foreground mb-2">{t('blockHeight')}</p>
                            <Link
                              to={createPageUrl('BlockDetail', `?height=${displayTx.height}`)}
                              className="text-link hover:text-link-hover font-semibold"
                            >
                              <ClientNumber value={displayTx.height} />
                            </Link>
                          </div>
                        )}
                      </div>
                    </CardContent>
                  </Card>

                  {/* Parties */}
                  <Card className="border-none shadow-lg">
                    <CardHeader>
                      <CardTitle>{t('transactionParties')}</CardTitle>
                    </CardHeader>
                    <CardContent>
                      <div className="space-y-4">
                        {displayTx.sender && (
                          <div>
                            <p className="text-sm text-muted-foreground mb-2">{t('sender')}</p>
                            <Link
                              to={createPageUrl('Address', `?addr=${displayTx.sender}`)}
                              className="text-link hover:text-link-hover font-mono text-sm break-all"
                            >
                              {displayTx.sender}
                            </Link>
                          </div>
                        )}
                        {displayTx.recipient && (
                          <div>
                            <p className="text-sm text-muted-foreground mb-2">{t('recipient')}</p>
                            <Link
                              to={createPageUrl('Address', `?addr=${displayTx.recipient}`)}
                              className="text-link hover:text-link-hover font-mono text-sm break-all"
                            >
                              {displayTx.recipient}
                            </Link>
                          </div>
                        )}
                        {displayTx.amount !== undefined && (
                          <div>
                            <p className="text-sm text-muted-foreground mb-2">{t('amount')}</p>
                            <p className="text-2xl font-bold">
                              {formatAssetAmount(
                                displayTx.amount,
                                amountAssetIdOf(displayTx),
                                assets,
                              )}
                            </p>
                          </div>
                        )}
                        {displayTx.assetId && (
                          <div>
                            <p className="text-sm text-muted-foreground mb-2">{t('asset')}</p>
                            <Link
                              to={createPageUrl('Asset', `?id=${displayTx.assetId}`)}
                              className="text-link hover:text-link-hover font-mono text-sm break-all"
                            >
                              {assets[displayTx.assetId]?.name ?? truncate(displayTx.assetId, 16)}
                            </Link>
                          </div>
                        )}
                      </div>
                    </CardContent>
                  </Card>

                  {/* Raw JSON */}
                  <Card className="border-none shadow-lg">
                    <CardHeader>
                      <CardTitle>{t('rawTransactionData')}</CardTitle>
                    </CardHeader>
                    <CardContent>
                      {/* biome-ignore lint/a11y/noNoninteractiveTabindex: scrollable regions must be reachable by keyboard */}
                      <pre className="bg-muted p-4 rounded-lg overflow-x-auto text-xs" tabIndex={0}>
                        {JSON.stringify(displayTx, null, 2)}
                      </pre>
                    </CardContent>
                  </Card>
                </>
              ) : (
                <Alert>
                  <AlertCircle className="h-4 w-4" />
                  <AlertDescription>{t('transactionNotFound')}</AlertDescription>
                </Alert>
              )}
            </>
          )}
        </TabsContent>

        {/* ── Mempool tab ──────────────────────────────────────────── */}
        <TabsContent value="mempool" className="space-y-6">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h2 className="text-2xl font-bold">{t('unconfirmedTransactions')}</h2>
              <p className="text-sm text-muted-foreground">{t('transactionsWaitingBlocks')}</p>
            </div>
            <div className="flex flex-wrap items-center gap-4">
              <div className="relative w-full sm:w-auto">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input
                  className="pl-10 w-full sm:w-64"
                  placeholder={t('uiFilterByIdSenderRecipient')}
                  value={mempoolSearch}
                  onChange={(e) => setMempoolSearch(e.target.value)}
                />
              </div>
              <div className="flex items-center gap-2">
                <Switch
                  checked={mempoolAutoRefresh}
                  id="mempool-refresh"
                  onCheckedChange={setMempoolAutoRefresh}
                />
                <Label htmlFor="mempool-refresh" className="flex items-center gap-1 cursor-pointer">
                  <RefreshCw className="w-3 h-3" />
                  {t('live')}
                </Label>
              </div>
            </div>
          </div>

          <Card className="border-none shadow-lg">
            <CardContent className="p-0">
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead className="border-b">
                    <tr className="text-muted-foreground">
                      <th className="text-left p-4 font-medium">{t('uiTxId')}</th>
                      <th className="text-left p-4 font-medium">{t('type')}</th>
                      <th className="text-left p-4 font-medium">{t('sender')}</th>
                      <th className="text-left p-4 font-medium">{t('uiFee2')}</th>
                      <th className="text-left p-4 font-medium">{t('uiAge')}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {mempoolLoading ? (
                      Array.from({ length: 8 }, (_, i) => `sk-${i}`).map((k) => (
                        <tr key={k} className="border-b">
                          {Array.from({ length: 5 }, (_, j) => `sk-c-${j}`).map((ck) => (
                            <td key={ck} className="p-4">
                              <Skeleton className="h-4 w-24" />
                            </td>
                          ))}
                        </tr>
                      ))
                    ) : !filteredMempool || filteredMempool.length === 0 ? (
                      <tr>
                        <td className="p-8 text-center text-muted-foreground" colSpan={5}>
                          {t('noUnconfirmedTransactions')}
                        </td>
                      </tr>
                    ) : (
                      filteredMempool.map((tx) => (
                        <tr
                          key={tx.id}
                          className="border-b hover:bg-muted/50 cursor-pointer transition-colors"
                          onClick={() => navigate(createPageUrl('Transaction', `?id=${tx.id}`))}
                        >
                          <td className="p-4 font-mono text-xs">
                            <div className="flex items-center gap-2">
                              {truncate(tx.id, 12)}
                              <CopyButton label={t('uiCopyTxId')} text={tx.id} />
                            </div>
                          </td>
                          <td className="p-4">
                            <Badge variant="outline">{txTypeLabel(t, tx.type)}</Badge>
                          </td>
                          <td className="p-4 font-mono text-xs text-muted-foreground">
                            {tx.sender ? truncate(tx.sender, 12) : '—'}
                          </td>
                          <td className="p-4">
                            {tx.fee ? `${formatAmount(Number(tx.fee))} DCC` : '—'}
                          </td>
                          <td className="p-4 text-muted-foreground">
                            <ClientTimeAgo timestamp={tx.timestamp ?? null} />
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
