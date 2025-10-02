import { Column, Entity, OneToMany, PrimaryGeneratedColumn } from 'typeorm';
import { CampaignData } from './campaign-data.entity';

@Entity('brands')
export class Brand {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'varchar', length: 255 })
  name: string;

  @Column({ type: 'varchar', length: 1024 })
  url: string;

  @Column({ type: 'text' })
  description: string;

  @Column({ type: 'text' })
  secretSauce: string;

  @Column({ type: 'varchar', length: 512 })
  targetAudience: string;

  @OneToMany(() => CampaignData, (c) => c.brand)
  campaigns: CampaignData[];
}
