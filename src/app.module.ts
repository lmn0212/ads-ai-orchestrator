import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
// import { TypeOrmModule } from '@nestjs/typeorm';
// import { Brand } from './common/entities/brand.entity';
// import { CampaignData } from './common/entities/campaign-data.entity';
// import { LandingData } from './common/entities/landing-data.entity';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { AiModule } from './ai/ai.module';
import { GoogleAdsModule } from './google-ads/google-ads.module';
import { KeywordsModule } from './keywords/keywords.module';
import { StrategyModule } from './strategy/strategy.module';
import { CampaignsModule } from './campaigns/campaigns.module';
import { PipelineModule } from './pipeline/pipeline.module';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    // Temporarily disabled DB to allow running without Postgres
    // TypeOrmModule.forRootAsync({
    //   useFactory: () => ({
    //     type: 'postgres',
    //     host: process.env.POSTGRES_HOST || 'localhost',
    //     port: Number(process.env.POSTGRES_PORT || 5432),
    //     username: process.env.POSTGRES_USER || 'postgres',
    //     password: process.env.POSTGRES_PASSWORD || 'postgres',
    //     database: process.env.POSTGRES_DB || 'ads_orchestrator',
    //     entities: [Brand, CampaignData, LandingData],
    //     synchronize: true,
    //     logging: false,
    //   }),
    // }),
    AiModule,
    GoogleAdsModule,
    KeywordsModule,
    StrategyModule,
    CampaignsModule,
    PipelineModule,
  ],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}
