import { useCallback, useEffect, useState } from 'react';
import { ApiError, apiJson } from '../../lib/api';
import { useAppSelector } from '../../store/hooks';
import { TechnologiesPageHeader } from './TechnologiesPageHeader';
import { TechnologyCatalog } from './TechnologyCatalog';
import { TechnologyCreateForm } from './TechnologyCreateForm';
import type { Technology } from './types';

export function TechnologiesPage() {
  const token = useAppSelector((s) => s.auth.token);
  const [items, setItems] = useState<Technology[]>([]);
  const [loading, setLoading] = useState(true);
  const [listError, setListError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  const load = useCallback(async () => {
    if (!token) {
      return;
    }
    setLoading(true);
    setListError(null);
    try {
      const res = await apiJson<Technology[]>('/admin/technologies', { token });
      setItems(res);
    } catch (e) {
      setListError(e instanceof ApiError ? e.message : 'Failed to load technologies');
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => {
    void load();
  }, [load]);

  const onDelete = async (id: string) => {
    if (!token) {
      return;
    }
    setToast(null);
    try {
      await apiJson(`/admin/technologies/${id}`, { method: 'DELETE', token });
      setToast('Deleted');
      await load();
    } catch (e) {
      setToast(e instanceof ApiError ? e.message : 'Delete failed');
    }
  };

  return (
    <div className="mx-auto flex max-w-4xl flex-col gap-8 px-4 py-8">
      <TechnologiesPageHeader />

      <TechnologyCreateForm
        token={token}
        onCreated={load}
        onMessage={setToast}
      />

      {toast ? (
        <p className="text-sm text-slate-300" role="status">
          {toast}
        </p>
      ) : null}
      {listError ? <p className="text-sm text-rose-400">{listError}</p> : null}

      <TechnologyCatalog
        items={items}
        loading={loading}
        onRefresh={() => void load()}
        onDelete={(id) => void onDelete(id)}
      />
    </div>
  );
}
