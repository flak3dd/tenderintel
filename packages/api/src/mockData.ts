// All data is now served from PostgreSQL via the database service.
// These exports are kept for type compatibility only.
import { Tender, TenderScore, Bid, Supplier, CapabilityProfile, Report, DashboardMetrics } from './types.js';

export const MOCK_TENDERS: Tender[] = [];
export const MOCK_SCORES: TenderScore[] = [];
export const MOCK_BIDS: Bid[] = [];
export const MOCK_SUPPLIERS: Supplier[] = [];
export const MOCK_REPORTS: Report[] = [];
export const MOCK_METRICS: DashboardMetrics = {
  total_active_tenders: 0,
  avg_fit_score: 0,
  bids_in_progress: 0,
  deadlines_this_week: 0,
  new_this_week: 0,
  high_score_count: 0,
};
export const MOCK_CAPABILITY_PROFILE: CapabilityProfile = {
  id: '00000000-0000-0000-0000-000000000002',
  user_id: '00000000-0000-0000-0000-000000000001',
  name: 'My Organisation',
  unspsc_categories: [],
  certifications: [],
  geo_regions: [],
  min_contract_value: null,
  max_contract_value: null,
  description: null,
};
