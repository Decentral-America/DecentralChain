import networkConfig from 'virtual:network-config';
import { createContext, type ReactNode, useContext, useMemo } from 'react';
import { config } from '@/config';
import { type ConfigContextType, type NetworkType } from '@/types/config';

const ConfigContext = createContext<ConfigContextType | undefined>(undefined);

/**
 * ConfigProvider component
 * Provides this build's network configuration merged with environment config.
 * There is one build per network, so the network cannot be switched at runtime.
 */
export const ConfigProvider = ({ children }: { children: ReactNode }) => {
  const configValue: ConfigContextType = useMemo(() => {
    // Compute networkByte dynamically from current network code
    const networkByte = networkConfig.code.charCodeAt(0);

    return {
      // Service URLs from network config
      apiUrl: networkConfig.api,
      apiVersion: networkConfig.apiVersion,

      // Assets from network config
      assets: networkConfig.assets || {},
      coinomatUrl: networkConfig.coinomat || '',
      dataServiceUrl: networkConfig.api,
      enableDebug: config.enableDebug,
      enableMocks: config.enableMocks,
      explorerUrl: networkConfig.explorer,

      // DCC Gateway configuration from network config
      gateway: networkConfig.gateway || {},
      // Environment configuration from src/config
      isDevelopment: config.isDevelopment,
      isProduction: config.isProduction,
      isStaging: config.isStaging,

      // Matcher priority list from network config
      matcherPriorityList: networkConfig.matcherPriorityList || [],
      matcherUrl: networkConfig.matcher,

      // Network configuration
      network: config.network as NetworkType,
      networkByte,
      networkCode: networkConfig.code,
      nodeListUrl: networkConfig.nodeList,
      nodeUrl: networkConfig.node,

      // Oracle addresses from network config
      oracles: networkConfig.oracles,
      privacyUrl: networkConfig.privacyPolicy,

      // Application URLs from network config
      supportUrl: networkConfig.support,
      termsUrl: networkConfig.termsAndConditions,
      tokenRatingUrl: networkConfig.tokenrating || '',

      // Trading pairs from network config
      tradingPairs: (networkConfig.tradingPairs || []) as [string, string][],
    };
  }, []);

  return <ConfigContext.Provider value={configValue}>{children}</ConfigContext.Provider>;
};

/**
 * useConfig hook
 * Access network configuration throughout the application
 * @throws {Error} If used outside ConfigProvider
 */
export const useConfig = (): ConfigContextType => {
  const context = useContext(ConfigContext);
  if (!context) {
    throw new Error('useConfig must be used within ConfigProvider');
  }
  return context;
};
