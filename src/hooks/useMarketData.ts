import { useCallback, useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { DEFAULT_STALE_TIME } from '@/lib/queryClient';

export interface CryptoAsset {
  id: string;
  symbol: string;
  name: string;
  price: number;
  priceChange24h: number;
  priceChange7d: number;
  marketCap: number;
  volume24h: number;
  circulatingSupply: number;
  sparkline: number[];
  logo: string;
}


// Fallback data in case API fails
const FALLBACK_MARKET_DATA: CryptoAsset[] = [
  {
    id: 'bitcoin',
    symbol: 'BTC',
    name: 'Bitcoin',
    price: 97500,
    priceChange24h: 2.34,
    priceChange7d: 5.67,
    marketCap: 1920000000000,
    volume24h: 45000000000,
    circulatingSupply: 19600000,
    sparkline: [95000, 95500, 96000, 95800, 96500, 97000, 97500],
    logo: 'https://assets.coingecko.com/coins/images/1/small/bitcoin.png',
  },
  {
    id: 'ethereum',
    symbol: 'ETH',
    name: 'Ethereum',
    price: 3450,
    priceChange24h: 1.89,
    priceChange7d: 4.23,
    marketCap: 415000000000,
    volume24h: 18000000000,
    circulatingSupply: 120000000,
    sparkline: [3300, 3350, 3400, 3380, 3420, 3440, 3450],
    logo: 'https://assets.coingecko.com/coins/images/279/small/ethereum.png',
  },
];

const COINGECKO_API_URL = 'https://api.coingecko.com/api/v3';

export const MARKET_DATA_KEY = ['market-data', 'coingecko', 'top-50'] as const;

async function fetchMarketData(): Promise<CryptoAsset[]> {
  const response = await fetch(
    `${COINGECKO_API_URL}/coins/markets?vs_currency=usd&order=market_cap_desc&per_page=50&page=1&sparkline=true&price_change_percentage=24h,7d`
  );

  if (!response.ok) {
    throw new Error(`API error: ${response.status}`);
  }

  const data = await response.json();
  if (!Array.isArray(data) || data.length === 0) {
    throw new Error('No market data returned');
  }

  return data.map((coin: any) => ({
    id: coin.id,
    symbol: coin.symbol.toUpperCase(),
    name: coin.name,
    price: coin.current_price || 0,
    priceChange24h: coin.price_change_percentage_24h || 0,
    priceChange7d: coin.price_change_percentage_7d_in_currency || 0,
    marketCap: coin.market_cap || 0,
    volume24h: coin.total_volume || 0,
    circulatingSupply: coin.circulating_supply || 0,
    sparkline: coin.sparkline_in_7d?.price?.slice(-24) || [],
    logo: coin.image || `https://assets.coingecko.com/coins/images/1/small/bitcoin.png`,
  }));
}

const EMPTY: CryptoAsset[] = [];

export function useMarketData() {
  const { data, error: queryError, isLoading, isFetching, dataUpdatedAt, refetch } = useQuery({
    queryKey: MARKET_DATA_KEY,
    queryFn: fetchMarketData,
    staleTime: DEFAULT_STALE_TIME,
    // Refresh every 60 seconds (CoinGecko free tier rate limit)
    refetchInterval: 60_000,
    refetchOnWindowFocus: false,
    retry: false,
  });

  const isFallback = !data && !!queryError;
  const assets = data ?? (isFallback ? FALLBACK_MARKET_DATA : EMPTY);
  const error = queryError ? (queryError instanceof Error ? queryError.message : 'Failed to fetch market data') : null;
  const lastUpdated = useMemo(() => (dataUpdatedAt ? new Date(dataUpdatedAt) : null), [dataUpdatedAt]);

  const refresh = useCallback(async () => {
    await refetch();
  }, [refetch]);

  const getAssetBySymbol = useCallback((symbol: string) => {
    return assets.find(a => a.symbol.toLowerCase() === symbol.toLowerCase());
  }, [assets]);

  return { assets, isLoading, isFetching, isFallback, error, refresh, getAssetBySymbol, lastUpdated };
}
