import {
  Column,
  Entity,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
} from 'typeorm';
import { CampaignData } from './campaign-data.entity';

@Entity('landing_data')
export class LandingData {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @ManyToOne(() => CampaignData, (c) => c.landings, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'campaign_id' })
  campaign: CampaignData;

  @Column({ type: 'text', array: true })
  value_props: string[];

  @Column({ type: 'text', array: true })
  ctas: string[];

  @Column({ type: 'text', array: true })
  trust_elements: string[];

  @Column({ type: 'numeric' })
  conversion_readiness: number;

  @Column({ type: 'text', array: true })
  optimization_suggestions: string[];

  @Column({ type: 'text', array: true, nullable: true })
  list_of_keys: string[] | null;
}
