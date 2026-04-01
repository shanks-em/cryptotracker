"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.ExchangesModule = void 0;
const common_1 = require("@nestjs/common");
const exchanges_service_1 = require("./exchanges.service");
const binance_adapter_1 = require("./adapters/binance.adapter");
const kucoin_adapter_1 = require("./adapters/kucoin.adapter");
let ExchangesModule = class ExchangesModule {
};
exports.ExchangesModule = ExchangesModule;
exports.ExchangesModule = ExchangesModule = __decorate([
    (0, common_1.Module)({
        providers: [exchanges_service_1.ExchangesService, binance_adapter_1.BinanceAdapter, kucoin_adapter_1.KuCoinAdapter],
        exports: [exchanges_service_1.ExchangesService],
    })
], ExchangesModule);
//# sourceMappingURL=exchanges.module.js.map