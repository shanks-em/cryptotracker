"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var BinanceAdapter_1;
Object.defineProperty(exports, "__esModule", { value: true });
exports.BinanceAdapter = void 0;
const common_1 = require("@nestjs/common");
const axios_1 = require("axios");
const crypto = require("crypto");
let BinanceAdapter = BinanceAdapter_1 = class BinanceAdapter {
    constructor() {
        this.name = 'BINANCE';
        this.baseUrl = 'https://api.binance.com';
        this.logger = new common_1.Logger(BinanceAdapter_1.name);
    }
    sign(queryString, apiSecret) {
        return crypto
            .createHmac('sha256', apiSecret)
            .update(queryString)
            .digest('hex');
    }
    async request(path, apiKey, apiSecret, params = {}) {
        const timestamp = Date.now();
        const queryParams = { ...params, timestamp };
        const queryString = new URLSearchParams(Object.entries(queryParams).map(([k, v]) => [k, v.toString()])).toString();
        const signature = this.sign(queryString, apiSecret);
        const response = await axios_1.default.get(`${this.baseUrl}${path}`, {
            params: { ...queryParams, signature },
            headers: { 'X-MBX-APIKEY': apiKey },
            timeout: 10000,
        });
        return response.data;
    }
    async validateCredentials(apiKey, apiSecret) {
        try {
            await this.request('/api/v3/account', apiKey, apiSecret);
            return true;
        }
        catch {
            return false;
        }
    }
    async fetchBalances(apiKey, apiSecret) {
        const account = await this.request('/api/v3/account', apiKey, apiSecret);
        return account.balances
            .map((b) => ({
            asset: b.asset,
            free: parseFloat(b.free),
            locked: parseFloat(b.locked),
            total: parseFloat(b.free) + parseFloat(b.locked),
        }))
            .filter((b) => b.total > 0);
    }
    async fetchTransactions(apiKey, apiSecret) {
        this.logger.warn('Binance fetchTransactions requires per-symbol queries');
        return [];
    }
};
exports.BinanceAdapter = BinanceAdapter;
exports.BinanceAdapter = BinanceAdapter = BinanceAdapter_1 = __decorate([
    (0, common_1.Injectable)()
], BinanceAdapter);
//# sourceMappingURL=binance.adapter.js.map