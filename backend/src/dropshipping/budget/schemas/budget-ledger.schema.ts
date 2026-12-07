import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument } from 'mongoose';

export type BudgetLedgerDocument = HydratedDocument<BudgetLedger>;

@Schema({ timestamps: true })
export class BudgetLedger {
  @Prop({ required: true, type: String, enum: ['ads', 'samples', 'tools'] })
  category!: 'ads' | 'samples' | 'tools';

  @Prop({ required: true })
  amountUsd!: number;

  @Prop({ required: true })
  note!: string;

  @Prop()
  referenceId?: string;
}

export const BudgetLedgerSchema = SchemaFactory.createForClass(BudgetLedger);
