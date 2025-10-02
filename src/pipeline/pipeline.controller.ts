import { Body, Controller, Post } from '@nestjs/common';
import { PipelineService } from './pipeline.service';
import { CreateCampaignInputDto } from '../common/dtos/create-campaign.input';

@Controller('pipeline')
export class PipelineController {
  constructor(private readonly pipeline: PipelineService) {}

  @Post('run')
  async run(@Body() body: CreateCampaignInputDto) {
    return this.pipeline.run(body);
  }
}
