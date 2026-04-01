"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var KuCoinAdapter_1;
Object.defineProperty(exports, "__esModule", { value: true });
exports.KuCoinAdapter = void 0;
const common_1 = require("@nestjs/common");
const axios_1 = require("axios");
const crypto = require("crypto");
let KuCoinAdapter = KuCoinAdapter_1 = class KuCoinAdapter {
    constructor() {
        this.name = 'KUCOIN';
        this.baseUrl = 'https://api.kucoin.com';
        this.logger = new common_1.Logger(KuCoinAdapter_1.name);
    }
    sign(apiSecret, timestamp, method, path) {
        const str = `${timestamp}${method}${path}`;
        return crypto
            .createHmac('sha256', apiSecret)
            .update(str)
            .digest('base64');
    }
    async request(path, apiKey, apiSecret, passphrase) {
        const timestamp = Date.now();
        const signature = this.sign(apiSecret, timestamp, 'GET', path);
        const passphraseSign = crypto
            .createHmac('sha256', apiSecret)
            .update(passphrase)
            .digest('base64');
        const response = await axios_1.default.get(`${this.baseUrl}${path}`, {
            headers: {
                'KC-API-KEY': apiKey,
                'KC-API-SIGN': signature,
                'KC-API-TIMESTAMP': timestamp.toString(),
                'KC-API-PASSPHRASE': passphraseSign,
                'KC-API-KEY-VERSION': '2',
            },
            timeout: 10000,
        });
        return response.data;
    }
    async validateCredentials(apiKey, apiSecret, passphrase) {
        if (!passphrase)
            return false;
        try {
            await this.request('/api/v1/accounts', apiKey, apiSecret, passphrase);
            return true;
        }
        catch {
            return false;
        }
    }
    async fetchBalances(apiKey, apiSecret, passphrase) {
        if (!passphrase)
            throw new Error('KuCoin requires a passphrase');
        const response = await this.request('/api/v1/accounts', apiKey, apiSecret, passphrase);
        return response.data
            .map((a) => ({
            asset: a.currency,
            free: parseFloat(a.available),
            locked: parseFloat(a.holds),
            total: parseFloat(a.available) + parseFloat(a.holds),
        }))
            .filter((b) => b.total > 0);
    }
    async fetchTransactions(apiKey, apiSecret, passphrase) {
        this.logger.warn('KuCoin fetchTransactions not fully implemented');
        return [];
    }
};
exports.KuCoinAdapter = KuCoinAdapter;
exports.KuCoinAdapter = KuCoinAdapter = KuCoinAdapter_1 = __decorate([
    (0, common_1.Injectable)()
], KuCoinAdapter);
//# sourceMappingURL=kucoin.adapter.js.map