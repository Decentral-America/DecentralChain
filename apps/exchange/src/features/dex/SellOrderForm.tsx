/**
 * SellOrderForm Component
 * Form for placing sell orders on the DEX
 * Allows users to specify price, amount, and automatically calculates total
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
 * Title
 */
const Title = styled.h3`
  font-size: ${(p) => p.theme.fontSizes.lg};
  font-weight: ${(p) => p.theme.fontWeights.semibold};
  color: ${(p) => `var(--dir-side, ${p.theme.colors.error})`};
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
 * Percentage button
 */
const PercentageButton = styled.button<{ $isActive?: boolean }>`
  padding: ${(p) => p.theme.spacing.xs};
  font-size: ${(p) => p.theme.fontSizes.xs};
  font-weight: ${(p) => p.theme.fontWeights.medium};
  color: ${(p) =>
    p.$isActive ? `var(--dir-on, ${p.theme.colors.background})` : p.theme.colors.text};
  background: ${(p) => (p.$isActive ? `var(--dir-side, ${p.theme.colors.error})` : p.theme.colors.secondary)};
  border: 1px solid ${(p) => (p.$isActive ? `var(--dir-side, ${p.theme.colors.error})` : p.theme.colors.border)};
  border-radius: ${(p) => p.theme.radii.sm};
  cursor: pointer;
  transition: all 0.2s;

  &:hover {
    background: ${(p) => (p.$isActive ? `var(--dir-side, ${p.theme.colors.error})` : `${`var(--dir-side, ${p.theme.colors.error})`}20`)};
    border-color: ${(p) => `var(--dir-side, ${p.theme.colors.error})`};
  }

  &:disabled {
    opacity: 0.5;
    cursor: not-allowed;
  }
`;

/**
 * SellOrderForm Component
 */
export const SellOrderForm: React.FC = () => {
  const { user, isAuthenticated } = useAuth();
  const selectedPair = useDexStore(selectSelectedPair);
  const pairDecimals = usePairDecimals(selectedPair);
  const { amountDecimals } = pairDecimals;
  const marketData = useDexStore(selectMarketData);
  const addUserOrder = useDexStore(selectAddUserOrder);
  const orderSelection = useDexStore(selectOrderSelection);
  const clearOrderSelection = useDexStore(selectClearOrderSelection);

  const [price, setPrice] = useState<string>('');
  const [amount, setAmount] = useState<string>('');
  const [selectedPercentage, setSelectedPercentage] = useState<number | null>(null);
  const [error, setError] = useState<string>('');

  /**
   * Fetch user balance for amount asset (the asset being sold)
   * Use different hooks depending on whether it's DCC (native) or custom token
   */
  const isDccAmountAsset = !selectedPair?.amountAsset || selectedPair.amountAsset === 'DCC';

  // For DCC (native token), use useBalanceWatcher
  const { balances: dccBalances } = useBalanceWatcher({
    enabled: isAuthenticated && isDccAmountAsset,
  });

  // For custom tokens, use useAssetBalance
  const { data: assetBalanceData } = useAssetBalance(
    user?.address || '',
    selectedPair?.amountAsset || '',
    {
      enabled:
        isAuthenticated && !isDccAmountAsset && !!selectedPair?.amountAsset && !!user?.address,
    },
  );

  // Determine available balance based on asset type
  // Balances arrive in the asset's smallest unit, so they scale by that
  // asset's decimals — not a fixed 10^8. Selling spends the amount asset.
  const availableBalance = useMemo(() => {
    const coins = isDccAmountAsset
      ? (dccBalances?.available ?? 0)
      : (assetBalanceData?.balance ?? 0);
    return coinsToTokens(coins, amountDecimals);
  }, [isDccAmountAsset, dccBalances?.available, assetBalanceData?.balance, amountDecimals]);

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
   * Calculate total (what user receives in price asset)
   */
  const total = useMemo(() => {
    const priceNum = parseFloat(price) || 0;
    const amountNum = parseFloat(amount) || 0;
    return priceNum * amountNum;
  }, [price, amount]);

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

    if (amountNum > availableBalance) {
      setError(
        `Insufficient balance. Available: ${formatAmount(availableBalance)} ${amountAssetName}`,
      );
      return false;
    }

    return true;
  };

  // Matcher settings + signing
  const { data: matcherSettings, isError: isMatcherSettingsError } = useMatcherSettings();
  const placeOrderMutation = usePlaceOrder();
  const { signOrder, isSigning, error: signingError, clearError } = useTransactionSigning();

  // Show signing error alongside form-level error; both clear on next submission attempt
  const displayError = error || signingError?.message || null;

  /**
   * Handle sell order submission
   */
  const handleSellOrder = async () => {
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
        orderType: 'sell',
        price: priceCoins,
        priceAsset: selectedPair?.priceAsset || null,
        timestamp: ts,
        version: 3,
      });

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

      // Add order to local state for immediate UI update
      // result.message.id: the matcher wraps the accepted order in { success, message: Order, status }
      if (result.message.id) {
        addUserOrder({
          amount: amount,
          filled: '0',
          id: result.message.id,
          price: price,
          status: 'pending',
          timestamp: Date.now(),
          type: 'sell',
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
      const errorMessage = err instanceof Error ? err.message : 'Failed to place sell order';
      setError(errorMessage);
    }
  };

  const sellMutation = {
    isPending: placeOrderMutation.isPending || isSigning,
  };

  /**
   * Handle percentage button click
   */
  const handlePercentageClick = (percentage: number) => {
    if (!availableBalance) return;

    setSelectedPercentage(percentage);
    const maxAmount = (availableBalance * percentage) / 100;
    setAmount(maxAmount.toFixed(8));
  };

  /**
   * Handle MAX click
   */
  const handleMaxClick = () => {
    if (!availableBalance) return;

    setSelectedPercentage(100);
    setAmount(availableBalance.toFixed(8));
  };

  /**
   * Handle submit
   */
  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    void handleSellOrder();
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
          <Title>Sell</Title>
        </FormHeader>
        <TicketNotice $tone="neutral">Please select a trading pair</TicketNotice>
      </FormContainer>
    );
  }

  return (
    <FormContainer>
      <FormHeader data-slot="header">
        <Title>Sell {amountAssetName}</Title>
      </FormHeader>

      <FormFields as="form" onSubmit={handleSubmit}>
        {/* Available Balance */}
        <BalanceRow>
          <BalanceLabel>Available</BalanceLabel>
          <BalanceValue>
            <BalanceAmount>
              {formatAmount(availableBalance)} {amountAssetName}
            </BalanceAmount>
          </BalanceValue>
        </BalanceRow>

        {/* Price Input */}
        <Input
          label={`Price (${priceAssetName})`}
          type="number"
          value={price}
          onChange={(e) => {
            setPrice(e.target.value);
            setError('');
          }}
          placeholder="0.00000000"
          step="0.00000001"
          min="0"
          disabled={sellMutation.isPending}
        />

        {/* Amount Input */}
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
            disabled={sellMutation.isPending}
          />
          <BalanceRow>
            <BalanceLabel></BalanceLabel>
            <BalanceValue>
              <MaxButton
                data-slot="max"
                type="button"
                onClick={handleMaxClick}
                disabled={!availableBalance || sellMutation.isPending}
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
              disabled={!availableBalance || sellMutation.isPending}
            >
              {percentage}%
            </PercentageButton>
          ))}
        </PercentageButtons>

        {/* Total (what user receives) */}
        <InfoRow data-slot="info">
          <InfoLabel>Total (Receive)</InfoLabel>
          <InfoValue>
            {formatAmount(total)} {priceAssetName}
          </InfoValue>
        </InfoRow>

        <InfoRow data-slot="info">
          <InfoLabel>Fee</InfoLabel>
          <InfoValue>{feeDcc !== null ? `${formatAmount(feeDcc)} DCC` : '—'}</InfoValue>
        </InfoRow>

        {/* Error Message */}
        {displayError && <TicketNotice role="alert">{displayError}</TicketNotice>}

        {/* Submit Button */}
        <Button
          data-slot="submit"
          type="submit"
          variant="secondary"
          size="large"
          isLoading={sellMutation.isPending}
          disabled={!isAuthenticated || sellMutation.isPending}
        >
          {isAuthenticated ? `Sell ${amountAssetName}` : 'Connect Wallet'}
        </Button>
      </FormFields>
    </FormContainer>
  );
};
