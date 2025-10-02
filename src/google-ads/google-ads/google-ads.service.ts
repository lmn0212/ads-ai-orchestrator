import { Injectable } from '@nestjs/common';
import { GoogleAdsApi, OnQueryError } from 'google-ads-api';
import { ConfigService } from '@nestjs/config';

@Injectable()
export class GoogleAdsService {
  private readonly client: GoogleAdsApi;
  private readonly customer: any;

  constructor(private readonly config: ConfigService) {
    this.client = new GoogleAdsApi({
      client_id: this.config.get<string>('GOOGLE_CLIENT_ID')!,
      client_secret: this.config.get<string>('GOOGLE_CLIENT_SECRET')!,
      developer_token: this.config.get<string>('GOOGLE_DEVELOPER_TOKEN')!,
    });

    const onQueryError: OnQueryError = async (args) => {
      const { error } = args;
      console.error('❌ Google Ads API Query Error:');
      console.error('📌 Message:', error);
      if ('failure' in error) {
        console.error(
          '📌 Failure details:',
          JSON.stringify(error.failure, null, 2),
        );
      }
      if ('request' in args) {
        console.error('📌 Original request:', (args as any).request);
      }
    };

    this.customer = this.client.Customer(
      {
        customer_id: (
          this.config.get<string>('GOOGLE_CUSTOMER_ID') || ''
        ).replace(/-/g, ''),
        refresh_token: this.config.get<string>('GOOGLE_REFRESH_TOKEN')!,
        login_customer_id:
          (this.config.get<string>('GOOGLE_LOGIN_CUSTOMER_ID') || '').replace(
            /-/g,
            '',
          ) || undefined,
      },
      { onQueryError }, // ⬅️ підключаємо хук тут
    );
  }

  async createSearchCampaignFromRSA(structure: {
    campaign: string;
    ad_groups: Array<{
      name: string;
      keywords: string[];
      headlines?: string[];
      descriptions?: string[];
    }>;
  }) {
    try {
      // === 1. Create Campaign Budget ===
      // 1. Створюємо бюджет
      const budgetRes = await this.customer.campaignBudgets.create([
        {
          name: `Budget_${Date.now()}`,
          amount_micros: 5_000_000,
          delivery_method: 'STANDARD',
          explicitly_shared: false,
        },
      ]);

      const budgetId = budgetRes.results?.[0]?.resource_name;
      if (!budgetId) throw new Error('Budget creation failed');

      // 2. Створюємо кампанію з Manual CPC

      const campaignRes = await this.customer.campaigns.create([
        {
          name: structure.campaign,
          advertising_channel_type: 'SEARCH',
          advertising_channel_sub_type: 'SEARCH_STANDARD',
          status: 'PAUSED',
          campaign_budget: budgetId,
          manual_cpc: {},
          contains_eu_political_advertising: false,
          // Дати, бо без них іноді падає
          start_date: '2025-10-03', // сьогодні +1 день
          end_date: '2030-12-31',
        },
      ]);

      const campaignRName = campaignRes.results?.[0]?.resource_name;
      if (!campaignRName) throw new Error('Campaign creation failed');

      // === 4. Create Ad Groups + Keywords + Ads ===
      for (const g of structure.ad_groups) {
        const adGroupRes = await this.customer.adGroups.create([
          {
            name: g.name,
            campaign: campaignRName,
            status: 'ENABLED',
            type: 'SEARCH_STANDARD',
            cpc_bid_micros: 100_000, // $0.10
          },
        ]);
        const adGroupId = adGroupRes.results[0].resource_name;
        console.log('✅ Ad Group created:', adGroupId);

        // Add keywords
        if (g.keywords?.length) {
          const keywordOps = g.keywords.map((kw) => ({
            ad_group: adGroupId,
            status: 'ENABLED',
            keyword: { text: kw, match_type: 'PHRASE' },
          }));
          await this.customer.adGroupCriteria.create(keywordOps);
          console.log(`✅ Keywords added to: ${g.name}`);
        }

        // Add RSA ads
        if (g.headlines?.length && g.descriptions?.length) {
          await this.customer.adGroupAds.create([
            {
              ad_group: adGroupId,
              status: 'PAUSED',
              ad: {
                responsive_search_ad: {
                  headlines: g.headlines.slice(0, 8).map((h) => ({ text: h })),
                  descriptions: g.descriptions
                    .slice(0, 4)
                    .map((d) => ({ text: d })),
                },
                final_urls: ['https://www.example.com'],
              },
            },
          ]);
          console.log(`✅ RSA created in: ${g.name}`);
        }
      }

      return { campaign: campaignRName };
    } catch (err: any) {
      console.error('❌ ERROR during Google Ads creation:', err);
      if (err?.errors) {
        for (const e of err.errors) {
          console.error('➡️', e.message, e.location, e.error_code);
        }
      }
      throw err;
    }
  }
}
