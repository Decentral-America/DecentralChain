/**
 * BuyOrderForm Component
 * Form for placing buy orders on the DEX
 * Allows users to specify price, amount, and automatically calculates total
 * Mirrors SellOrderForm structure for consistency
 */
import type React from 'react';
import { useEffect, useMemo, useState } from 'react';
import styled from 'styled-components';
import { useAssetBalance } from '@/api/services/assetsService';
import {
  getMatcherBaseFee,
  useMatcherSettings,
  usePlaceOrder,
} from '@/api/services/matcherService';
import { Button } from '@/components/atoms/Button';
import { Input } from '@/components/atoms/Input';
import { TicketNotice } from '@/components/premium/OrderTicket';
import { useAuth } from '@/contexts/AuthContext';
import { useBalanceWatcher } from '@/hooks/useBalanceWatcher';
import { type SignedOrderResult, useTransactionSigning } from '@/hooks/useTransactionSigning';
import {
  selectAddUserOrder,
  selectClearOrderSelection,
  selectMarketData,
  selectOrderBook,
  selectOrderSelection,
  selectSelectedPair,
  useDexStore,
} from '@/stores/dexStore';
import { formatAmount } from '@/utils/formatters';
import { buildOrderCoins, coinsToTokens, DCC_DECIMALS } from './orderScaling';
import { usePairDecimals } from './usePairDecimals';

/**
 * Form container
 */
const FormContainer = styled.div`
  display: flex;
  flex-direction: column;
  height: 100%;
  /*
   * No padding or fill of its own. The terminal rail already provides both,
   * and a second inset made the form read as a card dropped onto the surface
   * rather than part of it.
   */
  padding: 0;
  background: transparent;
`;

/**
 * Form header
 */
const FormHeader = styled.div`
  margin-bottom: ${(p) => p.theme.spacing.md};
`;

/**
 * Title (green for buy)
 */
const Title = styled.h3`
  font-size: ${(p) => p.theme.fontSizes.lg};
  font-weight: ${(p) => p.theme.fontWeights.semibold};
  color: ${(p) => `var(--dir-side, ${p.theme.colors.success})`};
  margin: 0;
`;

/**
 * Form fields
 */
const FormFields = styled.div`
  display: flex;
  flex-direction: column;
  gap: ${(p) => p.theme.spacing.md};
  flex: 1;
`;

/**
 * Info row
 */
/**
 * Ask / Bid / Last quick-fill.
 *
 * Typing a limit price by hand on a book with a wide spread is how an order
 * ends up nowhere near the market. These paste the three prices a trader
 * actually reaches for.
 */
const PriceHintRow = styled.div`
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: ${(p) => p.theme.spacing.sm};
`;

const PriceHints = styled.div`
  display: flex;
  gap: ${(p) => p.theme.spacing.xs};
`;

const PriceHint = styled.button`
  background: none;
  border: none;
  cursor: pointer;
  padding: 2px 6px;
  font-size: ${(p) => p.theme.fontSizes.xs};
  color: ${(p) => p.theme.colors.textMuted};
  &:hover:not(:disabled) {
    color: ${(p) => p.theme.colors.primary};
  }
  &:disabled {
    cursor: not-allowed;
    opacity: 0.5;
  }
`;

const InfoRow = styled.div`
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: ${(p) => p.theme.spacing.sm};
  background: ${(p) => p.theme.colors.secondary};
  border-radius: 10px;
`;

/**
 * Info label
 */
const InfoLabel = styled.span`
  font-size: ${(p) => p.theme.fontSizes.sm};
  color: ${(p) => p.theme.colors.textSecondary};
`;

/**
 * Info value
 */
const InfoValue = styled.span`
  font-size: ${(p) => p.theme.fontSizes.sm};
  font-weight: ${(p) => p.theme.fontWeights.medium};
  color: ${(p) => p.theme.colors.text};
  font-family: ${(p) => p.theme.fonts.mono};
  font-variant-numeric: tabular-nums;
`;

/**
 * Balance row
 */
const BalanceRow = styled.div`
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: ${(p) => p.theme.spacing.xs};
`;

/**
 * Balance label
 */
const BalanceLabel = styled.span`
  font-size: ${(p) => p.theme.fontSizes.xs};
  color: ${(p) => p.theme.colors.textSecondary};
`;

/**
 * Balance value with max button
 */
const BalanceValue = styled.div`
  display: flex;
  align-items: center;
  gap: ${(p) => p.theme.spacing.xs};
`;

/**
 * Balance amount
 */
const BalanceAmount = styled.span`
  font-size: ${(p) => p.theme.fontSizes.xs};
  color: ${(p) => p.theme.colors.text};
  font-family: ${(p) => p.theme.fonts.mono};
  font-variant-numeric: tabular-nums;
`;

/**
 * MAX button
 */
const MaxButton = styled.button`
  padding: 2px 6px;
  font-size: ${(p) => p.theme.fontSizes.xs};
  font-weight: ${(p) => p.theme.fontWeights.medium};
  color: ${(p) => p.theme.colors.primary};
  background: transparent;
  border: 1px solid ${(p) => p.theme.colors.primary};
  border-radius: ${(p) => p.theme.radii.sm};
  cursor: pointer;
  transition: all 0.2s;

  &:hover {
    background: ${(p) => p.theme.colors.primary}15;
  }

  &:disabled {
    opacity: 0.5;
    cursor: not-allowed;
  }
`;

/**
 * Percentage buttons
 */
const PercentageButtons = styled.div`
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: ${(p) => p.theme.spacing.xs};
`;

/**
 * Percentage button (green for buy)
 */
const PercentageButton = styled.button<{ $isActive?: boolean }>`
  padding: ${(p) => p.theme.spacing.xs};
  font-size: ${(p) => p.theme.fontSizes.xs};
  font-weight: ${(p) => p.theme.fontWeights.medium};
  color: ${(p) =>
    p.$isActive ? `var(--dir-on, ${p.theme.colors.background})` : p.theme.colors.text};
  background: ${(p) => (p.$isActive ? `var(--dir-side, ${p.theme.colors.success})` : p.theme.colors.secondary)};
  border: 1px solid ${(p) => (p.$isActive ? `var(--dir-side, ${p.theme.colors.success})` : p.theme.colors.border)};
  border-radius: ${(p) => p.theme.radii.sm};
  cursor: pointer;
  transition: all 0.2s;

  &:hover {
    background: ${(p) => (p.$isActive ? `var(--dir-side, ${p.theme.colors.success})` : `${`var(--dir-side, ${p.theme.colors.success})`}20`)};
    border-color: ${(p) => `var(--dir-side, ${p.theme.colors.success})`};
  }

  &:disabled {
    opacity: 0.5;
    cursor: not-allowed;
  }
`;

/**
 * BuyOrderForm Component
 */
export const BuyOrderForm: React.FC = () => {
  const { user, isAuthenticated } = useAuth();
  const selectedPair = useDexStore(selectSelectedPair);
  const pairDecimals = usePairDecimals(selectedPair);
  const { priceDecimals } = pairDecimals;
  const marketData = useDexStore(selectMarketData);
  const orderBook = useDexStore(selectOrderBook);
  const addUserOrder = useDexStore(selectAddUserOrder);
  const orderSelection = useDexStore(selectOrderSelection);
  const clearOrderSelection = useDexStore(selectClearOrderSelection);

  const [price, setPrice] = useState<string>('');
  const [amount, setAmount] = useState<string>('');
  const [selectedPercentage, setSelectedPercentage] = useState<number | null>(null);
  const [error, setError] = useState<string>('');

  /**
   * Fetch user balance for price asset (the asset used to buy)
   * Use different hooks depending on whether it's DCC (native) or custom token
   */
  const isDccPriceAsset = !selectedPair?.priceAsset || selectedPair.priceAsset === 'DCC';

  // For DCC (native token), use useBalanceWatcher
  const { balances: dccBalances } = useBalanceWatcher({
    enabled: isAuthenticated && isDccPriceAsset,
  });

  // For custom tokens, use useAssetBalance
  const { data: assetBalanceData } = useAssetBalance(
    user?.address || '',
    selectedPair?.priceAsset || '',
    {
      enabled: isAuthenticated && !isDccPriceAsset && !!selectedPair?.priceAsset && !!user?.address,
    },
  );

  // Determine available balance based on asset type
  // Balances arrive in the asset's smallest unit, so they scale by that
  // asset's decimals — not a fixed 10^8. Buying spends the price asset.
  const availableBalance = useMemo(() => {
    const coins = isDccPriceAsset
      ? (dccBalances?.available ?? 0)
      : (assetBalanceData?.balance ?? 0);
    return coinsToTokens(coins, priceDecimals);
  }, [isDccPriceAsset, dccBalances?.available, assetBalanceData?.balance, priceDecimals]);

  // Get display names from pair
  const priceAssetName = selectedPair?.priceAssetName || 'DCC';
  const amountAssetName = selectedPair?.amountAssetName || 'Asset';

  /**
   * Auto-fill price with current market price
   */
  useEffect(() => {
    if (marketData.currentPrice && !price) {
      setPrice(marketData.currentPrice.toFixed(8));
    }
  }, [marketData.currentPrice, price]);

  /**
   * Copy a clicked order-book level into the ticket. Declared after the market
   * price auto-fill so the click wins when both run on the same render.
   */
  useEffect(() => {
    if (!orderSelection) return;
    setPrice(orderSelection.price);
    setAmount(orderSelection.amount);
    setSelectedPercentage(null);
    setError('');
  }, [orderSelection]);

  /**
   * Calculate total (what user pays in price asset)
   */
  const total = useMemo(() => {
    const priceNum = parseFloat(price) || 0;
    const amountNum = parseFloat(amount) || 0;
    return priceNum * amountNum;
  }, [price, amount]);

  /**
   * Calculate max amount user can buy with available balance
   */
  const maxBuyableAmount = useMemo(() => {
    const priceNum = parseFloat(price) || 0;
    if (priceNum === 0) return 0;
    return availableBalance / priceNum;
  }, [availableBalance, price]);

  /**
   * Validate form
   */
  const validate = (): boolean => {
    setError('');

    if (!isAuthenticated) {
      setError('Please connect your wallet');
      return false;
    }

    if (!selectedPair) {
      setError('Please select a trading pair');
      return false;
    }

    const priceNum = parseFloat(price);
    const amountNum = parseFloat(amount);

    if (!price || Number.isNaN(priceNum) || priceNum <= 0) {
      setError('Please enter a valid price');
      return false;
    }

    if (!amount || Number.isNaN(amountNum) || amountNum <= 0) {
      setError('Please enter a valid amount');
      return false;
    }

    if (total > availableBalance) {
      setError(
        `Insufficient balance. Available: ${formatAmount(availableBalance)} ${priceAssetName}`,
      );
      return false;
    }

    return true;
  };

  // Get matcher settings for public key and fees
  const { data: matcherSettings, isError: isMatcherSettingsError } = useMatcherSettings();
  const placeOrderMutation = usePlaceOrder();
  const { signOrder, isSigning, error: signingError, clearError } = useTransactionSigning();

  /**
   * Handle buy order submission
   */
  const handleBuyOrder = async () => {
    clearError();
    if (!validate()) {
      return;
    }

    if (!matcherSettings?.matcherPublicKey) {
      setError(
        isMatcherSettingsError
          ? 'Unable to fetch matcher settings — check your network connection'
          : 'Matcher settings not loaded. Please wait and try again.',
      );
      return;
    }

    try {
      const ts = Date.now();
      const matcherFee = getMatcherBaseFee(matcherSettings.orderFee);

      // Sign the order using the user's seed — produces a valid signed order with proofs
      // signOrder returns Promise<SignedOrderResult> — no cast needed
      const coins = buildOrderCoins(amount, price, pairDecimals);
      if (!coins.ok) {
        setError(coins.error);
        return;
      }
      const { amountCoins, priceCoins } = coins;

      const signedOrder: SignedOrderResult = await signOrder({
        amount: amountCoins,
        amountAsset: selectedPair?.amountAsset || null,
        expiration: ts + 29 * 24 * 60 * 60 * 1000,
        matcherFee,
        matcherPublicKey: matcherSettings.matcherPublicKey,
        orderType: 'buy',
        price: priceCoins,
        priceAsset: selectedPair?.priceAsset || null,
        timestamp: ts,
        version: 3,
      });

      // Place signed order via matcher API
      const result = await placeOrderMutation.mutateAsync({
        amount: signedOrder.amount,
        assetPair: signedOrder.assetPair,
        expiration: signedOrder.expiration,
        id: signedOrder.id,
        matcherFee: signedOrder.matcherFee,
        matcherFeeAssetId: signedOrder.matcherFeeAssetId ?? null,
        matcherPublicKey: signedOrder.matcherPublicKey,
        orderType: signedOrder.orderType,
        price: signedOrder.price,
        proofs: signedOrder.proofs,
        senderPublicKey: signedOrder.senderPublicKey,
        timestamp: signedOrder.timestamp,
        version: signedOrder.version,
      });

      // Success handling
      // result.message.id: the matcher wraps the accepted order in { success, message: Order, status }
      if (result.message.id) {
        addUserOrder({
          amount: amount,
          filled: '0',
          id: result.message.id,
          price: price,
          status: 'pending',
          timestamp: Date.now(),
          type: 'buy',
        });
      }

      // Reset form
      setPrice(marketData.currentPrice?.toFixed(8) || '');
      setAmount('');
      setSelectedPercentage(null);
      setError('');
      // The level has been used; a remounted form must not bring it back.
      clearOrderSelection();
    } catch (err) {
      // SigningError (thrown by withSigning) is already captured in signingError state.
      // Only set form-level error for non-signing failures (e.g. network error on placeOrder).
      if (
        err != null &&
        typeof err === 'object' &&
        'code' in err &&
        (err as { code: string }).code === 'SIGNING_FAILED'
      ) {
        return;
      }
      const errorMessage = err instanceof Error ? err.message : 'Failed to place buy order';
      setError(errorMessage);
    }
  };

  // Pending state for button/input disabled binding
  const buyMutation = {
    isPending: placeOrderMutation.isPending || isSigning,
  };

  // Show signing error if present (user can retry — button is re-enabled on completion)
  const displayError = error || signingError?.message || null;

  /**
   * Handle percentage button click - calculates amount based on available balance
   */
  const handlePercentageClick = (percentage: number) => {
    if (!availableBalance || !parseFloat(price)) return;

    setSelectedPercentage(percentage);
    const maxAmount = (maxBuyableAmount * percentage) / 100;
    setAmount(maxAmount.toFixed(8));
  };

  /**
   * Handle MAX click - use all available balance
   */
  const handleMaxClick = () => {
    if (!maxBuyableAmount) return;

    setSelectedPercentage(100);
    setAmount(maxBuyableAmount.toFixed(8));
  };

  /**
   * Handle submit
   */
  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    void handleBuyOrder();
  };

  // The fee the order is signed with, read from the matcher. A dash until the
  // settings arrive, rather than a figure the order may not carry.
  const feeDcc = matcherSettings
    ? coinsToTokens(getMatcherBaseFee(matcherSettings.orderFee), DCC_DECIMALS)
    : null;

  if (!selectedPair) {
    return (
      <FormContainer>
        <FormHeader data-slot="header">
          <Title>Buy</Title>
        </FormHeader>
        <TicketNotice $tone="neutral">Please select a trading pair</TicketNotice>
      </FormContainer>
    );
  }

  return (
    <FormContainer>
      <FormHeader data-slot="header">
        <Title>Buy {amountAssetName}</Title>
      </FormHeader>

      <FormFields as="form" onSubmit={handleSubmit}>
        {/* Available Balance (in price asset - what user pays with) */}
        <BalanceRow>
          <BalanceLabel>Available</BalanceLabel>
          <BalanceValue>
            <BalanceAmount>
              {formatAmount(availableBalance)} {priceAssetName}
            </BalanceAmount>
          </BalanceValue>
        </BalanceRow>

        {/* Limit price, with the three prices worth one click */}
        <PriceHintRow>
          <InfoLabel>Limit price</InfoLabel>
          <PriceHints>
            {(
              [
                ['Ask', orderBook.asks[0]?.price],
                ['Bid', orderBook.bids[0]?.price],
                ['Last', marketData.currentPrice ? String(marketData.currentPrice) : undefined],
              ] as const
            ).map(([label, value]) => (
              <PriceHint
                key={label}
                type="button"
                disabled={!value || buyMutation.isPending}
                onClick={() => {
                  if (value) {
                    setPrice(String(value));
                    setError('');
                  }
                }}
              >
                {label}
              </PriceHint>
            ))}
          </PriceHints>
        </PriceHintRow>

        <Input
          label={`Price (${priceAssetName})`}
          type="number"
          value={price}
          onChange={(e) => {
            setPrice(e.target.value);
            setError('');
            // Recalculate max buyable amount when price changes
            if (selectedPercentage !== null) {
              const priceNum = parseFloat(e.target.value) || 0;
              if (priceNum > 0) {
                const maxAmt = (availableBalance / priceNum) * (selectedPercentage / 100);
                setAmount(maxAmt.toFixed(8));
              }
            }
          }}
          placeholder="0.00000000"
          step="0.00000001"
          min="0"
          disabled={buyMutation.isPending}
        />

        {/* Amount Input (what user receives) */}
        <div>
          <Input
            label={`Amount (${amountAssetName})`}
            type="number"
            value={amount}
            onChange={(e) => {
              setAmount(e.target.value);
              setSelectedPercentage(null);
              setError('');
            }}
            placeholder="0.00000000"
            step="0.00000001"
            min="0"
            disabled={buyMutation.isPending}
          />
          <BalanceRow>
            <BalanceLabel></BalanceLabel>
            <BalanceValue>
              <MaxButton
                data-slot="max"
                type="button"
                onClick={handleMaxClick}
                disabled={!availableBalance || !parseFloat(price) || buyMutation.isPending}
              >
                MAX
              </MaxButton>
            </BalanceValue>
          </BalanceRow>
        </div>

        {/* Percentage Buttons */}
        <PercentageButtons data-slot="quick">
          {[25, 50, 75, 100].map((percentage) => (
            <PercentageButton
              key={percentage}
              type="button"
              $isActive={selectedPercentage === percentage}
              onClick={() => handlePercentageClick(percentage)}
              disabled={!availableBalance || !parseFloat(price) || buyMutation.isPending}
            >
              {percentage}%
            </PercentageButton>
          ))}
        </PercentageButtons>

        {/* Total (what user pays) */}
        <InfoRow data-slot="info">
          <InfoLabel>Total (Pay)</InfoLabel>
          <InfoValue>
            {formatAmount(total)} {priceAssetName}
          </InfoValue>
        </InfoRow>

        <InfoRow data-slot="info">
          <InfoLabel>Fee</InfoLabel>
          <InfoValue>{feeDcc !== null ? `${formatAmount(feeDcc)} DCC` : '—'}</InfoValue>
        </InfoRow>

        <InfoRow data-slot="info">
          <InfoLabel>Expiration</InfoLabel>
          <InfoValue>29 days</InfoValue>
        </InfoRow>

        {/* Error Message */}
        {displayError && <TicketNotice role="alert">{displayError}</TicketNotice>}

        {/* Submit Button */}
        <Button
          data-slot="submit"
          type="submit"
          variant="primary"
          size="large"
          isLoading={buyMutation.isPending}
          disabled={!isAuthenticated || buyMutation.isPending}
        >
          {isAuthenticated ? `Buy ${amountAssetName}` : 'Connect Wallet'}
        </Button>
      </FormFields>
    </FormContainer>
  );
};
