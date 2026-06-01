'use client';

import { useState, useEffect } from 'react';
import { apiFetch } from '@/lib/api';
import { cn } from '@/lib/utils';
import type { CapabilityProfile } from '@/data/mockData';
import { Save, Settings, Bell, CreditCard, User } from 'lucide-react';

const UNSPSC_OPTIONS = [
  { code: '43230000', label: 'Software' },
  { code: '43232000', label: 'Network Equipment' },
  { code: '80101500', label: 'Management Advisory Services' },
  { code: '80111500', label: 'IT Consulting' },
  { code: '81111500', label: 'Computer Security' },
  { code: '81111501', label: 'Vulnerability Testing' },
  { code: '85120000', label: 'Medical/Health Services' },
  { code: '43222500', label: 'Communications Equipment' },
  { code: '72100000', label: 'Construction Management' },
];

const GEO_OPTIONS = ['FED', 'ACT', 'NSW', 'VIC', 'QLD', 'WA', 'SA', 'TAS', 'NT'];
const CERT_OPTIONS = ['ISO27001', 'IRAP', 'ASD Essential 8', 'CREST', 'ISO9001', 'CMMI Level 3', 'HL7 FHIR', 'NV1 Cleared Staff'];

const EMPTY_PROFILE: CapabilityProfile = {
  name: '',
  unspsc_categories: [],
  certifications: [],
  geo_regions: [],
  min_contract_value: null,
  max_contract_value: null,
  description: null,
};

type Tab = 'profile' | 'notifications' | 'subscription';

export default function SettingsPage() {
  const [activeTab, setActiveTab] = useState<Tab>('profile');
  const [profile, setProfile] = useState<CapabilityProfile>(EMPTY_PROFILE);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    apiFetch<CapabilityProfile>('/api/profile')
      .then(data => { setProfile(data); setError(null); })
      .catch(err => setError(err.message))
      .finally(() => setLoading(false));
  }, []);

  const toggleCategory = (code: string) => {
    setProfile(p => ({
      ...p,
      unspsc_categories: p.unspsc_categories.includes(code)
        ? p.unspsc_categories.filter(c => c !== code)
        : [...p.unspsc_categories, code],
    }));
  };

  const toggleRegion = (region: string) => {
    setProfile(p => ({
      ...p,
      geo_regions: p.geo_regions.includes(region)
        ? p.geo_regions.filter(r => r !== region)
        : [...p.geo_regions, region],
    }));
  };

  const toggleCert = (cert: string) => {
    setProfile(p => ({
      ...p,
      certifications: p.certifications.includes(cert)
        ? p.certifications.filter(c => c !== cert)
        : [...p.certifications, cert],
    }));
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      const updated = await apiFetch<CapabilityProfile>('/api/profile', {
        method: 'PUT',
        body: JSON.stringify(profile),
      });
      setProfile(updated);
      setSaved(true);
      setError(null);
      setTimeout(() => setSaved(false), 2000);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setSaving(false);
    }
  };

  const tabs: { id: Tab; label: string; icon: typeof Settings }[] = [
    { id: 'profile', label: 'Capability Profile', icon: User },
    { id: 'notifications', label: 'Notifications', icon: Bell },
    { id: 'subscription', label: 'Subscription', icon: CreditCard },
  ];

  return (
    <div className="p-6 space-y-5">
      <div>
        <h1 className="text-2xl font-bold text-white">Settings</h1>
        <p className="text-sm text-slate-400 mt-0.5">Configure your capability profile and preferences</p>
      </div>

      {/* Tabs */}
      <div className="flex gap-1 bg-slate-900 border border-slate-800 rounded-xl p-1 w-fit">
        {tabs.map(tab => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id)}
            className={cn(
              'flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-all',
              activeTab === tab.id ? 'bg-blue-500/15 text-blue-400' : 'text-slate-400 hover:text-slate-200'
            )}
          >
            <tab.icon className="w-4 h-4" />
            {tab.label}
          </button>
        ))}
      </div>

      {error && (
        <div className="bg-red-500/10 border border-red-500/20 rounded-xl px-4 py-3 text-sm text-red-400 max-w-2xl">
          {error}
        </div>
      )}

      {/* Profile tab */}
      {activeTab === 'profile' && (
        <div className="space-y-5 max-w-2xl">
          {loading ? (
            <div className="animate-pulse space-y-4">
              {[...Array(3)].map((_, i) => (
                <div key={i} className="bg-slate-900 border border-slate-800 rounded-xl h-32" />
              ))}
            </div>
          ) : (
            <>
              {/* Profile name & description */}
              <div className="bg-slate-900 border border-slate-800 rounded-xl p-5 space-y-4">
                <h2 className="text-sm font-semibold text-slate-300">Profile Details</h2>
                <div>
                  <label className="text-xs text-slate-400 mb-1.5 block">Profile Name</label>
                  <input
                    type="text"
                    value={profile.name}
                    onChange={e => setProfile(p => ({ ...p, name: e.target.value }))}
                    className="w-full bg-slate-800 border border-slate-700 rounded-lg px-3 py-2 text-sm text-slate-200 focus:outline-none focus:border-blue-500"
                  />
                </div>
                <div>
                  <label className="text-xs text-slate-400 mb-1.5 block">Description</label>
                  <textarea
                    value={profile.description || ''}
                    onChange={e => setProfile(p => ({ ...p, description: e.target.value }))}
                    rows={3}
                    className="w-full bg-slate-800 border border-slate-700 rounded-lg px-3 py-2 text-sm text-slate-200 focus:outline-none focus:border-blue-500 resize-none"
                  />
                </div>
              </div>

              {/* Contract Value */}
              <div className="bg-slate-900 border border-slate-800 rounded-xl p-5 space-y-4">
                <h2 className="text-sm font-semibold text-slate-300">Contract Value Range (AUD)</h2>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="text-xs text-slate-400 mb-1.5 block">Minimum</label>
                    <input
                      type="number"
                      value={profile.min_contract_value || ''}
                      onChange={e => setProfile(p => ({ ...p, min_contract_value: Number(e.target.value) || null }))}
                      placeholder="e.g. 100000"
                      className="w-full bg-slate-800 border border-slate-700 rounded-lg px-3 py-2 text-sm text-slate-200 focus:outline-none focus:border-blue-500"
                    />
                  </div>
                  <div>
                    <label className="text-xs text-slate-400 mb-1.5 block">Maximum</label>
                    <input
                      type="number"
                      value={profile.max_contract_value || ''}
                      onChange={e => setProfile(p => ({ ...p, max_contract_value: Number(e.target.value) || null }))}
                      placeholder="e.g. 10000000"
                      className="w-full bg-slate-800 border border-slate-700 rounded-lg px-3 py-2 text-sm text-slate-200 focus:outline-none focus:border-blue-500"
                    />
                  </div>
                </div>
              </div>

              {/* UNSPSC Categories */}
              <div className="bg-slate-900 border border-slate-800 rounded-xl p-5 space-y-3">
                <h2 className="text-sm font-semibold text-slate-300">UNSPSC Categories</h2>
                <div className="flex flex-wrap gap-2">
                  {UNSPSC_OPTIONS.map(opt => (
                    <button
                      key={opt.code}
                      onClick={() => toggleCategory(opt.code)}
                      className={cn(
                        'text-xs px-3 py-1.5 rounded-lg border transition-all font-mono',
                        profile.unspsc_categories.includes(opt.code)
                          ? 'bg-blue-500/20 text-blue-400 border-blue-500/40'
                          : 'bg-slate-800 text-slate-400 border-slate-700 hover:border-slate-600'
                      )}
                    >
                      {opt.code} · {opt.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Certifications */}
              <div className="bg-slate-900 border border-slate-800 rounded-xl p-5 space-y-3">
                <h2 className="text-sm font-semibold text-slate-300">Certifications & Accreditations</h2>
                <div className="flex flex-wrap gap-2">
                  {CERT_OPTIONS.map(cert => (
                    <button
                      key={cert}
                      onClick={() => toggleCert(cert)}
                      className={cn(
                        'text-xs px-3 py-1.5 rounded-lg border transition-all',
                        profile.certifications.includes(cert)
                          ? 'bg-green-500/20 text-green-400 border-green-500/40'
                          : 'bg-slate-800 text-slate-400 border-slate-700 hover:border-slate-600'
                      )}
                    >
                      {cert}
                    </button>
                  ))}
                </div>
              </div>

              {/* Geographies */}
              <div className="bg-slate-900 border border-slate-800 rounded-xl p-5 space-y-3">
                <h2 className="text-sm font-semibold text-slate-300">Geographic Regions</h2>
                <div className="flex flex-wrap gap-2">
                  {GEO_OPTIONS.map(region => (
                    <button
                      key={region}
                      onClick={() => toggleRegion(region)}
                      className={cn(
                        'text-sm px-4 py-2 rounded-lg border transition-all font-medium',
                        profile.geo_regions.includes(region)
                          ? 'bg-purple-500/20 text-purple-400 border-purple-500/40'
                          : 'bg-slate-800 text-slate-400 border-slate-700 hover:border-slate-600'
                      )}
                    >
                      {region}
                    </button>
                  ))}
                </div>
              </div>

              <button
                onClick={handleSave}
                disabled={saving}
                className={cn(
                  'flex items-center gap-2 px-6 py-2.5 rounded-lg text-sm font-medium transition-all disabled:opacity-50',
                  saved ? 'bg-green-500 text-white' : 'bg-blue-500 hover:bg-blue-600 text-white'
                )}
              >
                <Save className="w-4 h-4" />
                {saving ? 'Saving...' : saved ? 'Saved!' : 'Save Changes'}
              </button>
            </>
          )}
        </div>
      )}

      {/* Notifications tab */}
      {activeTab === 'notifications' && (
        <div className="max-w-2xl space-y-4">
          <div className="bg-slate-900 border border-slate-800 rounded-xl divide-y divide-slate-800">
            {[
              { label: 'New Matching Tenders', desc: 'Alert when a new tender matches your capability profile', enabled: true },
              { label: 'Deadline Reminders', desc: 'Remind me 7 days and 2 days before tender close dates', enabled: true },
              { label: 'AI Scoring Complete', desc: 'Notify when AI has scored a tender', enabled: false },
              { label: 'Pipeline Updates', desc: 'Summary of bid pipeline changes', enabled: true },
              { label: 'Weekly Market Digest', desc: 'Weekly summary of new opportunities and market trends', enabled: true },
            ].map(pref => (
              <div key={pref.label} className="px-5 py-4 flex items-center justify-between gap-4">
                <div>
                  <div className="text-sm font-medium text-slate-200">{pref.label}</div>
                  <div className="text-xs text-slate-500">{pref.desc}</div>
                </div>
                <button
                  className={cn(
                    'relative w-10 h-5 rounded-full transition-colors flex-shrink-0',
                    pref.enabled ? 'bg-blue-500' : 'bg-slate-700'
                  )}
                >
                  <div className={cn('absolute top-0.5 w-4 h-4 bg-white rounded-full transition-transform', pref.enabled ? 'translate-x-5' : 'translate-x-0.5')} />
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Subscription tab */}
      {activeTab === 'subscription' && (
        <div className="max-w-2xl space-y-4">
          <div className="bg-slate-900 border border-blue-500/30 rounded-xl p-5">
            <div className="flex items-center justify-between mb-4">
              <div>
                <div className="text-xs text-blue-400 font-semibold uppercase tracking-wide mb-1">Current Plan</div>
                <div className="text-2xl font-bold text-white">Professional</div>
              </div>
              <div className="text-right">
                <div className="text-2xl font-bold text-white">$299</div>
                <div className="text-xs text-slate-400">per month</div>
              </div>
            </div>
            <div className="space-y-2">
              {[
                'Up to 50 tender searches per day',
                'AI scoring for all tenders',
                'Unlimited bid pipeline management',
                'Report generation (5 per month)',
                'Email alerts and notifications',
              ].map(feature => (
                <div key={feature} className="flex items-center gap-2 text-sm text-slate-300">
                  <div className="w-4 h-4 bg-blue-500/20 text-blue-400 rounded-full flex items-center justify-center text-xs">✓</div>
                  {feature}
                </div>
              ))}
            </div>
          </div>

          <div className="bg-slate-900 border border-slate-800 rounded-xl p-5">
            <div className="text-sm font-semibold text-slate-300 mb-3">Upgrade to Enterprise</div>
            <div className="space-y-2 mb-4">
              {[
                'Unlimited AI scoring and reports',
                'Custom capability profiles (up to 10)',
                'API access for integration',
                'Dedicated account manager',
                'Priority support SLA',
              ].map(feature => (
                <div key={feature} className="flex items-center gap-2 text-sm text-slate-400">
                  <div className="w-4 h-4 bg-slate-700 rounded-full flex items-center justify-center text-xs text-slate-300">✓</div>
                  {feature}
                </div>
              ))}
            </div>
            <button className="w-full bg-slate-700 hover:bg-slate-600 text-slate-200 font-medium py-2.5 rounded-lg transition-colors text-sm">
              Contact Sales
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
