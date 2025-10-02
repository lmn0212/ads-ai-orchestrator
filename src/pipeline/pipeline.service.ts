import { Injectable } from '@nestjs/common';
import { AiService } from '../ai/ai/ai.service';
import { KeywordsService } from '../keywords/keywords/keywords.service';
import { StrategyService } from '../strategy/strategy/strategy.service';
import { CampaignsService } from '../campaigns/campaigns/campaigns.service';
import { GoogleAdsService } from '../google-ads/google-ads/google-ads.service';
import { CreateCampaignInputDto } from '../common/dtos/create-campaign.input';
import { prompts } from '../common/prompts/prompts';
import * as fs from 'fs';
import * as path from 'path';
import * as os from 'os';
// import { InjectRepository } from '@nestjs/typeorm';
// import { Repository } from 'typeorm';
// import { Brand } from '../common/entities/brand.entity';
// import { CampaignData } from '../common/entities/campaign-data.entity';
// import { LandingData } from '../common/entities/landing-data.entity';

@Injectable()
export class PipelineService {
  constructor(
    private readonly ai: AiService,
    private readonly keywords: KeywordsService,
    private readonly strategy: StrategyService,
    private readonly campaigns: CampaignsService,
    private readonly googleAds: GoogleAdsService,
    // @InjectRepository(Brand)
    // private readonly brandRepo: Repository<Brand>,
    // @InjectRepository(CampaignData)
    // private readonly campaignRepo: Repository<CampaignData>,
    // @InjectRepository(LandingData)
    // private readonly landingRepo: Repository<LandingData>,
  ) {}

  async run(input: CreateCampaignInputDto) {
    // Persist Brand [disabled]
    // const brand = this.brandRepo.create({
    //   name: input.Brand_Name,
    //   url: input.Brand_URL,
    //   description: input.Brand_Description,
    //   secretSauce: input.Brand_SecretSauce,
    //   targetAudience: input.Brand_TargetAudience,
    // });
    // await this.brandRepo.save(brand);

    // Landing Analysis [AI]
    const landingUrl =
      input.Google_Ads_Config?.Landing_Page_URL || input.Brand_URL;
    const landingData = await this.ai.analyzeLandingPage(landingUrl);

    // Persist Campaign Data [disabled]
    // const campaign = this.campaignRepo.create({
    //   brand,
    //   landingUrl: input.Google_Ads_Config?.Landing_Page_URL || null,
    //   monthlyBudget: input.Google_Ads_Config.Monthly_Budget,
    //   campaignGoals: input.Google_Ads_Config.Campaign_Goals,
    //   productFeedUrl: input.Google_Ads_Config.Product_Feed_URL || null,
    //   competitorDomains: input.Google_Ads_Config.Competitor_Domains,
    //   geoTargets: input.Google_Ads_Config.Geo_Targets,
    //   conversionActions: input.Google_Ads_Config.Conversion_Actions,
    // });
    // await this.campaignRepo.save(campaign);

    // Keywords Generation [AI] - placeholder derived from inputs
    // potential seed structure (currently unused)
    // const seed = {
    //   branded: [input.Brand_Name],
    //   competitor: input.Google_Ads_Config.Competitor_Domains.map(
    //     (d) => `${d} alternative`,
    //   ),
    //   problem_solution: ['predict project delays', 'avoid missed deadlines'],
    //   feature_benefit: ['ai project management', 'automated risk detection'],
    // };

    const promptForKeywords = `You are an expert Google Ads strategist and keyword research specialist. 
    Your task is to generate a comprehensive list of 20–30 seed keywords that will later be expanded and validated with Google Ads Keyword Planner. 
    These seed keywords should be based strictly on the input data provided. Separate each keyword with ",". 
    Input Data: Brand Name: ${input.Brand_Name}; Website/URL: ${input.Brand_URL}; 
    Value Proposition: ${input.Google_Ads_Config.Monthly_Budget}; 
    Product/Service Features: ${landingData.value_props.join(', ')}; Target Audience: ${input.Brand_TargetAudience}; 
    Customer Pain Points: ${input.Brand_SecretSauce}; Call-to-Action Elements: ${landingData.ctas.join(', ')}; 
    Geo/Language: ${input.Google_Ads_Config.Geo_Targets} /n ${prompts.keywordResearch}`;

    // Keywords Research [Keyword Planner]
    const listOfKeys = await this.ai.analyzeKeywords(promptForKeywords);
    let keysArr: string[] = [];
    try {
      const parsed = JSON.parse(listOfKeys);
      keysArr = Array.isArray(parsed?.seed_keywords)
        ? parsed.seed_keywords
        : [];
    } catch {}

    // If we have at least one key, fetch ideas for the first (library supports single seed in our method)
    let keywordIdeas: string[] = [];

    const progressiveArrIterator = async (arr: string[]) => {
      for (const key of arr) {
        const ideas = await this.keywords.getKeywordIdeas(key);
        setTimeout(() => {}, 2000);
        keywordIdeas = keywordIdeas.concat(ideas);
      }
      return keywordIdeas;
    };

    const research = keysArr.length
      ? await progressiveArrIterator(keysArr)
      : [];
    console.log('research', research);

    // Write JSON file with campaign context and keywords (temporary file)
    let outPath: string | null = null;
    try {
      const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'research-'));
      const fileData = {
        campaign_context: {
          brand_name: input.Brand_Name,
          website: input.Brand_URL,
          value_proposition: String(
            input.Google_Ads_Config?.Monthly_Budget ?? '',
          ),
          features: landingData.value_props,
          target_audience: input.Brand_TargetAudience,
          pain_points: input.Brand_SecretSauce,
          geo: input.Google_Ads_Config?.Geo_Targets ?? [],
          language: 'English',
        },
        keywords: (research || []).map((r: any) => ({
          keyword: r.text ?? r.keyword ?? '',
          search_volume: r.avg_monthly_searches ?? null,
          competition: r.competition ?? null,
        })),
      };
      outPath = path.join(tmpDir, `keyword_research_${Date.now()}.json`);
      fs.writeFileSync(outPath, JSON.stringify(fileData, null, 2), 'utf-8');
      console.log(`Keyword research (temp) saved to: ${outPath}`);

      // Build strategy prompt using the saved JSON content
      const promptForStrategyWithFile = `${prompts.promptForStrategy}

### INPUT JSON
${JSON.stringify(fileData, null, 2)}
`;

      const strategyRaw = await this.ai.chat(promptForStrategyWithFile);
      let strategyParsed: any = null;
      try {
        const match = strategyRaw.match(/```json[\s\S]*?```/i);
        const jsonStr = match
          ? match[0].replace(/```json|```/g, '')
          : strategyRaw;
        strategyParsed = JSON.parse(jsonStr);
      } catch {}
      console.log('strategyRaw', strategyRaw);

      // Create temporary JSON file with campaign structure
      let strategyFilePath: string | null = null;
      try {
        const strategyTmpDir = fs.mkdtempSync(
          path.join(os.tmpdir(), 'strategy-'),
        );
        const strategyFileData = {
          campaign:
            strategyParsed?.campaign || 'Campaign Name | Market | Language',
          ad_groups: (strategyParsed?.ad_groups || []).map((group: any) => ({
            name: group.name,
            keywords: group.keywords || [],
          })),
        };
        strategyFilePath = path.join(
          strategyTmpDir,
          `campaign_structure_${Date.now()}.json`,
        );
        fs.writeFileSync(
          strategyFilePath,
          JSON.stringify(strategyFileData, null, 2),
          'utf-8',
        );
        console.log(`Campaign structure (temp) saved to: ${strategyFilePath}`);

        // Generate RSA ads using the campaign structure
        const promptForRSA = `You are an expert Google Ads copywriter with 10+ years of experience.  
Your task is to generate high-converting Responsive Search Ads (RSA) for each Ad Group in the provided campaign structure.  

### Campaign Context (variables)
- Brand Name: ${input.Brand_Name}  
- Website: ${input.Brand_URL}  
- Value Proposition: ${String(input.Google_Ads_Config?.Monthly_Budget ?? '')}  
- Features: ${landingData.value_props.join(', ')}  
- Target Audience: ${input.Brand_TargetAudience}  
- Pain Points: ${input.Brand_SecretSauce}  
- Geo: ${(input.Google_Ads_Config?.Geo_Targets ?? []).join(', ')}  
- Language: English  

### Input
You will receive a separate JSON file containing the Campaign Structure generated from Prompt #1.  

Example format:
{
  "campaign": "Campaign Name | Market | Language",
  "ad_groups": [
    {
      "name": "Transactional",
      "keywords": [...]
    },
    {
      "name": "Commercial Investigation",
      "keywords": [...]
    },
    {
      "name": "Branded",
      "keywords": [...]
    }
  ]
}

### Task
For each Ad Group, generate 1 RSA ad.  

### Rules for headlines
- Provide **8 unique headlines** (max 30 characters each).  
- At least 1 headline must include a **strong CTA** (e.g., "Buy Now", "Order Today").  
- At least 1 headline must highlight a **USP or feature** from Campaign Context.  
- At least 1 headline must include **social proof or trust signal** (e.g., "Trusted by 10,000+").  
- At least 1 headline must mention the **brand name** (especially in Branded group).  
- Headlines must naturally include at least one keyword from the Ad Group.  
- Avoid duplicate or overly similar headlines.  
- **If a headline exceeds 30 characters, truncate it to 30 characters while preserving meaning.**  

### Rules for descriptions
- Provide **4 unique descriptions** (max 90 characters each).  
- At least 1 description must have a **clear CTA**.  
- At least 1 description must highlight a **benefit** based on value proposition or features.  
- At least 1 description must address a **pain point** and show how the product solves it.  
- Descriptions must naturally include at least one keyword from the Ad Group.  
- Avoid duplicate or overly similar descriptions.  
- **If a description exceeds 90 characters, truncate it to 90 characters while preserving meaning.**  

### Tone
- Clear, persuasive, benefit-driven.  
- Adapt messaging to Ad Group intent:  
  - **Transactional** → urgency, direct CTA, clear offer.  
  - **Commercial Investigation** → proof, comparison, why-us messaging.  
  - **Branded** → trust, authority, official positioning.  

### Output format (valid JSON)
{
  "campaign": "Campaign Name | Market | Language",
  "ad_groups": [
    {
      "name": "Transactional",
      "keywords": [...],
      "headlines": [...],
      "descriptions": [...]
    },
    {
      "name": "Commercial Investigation",
      "keywords": [...],
      "headlines": [...],
      "descriptions": [...]
    },
    {
      "name": "Branded",
      "keywords": [...],
      "headlines": [...],
      "descriptions": [...]
    }
  ]
}

### INPUT JSON
${JSON.stringify(strategyFileData, null, 2)}
`;

        const rsaRaw = await this.ai.chat(promptForRSA);
        let rsaParsed: any = null;
        try {
          const rsaMatch = rsaRaw.match(/```json[\s\S]*?```/i);
          const rsaJsonStr = rsaMatch
            ? rsaMatch[0].replace(/```json|```/g, '')
            : rsaRaw;
          rsaParsed = JSON.parse(rsaJsonStr);
        } catch {}
        console.log('rsaRaw', rsaRaw);

        // Attach RSA for response
        (global as any).__lastRSA = rsaParsed || rsaRaw;
      } catch (e) {
        console.warn('Failed to create RSA ads:', (e as Error).message);
      } finally {
        try {
          if (strategyFilePath && fs.existsSync(strategyFilePath)) {
            const strategyDir = path.dirname(strategyFilePath);
            fs.unlinkSync(strategyFilePath);
            // Attempt to remove temp dir
            try {
              fs.rmdirSync(strategyDir);
            } catch {}
            console.log('Temporary strategy file cleaned up.');
          }
        } catch {}
      }

      // Attach for response
      (global as any).__lastStrategy = strategyParsed || strategyRaw;

      // Attempt to create Google Ads campaign from RSA (if available)
      try {
        const rsaStruct = (global as any).__lastRSA || null;
        if (rsaStruct && rsaStruct.ad_groups) {
          const created = await this.googleAds.createSearchCampaignFromRSA({
            campaign:
              rsaStruct.campaign ||
              strategyParsed?.campaign ||
              'Search Campaign',
            ad_groups: rsaStruct.ad_groups.map((g: any) => ({
              name: g.name,
              keywords: g.keywords || [],
              headlines: g.headlines || [],
              descriptions: g.descriptions || [],
            })),
          });
          (global as any).__createdCampaign = created;
          console.log('Google Ads campaign created:', created);
        }
      } catch (err) {
        console.warn(
          'Failed to push campaign to Google Ads:',
          (err as Error).message,
        );
      }
    } catch (e) {
      console.warn('Failed to write research JSON file:', (e as Error).message);
    } finally {
      try {
        if (outPath && fs.existsSync(outPath)) {
          const dir = path.dirname(outPath);
          fs.unlinkSync(outPath);
          // Attempt to remove temp dir
          try {
            fs.rmdirSync(dir);
          } catch {}
          console.log('Temporary research file cleaned up.');
        }
      } catch {}
    }

    // Persist Landing Data [disabled]
    // const landing = this.landingRepo.create({
    //   campaign,
    //   value_props: landingData.value_props,
    //   ctas: landingData.ctas,
    //   trust_elements: landingData.trust_elements,
    //   conversion_readiness: landingData.conversion_readiness,
    //   optimization_suggestions: landingData.optimization_suggestions,
    //   list_of_keys: keysArr.length ? keysArr : listOfKeys ? [listOfKeys] : null,
    // });
    // await this.landingRepo.save(landing);
    // Finalize Keywords Strategy [AI] - apply match type strategy placeholder
    // const finalized = this.keywords.applyMatchTypeStrategy(research);

    // // Campaign Strategy Generation [AI] + Budget Allocation Strategy [AI]
    // const strategy = this.strategy.generateCampaignStrategy(
    //   input,
    //   landingData,
    //   finalized,
    // );

    // // Ad Groups Structure Generation [AI]
    // for (const c of strategy.campaigns) {
    //   c.ad_groups = await this.campaigns.structureAdGroups(
    //     c.category,
    //     c.keywords,
    //   );
    // }

    // User Review [User] - return plan without creating campaigns
    return {
      landingData,
      keyword_list: research,
      strategy: (global as any).__lastStrategy ?? null,
      rsa_ads: (global as any).__lastRSA ?? null,
      message:
        'Review the strategy. POST to /pipeline/create to push to Google Ads.',
    };
  }
}
