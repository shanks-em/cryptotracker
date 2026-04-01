import { Injectable, BadRequestException } from '@nestjs/common';
import { PrismaService } from '../../config/prisma.service';
import Decimal from 'decimal.js';

/**
 * Service de calcul du coût moyen pondéré (Average Cost Basis)
 * 
 * Formule : newAvg = (oldQty × oldAvg + newQty × newPrice + fees) / (oldQty + newQty)
 * 
 * PnL réalisé (SELL) = (salePrice − avgCostBasis) × soldQty − fees
 */
@Injectable()
export class CostBasisService {
  constructor(private prisma: PrismaService) {}

  /**
   * Traite un achat — met à jour quantité et coût moyen pondéré
   */
  async processBuy(
    portfolioId: string,
    assetId:     string,
    quantity:    number,
    priceUsd:    number,
    feeUsd:      number = 0,
  ) {
    const qty      = new Decimal(quantity);
    const price    = new Decimal(priceUsd);
    const fee      = new Decimal(feeUsd);
    // Le coût total inclut les frais (impacte le coût moyen)
    const totalCost = qty.mul(price).plus(fee);

    const existing = await this.prisma.portfolioAsset.findUnique({
      where: { portfolioId_assetId: { portfolioId, assetId } },
    });

    if (!existing) {
      // Premier achat : coût moyen = coût total / quantité
      return this.prisma.portfolioAsset.create({
        data: {
          portfolioId,
          assetId,
          quantity:     qty.toFixed(18),
          avgCostBasis: totalCost.div(qty).toFixed(8),
          realizedPnl:  '0',
        },
      });
    }

    // Mise à jour : coût moyen pondéré
    const oldQty = new Decimal(existing.quantity.toString());
    const oldAvg = new Decimal(existing.avgCostBasis.toString());
    const newQty = oldQty.plus(qty);

    // newAvg = (ancienneValeur + nouvelleCost) / nouvellQté
    const newAvg = oldQty.mul(oldAvg).plus(totalCost).div(newQty);

    return this.prisma.portfolioAsset.update({
      where: { portfolioId_assetId: { portfolioId, assetId } },
      data: {
        quantity:     newQty.toFixed(18),
        avgCostBasis: newAvg.toFixed(8),
      },
    });
  }

  /**
   * Traite une vente — calcule et accumule le PnL réalisé
   */
  async processSell(
    portfolioId: string,
    assetId:     string,
    quantity:    number,
    priceUsd:    number,
    feeUsd:      number = 0,
  ) {
    const qty   = new Decimal(quantity);
    const price = new Decimal(priceUsd);
    const fee   = new Decimal(feeUsd);

    const existing = await this.prisma.portfolioAsset.findUnique({
      where: { portfolioId_assetId: { portfolioId, assetId } },
    });

    if (!existing) {
      throw new BadRequestException('Cannot sell an asset not held in this portfolio');
    }

    const oldQty = new Decimal(existing.quantity.toString());

    if (qty.gt(oldQty)) {
      throw new BadRequestException(
        `Cannot sell ${quantity} — only ${oldQty.toFixed(8)} available`,
      );
    }

    const avgCost        = new Decimal(existing.avgCostBasis.toString());
    const oldRealizedPnl = new Decimal(existing.realizedPnl.toString());

    // PnL réalisé = (prixVente − coûtMoyen) × quantité − frais
    const pnlFromSale    = price.minus(avgCost).mul(qty).minus(fee);
    const newRealizedPnl = oldRealizedPnl.plus(pnlFromSale);
    const newQty         = oldQty.minus(qty);

    return this.prisma.portfolioAsset.update({
      where: { portfolioId_assetId: { portfolioId, assetId } },
      data: {
        quantity:    newQty.toFixed(18),
        realizedPnl: newRealizedPnl.toFixed(8),
        // Le coût moyen reste identique après une vente (méthode du coût moyen)
      },
    });
  }

  /**
   * Traite un transfer IN ou OUT
   * Les transfers n'impactent pas le coût moyen (pas de transaction monétaire)
   */
  async processTransfer(
    portfolioId: string,
    assetId:     string,
    quantity:    number,
    isInbound:   boolean,
  ) {
    const qty = new Decimal(quantity);

    const existing = await this.prisma.portfolioAsset.findUnique({
      where: { portfolioId_assetId: { portfolioId, assetId } },
    });

    if (isInbound) {
      if (!existing) {
        // Premier TRANSFER_IN : coût inconnu donc coût moyen = 0
        return this.prisma.portfolioAsset.create({
          data: {
            portfolioId,
            assetId,
            quantity:     qty.toFixed(18),
            avgCostBasis: '0',
            realizedPnl:  '0',
          },
        });
      }
      const newQty = new Decimal(existing.quantity.toString()).plus(qty);
      return this.prisma.portfolioAsset.update({
        where: { portfolioId_assetId: { portfolioId, assetId } },
        data: { quantity: newQty.toFixed(18) },
      });
    } else {
      if (!existing) {
        throw new BadRequestException('Cannot transfer out an asset not held');
      }
      const newQty = new Decimal(existing.quantity.toString()).minus(qty);
      if (newQty.isNegative()) {
        throw new BadRequestException('Insufficient balance for transfer out');
      }
      return this.prisma.portfolioAsset.update({
        where: { portfolioId_assetId: { portfolioId, assetId } },
        data: { quantity: newQty.toFixed(18) },
      });
    }
  }
}
