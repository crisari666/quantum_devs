import { Button } from '../../components/Button';
import { TableSkeleton } from '../../components/TableSkeleton';
import { TechnologyCatalogRow } from './TechnologyCatalogRow';
import type { Technology } from './types';

type TechnologyCatalogProps = {
  items: Technology[];
  loading: boolean;
  onRefresh: () => void;
  onDelete: (id: string) => void;
};

export function TechnologyCatalog({
  items,
  loading,
  onRefresh,
  onDelete,
}: TechnologyCatalogProps) {
  return (
    <section>
      <div className="mb-2 flex items-center justify-between">
        <h2 className="text-lg font-medium text-slate-100">Catalog</h2>
        <Button type="button" variant="ghost" onClick={onRefresh}>
          Refresh
        </Button>
      </div>
      {loading ? <TableSkeleton rows={5} /> : null}
      {!loading && items.length === 0 ? (
        <p className="text-sm text-slate-400">No technologies yet.</p>
      ) : null}
      {!loading && items.length > 0 ? (
        <div className="overflow-x-auto rounded-lg border border-slate-800">
          <table className="min-w-full divide-y divide-slate-800 text-left text-sm">
            <thead className="bg-slate-900/80 text-xs uppercase text-slate-400">
              <tr>
                <th className="px-3 py-2">Image</th>
                <th className="px-3 py-2">Name</th>
                <th className="px-3 py-2">Category</th>
                <th className="px-3 py-2">Icon</th>
                <th className="px-3 py-2">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800">
              {items.map((technology) => (
                <TechnologyCatalogRow
                  key={technology._id}
                  technology={technology}
                  onDelete={onDelete}
                />
              ))}
            </tbody>
          </table>
        </div>
      ) : null}
    </section>
  );
}
