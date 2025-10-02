import { Module } from '@nestjs/common';
// import { TypeOrmModule } from '@nestjs/typeorm';
import { PipelineController } from './pipeline.controller';
import { PipelineService } from './pipeline.service';
import { AiModule } from '../ai/ai.module';
import { KeywordsModule } from '../keywords/keywords.module';
import { StrategyModule } from '../strategy/strategy.module';
import { CampaignsModule } from '../campaigns/campaigns.module';
import { GoogleAdsModule } from '../google-ads/google-ads.module';
// import { Brand } from '../common/entities/brand.entity';
// import { CampaignData } from '../common/entities/campaign-data.entity';
// import { LandingData } from '../common/entities/landing-data.entity';

@Module({
  imports: [
    AiModule,
    KeywordsModule,
    StrategyModule,
    CampaignsModule,
    GoogleAdsModule,
  ],
  controllers: [PipelineController],
  providers: [PipelineService],
})
export class PipelineModule {}
