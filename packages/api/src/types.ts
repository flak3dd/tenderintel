export interface Tender {
  id: string;
  portal_id: string;
  title: string;
  description: string;
  agency: string;
  state: string;
  value_min: number | null;
  value_max: number | null;
  publish_date: string;
  close_date: string;
  status: 'open' | 'closed' | 'awarded';
  categories: string[];
  documents: { name: string; url: string }[];
  raw_url: string | null;
  created_at: string;
  details?: Record<string, unknown>;
  requirements?: Record<string, unknown>;
}

export interface TenderScore {
  id: string;
  tender_id: string;
  user_id: string;
  fit_score: number;
  category_score: number;
  value_score: number;
  compliance_score: number;
  geo_score: number;
  competitive_score: number;
  agency_score: number;
  win_probability: number;
  bid_recommendation: 'bid' | 'no_bid' | 'maybe';
  reasoning: string;
  created_at: string;
}

export interface Bid {
  id: string;
  user_id: string;
  tender_id: string;
  stage: 'spotted' | 'qualifying' | 'bidding' | 'submitted' | 'won' | 'lost';
  notes: string | null;
  created_at: string;
  updated_at: string;
}

export interface Supplier {
  id: string;
  abn: string;
  name: string;
  category_codes: string[];
  certifications: string[];
  pricing_data: Record<string, unknown>;
  capabilities?: string;
  last_updated: string;
}

export interface CapabilityProfile {
  id: string;
  user_id: string;
  name: string;
  unspsc_categories: string[];
  certifications: string[];
  geo_regions: string[];
  min_contract_value: number | null;
  max_contract_value: number | null;
  description: string | null;
}

export interface Report {
  id: string;
  user_id: string;
  report_type: string;
  title: string;
  content: string | null;
  created_at: string;
}

export interface DashboardMetrics {
  total_active_tenders: number;
  avg_fit_score: number;
  bids_in_progress: number;
  deadlines_this_week: number;
  new_this_week: number;
  high_score_count: number;
}
