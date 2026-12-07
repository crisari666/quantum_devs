import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsIn,
  IsNumber,
  IsOptional,
  IsString,
  IsUrl,
  MaxLength,
  Min,
} from 'class-validator';

export class SearchQueryDto {
  @ApiProperty({ example: 'earbuds' })
  @IsString()
  @MaxLength(200)
  q!: string;

  @ApiPropertyOptional({
    enum: ['all', 'store', 'cj', 'aliexpress', 'alibaba'],
    default: 'all',
  })
  @IsOptional()
  @IsIn(['all', 'store', 'cj', 'aliexpress', 'alibaba'])
  source?: 'all' | 'store' | 'cj' | 'aliexpress' | 'alibaba';

  @ApiPropertyOptional({ example: 'USD' })
  @IsOptional()
  @IsString()
  @MaxLength(3)
  currency?: string;

  @ApiPropertyOptional({ example: 'es' })
  @IsOptional()
  @IsString()
  @MaxLength(16)
  locale?: string;

  @ApiPropertyOptional({ example: 20 })
  @IsOptional()
  @IsNumber()
  @Min(1)
  limit?: number;
}

export class ResearchDto {
  @ApiProperty({ enum: ['cj', 'aliexpress', 'alibaba'] })
  @IsIn(['cj', 'aliexpress', 'alibaba'])
  supplier!: 'cj' | 'aliexpress' | 'alibaba';

  @ApiProperty({ example: 'cj-mock-1001' })
  @IsString()
  @MaxLength(120)
  externalId!: string;
}

export class DraftListingDto {
  @ApiPropertyOptional({ example: 'es' })
  @IsOptional()
  @IsString()
  @MaxLength(16)
  locale?: string;

  @ApiPropertyOptional({ example: 30 })
  @IsOptional()
  @IsNumber()
  @Min(0)
  targetMarginPercent?: number;
}

export class PurchaseRequestDto {
  @ApiProperty()
  @IsString()
  candidateId!: string;

  @ApiProperty({ example: 25 })
  @IsNumber()
  @Min(0.01)
  amountUsd!: number;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(500)
  note?: string;
}

export class DecideApprovalDto {
  @ApiProperty({ enum: ['approved', 'rejected'] })
  @IsIn(['approved', 'rejected'])
  decision!: 'approved' | 'rejected';

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(120)
  decidedBy?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(500)
  decisionNote?: string;
}

export class CampaignProposeDto {
  @ApiProperty({ enum: ['meta', 'google', 'tiktok'] })
  @IsIn(['meta', 'google', 'tiktok'])
  platform!: 'meta' | 'google' | 'tiktok';

  @ApiProperty()
  @IsString()
  @MaxLength(120)
  name!: string;

  @ApiProperty({ example: 10 })
  @IsNumber()
  @Min(0)
  dailyBudgetUsd!: number;

  @ApiProperty()
  @IsString()
  @MaxLength(200)
  headline!: string;

  @ApiProperty()
  @IsString()
  @MaxLength(2000)
  body!: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsUrl()
  landingUrl?: string;
}

export class UpdateBudgetCapsDto {
  @ApiPropertyOptional({ example: 500 })
  @IsOptional()
  @IsNumber()
  @Min(0)
  totalCapUsd?: number;

  @ApiPropertyOptional({ example: 200 })
  @IsOptional()
  @IsNumber()
  @Min(0)
  ads?: number;

  @ApiPropertyOptional({ example: 150 })
  @IsOptional()
  @IsNumber()
  @Min(0)
  samples?: number;

  @ApiPropertyOptional({ example: 150 })
  @IsOptional()
  @IsNumber()
  @Min(0)
  tools?: number;
}
