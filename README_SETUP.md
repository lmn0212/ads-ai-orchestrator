## ads-ai-orchestrator

### Setup
1. Copy `.env.example` to `.env` and fill values.
2. Install deps: `npm i`
3. Run dev: `npm run start:dev`

### API
- POST `/pipeline/run`
  - Body: CreateCampaignInputDto (matches your provided JSON)
  - Returns: landing analysis, keyword research, draft strategy with ad groups

### Next Steps
- Wire `AiService` to OpenAI with your prompts
- Implement Google Keyword Planner in `GoogleAdsService` and `KeywordsService`
- Add `/pipeline/create` to push to Google Ads API after user review
