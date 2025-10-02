export type LandingAnalysis = {
  value_props: string[];
  ctas: string[];
  landingAnalysis?: string;
  trust_elements: string[];
  conversion_readiness: number;
  optimization_suggestions: string[];
};

export type KeywordIdea = {
  keyword: string;
  match_type: 'PHRASE' | 'EXACT';
  avg_monthly_searches: number;
  competition: number;
  cpc_low: number;
  cpc_high: number;
  search_volume_trend?: unknown;
};

export type KeywordResearch = Record<string, KeywordIdea[]>;

export type BudgetAllocation = Record<
  string,
  {
    percentage: number;
    daily_budget: number;
    monthly_budget: number;
    estimated_clicks: number;
    rationale: string;
  }
>;

export type AdGroup = {
  name: string;
  keywords: KeywordIdea[];
  total_volume: number;
  avg_cpc: number;
};

export type CampaignPlan = {
  type: 'SEARCH' | 'P_MAX';
  category: 'BRANDED' | 'COMPETITOR' | 'PROBLEM_SOLUTION' | 'FEATURE_BENEFIT';
  name: string;
  budget_percentage: number;
  daily_budget: number;
  keywords: KeywordIdea[];
  expected_volume: number;
  expected_cpc: number;
  expected_ctr: number;
  expected_conversions: number;
  ad_groups?: AdGroup[];
};

export type StrategyOutput = {
  campaigns: CampaignPlan[];
  total_campaigns: number;
  budget_rationale: string;
  performance_forecast: Record<string, unknown>;
};
