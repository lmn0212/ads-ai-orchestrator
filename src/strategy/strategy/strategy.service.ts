import { Injectable } from '@nestjs/common';
import {
  BudgetAllocation,
  CampaignPlan,
  KeywordResearch,
  StrategyOutput,
} from '../../common/types/pipeline';

@Injectable()
export class StrategyService {
  // Placeholder for LLM-driven strategy generation
  generateCampaignStrategy(
    inputs: any,
    landingAnalysis: any,
    keywordResearch: KeywordResearch,
  ): StrategyOutput {
    const monthlyBudget: number =
      inputs?.Google_Ads_Config?.Monthly_Budget ?? 0;
    const allocation = this.allocateBudgetByVolume(
      keywordResearch,
      monthlyBudget,
    );
    const campaigns: CampaignPlan[] = Object.keys(allocation).map((k) => ({
      type: 'SEARCH',
      category: k.toUpperCase() as CampaignPlan['category'],
      name: `${inputs?.Brand_Name} - ${k}`,
      budget_percentage: allocation[k].percentage,
      daily_budget: allocation[k].daily_budget,
      keywords: keywordResearch[k] ?? [],
      expected_volume: Math.round(
        (keywordResearch[k]?.[0]?.avg_monthly_searches ?? 0) * 10,
      ),
      expected_cpc: keywordResearch[k]?.[0]?.cpc_high ?? 2,
      expected_ctr: 5.0,
      expected_conversions: Math.round(
        (monthlyBudget / (keywordResearch[k]?.[0]?.cpc_high ?? 2)) * 0.02,
      ),
    }));
    return {
      campaigns,
      total_campaigns: campaigns.length,
      budget_rationale:
        'Allocated based on estimated opportunity and constraints.',
      performance_forecast: {},
    };
  }

  allocateBudgetByVolume(
    keywordResearch: KeywordResearch,
    monthlyBudget: number,
  ): BudgetAllocation {
    let totalOpportunity = 0;
    const opportunities: Record<string, number> = {};
    for (const [type, kws] of Object.entries(keywordResearch)) {
      const opportunity = kws.reduce(
        (acc, kw) =>
          acc +
          kw.avg_monthly_searches /
            (1 + kw.competition * Math.max(kw.cpc_high, 0.01)),
        0,
      );
      opportunities[type] = opportunity;
      totalOpportunity += opportunity;
    }

    const allocation: BudgetAllocation = {} as BudgetAllocation;
    for (const [type, opp] of Object.entries(opportunities)) {
      const raw = totalOpportunity > 0 ? (opp / totalOpportunity) * 100 : 0;
      let pct = raw;
      if (type === 'branded') pct = Math.min(Math.max(raw, 20), 30);
      else if (type === 'competitor') pct = Math.min(raw, 10);
      else if (type === 'problem_solution')
        pct = Math.min(Math.max(raw, 40), 50);
      else pct = Math.min(Math.max(raw, 20), 30);

      const monthly = (monthlyBudget * pct) / 100;
      const daily = monthly / 30;
      allocation[type] = {
        percentage: pct,
        daily_budget: daily,
        monthly_budget: monthly,
        estimated_clicks: Math.round(
          monthly / (keywordResearch[type]?.[0]?.cpc_high || 2),
        ),
        rationale: `Raw ${raw.toFixed(1)}% adjusted to ${pct.toFixed(1)}% based on constraints`,
      };
    }
    return this.normalizeBudgetAllocation(allocation);
  }

  private normalizeBudgetAllocation(
    allocation: BudgetAllocation,
  ): BudgetAllocation {
    const sum = Object.values(allocation).reduce((a, b) => a + b.percentage, 0);
    if (sum === 0) return allocation;
    const factor = 100 / sum;
    for (const val of Object.values(allocation)) {
      val.percentage *= factor;
      val.monthly_budget *= factor;
      val.daily_budget *= factor;
    }
    return allocation;
  }
}
