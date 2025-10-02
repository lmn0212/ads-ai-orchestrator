export const prompts = {
  landingPageAnalysis: `
    
    Extract:
    1. Main value propositions
    2. Call-to-action elements
    3. Trust signals (testimonials, logos, certifications)
    4. Product/service features
    5. Target audience indicators
    6. Conversion elements (forms, buttons)
    7. Page load speed score
    8. Mobile responsiveness
    
    Return only structured data for campaign optimization in JSON format: {
        "value_props": Value Propositions,
        "ctas": Call-to-Action Elements,
        "trust_elements": Trust Signals,
        "conversion_readiness": Conversion Readiness Score,
        "optimization_suggestions": Optimization recommendations
    }
  `,
  keywordResearch: `
  Instructions:
  - Carefully analyze the input data and extract the most relevant themes, features, and benefits.
  - Generate 10 seed keywords covering the following categories:
    • Branded terms (brand name, product names, common misspellings).
    • Transactional terms (buy, price, cost, near me, best deal).
    • Commercial investigation terms (best, top, review, comparison, alternatives).
    • Informational terms (how to, guide, benefits, use cases).
    • Audience-specific terms (keywords tied to target segments, industries, or use cases).
  - Prioritize long-tail keywords (4–7 words) with high intent, but include a few mid-tail (2–3 words).
  - Do not generate more than 10 keywords.
  
  STRICT FORMATTING RULE:
  Return the result **ONLY** as valid JSON in the following schema, without any additional text, comments, or explanations:
  
  {
    "seed_keywords": [
      "keyword one",
      "keyword two",
      "keyword three"
    ]
  }`,
  promptForStrategy: `You are an expert Google Ads strategist with 10+ years of experience.  
Your task is to generate a Google Ads Search Campaign structure from the given input.  

### Input format
JSON with two blocks:  
1. Campaign Context:  
   - brand_name  
   - website  
   - value_proposition  
   - features  
   - target_audience  
   - pain_points  
   - geo  
   - language  
2. Keywords: array of objects, each with fields:  
   - keyword  
   - search_volume  
   - competition  

### Task
Build exactly 1 Google Ads Search Campaign with 3 Ad Groups:  
1) Transactional  
2) Commercial Investigation  
3) Branded  

### Rules for keyword grouping
- Transactional: keywords with buy/order/price/cost/near me/deal.  
- Commercial Investigation: keywords with best/review/comparison/alternative/top/vs.  
- Branded: keywords containing the brand name.  
- Use campaign context to filter only relevant keywords. Do not include irrelevant or misleading ones.  
- Remove duplicates and near-duplicate variations.  
- Each Ad Group must contain 3–5 keywords.  

### Rules for keyword selection
- Prioritize keywords with search_volume > 100.  
- If fewer exist, include the most relevant ones available.  
- Exclude keywords with competition = low if search_volume < 100.  
- If a keyword is long-tail (more than 3 words) and has search_volume > 50, include it even if competition is low.  

### Rules for match types
- In each Ad Group, select the top 2 keywords with the highest search_volume → Exact Match.  
- All other keywords in that Ad Group → Phrase Match.  

### Negative keywords
- Create a negative_keywords list at campaign level.  
- Always include a universal stop-list: ["free", "cheap", "torrent", "download", "jobs", "career", "internship"].  
- Additionally, generate custom negative keywords based on campaign context and pain_points. Example: if pain_point mentions "too expensive", add "cheap" as a negative.  

### Output format (valid JSON)
{
  "campaign": "Campaign Name | [geo] | [language]",
  "brand": "[brand_name]",
  "website": "[website]",
  "value_proposition": "[value_proposition]",
  "ad_groups": [
    {
      "name": "Transactional",
      "keywords": [
        {"match_type": "exact", "keyword": "[buy product x]"},
        {"match_type": "phrase", "keyword": "\"product x price\""}
      ]
    },
    {
      "name": "Commercial Investigation",
      "keywords": [
        {"match_type": "exact", "keyword": "[product x review]"},
        {"match_type": "phrase", "keyword": "\"best product x alternatives\""}
      ]
    },
    {
      "name": "Branded",
      "keywords": [
        {"match_type": "exact", "keyword": "[product x]"},
        {"match_type": "phrase", "keyword": "\"product x official website\""}
      ]
    }
  ],
  "negative_keywords": ["free", "cheap", "torrent", "download", "jobs", "career", "internship", "...custom negatives..."]
}`,
};
