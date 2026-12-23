import clsx from 'clsx';
import { useMemo } from 'react';
import { Trans, useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router';
import { NftList } from '#nfts/nftList';
import { createNft } from '#nfts/nfts';
import type { Nft } from '#nfts/types';
import { DisplayMode } from '#nfts/types';
import { usePopupSelector } from '#popup/store/react';
import * as styles from '#ui/components/pages/styles/assets.module.styl';
import { SearchInput, TabPanel } from '#ui/components/ui';
import { getNftsLink } from '#ui/urls';

import { MAX_NFT_ITEMS } from '../../../../../constants';
import { sortAndFilterNfts, useUiState } from './helpers';

const PLACEHOLDERS = [...Array(4).keys()].map<Nft>(
  (key) =>
    ({
      creator: `${key}`,
      id: `${key}`,
    }) as Nft,
);

export function TabNfts() {
  const navigate = useNavigate();
  const { t } = useTranslation();

  const userAddress = usePopupSelector((state) => state.selectedAccount?.address ?? '');

  const networkCode = usePopupSelector((state) => state.selectedAccount?.networkCode);

  const myNfts = usePopupSelector((state) => state.balances[userAddress]?.nfts);
  const nfts = usePopupSelector((state) => state.nfts);

  const [filters, setFilters] = useUiState('nftFilters');
  const [term, setTerm] = [
    filters?.term,
    (value: string) => setFilters({ ...filters, term: value }),
  ];

  const nftConfig = usePopupSelector((state) => state.nftConfig);

  const sortedNfts = useMemo(
    () =>
      myNfts && nfts
        ? sortAndFilterNfts(
            myNfts.map((nft) =>
              createNft({
                asset: nft,
                config: nftConfig,
                info: nfts?.[nft.id],
                userAddress,
              }),
            ),
            { term },
          )
        : PLACEHOLDERS,
    [myNfts, nftConfig, nfts, term, userAddress],
  );

  const [creatorNfts, creatorCounts] = useMemo(
    () =>
      sortedNfts.reduce<[Nft[], Record<string, number>]>(
        ([creatorNfts, creatorCounts], current) => {
          const creator = current.creator;
          if (!creator) return [creatorNfts, creatorCounts];

          if (Object.hasOwn(creatorCounts, creator)) {
            creatorCounts[creator] = (creatorCounts[creator] ?? 0) + 1;
            return [creatorNfts, creatorCounts];
          }

          creatorCounts[creator] = 1;
          creatorNfts.push(current);

          return [creatorNfts, creatorCounts];
        },
        [[], {}],
      ),
    [sortedNfts],
  );

  return (
    <TabPanel className={styles.assetsPanel}>
      <div className={styles.filterContainer}>
        <SearchInput
          value={term ?? ''}
          onInput={(e) => setTerm(e.currentTarget.value)}
          onClear={() => setTerm('')}
        />
      </div>
      {sortedNfts.length === 0 ? (
        <div className={clsx('basic500 center margin-min-top', styles.tabInfo)}>
          {term ? (
            <>
              <div className="margin-min">
                {(myNfts?.length ?? 0) > MAX_NFT_ITEMS - 1 ? (
                  <Trans i18nKey="assets.notFoundMaxNFTs" values={{ count: MAX_NFT_ITEMS }} />
                ) : (
                  t('assets.notFoundNFTs')
                )}
              </div>
              <button type="button" className="blue link" onClick={() => setFilters(null)}>
                {t('assets.resetFilters')}
              </button>
            </>
          ) : (
            t('assets.emptyNFTs')
          )}
        </div>
      ) : (
        <NftList
          mode={DisplayMode.Creator}
          nfts={creatorNfts}
          counters={creatorCounts}
          onClick={(asset) => {
            void navigate(`/nft-collection/${asset.creator}`);
          }}
          renderMore={() =>
            (myNfts?.length ?? 0) > MAX_NFT_ITEMS - 1 && (
              <div className={clsx(styles.nftListMore, 'basic500')}>
                <div className="margin-min">
                  {term ? (
                    <Trans
                      t={t}
                      i18nKey="assets.maxFiltersNFTs"
                      values={{ count: MAX_NFT_ITEMS }}
                    />
                  ) : (
                    t('assets.maxNFTs', {
                      count: MAX_NFT_ITEMS,
                    })
                  )}
                </div>
                <a
                  className="blue link"
                  href={networkCode ? getNftsLink(networkCode, userAddress) : undefined}
                  rel="noopener noreferrer"
                  target="_blank"
                >
                  {t('assets.showExplorerNFTs')}
                </a>
              </div>
            )
          }
        />
      )}
    </TabPanel>
  );
}
