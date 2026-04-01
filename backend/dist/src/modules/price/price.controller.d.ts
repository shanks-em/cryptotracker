import { PriceService, CoinGeckoSearchResult } from './price.service';
export declare class PriceController {
    private priceService;
    constructor(priceService: PriceService);
    search(query: string): Promise<CoinGeckoSearchResult[]>;
    getPrice(coingeckoId: string): Promise<number>;
}
