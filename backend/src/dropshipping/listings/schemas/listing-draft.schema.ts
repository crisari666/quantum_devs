import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument, Types } from 'mongoose';

export type ListingDraftDocument = HydratedDocument<ListingDraft>;

@Schema({ timestamps: true })
export class ListingDraft {
  @Prop({ type: Types.ObjectId, ref: 'ProductCandidate', required: true })
  candidateId!: Types.ObjectId;

  @Prop({ required: true })
  title!: string;

  @Prop({ required: true })
  description!: string;

  @Prop({ type: [String], default: [] })
  images!: string[];

  @Prop({ required: true })
  suggestedPrice!: number;

  @Prop({ required: true, default: 'USD' })
  currency!: string;

  @Prop({ required: true })
  marginPercent!: number;

  @Prop({ required: true })
  costAmount!: number;

  @Prop({ required: true })
  shippingAmount!: number;

  @Prop({ required: true })
  meetsMinimumMargin!: boolean;

  @Prop({ type: [String], default: ['en'] })
  locales!: string[];

  @Prop({
    required: true,
    type: String,
    enum: ['draft', 'pending_approval', 'published', 'rejected'],
    default: 'draft',
  })
  status!: string;

  @Prop()
  marketingCopy?: string;
}

export const ListingDraftSchema = SchemaFactory.createForClass(ListingDraft);
