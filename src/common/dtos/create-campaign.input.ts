import { Type } from 'class-transformer';
import {
  IsArray,
  IsEnum,
  IsNumber,
  IsOptional,
  IsString,
  IsUrl,
  ValidateNested,
} from 'class-validator';

enum GoalType {
  LEAD_GENERATION = 'lead_generation',
}

enum ConversionActionType {
  DEMO_REQUEST = 'demo_request',
  FREE_TRIAL_SIGNUP = 'free_trial_signup',
  CONTACT_FORM = 'contact_form',
}

export class CampaignGoalsDto {
  @IsEnum(GoalType)
  primary: GoalType;

  @IsNumber()
  target_cpa: number;

  @IsNumber()
  expected_conversions: number;
}

export class ConversionActionsDto {
  @IsEnum(ConversionActionType)
  primary: ConversionActionType;

  @IsArray()
  @IsEnum(ConversionActionType, { each: true })
  secondary: ConversionActionType[];
}

export class GoogleAdsConfigDto {
  @IsString()
  @IsOptional()
  Landing_Page_URL: string;

  @IsNumber()
  Monthly_Budget: number;

  @ValidateNested()
  @Type(() => CampaignGoalsDto)
  Campaign_Goals: CampaignGoalsDto;

  @IsOptional()
  @IsString()
  Product_Feed_URL: string | null;

  @IsArray()
  @IsString({ each: true })
  Competitor_Domains: string[];

  @IsArray()
  @IsString({ each: true })
  Geo_Targets: string[];

  @ValidateNested()
  @Type(() => ConversionActionsDto)
  Conversion_Actions: ConversionActionsDto;
}

export class CreateCampaignInputDto {
  @IsString()
  Brand_Name: string;

  @IsString()
  Brand_URL: string;

  @IsString()
  Brand_Description: string;

  @IsString()
  Brand_SecretSauce: string;

  @IsString()
  Brand_TargetAudience: string;

  @ValidateNested()
  @Type(() => GoogleAdsConfigDto)
  Google_Ads_Config: GoogleAdsConfigDto;
}
