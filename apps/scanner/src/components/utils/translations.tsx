import React from 'react';

import { type Language } from '@/types';

export const translations: Record<Language, Record<string, string>> = {
  en: {
    // Popular Features Section

    active: 'Active',
    activeLeases: 'Active Leases',
    address: 'Address',
    addressColon: 'Address:',
    // ── Keys used by pages but previously undefined (AUD-071) ──
    addressCopied: 'Address copied',
    addressDetails: 'Address Details',
    addressesCountLabel: 'Addresses',
    advancedAnalytics: 'Advanced analytics and performance metrics',
    alertHeightMinOne: 'Height must be 1 or greater.',
    alertHeightTooOld:
      'Height {inputHeight} is older than the node can serve. Nodes keep the last {maxRollback} blocks, so use height {absoluteMinHeight} or later.',
    alertHeightTooRecent:
      'Height {inputHeight} is too recent. Stay at least {buffer} blocks below the current height ({current}): use height {safeMaxHeight} or earlier.',
    alertWaitForHeight: 'The current block height is still loading. Try again in a moment.',
    allKnownPeers: 'All Known Peers',
    allPeers: 'All Peers',
    allTradingPairs: 'All Trading Pairs',
    allTypes: 'All Types',
    amount: 'Amount',
    // nodeInformation: "Node Information", - ALREADY EXISTS
    // DistributionTool - new additions
    analyzeHolderDistribution: 'Analyze the holder distribution of any asset',
    // Layout & Navigation
    appName: 'DecentralChain',
    appSubtitle: 'Blockchain Explorer',

    asset: 'Asset',
    assetActivity: 'Asset Activity (Last 24h Est.)',

    assetAlreadyHasLogo:
      'This asset already has an approved logo. You cannot submit a new request to change it.',
    assetBalances: 'Asset Balances',
    // enterAssetId: "Enter Asset ID...", - ALREADY EXISTS
    assetDetails: 'Asset Details',

    // DistributionTool
    assetDistributionTool: 'Asset Distribution Tool',
    assetId: 'Asset ID',
    assetIdLabel: 'Asset ID',
    assetIdPlaceholder: 'Asset ID (leave empty for DCC)',
    assetInformation: 'Asset Information',

    assetLogoDesc:
      'Add a custom logo to your asset. Once submitted, an admin will review and approve your request.',
    assetName: 'Asset Name',
    assets: 'Assets',
    autoRefresh: 'Auto-refresh',
    avgBlockSize: 'Avg Block Size',
    avgBlockTime: 'Avg Block Time',
    avgTxPerBlock: 'Avg Tx per Block',
    back: 'Back',
    balance: 'Balance',
    balanceHuman: 'Balance',
    balanceRaw: 'Balance (raw units)',
    balances: 'Balances',
    blacklisted: 'Blacklisted',

    // Connection Status
    blockchainHeight: 'Blockchain Height',

    // Blocks Page
    blockExplorer: 'Block Explorer',
    blockFeed: 'Block Feed',
    blockGeneratorStatus: 'Block Generator Status',

    // Time

    // Errors

    blockHeight: 'Block Height',
    blockId: 'Block ID',
    blockSize: 'Block Size',
    blocks: 'Blocks',
    blocksAnalyzed: 'Blocks Analyzed',
    blockTime: 'Block Time (Last 50 Blocks)',
    buildingButton: 'Building…',
    buildMapButton: 'Build Map',
    bytes: 'Bytes',

    change24h: 'Change 24h',
    clearButton: 'Clear',
    comprehensiveAnalysis: 'Comprehensive Analysis',
    configureNode:
      'Configure your custom node endpoint. Leave empty to use the default public node.',
    configureNodeEndpoint:
      'Configure your custom node endpoint. Leave empty to use the default public node.',

    configureNodeUrl:
      'Please configure your node URL in the "Node Configuration" tab to use these features.',
    confirmed: 'Confirmed',
    connected: 'Connected',
    connectedPeers: 'Connected Peers',
    connectedPeersList: 'Connected Peers',
    copyAddress: 'Copy address',
    copyAssetId: 'Copy asset ID',
    copyBlockId: 'Copy Block ID',
    // transactionId: "Transaction ID", - ALREADY EXISTS
    copyTransactionId: 'Copy transaction ID',
    corsNote:
      'Local nodes (127.0.0.1) may fail the browser test due to CORS restrictions, but will still work within the application. Public HTTPS nodes work best for browser testing.',
    corsRestriction:
      'Local nodes (127.0.0.1) may fail the browser test due to CORS restrictions, but will still work within the application. Public HTTPS nodes work best for browser testing.',
    country: 'Country',
    cumulativePercent: 'Cumulative %',
    currentHeight: 'Current Height',

    // Navigation
    dashboard: 'Dashboard',

    dccReportsDesc:
      'Access comprehensive monthly reports about the DecentralChain ecosystem, including blockchain metrics, user growth, and network performance.',
    decimals: 'Decimals',
    declaredAddress: 'Declared Address',
    defaultHeightValue: 'Default: {height}',
    demoDataDescription:
      'This map displays simulated transaction data for demonstration purposes. In a production environment, it would show real transaction relationships from the blockchain.',
    demoDataNote: 'Demo Data',
    demoMode: 'Demo Mode',
    description: 'Description',

    // DEX Pairs
    dexPairs: 'DEX Pairs',
    dexTradingPairs: 'DEX Trading Pairs',
    disabled: 'Disabled',
    distribution: 'Distribution',

    // Logo Requests

    // Popular Features
    distributionAnalysis: 'Distribution Analysis',
    edgeIsTransfer: 'Edge = transfer',
    enabled: 'Enabled',
    ensureCorrectAssetId: '• Ensure the asset ID is correct',
    enterAddress: 'Enter address...',
    enterAssetId: 'Enter asset ID...',
    enterTransactionId: 'Enter transaction ID...',
    errorBuildingGraph: 'Error building the transaction graph',
    errorFailedToBuildGraph: 'Failed to build the transaction graph.',
    errorFailedToRenderGraph: 'Failed to render the transaction graph.',
    errorInvalidAddressFormat: 'Invalid address format.',
    errorOccurred: 'Error',
    errorRenderingGraph: 'Error rendering the transaction graph',
    errorRootAddressRequired: 'Enter a starting address.',
    exploreDexPairs: 'Explore all available trading pairs on the decentralized exchange',
    // distributionAnalysis: "Distribution Analysis", - ALREADY EXISTS
    exploreHolderDistribution: 'Explore Holder Distribution',
    failedToFetchData: 'Failed to fetch data.',
    failedToLoadAsset: 'Failed to load asset',
    failedToLoadTransaction: 'Failed to load transaction',
    // fee: "Fee", - ALREADY EXISTS
    failedToLoadUnconfirmed: 'Failed to load unconfirmed transactions',
    fee: 'Fee',
    fetchDistribution: 'Fetch Distribution',
    fetchesAllHolders:
      'This tool fetches ALL holders by paginating through the API (1000 addresses per page).',
    fetching: 'Fetching...',
    fetchingData: 'Fetching distribution data...',
    forBestResults:
      'For best results, use a height at least {buffer} blocks behind current ({current}).',
    from: 'From',
    generator: 'Generator',
    geographicalDistribution: 'Geographical distribution of connected peers',
    geolocatedPeers: 'Geolocated Peers',
    giniCoefficient: 'Gini Coefficient',
    graphConfigurationTitle: 'Graph Configuration',
    graphTouchDisable: 'Done: swipe scrolls the page',
    graphTouchEnable: 'Interact with graph',
    height: 'Height',
    heightOptional: 'Height (Optional)',
    hideTransactions: 'Hide Transactions',
    high24h: '24h High',
    highConcentration: 'High concentration',
    historyReplier: 'History Replier',
    holderList: 'Holder List',
    holderTiers: 'Holder Tiers',
    hopsExploredLabel: 'Hops Explored',
    inactive: 'Inactive',
    initializingProgress: 'Initializing…',
    issuer: 'Issuer',
    lastBlock: 'Last Block',
    lastPrice: 'Last Price',
    lastSeen: 'Last Seen',
    latestBlock: 'Latest Block',
    launchDistributionTool: 'Launch Distribution Tool',
    leaseId: 'Lease ID',
    leases: 'Leases',
    legendClickEdge: 'Click an edge to copy its transaction ID.',
    legendClickNode: 'Click a node to copy its address.',
    legendDragNodes: 'Drag nodes to rearrange the graph.',
    legendEdgeWidth: 'Edge width reflects the amount transferred.',
    legendNodeSize: 'Node size reflects the volume the address moved.',
    legendTitle: 'Legend',
    live: 'Live',

    // BlockFeed
    liveBlockFeed: 'Live Block Feed',
    loadingHeight: 'Loading...',
    locationColon: 'Location:',
    low24h: '24h Low',
    lowConcentration: 'Low concentration',
    maxBlockSize: 'Max Block Size',
    maxHopsLabel: 'Max Hops (1-4)',
    mediumConcentration: 'Medium concentration',
    monitoringNewBlocks: 'Monitoring for new blocks',
    morePagesLoading: 'More pages loading...',
    mostActiveAssets: 'Most Active Assets',
    networkMap: 'Network Map',

    // NetworkMap - new additions
    networkMapTitle: 'Network Map',

    // Dashboard
    networkOverview: 'Network Overview',

    // Peers - new additions
    networkPeers: 'Network Peers',

    // NetworkStatistics - new additions
    networkStatisticsTitle: 'Network Statistics',
    networkStats: 'Network Stats',
    networkUtilization: 'Network Utilization - Block Size (Last 50 Blocks)',
    newUsers: 'New Users',
    next: 'Next',
    nftCollection: 'NFT Collection',
    nfts: 'NFTs',
    no: 'No',
    noActiveLeases: 'No active leases',

    // Dashboard - Asset Activity
    // Note: Some of these keys are now also defined under the main Dashboard section as per outline.
    // If there's a conflict, the last definition in the object takes precedence.
    // However, for clarity and adherence to instructions, existing keys here are preserved.
    noAssetActivity: 'No asset activity data available',
    noBalancesFound: 'No balances found',
    node: 'Node',
    nodeInformation: 'Node Information',

    // Node - new additions
    nodeInformationTitle: 'Node Information',
    nodeIsAddress: 'Node = address',

    // Node Configuration

    nodeName: 'Node Name',
    nodeStatus: 'Node Status',
    nodeVersion: 'Node Version',
    noNFTsFound: 'No NFTs found',
    noPeersFound: 'No peers found',
    noResultsFound: 'No results found.',
    noTradingPairs: 'No trading pairs available',
    noTransactionsFound: 'No transactions found',
    noTransactionsInBlock: 'No transactions in this block',
    noTransactionsMatch: 'No transactions match your search',
    noUnconfirmedTransactions: 'No unconfirmed transactions',
    pageOf: 'Page {current} of {total}',
    pagesFetched: 'Page {pages} • {holders} holders found',
    pair: 'Pair',
    pauseFeed: 'Pause Feed',
    peerDetails: 'Peer Details',
    peerDistribution: 'Peer Distribution',
    peers: 'Peers',
    pendingTransactions: 'Pending Transactions',
    prev: 'Prev',
    previous: 'Previous',
    processingAddressProgress: 'Hop {hop}: processed {processed} of {totalRemaining} addresses…',
    rank: 'Rank',
    rawAssetData: 'Raw Asset Data',
    rawNodeData: 'Raw Node Data',
    // sender: "Sender", - ALREADY EXISTS
    // recipient: "Recipient", - ALREADY EXISTS
    // amount: "Amount", - ALREADY EXISTS
    rawTransactionData: 'Raw Transaction Data',
    realtimeBlockUpdates: 'Real-time block updates from the blockchain',
    realtimeStats: 'Real-time blockchain statistics and metrics',
    recentBlocks: 'Recent Blocks',
    recentTransactions: 'Recent Transactions',
    recipient: 'Recipient',
    refreshDccReportsDesc:
      'Clear cache for all DCC Monthly Ecosystem Reports (English and Spanish)',
    regionsSimulated: 'Regions (Simulated)',
    reissuable: 'Reissuable',
    reportsCacheCleared:
      'Reports cache cleared! All users will fetch fresh data on their next visit.',

    reportsCacheDesc:
      'Manage cached report data. When reports are updated or regenerated, you can clear the cache to force all users to fetch the latest versions.',
    resumeFeed: 'Resume Feed',
    reward: 'Reward',
    rootAddressLabel: 'Starting Address',

    // Search
    search: 'Search',

    // Address
    searchAddress: 'Search Address',

    // Asset
    searchAsset: 'Search Asset',
    searchByIdOrAddress: 'Search by ID or address...',
    searchBySenderRecipient: 'Search by ID, sender, recipient...',
    searchPairs: 'Search pairs...',

    // Transaction
    searchTransaction: 'Search Transaction',
    seconds: 'Seconds',
    sender: 'Sender',
    showingBlocks: 'Showing blocks',
    showingHolders: 'Showing {from} to {to} of {total} holders',
    showTransactions: 'Show Transactions',
    simulated: '(simulated)',
    simulatedData:
      'This map uses simulated geolocation data for demonstration purposes. In a production environment, peer IP addresses would be geolocated using a dedicated geolocation service. The actual locations may differ significantly.',
    snapshotAt: 'Snapshot at height {height}',
    startingAddressPlaceholder: 'DCC address to start from',
    stateHeight: 'State Height',

    // Transaction Types

    // Common
    status: 'Status',
    summaryStats: 'Summary Statistics (Last 100 Blocks)',
    supply: 'Supply',
    supplyPercent: '% Supply',
    suspended: 'Suspended',
    time: 'Time',
    timestamp: 'Timestamp',
    to: 'To',
    toolFetchesAllHolders:
      'This tool fetches ALL holders by paginating through the API (1000 addresses per page). For best results, use a height at least {buffer} blocks behind current ({current}). Valid range: {min} to {max}.',
    // transactionDistribution: "Transaction Distribution" - ALREADY EXISTS
    topAssets: 'Top Assets',
    totalHolders: 'Total Holders',
    totalInParens: '({total} Total)',
    totalPairs: 'Total Pairs',
    totalQuantity: 'Total Quantity',
    totalRevenue: 'Total Revenue',
    totalTrades24h: 'Total Trades (24h)',
    totalTransactions: 'Total Transactions',
    totalUsers: 'Total Users',
    totalVolume: 'Total Volume',
    totalVolume24h: 'Total Volume (24h)',
    trades: 'Trades',
    transactionDetails: 'Transaction Details',

    transactionDistribution: 'Transaction Distribution (Network)',
    transactionGraphTitle: 'Transaction Graph',
    transactionHistoryUnavailable:
      'Transaction history is currently unavailable. The recent transactions API endpoint is not responding.',
    transactionId: 'Transaction ID',
    transactionInformation: 'Transaction Information',
    transactionMap: 'Transaction Map',

    // TransactionMap - new additions
    transactionMapTitle: 'Transaction Network Map',
    transactionNotFound:
      'Transaction not found. It may be invalid or not yet propagated through the network.',
    // blockHeight: "Block Height", - ALREADY EXISTS
    transactionParties: 'Transaction Parties',
    transactions: 'Transactions',
    transactionsPerBlock: 'Transactions per Block (Last 50 Blocks)',

    transactionsPerSecond: 'Transactions/Second',
    transactionsWaitingBlocks: 'Transactions waiting to be included in blocks',
    transactionVolume: 'Transaction Volume',
    transactionVolumeTrend: 'Transaction Volume Trend (Last 24h Estimate)',
    transferred: 'transferred',
    transfersCountLabel: 'Transfers',
    treatAsNativeLabel: 'Treat as native DCC',
    troubleshooting: 'Troubleshooting:',
    tryAgain: 'Try Again',
    tryOlderHeight: "• Try a height that's {buffer}+ blocks behind current height {current}",
    txAbbreviation: 'tx',
    txIdCopied: 'Transaction ID copied',
    txPerAddressLimitLabel: 'Transactions per Address (50-500)',
    txs: 'Txs',
    txsShort: 'tx',
    txType1: 'Genesis',
    txType2: 'Payment',
    txType3: 'Issue',
    txType4: 'Transfer',
    txType5: 'Reissue',
    txType6: 'Burn',
    txType7: 'Exchange',
    txType8: 'Lease',
    txType9: 'Lease Cancel',
    txType10: 'Create Alias',
    txType11: 'Mass Transfer',
    txType12: 'Data',
    txType13: 'Set Script',
    txType14: 'Sponsor Fee',
    txType15: 'Set Asset Script',
    txType16: 'Invoke Script',
    txType17: 'Update Asset Info',
    txType18: 'Ethereum',
    type: 'Type',
    uiAboutGreenHosting: 'About Green Hosting',
    uiAddressNotFoundText:
      'No wallet address with that ID exists on DecentralChain. Please check the address and try again.',
    uiAddressNotFoundTitle: 'Address Not Found',
    uiAge: 'Age',
    uiAnalyticsPeerStatusAndNode:
      'Analytics, peer status, and node health for the DecentralChain network.',
    uiAnalyzeTokenHolderDistributionWith:
      'Analyze token holder distribution with whale/shrimp breakdowns.',
    uiAnUnexpectedErrorOccurred: 'An unexpected error occurred.',
    uiAnUnexpectedErrorOccurredPlease:
      'An unexpected error occurred. Please try refreshing the page.',
    uiAssetExplorer: 'Asset Explorer',
    uiAssetNotFoundText:
      'No asset with that ID exists on DecentralChain. Please check the asset ID and try again.',
    uiAssetNotFoundTitle: 'Asset Not Found',
    uiAvailable: 'Available',
    uiBalance: 'Balance',
    uiBalanceBreakdown: 'Balance Breakdown',
    uiBlockDetails: 'Block Details',
    uiBlockExplorer: 'Block Explorer',
    uiBlockHash: 'Block hash',
    uiBlockHash2: 'Block Hash',
    uiBlockHeight: 'Block Height',
    uiBlockId: 'Block ID',
    uiBlockInformation: 'Block Information',
    uiBlockNotFoundOrInvalid: 'Block not found or invalid block identifier provided.',
    uiBlockNotFoundText:
      'No block with that height or ID exists on DecentralChain. Please check the value and try again.',
    uiBlockNotFoundTitle: 'Block Not Found',
    uiBlockSignature: 'Block Signature',
    uiBlocksMinute: 'Blocks / Minute',
    uiBlocksProduced: 'Blocks Produced',
    uiBlockTime: 'Block time',
    uiBlockTimeMsLast20: 'Block Time (ms) — last 20 blocks',
    uiBrowseBlocksTransactionsAndAddresses:
      'Browse blocks, transactions, and addresses on the DecentralChain network.',
    uiBytes: 'bytes',
    uiChainPulse: 'Chain Pulse',
    uiChangeLanguage: 'Change language',
    uiClose: 'Close',
    uiConnectedPeers: 'Connected Peers',
    uiCopied: 'Copied',
    uiCopied2: 'Copied!',
    uiCopy: 'Copy',
    uiCopyBlockId: 'Copy block ID',
    uiCopySignature: 'Copy signature',
    uiCopyTxId: 'Copy TX ID',
    uiCopyTxId2: 'Copy tx ID',
    uiCouldNotFindTheRequested: 'Could not find the requested resource',
    uiCrCoin: 'CR Coin',
    uiDccTestnetFaucet: 'DCC Testnet Faucet',
    uiDccToken: 'DCC Token',
    uiDecentralchainLogo: 'DecentralChain logo',
    uiDetailedChartsOnBlockTimes:
      'Detailed charts on block times, transactions, and network health.',
    uiDistributionTool: 'Distribution Tool',
    uiDolphin: 'Dolphin',
    uiEarnedLast100Blocks: 'Earned (last 100 blocks)',
    uiEffective: 'Effective',
    uiEnterYourDccTestnetAddress: 'Enter your DCC testnet address (starts with 3)',
    uiError: 'Error',
    uiEstimatedApy: 'Estimated APY',
    uiExploreTokensNftsAndAsset:
      'Explore tokens, NFTs, and asset distributions across the network.',
    uiFailedToLoadBlock: 'Failed to load block',
    uiFaucet: 'Faucet',
    uiFaucetSent: 'Successfully sent {amount} DCC to your address.',
    uiFeatures: 'Features',
    uiFee: 'Fee:',
    uiFee2: 'Fee',
    uiFees: 'Fees',
    uiFilterByIdSenderRecipient: 'Filter by ID, sender, recipient…',
    uiFirstPage: 'First page',
    uiGenerating: 'Generating',
    uiGeneratingBalance: 'Generating Balance',
    uiGenerator: 'GENERATOR',
    uiGeneratorNoBlocks: 'No blocks produced in the last {count} block window.',
    uiGeneratorNotFoundText:
      'No node with that address was found on DecentralChain. Please check the address and try again.',
    uiGeneratorNotFoundTitle: 'Generator Not Found',
    uiGeneratorStatus: 'Generator Status',
    uiGeneratorSummary: 'Block production & earnings — last {count} blocks (height {from}–{to})',
    uiGoBack: 'Go Back',
    uiGoToDashboard: 'Go to Dashboard',
    uiGreen: 'Green',
    uiGreenHost: 'Green Host',
    uiGreenHosting: 'Green Hosting %',
    uiGreenHosting2: 'Green Hosting',
    uiGreenHostingIndicatesThatThe:
      'Green hosting indicates that the server infrastructure uses renewable energy sources or carbon offset programs. Data is verified by The Green Web Foundation, an independent organization tracking the environmental impact of the internet.',
    uiGreenNodes: 'Green Nodes',
    uiHeight: 'Height:',
    uiHostingDistribution: 'Hosting Distribution',
    uiIfYouExperienceAnyProblems:
      'If you experience any problems with the faucet, please contact us at',
    uiLast50: '(last 50)',
    uiLastBlock: 'Last Block',
    uiLastPage: 'Last page',
    uiLiveBlockFeed: 'Live Block Feed',
    uiLiveReadOnlyDashboardMonitoring:
      'Live read-only dashboard monitoring testnet chain activity — no wallet required.',
    uiLoading: 'Loading…',
    uiMainNavigation: 'Main navigation',
    uiMassTransferFeed: 'Mass Transfer Feed',
    uiMempool: 'Mempool',
    uiMempoolUnconfirmed: 'Mempool (unconfirmed)',
    uiMobileNavigation: 'Mobile navigation',
    uiMore: 'more',
    uiNetwork: 'Network',
    uiNetworkErrorPleaseTryAgain: 'Network error. Please try again.',
    uiNetworkMap: 'Network Map',
    uiNetworkStatistics: 'Network Statistics',
    uiNetworkSustainability: 'Network Sustainability',
    uiNoActiveOutgoingLeases: 'No active outgoing leases.',
    uiNoDataAvailable: 'No data available',
    uiNodeStatus: 'Node Status',
    uiNodes: 'nodes)',
    uiNoGreenProvidersFound: 'No green providers found',
    uiNoMassTransfersFoundPolling: 'No mass transfers found. Polling every 5s…',
    uiNoTransactionsYetBeThe: 'No transactions yet. Be the first to request testnet DCC!',
    uiNotFound: 'Not Found',
    uiNotFoundText: 'The resource you are looking for does not exist or may have been removed.',
    uiOops: 'Oops!',
    uiOpenDashboard: 'Open Dashboard',
    uiOutgoingLeases: 'Outgoing Leases',
    uiOverview: 'Overview',
    uiPageNotFound: 'The requested page could not be found.',
    uiParentBlock: 'Parent Block',
    uiPoweredByDecentralchainPublicApi: 'Powered by DecentralChain Public API',
    uiRawBlockData: 'Raw Block Data',
    uiRawNodeStatus: 'Raw Node Status',
    uiRecentBlocksProduced: 'Recent Blocks Produced',
    uiRecentFaucetTransactions: 'Recent Faucet Transactions',
    uiRecipients: 'Recipients',
    uiRefresh: 'Refresh',
    uiRegular: 'Regular',
    uiRequestDcc: 'Request DCC',
    uiRequestFailedPleaseTryAgain: 'Request failed. Please try again.',
    uiRequestFreeDccToTest: 'Request free DCC to test on the DecentralChain testnet',
    uiRetry: 'Retry',
    uiSearchBlocksTransactionsAddressesAnd:
      '— Search blocks, transactions, addresses, and assets on the DecentralChain network.',
    uiSearchByBlockHeightBlock:
      'Search by block height, block ID, transaction ID, address, or asset ID...',
    uiSearchByBlockHeightTransaction:
      'Search by block height, transaction ID, address, or asset ID',
    uiSearchError: 'Search Error',
    uiSearching: 'Searching...',
    uiSearchTheBlockchain: 'Search the blockchain',
    uiSecondsAgo: '{seconds}s ago',
    uiSending: 'Sending…',
    uiShark: 'Shark',
    uiShrimp: 'Shrimp',
    uiSize: 'Size',
    uiSkipToMainContent: 'Skip to main content',
    uiSomethingWentWrong: 'Something went wrong',
    uiStandard: 'Standard',
    uiStandardHosting: 'Standard Hosting',
    uiStress: 'Stress',
    uiStressTestMonitor: 'Stress Test Monitor',
    uiTestnetAddress: 'Testnet Address',
    uiTime: 'Time',
    uiTimestamp: 'Timestamp',
    uiToggleNavigationMenu: 'Toggle navigation menu',
    uiToggleTheme: 'Toggle theme',
    uiTopCountriesByGreenHosting: 'Top Countries by Green Hosting Adoption',
    uiTopGreenHostingProviders: 'Top Green Hosting Providers',
    uiTotal: 'Total',
    uiTotalAnalyzed: 'Total Analyzed',
    uiTpsTxBlockTimeLast: 'TPS (tx / block time) — last 20 blocks',
    uiTrackingRenewableEnergyUsageAcross:
      'Tracking renewable energy usage across DecentralChain network nodes',
    uiTransactionNotFoundText:
      'No transaction with that ID exists on DecentralChain. Please check the ID and try again.',
    uiTransactionNotFoundTitle: 'Transaction Not Found',
    uiTransactions: 'Transactions (',
    uiTryAgain: 'Try Again',
    uiTx: 'TX:',
    uiTxHash: 'Tx Hash',
    uiTxId: 'TX ID',
    uiTxs: 'TXs',
    uiType: 'Type:',
    uiUnknown: 'Unknown',
    uiVisualizeTheGlobalDistributionOf:
      'Visualize the global distribution of DecentralChain nodes.',
    uiWatchNewBlocksBeingForged: 'Watch new blocks being forged in real time with auto-refresh.',
    uiWhale: 'Whale',
    unconfirmed: 'Unconfirmed',

    // UnconfirmedTransactions
    unconfirmedTransactions: 'Unconfirmed Transactions',
    uniqueAddresses: 'Unique Addresses (All Pages)',
    uniqueAssetsTraded: 'Unique Assets Traded',
    units: 'units',
    unknownAsset: 'Unknown asset',
    unknownNode: 'Unknown Node',
    unnamedAsset: 'Unnamed asset',
    unnamedNFT: 'Unnamed NFT',
    updatedDate: 'Updated Date',
    updatedTimestamp: 'Updated Timestamp',
    uploadLogoDesc:
      'Upload a logo for your asset. The logo will be reviewed by an admin before appearing on the explorer.',
    useAdvancedTool: 'Use our advanced tool to analyze holder tiers, concentration, and more.',
    useHeightOrOlder: 'Use height {height} or older (within range {min}-{max})',
    validRange: 'Valid range: {min} to {max}.',
    version: 'Version',
    viewDetails: 'View Details',
    viewFullReport: 'View Full Report',
    viewNodeStatus: 'View node status and configuration',
    viewPeerConnections: 'View network peer connections and status',
    // next: "Next", - ALREADY EXISTS
    // pageOf: "Page {current} of {total}", - ALREADY EXISTS

    // TransactionMap
    visualizeTransactionFlow: 'Visualize transaction flow between addresses',
    volume24h: 'Volume 24h',
    warningFailedToFetchTxs: 'Failed to fetch transactions for {address}: {message}',
    warningSkippingInvalidAddress: 'Skipping invalid address {address}',

    withdrawalSubmitted:
      'Withdrawal request submitted successfully! An admin will process your request shortly.',
    yes: 'Yes',
  },

  es: {
    // Popular Features Section

    active: 'Activo',
    activeLeases: 'Arrendamientos Activos',
    address: 'Dirección',
    addressColon: 'Dirección:',
    // ── Claves usadas por las páginas que no estaban definidas (AUD-071) ──
    addressCopied: 'Dirección copiada',
    addressDetails: 'Detalles de la Dirección',
    addressesCountLabel: 'Direcciones',
    advancedAnalytics: 'Análisis avanzado y métricas de rendimiento',
    alertHeightMinOne: 'La altura debe ser 1 o mayor.',
    alertHeightTooOld:
      'La altura {inputHeight} es más antigua de lo que el nodo puede servir. Los nodos conservan los últimos {maxRollback} bloques; usa la altura {absoluteMinHeight} o posterior.',
    alertHeightTooRecent:
      'La altura {inputHeight} es demasiado reciente. Mantente al menos {buffer} bloques por debajo de la altura actual ({current}): usa la altura {safeMaxHeight} o anterior.',
    alertWaitForHeight:
      'La altura de bloque actual aún se está cargando. Inténtalo de nuevo en un momento.',
    allKnownPeers: 'Todos los Pares Conocidos',
    allPeers: 'Todos los Pares',
    allTradingPairs: 'Todos los Pares de Trading',
    allTypes: 'Todos los Tipos',
    amount: 'Cantidad',
    // DistributionTool - new additions
    analyzeHolderDistribution: 'Analizar la distribución de tenedores de cualquier activo',
    // Layout & Navigation
    appName: 'DecentralChain',
    appSubtitle: 'Explorador de Blockchain',

    asset: 'Activo',
    assetActivity: 'Actividad del Activo (Últ. 24h Est.)',

    assetAlreadyHasLogo:
      'Este activo ya tiene un logo aprobado. No puedes enviar una nueva solicitud para cambiarlo.',
    assetBalances: 'Saldos de Activos',
    // enterAssetId: "Ingrese ID del Activo...", - ALREADY EXISTS
    assetDetails: 'Detalles del Activo',

    // DistributionTool
    assetDistributionTool: 'Herramienta de Distribución de Activos',
    assetId: 'ID de Activo',
    assetIdLabel: 'ID del activo',
    assetIdPlaceholder: 'ID del activo (déjalo vacío para DCC)',
    assetInformation: 'Información del Activo',

    assetLogoDesc:
      'Agrega un logo personalizado a tu activo. Una vez enviado, un administrador revisará y aprobará tu solicitud.',
    assetName: 'Nombre del Activo',
    assets: 'Activos',
    autoRefresh: 'Actualización Automática',
    avgBlockSize: 'Tamaño Promedio de Bloque',
    avgBlockTime: 'Tiempo Promedio de Bloque',
    avgTxPerBlock: 'Prom. Tx por Bloque',
    back: 'Atrás',
    balance: 'Saldo',
    balanceHuman: 'Saldo',
    balanceRaw: 'Saldo (unidades base)',
    balances: 'Saldos',
    blacklisted: 'Lista Negra',

    // Connection Status
    blockchainHeight: 'Altura de Blockchain',

    // Blocks Page
    blockExplorer: 'Explorador de Bloques',
    blockFeed: 'Feed de Bloques',
    blockGeneratorStatus: 'Estado del Generador de Bloques',

    // Time

    // Errors

    blockHeight: 'Altura de Bloque',
    blockId: 'ID del Bloque',
    blockSize: 'Tamaño del bloque',
    blocks: 'Bloques',
    blocksAnalyzed: 'Bloques Analizados',
    blockTime: 'Tiempo de Bloque (Últimos 50 Bloques)',
    buildingButton: 'Construyendo…',
    buildMapButton: 'Construir mapa',
    bytes: 'Bytes',
    cacheInfo1:
      'Los reportes se almacenan en caché durante 24 horas después de la primera obtención',

    change24h: 'Cambio 24h',
    clearAllCacheDesc:
      'Limpiar TODOS los datos en caché en toda la aplicación (usar con precaución)',
    clearButton: 'Limpiar',
    // nodeInformation: "Información del Nodo", - ALREADY EXISTS
    clickNodesForDetails:
      'Haz clic en los nodos para ver más detalles sobre direcciones y transacciones',
    comprehensiveAnalysis: 'Análisis Integral',
    configureNode:
      'Configura tu endpoint de nodo personalizado. Déjalo vacío para usar el nodo público predeterminado.',
    configureNodeEndpoint:
      'Configura tu endpoint de nodo personalizado. Déjalo vacío para usar el nodo público predeterminado.',
    configureNodeUrl:
      'Por favor configura la URL de tu nodo en la pestaña "Configuración de Nodo" para usar estas funciones.',
    confirmed: 'Confirmado',
    connected: 'Conectado',
    connectedPeers: 'Pares Conectados',
    connectedPeersList: 'Pares Conectados',
    copyAddress: 'Copiar dirección',
    copyAssetId: 'Copiar ID del activo',
    copyBlockId: 'Copiar ID del Bloque',
    // transactionId: "ID de Transacción", - ALREADY EXISTS
    copyTransactionId: 'Copiar ID de transacción',
    corsNote:
      'Los nodos locales (127.0.0.1) pueden fallar la prueba del navegador debido a restricciones CORS, pero seguirán funcionando dentro de la aplicación. Los nodos públicos HTTPS funcionan mejor para pruebas en navegador.',
    corsRestriction:
      'Los nodos locales (127.0.0.1) pueden fallar la prueba del navegador debido a restricciones CORS, pero seguirán funcionando dentro de la aplicación. Los nodos públicos HTTPS funcionan mejor para pruebas en navegador.',
    country: 'País',
    cumulativePercent: '% Acumulativo',
    currentHeight: 'Altura Actual',

    // Navigation
    dashboard: 'Panel',

    dccReportsDesc:
      'Accede a reportes mensuales completos sobre el ecosistema DecentralChain, incluyendo métricas blockchain, crecimiento de usuarios y rendimiento de la red.',
    decimals: 'Decimales',
    declaredAddress: 'Dirección Declarada',
    defaultHeightValue: 'Predeterminado: {height}',
    demoDataDescription:
      'Este mapa muestra datos de transacciones simuladas con fines demostrativos. En un entorno de producción, mostraría relaciones de transacciones reales de la blockchain.',
    demoDataNote: 'Datos de Demostración',
    demoMode: 'Modo Demo',
    description: 'Descripción',

    // DEX Pairs
    dexPairs: 'Pares DEX',
    dexTradingPairs: 'Pares de Trading DEX',
    disabled: 'Deshabilitado',
    distribution: 'Distribución',

    // Logo Requests

    // Popular Features
    distributionAnalysis: 'Análisis de Distribución',
    edgeIsTransfer: 'Arista = transferencia',
    enabled: 'Habilitado',
    ensureCorrectAssetId: '• Asegúrese de que el ID del activo sea correcto',
    enterAddress: 'Ingrese dirección...',
    enterAssetId: 'Ingresa el ID de activo...',
    enterTransactionId: 'Ingrese ID de transacción...',
    errorBuildingGraph: 'Error al construir el grafo de transacciones',
    errorFailedToBuildGraph: 'No se pudo construir el grafo de transacciones.',
    errorFailedToRenderGraph: 'No se pudo dibujar el grafo de transacciones.',
    errorInvalidAddressFormat: 'Formato de dirección no válido.',
    errorOccurred: 'Error',
    errorRenderingGraph: 'Error al dibujar el grafo de transacciones',
    errorRootAddressRequired: 'Ingresa una dirección de inicio.',
    exploreDexPairs:
      'Explora todos los pares de trading disponibles en el exchange descentralizado',
    // distributionAnalysis: "Análisis de Distribución", - ALREADY EXISTS
    exploreHolderDistribution: 'Explorar Distribución de Tenedores',
    failedToFetchData: 'Error al obtener datos.',
    failedToLoadAsset: 'Error al cargar activo',
    failedToLoadTransaction: 'No se pudo cargar la transacción',
    // fee: "Tarifa", - ALREADY EXISTS
    failedToLoadUnconfirmed: 'Error al cargar transacciones no confirmadas',
    fee: 'Tarifa',
    fetchDistribution: 'Obtener Distribución',
    fetchesAllHolders:
      'Esta herramienta obtiene TODOS los tenedores paginando a través de la API (1000 direcciones por página).',
    fetching: 'Obteniendo...',
    fetchingData: 'Obteniendo datos de distribución...',
    forBestResults:
      'Para mejores resultados, use una altura de al menos {buffer} bloques detrás de la actual ({current}).',
    from: 'De',
    generator: 'Generador',
    geographicalDistribution: 'Distribución geográfica de pares conectados',
    geolocatedPeers: 'Pares Geolocalizados',
    giniCoefficient: 'Coeficiente de Gini',
    graphConfigurationTitle: 'Configuración del grafo',
    graphTouchDisable: 'Listo: deslizar desplaza la página',
    graphTouchEnable: 'Interactuar con el gráfico',
    height: 'Altura',
    heightOptional: 'Altura (Opcional)',
    hideTransactions: 'Ocultar Transacciones',
    high24h: 'Máximo 24h',
    highConcentration: 'Alta concentración',
    historyReplier: 'Replicador de Historial',
    holderList: 'Lista de Tenedores',
    holderTiers: 'Niveles de Tenedores',
    hopsExploredLabel: 'Saltos explorados',
    inactive: 'Inactivo',
    initializingProgress: 'Inicializando…',
    issuer: 'Emisor',
    lastBlock: 'Último Bloque',
    lastPrice: 'Último Precio',
    lastSeen: 'Última Vez Visto',
    latestBlock: 'Bloque Más Reciente',
    launchDistributionTool: 'Lanzar Herramienta de Distribución',
    leaseId: 'ID de Arrendamiento',
    leases: 'Arrendamientos',
    legendClickEdge: 'Haz clic en una arista para copiar el ID de su transacción.',
    legendClickNode: 'Haz clic en un nodo para copiar su dirección.',
    legendDragNodes: 'Arrastra los nodos para reorganizar el grafo.',
    legendEdgeWidth: 'El grosor de la arista refleja el monto transferido.',
    legendNodeSize: 'El tamaño del nodo refleja el volumen que movió la dirección.',
    legendTitle: 'Leyenda',
    live: 'En vivo',

    // BlockFeed
    liveBlockFeed: 'Feed de Bloques en Vivo',
    loadingHeight: 'Cargando...',
    locationColon: 'Ubicación:',
    low24h: 'Mínimo 24h',
    lowConcentration: 'Baja concentración',
    maxBlockSize: 'Tamaño Máximo de Bloque',
    maxHopsLabel: 'Saltos máximos (1-4)',
    mediumConcentration: 'Concentración media',
    monitoringNewBlocks: 'Monitoreando nuevos bloques',
    morePagesLoading: 'Cargando más páginas...',
    mostActiveAssets: 'Activos más activos',
    networkMap: 'Mapa de Red',

    // NetworkMap - new additions
    networkMapTitle: 'Mapa de Red',

    // Dashboard
    networkOverview: 'Resumen de la Red',

    // Peers - new additions
    networkPeers: 'Pares de Red',

    // NetworkStatistics - new additions
    networkStatisticsTitle: 'Estadísticas de Red',
    networkStats: 'Estadísticas de Red',
    networkUtilization: 'Utilización de Red - Tamaño de Bloque (Últimos 50 Bloques)',
    newUsers: 'Nuevos Usuarios',
    next: 'Siguiente',
    nftCollection: 'Colección de NFT',
    nfts: 'NFTs',
    no: 'No',
    noActiveLeases: 'No hay arrendamientos activos',

    // Dashboard - Asset Activity
    // Note: Some of these keys are now also defined under the main Dashboard section as per outline.
    // If there's a conflict, the last definition in the object takes precedence.
    // However, for clarity and adherence to instructions, existing keys here are preserved.
    noAssetActivity: 'No hay datos de actividad de activos disponibles',
    noBalancesFound: 'No se encontraron saldos',
    node: 'Nodo',
    nodeInformation: 'Información del Nodo',

    // Node - new additions
    nodeInformationTitle: 'Información del Nodo',
    nodeIsAddress: 'Nodo = dirección',

    // Node Configuration

    nodeName: 'Nombre del Nodo',
    nodeStatus: 'Estado del Nodo',
    nodeVersion: 'Versión del Nodo',
    noNFTsFound: 'No se encontraron NFTs',
    noPeersFound: 'No se encontraron pares',
    noResultsFound: 'No se encontraron resultados.',
    noTradingPairs: 'No hay pares de trading disponibles',
    noTransactionsFound: 'No se encontraron transacciones',
    noTransactionsInBlock: 'No hay transacciones en este bloque',
    noTransactionsMatch: 'Ninguna transacción coincide con tu búsqueda',
    noUnconfirmedTransactions: 'No hay transacciones no confirmadas',
    pageOf: 'Página {current} de {total}',
    pagesFetched: 'Página {pages} • {holders} tenedores encontrados',
    pair: 'Par',
    pauseFeed: 'Pausar Feed',
    peerDetails: 'Detalles de Pares',
    peerDistribution: 'Distribución de Pares',
    peers: 'Pares',
    pendingTransactions: 'Transacciones Pendientes',
    prev: 'Anterior',
    previous: 'Anterior',
    processingAddressProgress:
      'Salto {hop}: procesadas {processed} de {totalRemaining} direcciones…',
    rank: 'Rango',
    rawAssetData: 'Datos Crudos del Activo',
    rawNodeData: 'Datos Crudos del Nodo',
    // sender: "Remitente", - ALREADY EXISTS
    // recipient: "Destinatario", - ALREADY EXISTS
    // amount: "Cantidad", - ALREADY EXISTS
    rawTransactionData: 'Datos Crudos de la Transacción',
    realtimeBlockUpdates: 'Actualizaciones de bloques en tiempo real de la blockchain',
    realtimeStats: 'Estadísticas y métricas de blockchain en tiempo real',
    recentBlocks: 'Bloques Recientes',
    recentTransactions: 'Transacciones Recientes',
    recipient: 'Destinatario',
    refreshDccReportsDesc:
      'Limpiar caché para todos los Reportes Mensuales del Ecosistema DCC (Inglés y Español)',
    regionsSimulated: 'Regiones (Simuladas)',
    reissuable: 'Reemitible',
    reportsCacheCleared:
      '¡Caché de reportes limpiado! Todos los usuarios obtendrán datos frescos en su próxima visita.',

    reportsCacheDesc:
      'Gestionar datos de reportes en caché. Cuando los reportes se actualicen o regeneren, puede limpiar el caché para obligar a todos los usuarios a obtener las últimas versiones.',
    resumeFeed: 'Reanudar Feed',
    reward: 'Recompensa',
    rootAddressLabel: 'Dirección de inicio',
    search: 'Buscar',

    // Address
    searchAddress: 'Buscar Dirección',

    // Asset
    searchAsset: 'Buscar Activo',
    searchByIdOrAddress: 'Buscar por ID o dirección...',
    searchBySenderRecipient: 'Buscar por ID, remitente, destinatario...',
    searchPairs: 'Buscar pares...',

    // Search
    searchPlaceholder:
      'Buscar por altura de bloque, ID de bloque, ID de transacción, dirección o ID de activo...',

    // Transaction
    searchTransaction: 'Buscar Transacción',
    seconds: 'Segundos',
    sender: 'Remitente',
    showingBlocks: 'Mostrando bloques',
    showingHolders: 'Mostrando {from} a {to} de {total} tenedores',
    showTransactions: 'Mostrar Transacciones',
    simulated: '(simulado)',
    simulatedData:
      'Este mapa utiliza datos de geolocalización simulados con fines demostrativos. En un entorno de producción, las direcciones IP de los pares se geolocalizarían utilizando un servicio de geolocalización dedicado. Las ubicaciones reales pueden diferir significativamente.',
    snapshotAt: 'Instantánea en altura {height}',
    startingAddressPlaceholder: 'Dirección DCC desde la que empezar',
    stateHeight: 'Altura de Estado',

    // Transaction Types

    // Common
    status: 'Estado',
    summaryStats: 'Estadísticas Resumidas (Últimos 100 Bloques)',
    supply: 'Suministro',
    supplyPercent: '% Suministro',
    suspended: 'Suspendido',
    time: 'Tiempo',
    timestamp: 'Marca de Tiempo',
    to: 'Para',
    toolFetchesAllHolders:
      'Esta herramienta obtiene TODOS los tenedores paginando a través de la API (1000 direcciones por página). Para mejores resultados, use una altura de al menos {buffer} bloques detrás de la actual ({current}). Rango válido: {min} a {max}.',
    // transactionDistribution: "Distribución de Transacciones", - ALREADY EXISTS
    topAssets: 'Principales Activos',
    totalHolders: 'Total de Tenedores',
    totalInParens: '({total} Total)',
    totalPairs: 'Pares Totales',
    totalQuantity: 'Cantidad Total',
    totalRevenue: 'Ingresos Totales',
    totalTrades24h: 'Operaciones Totales (24h)',
    totalTransactions: 'Total de Transacciones',
    totalUsers: 'Usuarios Totales',
    totalVolume: 'Volumen Total',
    totalVolume24h: 'Volumen Total (24h)',

    trackEarnings:
      'Rastrea tus ganancias y estadísticas de las aplicaciones que se ejecutan en tu nodo.',
    trades: 'Operaciones',
    transactionDetails: 'Detalles de la Transacción',

    transactionDistribution: 'Distribución de Transacciones (Red)',
    transactionGraphTitle: 'Grafo de transacciones',
    transactionHistoryUnavailable:
      'El historial de transacciones no está disponible actualmente. El endpoint de la API de transacciones recientes no responde.',
    transactionId: 'ID de Transacción',
    transactionInformation: 'Información de la Transacción',
    transactionMap: 'Mapa de Transacciones',

    // TransactionMap - new additions
    transactionMapTitle: 'Mapa de Red de Transacciones',
    transactionNotFound:
      'Transacción no encontrada. Puede ser inválida o aún no propagada por la red.',
    // blockHeight: "Altura del Bloque", - ALREADY EXISTS
    transactionParties: 'Partes de la Transacción',
    transactions: 'Transacciones',
    transactionsPerBlock: 'Transacciones por Bloque (Últimos 50 Bloques)',

    transactionsPerSecond: 'Transacciones/Segundo',
    transactionsWaitingBlocks: 'Transacciones esperando ser incluidas en bloques',
    transactionVolume: 'Volumen de Transacciones',
    transactionVolumeTrend: 'Tendencia de Volumen de Transacciones (Estimación Últimas 24h)',
    transferred: 'transferido',
    transfersCountLabel: 'Transferencias',
    treatAsNativeLabel: 'Tratar como DCC nativo',
    troubleshooting: 'Resolución de problemas:',
    tryAgain: 'Intentar de Nuevo',
    tryHeightBehind:
      'Intente con una altura que esté {buffer}+ bloques detrás de la altura actual {current}',
    tryOlderHeight:
      '• Intente con una altura que esté {buffer}+ bloques detrás de la altura actual {current}',
    txAbbreviation: 'tx',
    txIdCopied: 'ID de transacción copiado',
    txPerAddressLimitLabel: 'Transacciones por dirección (50-500)',
    txs: 'Txs',
    txsShort: 'tx',
    txType1: 'Génesis',
    txType2: 'Pago',
    txType3: 'Emisión',
    txType4: 'Transferencia',
    txType5: 'Reemisión',
    txType6: 'Quema',
    txType7: 'Intercambio',
    txType8: 'Arrendamiento',
    txType9: 'Cancelación de arrendamiento',
    txType10: 'Crear alias',
    txType11: 'Transferencia masiva',
    txType12: 'Datos',
    txType13: 'Definir script',
    txType14: 'Patrocinar comisión',
    txType15: 'Definir script de activo',
    txType16: 'Invocar script',
    txType17: 'Actualizar datos del activo',
    txType18: 'Ethereum',
    type: 'Tipo',
    uiAboutGreenHosting: 'Acerca del alojamiento verde',
    uiAddressNotFoundText:
      'No existe ninguna dirección de billetera con ese ID en DecentralChain. Comprueba la dirección e inténtalo de nuevo.',
    uiAddressNotFoundTitle: 'Dirección no encontrada',
    uiAge: 'Antigüedad',
    uiAnalyticsPeerStatusAndNode:
      'Analíticas, estado de pares y salud de nodos de la red DecentralChain.',
    uiAnalyzeTokenHolderDistributionWith:
      'Analiza la distribución de tenedores, de ballenas a camarones.',
    uiAnUnexpectedErrorOccurred: 'Ocurrió un error inesperado.',
    uiAnUnexpectedErrorOccurredPlease: 'Ocurrió un error inesperado. Intenta recargar la página.',
    uiAssetExplorer: 'Explorador de activos',
    uiAssetNotFoundText:
      'No existe ningún activo con ese ID en DecentralChain. Comprueba el ID e inténtalo de nuevo.',
    uiAssetNotFoundTitle: 'Activo no encontrado',
    uiAvailable: 'Disponible',
    uiBalance: 'Saldo',
    uiBalanceBreakdown: 'Desglose del saldo',
    uiBlockDetails: 'Detalles del bloque',
    uiBlockExplorer: 'Explorador de bloques',
    uiBlockHash: 'Hash del bloque',
    uiBlockHash2: 'Hash del bloque',
    uiBlockHeight: 'Altura del bloque',
    uiBlockId: 'ID del bloque',
    uiBlockInformation: 'Información del bloque',
    uiBlockNotFoundOrInvalid: 'No se encontró el bloque o el identificador no es válido.',
    uiBlockNotFoundText:
      'No existe ningún bloque con esa altura o ID en DecentralChain. Comprueba el valor e inténtalo de nuevo.',
    uiBlockNotFoundTitle: 'Bloque no encontrado',
    uiBlockSignature: 'Firma del bloque',
    uiBlocksMinute: 'Bloques por minuto',
    uiBlocksProduced: 'Bloques producidos',
    uiBlockTime: 'Tiempo de bloque',
    uiBlockTimeMsLast20: 'Tiempo de bloque (ms): últimos 20 bloques',
    uiBrowseBlocksTransactionsAndAddresses:
      'Explora bloques, transacciones y direcciones en la red DecentralChain.',
    uiBytes: 'octetos',
    uiChainPulse: 'Pulso de la cadena',
    uiChangeLanguage: 'Cambiar idioma',
    uiClose: 'Cerrar',
    uiConnectedPeers: 'Pares conectados',
    uiCopied: 'Copiado',
    uiCopied2: '¡Copiado!',
    uiCopy: 'Copiar',
    uiCopyBlockId: 'Copiar ID del bloque',
    uiCopySignature: 'Copiar firma',
    uiCopyTxId: 'Copiar ID de transacción',
    uiCopyTxId2: 'Copiar ID de transacción',
    uiCouldNotFindTheRequested: 'No se encontró el recurso solicitado',
    uiCrCoin: 'CR Coin',
    uiDccTestnetFaucet: 'Grifo de DCC en Testnet',
    uiDccToken: 'Token DCC',
    uiDecentralchainLogo: 'Logotipo de DecentralChain',
    uiDetailedChartsOnBlockTimes:
      'Gráficos detallados de tiempos de bloque, transacciones y salud de la red.',
    uiDistributionTool: 'Herramienta de distribución',
    uiDolphin: 'Delfín',
    uiEarnedLast100Blocks: 'Ganado (últimos 100 bloques)',
    uiEffective: 'Efectivo',
    uiEnterYourDccTestnetAddress: 'Introduce tu dirección DCC de testnet (empieza por 3)',
    uiError: 'Error',
    uiEstimatedApy: 'Rendimiento anual estimado',
    uiExploreTokensNftsAndAsset: 'Explora tokens, NFTs y la distribución de activos en la red.',
    uiFailedToLoadBlock: 'No se pudo cargar el bloque',
    uiFaucet: 'Grifo',
    uiFaucetSent: 'Se enviaron {amount} DCC a tu dirección.',
    uiFeatures: 'Funciones',
    uiFee: 'Comisión:',
    uiFee2: 'Comisión',
    uiFees: 'Comisiones',
    uiFilterByIdSenderRecipient: 'Filtrar por ID, remitente o destinatario…',
    uiFirstPage: 'Primera página',
    uiGenerating: 'Generador',
    uiGeneratingBalance: 'Saldo generador',
    uiGenerator: 'GENERADOR',
    uiGeneratorNoBlocks: 'No se produjeron bloques en los últimos {count} bloques.',
    uiGeneratorNotFoundText:
      'No se encontró ningún nodo con esa dirección en DecentralChain. Comprueba la dirección e inténtalo de nuevo.',
    uiGeneratorNotFoundTitle: 'Generador no encontrado',
    uiGeneratorStatus: 'Estado del generador',
    uiGeneratorSummary:
      'Producción de bloques y ganancias: últimos {count} bloques (altura {from}–{to})',
    uiGoBack: 'Volver',
    uiGoToDashboard: 'Ir al panel',
    uiGreen: 'Verde',
    uiGreenHost: 'Alojamiento verde',
    uiGreenHosting: '% de alojamiento verde',
    uiGreenHosting2: 'Alojamiento verde',
    uiGreenHostingIndicatesThatThe:
      'El alojamiento verde indica que la infraestructura usa energías renovables o programas de compensación de carbono. Los datos los verifica The Green Web Foundation, una organización independiente que sigue el impacto ambiental de internet.',
    uiGreenNodes: 'Nodos verdes',
    uiHeight: 'Altura:',
    uiHostingDistribution: 'Distribución del alojamiento',
    uiIfYouExperienceAnyProblems: 'Si tienes problemas con el grifo, escríbenos a',
    uiLast50: '(últimos 50)',
    uiLastBlock: 'Último bloque',
    uiLastPage: 'Última página',
    uiLiveBlockFeed: 'Bloques en vivo',
    uiLiveReadOnlyDashboardMonitoring:
      'Panel en vivo de solo lectura de la actividad de la testnet; no requiere billetera.',
    uiLoading: 'Cargando…',
    uiMainNavigation: 'Navegación principal',
    uiMassTransferFeed: 'Transferencias masivas',
    uiMempool: 'Cola de pendientes',
    uiMempoolUnconfirmed: 'Pendientes (sin confirmar)',
    uiMobileNavigation: 'Navegación móvil',
    uiMore: 'más',
    uiNetwork: 'Red',
    uiNetworkErrorPleaseTryAgain: 'Error de red. Inténtalo de nuevo.',
    uiNetworkMap: 'Mapa de la red',
    uiNetworkStatistics: 'Estadísticas de la red',
    uiNetworkSustainability: 'Sostenibilidad de la red',
    uiNoActiveOutgoingLeases: 'No hay arrendamientos salientes activos.',
    uiNoDataAvailable: 'No hay datos disponibles',
    uiNodeStatus: 'Estado del nodo',
    uiNodes: 'nodos)',
    uiNoGreenProvidersFound: 'No se encontraron proveedores verdes',
    uiNoMassTransfersFoundPolling: 'No hay transferencias masivas. Consultando cada 5 s…',
    uiNoTransactionsYetBeThe:
      'Aún no hay transacciones. ¡Sé el primero en solicitar DCC de testnet!',
    uiNotFound: 'No encontrado',
    uiNotFoundText: 'El recurso que buscas no existe o puede haber sido eliminado.',
    uiOops: '¡Vaya!',
    uiOpenDashboard: 'Abrir el panel',
    uiOutgoingLeases: 'Arrendamientos salientes',
    uiOverview: 'Resumen',
    uiPageNotFound: 'No se encontró la página solicitada.',
    uiParentBlock: 'Bloque anterior',
    uiPoweredByDecentralchainPublicApi: 'Con la API pública de DecentralChain',
    uiRawBlockData: 'Datos del bloque sin procesar',
    uiRawNodeStatus: 'Estado del nodo sin procesar',
    uiRecentBlocksProduced: 'Bloques producidos recientemente',
    uiRecentFaucetTransactions: 'Transacciones recientes del grifo',
    uiRecipients: 'Destinatarios',
    uiRefresh: 'Actualizar',
    uiRegular: 'Total',
    uiRequestDcc: 'Solicitar DCC',
    uiRequestFailedPleaseTryAgain: 'La solicitud falló. Inténtalo de nuevo.',
    uiRequestFreeDccToTest: 'Solicita DCC gratis para probar en la testnet de DecentralChain',
    uiRetry: 'Reintentar',
    uiSearchBlocksTransactionsAddressesAnd:
      '— Busca bloques, transacciones, direcciones y activos en la red DecentralChain.',
    uiSearchByBlockHeightBlock:
      'Busca por altura de bloque, ID de bloque, ID de transacción, dirección o ID de activo...',
    uiSearchByBlockHeightTransaction:
      'Buscar por altura de bloque, ID de transacción, dirección o ID de activo',
    uiSearchError: 'Error de búsqueda',
    uiSearching: 'Buscando...',
    uiSearchTheBlockchain: 'Buscar en la cadena de bloques',
    uiSecondsAgo: 'hace {seconds} s',
    uiSending: 'Enviando…',
    uiShark: 'Tiburón',
    uiShrimp: 'Camarón',
    uiSize: 'Tamaño',
    uiSkipToMainContent: 'Saltar al contenido principal',
    uiSomethingWentWrong: 'Algo salió mal',
    uiStandard: 'Estándar',
    uiStandardHosting: 'Alojamiento estándar',
    uiStress: 'Estrés',
    uiStressTestMonitor: 'Monitor de pruebas de estrés',
    uiTestnetAddress: 'Dirección de Testnet',
    uiTime: 'Hora',
    uiTimestamp: 'Fecha y hora',
    uiToggleNavigationMenu: 'Abrir o cerrar el menú de navegación',
    uiToggleTheme: 'Cambiar tema',
    uiTopCountriesByGreenHosting: 'Países con mayor adopción de alojamiento verde',
    uiTopGreenHostingProviders: 'Principales proveedores de alojamiento verde',
    uiTotal: 'Total',
    uiTotalAnalyzed: 'Total analizados',
    uiTpsTxBlockTimeLast: 'TPS (transacciones / tiempo de bloque): últimos 20 bloques',
    uiTrackingRenewableEnergyUsageAcross:
      'Seguimiento del uso de energía renovable en los nodos de DecentralChain',
    uiTransactionNotFoundText:
      'No existe ninguna transacción con ese ID en DecentralChain. Comprueba el ID e inténtalo de nuevo.',
    uiTransactionNotFoundTitle: 'Transacción no encontrada',
    uiTransactions: 'Transacciones (',
    uiTryAgain: 'Intentar de nuevo',
    uiTx: 'Transacción:',
    uiTxHash: 'Hash de transacción',
    uiTxId: 'ID de transacción',
    uiTxs: 'Transacciones',
    uiType: 'Tipo:',
    uiUnknown: 'Desconocido',
    uiVisualizeTheGlobalDistributionOf:
      'Visualiza la distribución mundial de los nodos de DecentralChain.',
    uiWatchNewBlocksBeingForged:
      'Observa cómo se forjan bloques nuevos en tiempo real con actualización automática.',
    uiWhale: 'Ballena',
    unconfirmed: 'No Confirmadas',

    // UnconfirmedTransactions
    unconfirmedTransactions: 'Transacciones No Confirmadas',
    uniqueAddresses: 'Direcciones Únicas (Todas las Páginas)',
    uniqueAssetsTraded: 'Activos Únicos Comerciados',
    units: 'unidades',
    unknownAsset: 'Activo desconocido',
    unknownNode: 'Nodo Desconocido',
    unnamedAsset: 'Activo sin nombre',
    unnamedNFT: 'NFT Sin Nombre',
    updatedDate: 'Fecha de Actualización',
    updatedTimestamp: 'Marca de Tiempo Actualizada',
    uploadLogoDesc:
      'Sube un logo para tu activo. El logo será revisado por un administrador antes de aparecer en el explorador.',
    useAdvancedTool:
      'Usa nuestra herramienta avanzada para analizar niveles de tenedores, concentración y más.',
    useHeightOrOlder: 'Use altura {height} o anterior (dentro del rango {min}-{max})',
    validRange: 'Rango válido: {min} a {max}.',
    version: 'Versión',

    viewDetailedInfo:
      'Ver información detallada sobre el estado de tu nodo y los pares conectados.',
    viewDetails: 'Ver Detalles',
    viewFullReport: 'Ver Reporte Completo',
    viewNodeStatus: 'Ver estado y configuración del nodo',
    viewPeerConnections: 'Ver conexiones y estado de pares de red',
    // next: "Siguiente", - ALREADY EXISTS
    // pageOf: "Página {current} de {total}", - ALREADY EXISTS

    // TransactionMap
    visualizeTransactionFlow: 'Visualizar el flujo de transacciones entre direcciones',
    volume24h: 'Volumen 24h',
    warningFailedToFetchTxs: 'No se pudieron obtener las transacciones de {address}: {message}',
    warningSkippingInvalidAddress: 'Se omite la dirección no válida {address}',
    withdrawalSubmitted:
      '¡Solicitud de retiro enviada exitosamente! Un administrador procesará tu solicitud pronto.',
    yes: 'Sí',
  },
};

export const useTranslation = (): {
  t: (key: string) => string;
  language: string;
  changeLanguage: (lang: Language) => void;
} => {
  const [language, setLanguage] = React.useState<Language>(() => {
    return (localStorage.getItem('language') as Language) || 'en';
  });

  const t = React.useCallback(
    (key: string): string => {
      // Check if the key exists in the current language, then in English as a fallback
      return translations[language]?.[key] || translations.en?.[key] || key;
    },
    [language],
  );

  const changeLanguage = React.useCallback((lang: Language): void => {
    setLanguage(lang);
    localStorage.setItem('language', lang);
  }, []);

  return { changeLanguage, language, t };
};
