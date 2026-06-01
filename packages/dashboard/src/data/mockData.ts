// Type definitions only. All data is fetched from the API.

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
  score?: TenderScore | null;
}

export interface TenderScore {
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
}

export interface Bid {
  id: string;
  tender_id: string;
  stage: 'spotted' | 'qualifying' | 'bidding' | 'submitted' | 'won' | 'lost';
  notes: string | null;
  updated_at: string;
  tender?: Tender;
  score?: TenderScore | null;
}

export interface Supplier {
  id: string;
  abn: string;
  name: string;
  category_codes: string[];
  certifications: string[];
  pricing_data: {
    day_rate_junior?: number;
    day_rate_senior?: number;
    day_rate_principal?: number;
    currency?: string;
  };
}

export interface Report {
  id: string;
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

export interface CapabilityProfile {
  id?: string;
  name: string;
  unspsc_categories: string[];
  certifications: string[];
  geo_regions: string[];
  min_contract_value: number | null;
  max_contract_value: number | null;
  description: string | null;
}
