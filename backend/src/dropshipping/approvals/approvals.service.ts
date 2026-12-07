import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { ApprovalKind } from '../common/types';
import {
  ApprovalRequest,
  ApprovalRequestDocument,
} from './schemas/approval-request.schema';

@Injectable()
export class ApprovalsService {
  constructor(
    @InjectModel(ApprovalRequest.name)
    private readonly approvalModel: Model<ApprovalRequestDocument>,
  ) {}

  async create(input: {
    kind: ApprovalKind;
    title: string;
    summary: string;
    payload: Record<string, unknown>;
    amountUsd?: number;
  }): Promise<ApprovalRequestDocument> {
    return this.approvalModel.create({
      ...input,
      status: 'pending',
    });
  }

  async list(status?: string): Promise<ApprovalRequestDocument[]> {
    const filter: {
      status?: 'pending' | 'approved' | 'rejected';
    } = {};
    if (
      status === 'pending' ||
      status === 'approved' ||
      status === 'rejected'
    ) {
      filter.status = status;
    }
    return this.approvalModel.find(filter).sort({ createdAt: -1 }).exec();
  }

  async get(id: string): Promise<ApprovalRequestDocument> {
    const doc = await this.approvalModel.findById(id).exec();
    if (!doc) throw new NotFoundException(`Approval ${id} not found`);
    return doc;
  }

  async decide(
    id: string,
    decision: 'approved' | 'rejected',
    decidedBy?: string,
    decisionNote?: string,
  ): Promise<ApprovalRequestDocument> {
    const doc = await this.get(id);
    if (doc.status !== 'pending') {
      throw new BadRequestException('Approval already decided');
    }
    doc.status = decision;
    doc.decidedBy = decidedBy;
    doc.decisionNote = decisionNote;
    await doc.save();
    return doc;
  }
}
