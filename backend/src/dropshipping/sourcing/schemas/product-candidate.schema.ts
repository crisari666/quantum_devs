import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument } from 'mongoose';

export type ProductCandidateDocument = HydratedDocument<ProductCandidate>;

@Schema({ timestamps: true })
export class ProductCandidate {
  @Prop({
    required: true,
    type: String,
    enum: ['cj', 'aliexpress', 'alibaba'],
  })
  supplier!: 'cj' | 'aliexpress' | 'alibaba';

  @Prop({ required: true })
  externalId!: string;

  @Prop({ required: true })
  title!: string;

  @Prop({ required: true })
  description!: string;

  @Prop({ type: [String], default: [] })
  images!: string[];

  @Prop({ required: true })
  costAmount!: number;

  @Prop({ required: true, default: 'USD' })
  costCurrency!: string;

  @Prop()
  shippingAmount?: number;

  @Prop()
  shippingCurrency?: string;

  @Prop()
  moq?: number;

  @Prop()
  leadTimeDays?: number;

  @Prop()
  rating?: number;

  @Prop()
  sourceUrl?: string;

  @Prop({ type: [String], default: [] })
  localeHints!: string[];

  @Prop({
    required: true,
    type: String,
    enum: ['researched', 'drafted', 'pending_publish', 'published', 'rejected'],
    default: 'researched',
  })
  status!: string;
}

export const ProductCandidateSchema =
  SchemaFactory.createForClass(ProductCandidate);

ProductCandidateSchema.index(
  { supplier: 1, externalId: 1 },
  { unique: true },
);
