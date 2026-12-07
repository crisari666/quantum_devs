import { useCallback, useEffect, useMemo, useState } from 'react';
import { Button } from '../../components/Button';
import { Spinner } from '../../components/Spinner';
import { TextField } from '../../components/TextField';
import { useAppSelector } from '../../store/hooks';
import {
  type Approval,
  type BudgetSnapshot,
  type Candidate,
  type Health,
  type Listing,
  type SearchHit,
  dropshippingApi,
} from './api';

type Tab = 'search' | 'pipeline' | 'approvals' | 'marketing' | 'budget';

export function DropshippingPage() {
  const token = useAppSelector((s) => s.auth.token);
  const api = useMemo(() => (token ? dropshippingApi(token) : null), [token]);

  const [tab, setTab] = useState<Tab>('search');
  const [health, setHealth] = useState<Health | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const [query, setQuery] = useState('earbuds');
  const [source, setSource] = useState('all');
  const [hits, setHits] = useState<SearchHit[]>([]);
  const [candidates, setCandidates] = useState<Candidate[]>([]);
  const [listings, setListings] = useState<Listing[]>([]);
  const [approvals, setApprovals] = useState<Approval[]>([]);
  const [budget, setBudget] = useState<BudgetSnapshot | null>(null);
  const [campaignName, setCampaignName] = useState('Global launch');
  const [campaignBudget, setCampaignBudget] = useState('20');
  const [campaignPlatform, setCampaignPlatform] = useState('meta');
  const [message, setMessage] = useState<string | null>(null);

  const refreshPipeline = useCallback(async () => {
    if (!api) return;
    const [c, l, a, b, h] = await Promise.all([
      api.candidates(),
      api.listings(),
      api.approvals('pending'),
      api.budget(),
      api.health(),
    ]);
    setCandidates(c);
    setListings(l);
    setApprovals(a);
    setBudget(b);
    setHealth(h);
  }, [api]);

  useEffect(() => {
    if (!api) return;
    void (async () => {
      try {
        setBusy(true);
        await refreshPipeline();
      } catch (e) {
        setError(e instanceof Error ? e.message : 'Failed to load');
      } finally {
        setBusy(false);
      }
    })();
  }, [api, refreshPipeline]);

  const runSearch = async () => {
    if (!api) return;
    setError(null);
    setBusy(true);
    try {
      const result = await api.search(query, source);
      setHits(result);
      setMessage(`Found ${result.length} results`);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Search failed');
    } finally {
      setBusy(false);
    }
  };

  const researchHit = async (hit: SearchHit) => {
    if (!api || hit.kind !== 'supplier_product') return;
    setBusy(true);
    setError(null);
    try {
      await api.research(hit.source, hit.id);
      await refreshPipeline();
      setMessage(`Candidate created from ${hit.source}:${hit.id}`);
      setTab('pipeline');
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Research failed');
    } finally {
      setBusy(false);
    }
  };

  const draft = async (candidateId: string) => {
    if (!api) return;
    setBusy(true);
    try {
      await api.draftListing(candidateId, 'es');
      await refreshPipeline();
      setMessage('Listing draft + price suggestion created');
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Draft failed');
    } finally {
      setBusy(false);
    }
  };

  const requestPublish = async (listingId: string) => {
    if (!api) return;
    setBusy(true);
    try {
      const res = await api.requestPublish(listingId);
      await refreshPipeline();
      setMessage(
        res.mode === 'approval_required'
          ? `Publish queued for approval (${res.approvalId})`
          : 'Published automatically',
      );
      setTab('approvals');
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Publish request failed');
    } finally {
      setBusy(false);
    }
  };

  const requestPurchase = async (candidateId: string) => {
    if (!api) return;
    setBusy(true);
    try {
      await api.requestPurchase(candidateId, 15);
      await refreshPipeline();
      setMessage('Purchase ($15 sample) queued for approval');
      setTab('approvals');
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Purchase request failed');
    } finally {
      setBusy(false);
    }
  };

  const decide = async (id: string, decision: 'approved' | 'rejected') => {
    if (!api) return;
    setBusy(true);
    try {
      const res = await api.decide(id, decision);
      await refreshPipeline();
      setMessage(`${decision} → effect: ${res.effect}`);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Decision failed');
    } finally {
      setBusy(false);
    }
  };

  const proposeCampaign = async () => {
    if (!api) return;
    setBusy(true);
    try {
      const res = await api.proposeCampaign({
        platform: campaignPlatform,
        name: campaignName,
        dailyBudgetUsd: Number(campaignBudget) || 0,
        headline: campaignName,
        body: 'Worldwide shipping. Limited offer.',
      });
      await refreshPipeline();
      setMessage(
        res.mode === 'approval_required'
          ? `Ads spend queued (${res.approvalId})`
          : `Campaign mode: ${res.mode}`,
      );
      if (res.mode === 'approval_required') setTab('approvals');
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Campaign failed');
    } finally {
      setBusy(false);
    }
  };

  const tabs: Array<{ id: Tab; label: string }> = [
    { id: 'search', label: 'Buscador' },
    { id: 'pipeline', label: 'Pipeline' },
    { id: 'approvals', label: 'Aprobaciones' },
    { id: 'marketing', label: 'Marketing' },
    { id: 'budget', label: 'Presupuesto' },
  ];

  return (
    <div className="mx-auto max-w-6xl px-4 py-8">
      <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold text-white">Dropshipping</h1>
          <p className="mt-1 text-sm text-slate-400">
            Mercado global · tienda propia · autonomía mixta
            {health
              ? ` · margen mín. ${health.minMarginPercent}% · budget $${health.budget.totalCapUsd}`
              : ''}
          </p>
        </div>
        {busy ? <Spinner /> : null}
      </div>

      {error ? (
        <p className="mb-4 rounded-md border border-rose-800 bg-rose-950/40 px-3 py-2 text-sm text-rose-200">
          {error}
        </p>
      ) : null}
      {message ? (
        <p className="mb-4 rounded-md border border-emerald-800 bg-emerald-950/30 px-3 py-2 text-sm text-emerald-200">
          {message}
        </p>
      ) : null}

      <div className="mb-6 flex flex-wrap gap-2">
        {tabs.map((t) => (
          <Button
            key={t.id}
            variant={tab === t.id ? 'primary' : 'ghost'}
            type="button"
            onClick={() => setTab(t.id)}
          >
            {t.label}
            {t.id === 'approvals' && approvals.length
              ? ` (${approvals.length})`
              : ''}
          </Button>
        ))}
      </div>

      {tab === 'search' ? (
        <section className="space-y-4">
          <div className="flex flex-wrap items-end gap-3">
            <div className="min-w-[220px] flex-1">
              <TextField
                label="Buscar productos"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
              />
            </div>
            <label className="flex flex-col gap-1 text-sm text-slate-300">
              Fuente
              <select
                className="rounded-md border border-slate-700 bg-slate-900 px-3 py-2"
                value={source}
                onChange={(e) => setSource(e.target.value)}
              >
                <option value="all">Todas</option>
                <option value="cj">CJ Dropshipping</option>
                <option value="aliexpress">AliExpress</option>
                <option value="alibaba">Alibaba</option>
                <option value="store">Tienda propia</option>
              </select>
            </label>
            <Button type="button" onClick={() => void runSearch()}>
              Buscar
            </Button>
          </div>
          <ul className="divide-y divide-slate-800 rounded-lg border border-slate-800">
            {hits.map((hit) => (
              <li
                key={`${hit.source}-${hit.id}`}
                className="flex flex-wrap items-center justify-between gap-3 px-4 py-3"
              >
                <div>
                  <p className="font-medium text-white">{hit.title}</p>
                  <p className="text-xs text-slate-400">
                    {hit.source} · {hit.kind} · {hit.priceOrCost} {hit.currency}
                  </p>
                </div>
                {hit.kind === 'supplier_product' ? (
                  <Button type="button" variant="ghost" onClick={() => void researchHit(hit)}>
                    Investigar
                  </Button>
                ) : null}
              </li>
            ))}
            {!hits.length ? (
              <li className="px-4 py-6 text-sm text-slate-500">
                Sin resultados. Prueba “earbuds” en CJ (catálogo mock).
              </li>
            ) : null}
          </ul>
        </section>
      ) : null}

      {tab === 'pipeline' ? (
        <section className="grid gap-6 lg:grid-cols-2">
          <div>
            <h2 className="mb-3 text-lg font-medium">Candidatos</h2>
            <ul className="space-y-3">
              {candidates.map((c) => (
                <li
                  key={c._id}
                  className="rounded-lg border border-slate-800 px-4 py-3"
                >
                  <p className="font-medium">{c.title}</p>
                  <p className="text-xs text-slate-400">
                    {c.supplier}/{c.externalId} · {c.costAmount} {c.costCurrency} ·{' '}
                    {c.status}
                  </p>
                  <div className="mt-2 flex flex-wrap gap-2">
                    <Button type="button" variant="ghost" onClick={() => void draft(c._id)}>
                      Redactar ficha
                    </Button>
                    <Button
                      type="button"
                      variant="ghost"
                      onClick={() => void requestPurchase(c._id)}
                    >
                      Pedir compra
                    </Button>
                  </div>
                </li>
              ))}
              {!candidates.length ? (
                <p className="text-sm text-slate-500">Aún no hay candidatos.</p>
              ) : null}
            </ul>
          </div>
          <div>
            <h2 className="mb-3 text-lg font-medium">Listings</h2>
            <ul className="space-y-3">
              {listings.map((l) => (
                <li
                  key={l._id}
                  className="rounded-lg border border-slate-800 px-4 py-3"
                >
                  <p className="font-medium">{l.title}</p>
                  <p className="text-xs text-slate-400">
                    {l.suggestedPrice} {l.currency} · margen {l.marginPercent}% ·{' '}
                    {l.status}
                    {!l.meetsMinimumMargin ? ' · bajo margen' : ''}
                  </p>
                  {l.marketingCopy ? (
                    <p className="mt-1 text-sm text-slate-300">{l.marketingCopy}</p>
                  ) : null}
                  {l.status !== 'published' ? (
                    <Button
                      className="mt-2"
                      type="button"
                      onClick={() => void requestPublish(l._id)}
                    >
                      Solicitar publicación
                    </Button>
                  ) : null}
                </li>
              ))}
              {!listings.length ? (
                <p className="text-sm text-slate-500">Sin borradores aún.</p>
              ) : null}
            </ul>
          </div>
        </section>
      ) : null}

      {tab === 'approvals' ? (
        <section>
          <h2 className="mb-3 text-lg font-medium">Cola pendiente</h2>
          <ul className="space-y-3">
            {approvals.map((a) => (
              <li
                key={a._id}
                className="rounded-lg border border-amber-900/50 bg-amber-950/20 px-4 py-3"
              >
                <p className="text-xs uppercase tracking-wide text-amber-200/80">
                  {a.kind}
                  {a.amountUsd != null ? ` · $${a.amountUsd}` : ''}
                </p>
                <p className="font-medium text-white">{a.title}</p>
                <p className="text-sm text-slate-300">{a.summary}</p>
                <div className="mt-3 flex gap-2">
                  <Button type="button" onClick={() => void decide(a._id, 'approved')}>
                    Aprobar
                  </Button>
                  <Button
                    type="button"
                    variant="danger"
                    onClick={() => void decide(a._id, 'rejected')}
                  >
                    Rechazar
                  </Button>
                </div>
              </li>
            ))}
            {!approvals.length ? (
              <p className="text-sm text-slate-500">No hay aprobaciones pendientes.</p>
            ) : null}
          </ul>
        </section>
      ) : null}

      {tab === 'marketing' ? (
        <section className="max-w-lg space-y-4">
          <p className="text-sm text-slate-400">
            Conectores Meta, Google y TikTok (mock sin credenciales). Gasto &gt; umbral
            automático entra en cola de aprobación.
          </p>
          {health?.marketing.map((p) => (
            <p key={p.platform} className="text-sm text-slate-300">
              {p.displayName}: {p.mode}
              {p.configured ? ' (env presente)' : ''}
            </p>
          ))}
          <TextField
            label="Nombre de campaña"
            value={campaignName}
            onChange={(e) => setCampaignName(e.target.value)}
          />
          <TextField
            label="Presupuesto diario USD"
            value={campaignBudget}
            onChange={(e) => setCampaignBudget(e.target.value)}
          />
          <label className="flex flex-col gap-1 text-sm text-slate-300">
            Plataforma
            <select
              className="rounded-md border border-slate-700 bg-slate-900 px-3 py-2"
              value={campaignPlatform}
              onChange={(e) => setCampaignPlatform(e.target.value)}
            >
              <option value="meta">Meta Ads</option>
              <option value="google">Google Ads</option>
              <option value="tiktok">TikTok Ads</option>
            </select>
          </label>
          <Button type="button" onClick={() => void proposeCampaign()}>
            Proponer campaña
          </Button>
        </section>
      ) : null}

      {tab === 'budget' && budget ? (
        <section className="grid gap-4 sm:grid-cols-2">
          <div className="rounded-lg border border-slate-800 px-4 py-3">
            <p className="text-sm text-slate-400">Total</p>
            <p className="text-2xl font-semibold">
              ${budget.spentTotalUsd.toFixed(2)} / ${budget.totalCapUsd}
            </p>
            <p className="text-sm text-slate-400">
              Restante ${budget.remainingTotalUsd.toFixed(2)}
            </p>
          </div>
          {(['ads', 'samples', 'tools'] as const).map((cat) => (
            <div key={cat} className="rounded-lg border border-slate-800 px-4 py-3">
              <p className="text-sm capitalize text-slate-400">{cat}</p>
              <p className="text-xl font-medium">
                ${budget.spent[cat].toFixed(2)} / ${budget.caps[cat]}
              </p>
            </div>
          ))}
        </section>
      ) : null}
    </div>
  );
}
