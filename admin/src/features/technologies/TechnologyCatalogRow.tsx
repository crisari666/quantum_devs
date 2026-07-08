import { Button } from '../../components/Button';
import { apiAssetUrl } from '../../lib/api';
import type { Technology } from './types';

type TechnologyCatalogRowProps = {
  technology: Technology;
  onDelete: (id: string) => void;
};

export function TechnologyCatalogRow({ technology, onDelete }: TechnologyCatalogRowProps) {
  return (
    <tr className="hover:bg-slate-900/50">
      <td className="px-3 py-2">
        {technology.image ? (
          <img
            src={apiAssetUrl(technology.image)}
            alt=""
            className="h-10 w-10 rounded-md border border-slate-700 object-cover"
          />
        ) : (
          <span className="inline-flex h-10 w-10 items-center justify-center rounded-md border border-dashed border-slate-700 text-xs text-slate-500">
            —
          </span>
        )}
      </td>
      <td className="px-3 py-2 text-slate-100">{technology.name}</td>
      <td className="px-3 py-2 text-slate-300">{technology.category}</td>
      <td className="px-3 py-2 text-slate-400">{technology.iconKey}</td>
      <td className="px-3 py-2">
        <Button type="button" variant="danger" onClick={() => onDelete(technology._id)}>
          Delete
        </Button>
      </td>
    </tr>
  );
}
