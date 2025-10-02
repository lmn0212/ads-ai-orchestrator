import { Injectable } from '@nestjs/common';
import { CampaignPlan } from '../../common/types/pipeline';

@Injectable()
export class CampaignsService {
  // Placeholder: later wire to Google Ads API to create campaigns/ad groups/ads
  async structureAdGroups(campaignType: string, keywordsWithVolume: any[]) {
    // TODO: Replace with real clustering and CPC weighting
    return [
      {
        name: `${campaignType} - Core`,
        keywords: keywordsWithVolume,
        total_volume: keywordsWithVolume.reduce(
          (a, k) => a + (k.avg_monthly_searches || 0),
          0,
        ),
        avg_cpc: this.calculateWeightedAvgCpc(keywordsWithVolume),
      },
    ];
  }

  async createCampaign(plan: CampaignPlan) {
    // TODO: Implement Google Ads API creation flow
    return { id: `mock_${plan.name.replace(/\s+/g, '_')}`, status: 'CREATED' };
  }

  private calculateWeightedAvgCpc(keywords: any[]): number {
    const totalVolume =
      keywords.reduce((a, k) => a + (k.avg_monthly_searches || 0), 0) || 1;
    const weighted = keywords.reduce(
      (a, k) => a + (k.cpc_high || 0) * (k.avg_monthly_searches || 0),
      0,
    );
    return weighted / totalVolume;
  }
}
