import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import ReactMarkdown from 'react-markdown';
import { Calendar, FileText, ShieldCheck } from 'lucide-react';
import { apiRequest } from '../lib/api';
import { usePublicConfig } from '../context/PublicConfigContext';
import { Navbar } from '../components/Navbar';
import { SkeletonCard } from '../components/MotionPrimitives';
import type { PolicySummaryDto } from '../types/domain';

export function PoliciesPage() {
  const { slug } = useParams();
  const { policies } = usePublicConfig();
  const activeSlug = slug || policies[0]?.slug;

  const [policyDetail, setPolicyDetail] = useState<PolicySummaryDto | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!activeSlug) return;
    setLoading(true);
    apiRequest<{ policy: PolicySummaryDto }>(`/api/public/policies/${activeSlug}`)
      .then((res) => setPolicyDetail(res.policy))
      .catch(() => setPolicyDetail(null))
      .finally(() => setLoading(false));
  }, [activeSlug]);

  return (
    <div className="min-h-screen bg-stone-50">
      <Navbar />

      <div className="bg-harbor-950 py-10 text-white">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <div className="inline-flex items-center gap-1.5 rounded-full border border-sky-400/30 bg-sky-500/10 px-3 py-1 text-xs font-bold text-sky-300">
            <ShieldCheck className="h-3.5 w-3.5" />
            HarborStone Governance & Policies
          </div>
          <h1 className="mt-3 text-3xl font-extrabold">Published Transport Policies</h1>
          <p className="mt-1 text-sm text-slate-300">
            Version-controlled policy documentation managed by HarborStone Dispatch Administration.
          </p>
        </div>
      </div>

      <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
        <div className="grid gap-6 lg:grid-cols-12">
          <aside className="space-y-2.5 lg:col-span-4">
            {policies.map((p) => {
              const selected = p.slug === activeSlug;
              return (
                <Link
                  key={p.id}
                  to={`/policies/${p.slug}`}
                  className={`block rounded-2xl border p-4 transition ${
                    selected
                      ? 'border-harbor-950 bg-harbor-950 text-white shadow-harbor-card'
                      : 'border-slate-200 bg-white text-slate-800 hover:border-sky-400'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className={selected ? 'font-semibold text-sky-300' : 'font-semibold text-sky-700'}>
                      {p.category}
                    </span>
                    <span className="font-mono opacity-75">v{p.version}</span>
                  </div>
                  <div className="mt-1.5 font-bold">{p.title}</div>
                  <p className={`mt-1 text-xs ${selected ? 'text-slate-300' : 'text-slate-500'}`}>
                    {p.summary}
                  </p>
                </Link>
              );
            })}
          </aside>

          <main className="lg:col-span-8">
            <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-harbor-card sm:p-8">
              {loading ? (
                <SkeletonCard className="h-64" />
              ) : policyDetail ? (
                <article>
                  <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-5">
                    <div>
                      <span className="text-xs font-bold uppercase tracking-wider text-sky-700">
                        {policyDetail.category}
                      </span>
                      <h2 className="mt-1 text-2xl font-extrabold text-harbor-950">
                        {policyDetail.title}
                      </h2>
                    </div>
                    <div className="flex items-center gap-3 text-xs text-slate-500">
                      <span className="rounded-lg bg-slate-100 px-2.5 py-1 font-mono font-semibold text-harbor-950">
                        v{policyDetail.version}
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <Calendar className="h-3.5 w-3.5" />
                        Effective {policyDetail.effectiveDate}
                      </span>
                    </div>
                  </div>

                  <div className="prose prose-slate mt-6 max-w-none prose-headings:font-extrabold prose-headings:text-harbor-950 prose-a:text-sky-700 prose-code:rounded prose-code:bg-slate-100 prose-code:px-1.5 prose-code:py-0.5 prose-code:font-mono prose-code:text-xs">
                    <ReactMarkdown>{policyDetail.contentMarkdown || ''}</ReactMarkdown>
                  </div>
                </article>
              ) : (
                <div className="flex flex-col items-center py-12 text-center text-slate-500">
                  <FileText className="h-8 w-8 text-slate-300" />
                  <p className="mt-2 text-sm">Select a policy document to inspect.</p>
                </div>
              )}
            </div>
          </main>
        </div>
      </div>
    </div>
  );
}
