import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument } from 'mongoose';

export type ApprovalRequestDocument = HydratedDocument<ApprovalRequest>;

@Schema({ timestamps: true })
export class ApprovalRequest {
  @Prop({
    required: true,
    type: String,
    enum: ['purchase', 'ads_spend', 'publish'],
  })
  kind!: 'purchase' | 'ads_spend' | 'publish';

  @Prop({
    required: true,
    type: String,
    enum: ['pending', 'approved', 'rejected'],
    default: 'pending',
  })
  status!: 'pending' | 'approved' | 'rejected';

  @Prop({ required: true })
  title!: string;

  @Prop({ required: true })
  summary!: string;

  @Prop({ type: Object, default: {} })
  payload!: Record<string, unknown>;

  @Prop()
  amountUsd?: number;

  @Prop()
  decidedBy?: string;

  @Prop()
  decisionNote?: string;
}

export const ApprovalRequestSchema =
  SchemaFactory.createForClass(ApprovalRequest);
