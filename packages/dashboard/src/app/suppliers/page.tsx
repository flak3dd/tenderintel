'use client';

import { useState, useEffect, useCallback } from 'react';
import { apiFetch } from '@/lib/api';
import { cn } from '@/lib/utils';
import type { Supplier as MockSupplier } from '@/data/mockData';

type Supplier = MockSupplier & { capabilities?: string };
import { Search, Shield, DollarSign, Tag, Info } from 'lucide-react';

interface SuppliersResponse {
  suppliers: Supplier[];
  total: number;
}

export default function SuppliersPage() {
  const [search, setSearch] = useState('');
  const [certFilter, setCertFilter] = useState('');
  const [suppliers, setSuppliers] = useState<Supplier[]>([]);
  const [allCerts, setAllCerts] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchSuppliers = useCallback(() => {
    setLoading(true);
    const params = new URLSearchParams();
    if (search) params.set('capability', search);
    if (certFilter) params.set('certification', certFilter);

    apiFetch<SuppliersResponse>(`/api/suppliers/search?${params}`)
      .then(data => {
        setSuppliers(data.suppliers);
        setError(null);
        // Update the cert list from the full (unfiltered) data
        if (!search && !certFilter) {
          const certs = [...new Set(data.suppliers.flatMap((s: Supplier) => s.certifications))].sort();
          setAllCerts(certs);
        }
      })
      .catch(err => setError(err.message))
      .finally(() => setLoading(false));
  }, [search, certFilter]);

  useEffect(() => {
    const timer = setTimeout(fetchSuppliers, search ? 300 : 0);
    return () => clearTimeout(timer);
  }, [fetchSuppliers, search]);

  return (
    <div className="p-6 space-y-5">
      <div>
        <h1 className="text-2xl font-bold text-white">Supplier Intelligence</h1>
        <p className="text-sm text-slate-400 mt-0.5">Search and analyse supplier capabilities and pricing benchmarks</p>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap gap-3">
        <div className="flex-1 min-w-56 relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500" />
          <input
            type="text"
            placeholder="Search supplier name or ABN..."
            value={search}
            onChange={e => setSearch(e.target.value)}
            className="w-full bg-slate-900 border border-slate-800 rounded-lg pl-9 pr-3 py-2 text-sm text-slate-200 placeholder-slate-500 focus:outline-none focus:border-blue-500"
          />
        </div>
        <select
          value={certFilter}
          onChange={e => setCertFilter(e.target.value)}
          className="bg-slate-900 border border-slate-800 rounded-lg px-3 py-2 text-sm text-slate-200 focus:outline-none focus:border-blue-500"
        >
          <option value="">All Certifications</option>
          {allCerts.map(c => <option key={c} value={c}>{c}</option>)}
        </select>
      </div>

      <div className="text-xs text-slate-500">
        {loading ? 'Loading...' : `${suppliers.length} suppliers found`}
      </div>

      {error && (
        <div className="bg-red-500/10 border border-red-500/20 rounded-xl px-4 py-3 text-sm text-red-400">
          Failed to load suppliers: {error}
        </div>
      )}

      {/* Loading skeleton */}
      {loading && (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3 animate-pulse">
          {[...Array(3)].map((_, i) => (
            <div key={i} className="bg-slate-900 border border-slate-800 rounded-xl h-48" />
          ))}
        </div>
      )}

      {/* Supplier cards */}
      {!loading && (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {suppliers.map(supplier => (
            <div key={supplier.id} className="bg-slate-900 border border-slate-800 rounded-xl p-5 hover:border-slate-700 transition-colors">
              <div className="mb-3">
                <h3 className="text-sm font-bold text-slate-100">{supplier.name}</h3>
                <div className="text-xs text-slate-500 font-mono mt-0.5">ABN: {supplier.abn}</div>
              </div>

              {/* Certifications */}
              <div className="mb-3">
                <div className="flex items-center gap-1.5 text-xs text-slate-500 mb-1.5">
                  <Shield className="w-3 h-3" /> Certifications
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {supplier.certifications.map(cert => (
                    <span key={cert} className="text-xs bg-blue-500/10 text-blue-400 border border-blue-500/20 px-2 py-0.5 rounded">
                      {cert}
                    </span>
                  ))}
                </div>
              </div>

              {/* Categories */}
              <div className="mb-4">
                <div className="flex items-center gap-1.5 text-xs text-slate-500 mb-1.5">
                  <Tag className="w-3 h-3" /> UNSPSC Categories
                </div>
                <div className="flex flex-wrap gap-1">
                  {supplier.category_codes.map(code => (
                    <span key={code} className="text-xs bg-slate-800 text-slate-400 px-2 py-0.5 rounded font-mono">{code}</span>
                  ))}
                </div>
              </div>

              {/* Capabilities */}
              {supplier.capabilities && (
                <div className="mb-1">
                  <div className="flex items-center gap-1.5 text-xs text-slate-500 mb-1.5">
                    <Info className="w-3 h-3" /> Capabilities
                  </div>
                  <p className="text-xs text-slate-400 leading-relaxed line-clamp-3">{supplier.capabilities}</p>
                </div>
              )}

              {/* Pricing */}
              <div className="bg-slate-800/50 rounded-lg p-3">
                <div className="flex items-center gap-1.5 text-xs text-slate-500 mb-2">
                  <DollarSign className="w-3 h-3" /> Day Rates (AUD)
                </div>
                <div className="grid grid-cols-3 gap-2 text-center">
                  {[
                    { label: 'Junior', value: supplier.pricing_data.day_rate_junior },
                    { label: 'Senior', value: supplier.pricing_data.day_rate_senior },
                    { label: 'Principal', value: supplier.pricing_data.day_rate_principal },
                  ].map(({ label, value }) => (
                    <div key={label}>
                      <div className="text-xs text-slate-500">{label}</div>
                      <div className="text-sm font-bold text-slate-200">
                        ${value ? (Number(value) / 1000).toFixed(1) : '—'}K
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {!loading && !error && suppliers.length === 0 && (
        <div className="text-center py-12 text-slate-500">
          {search || certFilter ? 'No suppliers match your search' : 'No suppliers found. Add suppliers to the database to see them here.'}
        </div>
      )}
    </div>
  );
}
