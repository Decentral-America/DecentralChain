import { useQuery } from '@tanstack/react-query';
import { ChevronLeft, ChevronRight, ChevronsLeft, ChevronsRight } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { fetchBlockHeadersSeq, fetchHeight } from '@/lib/api';
import { pageMeta } from '@/lib/page-meta';
import { createPageUrl } from '@/utils';
import { useLanguage } from '../components/contexts/LanguageContext';
import CopyButton from '../components/shared/CopyButton';
import { fromUnix, truncate } from '../components/utils/formatters';

export const meta = () => pageMeta('Blocks');

export default function Blocks() {
  const navigate = useNavigate();
  const { t } = useLanguage();

  const { data: height } = useQuery({
    queryFn: () => fetchHeight(),
    queryKey: ['height'],
  });

  const currentHeight = height?.height || 0;
  const [pageSize] = useState(50);
  const [fromHeight, setFromHeight] = useState(1);

  // Sync fromHeight to the latest page once height loads for the first time
  useEffect(() => {
    if (currentHeight > 0) {
      setFromHeight((prev) => (prev === 1 ? Math.max(1, currentHeight - pageSize + 1) : prev));
    }
  }, [currentHeight, pageSize]);

  const toHeight = Math.min(currentHeight, fromHeight + pageSize - 1);

  const { data: blocks, isLoading } = useQuery({
    enabled: currentHeight > 0,
    queryFn: () => fetchBlockHeadersSeq(fromHeight, toHeight),
    queryKey: ['blockHeaders', fromHeight, toHeight],
  });

  const goToPage = (direction: 'first' | 'prev' | 'next' | 'last') => {
    if (direction === 'first') {
      setFromHeight(1);
    } else if (direction === 'prev') {
      setFromHeight(Math.max(1, fromHeight - pageSize));
    } else if (direction === 'next') {
      setFromHeight(Math.min(currentHeight - pageSize + 1, fromHeight + pageSize));
    } else if (direction === 'last') {
      setFromHeight(Math.max(1, currentHeight - pageSize + 1));
    }
  };

  const canGoPrev = fromHeight > 1;
  const canGoNext = toHeight < currentHeight;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl sm:text-3xl lg:text-4xl font-bold text-foreground mb-2">
          {t('blocks')}
        </h1>
        <p className="text-muted-foreground">{t('blockExplorer')}</p>
      </div>

      <Card className="border-none shadow-lg">
        <CardHeader className="border-b">
          <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
            <CardTitle>{t('blockExplorer')}</CardTitle>
            <div className="flex items-center gap-2">
              <span className="text-sm text-muted-foreground">
                {t('showingBlocks')} {fromHeight.toLocaleString()} - {toHeight.toLocaleString()}
              </span>
            </div>
          </div>
        </CardHeader>
        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>{t('height')}</TableHead>
                  <TableHead>{t('blockId')}</TableHead>
                  <TableHead>{t('timestamp')}</TableHead>
                  <TableHead>{t('generator')}</TableHead>
                  <TableHead className="text-right">{t('transactions')}</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {isLoading
                  ? Array.from(
                      { length: 10 },
                      (_, skeletonIndex) => `skeleton-${skeletonIndex}`,
                    ).map((skeletonKey) => (
                      <TableRow key={skeletonKey}>
                        <TableCell>
                          <Skeleton className="h-4 w-16" />
                        </TableCell>
                        <TableCell>
                          <Skeleton className="h-4 w-40" />
                        </TableCell>
                        <TableCell>
                          <Skeleton className="h-4 w-32" />
                        </TableCell>
                        <TableCell>
                          <Skeleton className="h-4 w-32" />
                        </TableCell>
                        <TableCell>
                          <Skeleton className="h-4 w-8 ml-auto" />
                        </TableCell>
                      </TableRow>
                    ))
                  : blocks
                      ?.slice()
                      .reverse()
                      .map((block) => (
                        <TableRow
                          key={block.id}
                          className="hover:bg-muted cursor-pointer transition-colors"
                          onClick={() =>
                            navigate(createPageUrl('BlockDetail', `?height=${block.height}`))
                          }
                        >
                          <TableCell className="font-semibold">
                            <Link
                              to={createPageUrl('BlockDetail', `?height=${block.height}`)}
                              className="text-link hover:text-link-hover"
                            >
                              {block.height.toLocaleString()}
                            </Link>
                          </TableCell>
                          <TableCell>
                            <div className="flex items-center gap-2">
                              <code className="text-sm">{truncate(block.id, 16)}</code>
                              <CopyButton text={block.id} label={t('uiCopyBlockId')} />
                            </div>
                          </TableCell>
                          <TableCell className="text-sm text-muted-foreground">
                            {fromUnix(block.timestamp)}
                          </TableCell>
                          <TableCell>
                            <Link
                              to={createPageUrl('Address', `?addr=${block.generator}`)}
                              className="text-link hover:text-link-hover text-sm font-mono"
                              onClick={(e: React.MouseEvent) => e.stopPropagation()}
                            >
                              {truncate(block.generator, 12)}
                            </Link>
                          </TableCell>
                          <TableCell className="text-right font-medium">
                            {block.transactionCount || 0}
                          </TableCell>
                        </TableRow>
                      ))}
              </TableBody>
            </Table>
          </div>

          {/* Pagination */}
          <div className="border-t p-4 flex flex-wrap items-center justify-between gap-3">
            <div className="flex gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={() => goToPage('first')}
                disabled={!canGoPrev}
                aria-label={t('uiFirstPage')}
              >
                <ChevronsLeft className="w-4 h-4" aria-hidden="true" />
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={() => goToPage('prev')}
                disabled={!canGoPrev}
              >
                <ChevronLeft className="w-4 h-4 mr-1" />
                {t('previous')}
              </Button>
            </div>

            <span className="text-sm text-muted-foreground">
              {t('pageOf')
                .replace(
                  '{current}',
                  (Math.floor((fromHeight - 1) / pageSize) + 1).toLocaleString(),
                )
                .replace('{total}', Math.ceil(currentHeight / pageSize).toLocaleString())}
            </span>

            <div className="flex gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={() => goToPage('next')}
                disabled={!canGoNext}
              >
                {t('next')}
                <ChevronRight className="w-4 h-4 ml-1" />
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={() => goToPage('last')}
                disabled={!canGoNext}
                aria-label={t('uiLastPage')}
              >
                <ChevronsRight className="w-4 h-4" aria-hidden="true" />
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
