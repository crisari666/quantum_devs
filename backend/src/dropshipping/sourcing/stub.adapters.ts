import { Injectable } from '@nestjs/common';
import { SupplierProduct } from '../common/types';
import { SupplierAdapter, SupplierSearchQuery } from './supplier.adapter';

abstract class StubSupplierAdapter implements SupplierAdapter {
  abstract readonly id: 'aliexpress' | 'alibaba';
  abstract readonly displayName: string;

  isConfigured(): boolean {
    return false;
  }

  async search(_query: SupplierSearchQuery): Promise<SupplierProduct[]> {
    return [];
  }

  async getById(_externalId: string): Promise<SupplierProduct | null> {
    return null;
  }
}

@Injectable()
export class AliExpressStubAdapter extends StubSupplierAdapter {
  readonly id = 'aliexpress' as const;
  readonly displayName = 'AliExpress (connector pending)';
}

@Injectable()
export class AlibabaStubAdapter extends StubSupplierAdapter {
  readonly id = 'alibaba' as const;
  readonly displayName = 'Alibaba (connector pending)';
}
