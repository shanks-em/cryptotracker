import { PrismaClient } from '@prisma/client'

const prisma = new PrismaClient()

const ASSETS = [
  { coingeckoId: 'bitcoin',        symbol: 'BTC',  name: 'Bitcoin',        iconUrl: 'https://assets.coingecko.com/coins/images/1/small/bitcoin.png' },
  { coingeckoId: 'ethereum',       symbol: 'ETH',  name: 'Ethereum',       iconUrl: 'https://assets.coingecko.com/coins/images/279/small/ethereum.png' },
  { coingeckoId: 'binancecoin',    symbol: 'BNB',  name: 'BNB',            iconUrl: 'https://assets.coingecko.com/coins/images/825/small/bnb-icon2_2x.png' },
  { coingeckoId: 'tether',         symbol: 'USDT', name: 'Tether',         iconUrl: 'https://assets.coingecko.com/coins/images/325/small/Tether.png' },
  { coingeckoId: 'usd-coin',       symbol: 'USDC', name: 'USD Coin',       iconUrl: 'https://assets.coingecko.com/coins/images/6319/small/usdc.png' },
  { coingeckoId: 'solana',         symbol: 'SOL',  name: 'Solana',         iconUrl: 'https://assets.coingecko.com/coins/images/4128/small/solana.png' },
  { coingeckoId: 'ripple',         symbol: 'XRP',  name: 'XRP',            iconUrl: 'https://assets.coingecko.com/coins/images/44/small/xrp-symbol-white-128.png' },
  { coingeckoId: 'cardano',        symbol: 'ADA',  name: 'Cardano',        iconUrl: 'https://assets.coingecko.com/coins/images/975/small/cardano.png' },
  { coingeckoId: 'dogecoin',       symbol: 'DOGE', name: 'Dogecoin',       iconUrl: 'https://assets.coingecko.com/coins/images/5/small/dogecoin.png' },
  { coingeckoId: 'avalanche-2',    symbol: 'AVAX', name: 'Avalanche',      iconUrl: 'https://assets.coingecko.com/coins/images/12559/small/Avalanche_Circle_RedWhite_Trans.png' },
  { coingeckoId: 'chainlink',      symbol: 'LINK', name: 'Chainlink',      iconUrl: 'https://assets.coingecko.com/coins/images/877/small/chainlink-new-logo.png' },
  { coingeckoId: 'polkadot',       symbol: 'DOT',  name: 'Polkadot',       iconUrl: 'https://assets.coingecko.com/coins/images/12171/small/polkadot.png' },
  { coingeckoId: 'polygon-ecosystem-token', symbol: 'POL', name: 'Polygon', iconUrl: 'https://assets.coingecko.com/coins/images/32440/small/polygon-ecosystem-token.png' },
  { coingeckoId: 'tron',           symbol: 'TRX',  name: 'TRON',           iconUrl: 'https://assets.coingecko.com/coins/images/1094/small/tron-logo.png' },
  { coingeckoId: 'shiba-inu',      symbol: 'SHIB', name: 'Shiba Inu',      iconUrl: 'https://assets.coingecko.com/coins/images/11939/small/shiba.png' },
  { coingeckoId: 'litecoin',       symbol: 'LTC',  name: 'Litecoin',       iconUrl: 'https://assets.coingecko.com/coins/images/2/small/litecoin.png' },
  { coingeckoId: 'bitcoin-cash',   symbol: 'BCH',  name: 'Bitcoin Cash',   iconUrl: 'https://assets.coingecko.com/coins/images/780/small/bitcoin-cash-circle.png' },
  { coingeckoId: 'stellar',        symbol: 'XLM',  name: 'Stellar',        iconUrl: 'https://assets.coingecko.com/coins/images/100/small/Stellar_symbol_black_RGB.png' },
  { coingeckoId: 'uniswap',        symbol: 'UNI',  name: 'Uniswap',        iconUrl: 'https://assets.coingecko.com/coins/images/12504/small/uniswap-uni.png' },
  { coingeckoId: 'near',           symbol: 'NEAR', name: 'NEAR Protocol',  iconUrl: 'https://assets.coingecko.com/coins/images/10365/small/near.jpg' },
]

async function main() {
  console.log('🌱 Seeding assets...')

  for (const asset of ASSETS) {
    await prisma.asset.upsert({
      where:  { coingeckoId: asset.coingeckoId },
      create: asset,
      update: { symbol: asset.symbol, name: asset.name, iconUrl: asset.iconUrl },
    })
    console.log(`  ✅ ${asset.symbol} — ${asset.name}`)
  }

  console.log(`\n✅ Seeded ${ASSETS.length} assets`)
}

main()
  .catch((e) => { console.error(e); process.exit(1) })
  .finally(() => prisma.$disconnect())
