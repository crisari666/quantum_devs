import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument, Types } from 'mongoose';

export type StoreProductDocument = HydratedDocument<StoreProduct>;

@Schema({ timestamps: true })
export class StoreProduct {
  @Prop({ required: true })
  title!: string;

  @Prop({ required: true })
  description!: string;

  @Prop({ type: [String], default: [] })
  images!: string[];

  @Prop({ required: true })
  priceAmount!: number;

  @Prop({ required: true, default: 'USD' })
  priceCurrency!: string;

  @Prop({ required: true })
  costAmount!: number;

  @Prop({ required: true, default: 'USD' })
  costCurrency!: string;

  @Prop({ required: true })
  marginPercent!: number;

  @Prop({ type: Types.ObjectId, ref: 'ProductCandidate' })
  candidateId?: Types.ObjectId;

  @Prop({ required: true, default: 'en' })
  defaultLocale!: string;

  @Prop({ type: [String], default: ['en'] })
  locales!: string[];

  @Prop({
    required: true,
    type: String,
    enum: ['draft', 'published'],
    default: 'published',
  })
  status!: string;

  @Prop()
  supplier?: string;

  @Prop()
  supplierExternalId?: string;
}

export const StoreProductSchema = SchemaFactory.createForClass(StoreProduct);

StoreProductSchema.index({ title: 'text', description: 'text' });
