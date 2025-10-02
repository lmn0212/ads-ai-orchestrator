import {
  Column,
  Entity,
  JoinColumn,
  ManyToOne,
  OneToMany,
  PrimaryGeneratedColumn,
} from 'typeorm';
import { Brand } from './brand.entity';
import { LandingData } from './landing-data.entity';

@Entity('campaign_data')
export class CampaignData {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @ManyToOne(() => Brand, (b) => b.campaigns, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'brand_id' })
  brand: Brand;

  @Column({ type: 'varchar', length: 1024, nullable: true })
  landingUrl: string | null;

  @Column({ type: 'numeric' })
  monthlyBudget: number;

  @Column({ type: 'jsonb' })
  campaignGoals: {
    primary: string;
    target_cpa: number;
    expected_conversions: number;
  };

  @Column({ type: 'varchar', length: 1024, nullable: true })
  productFeedUrl: string | null;

  @Column({ type: 'text', array: true })
  competitorDomains: string[];

  @Column({ type: 'text', array: true })
  geoTargets: string[];

  @Column({ type: 'jsonb' })
  conversionActions: { primary: string; secondary: string[] };

  @OneToMany(() => LandingData, (l) => l.campaign)
  landings: LandingData[];
}
