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

export const TENDERS: Tender[] = [
  {
    id: 't-001', portal_id: 'ATM2024-001',
    title: 'Whole of Government Cloud Computing Services Panel',
    description: 'The Department of Finance seeks to establish a Whole of Government Cloud Computing Services Panel to provide IaaS, PaaS and SaaS solutions for Australian Government entities. The panel will support the Government\'s Cloud First Policy and Digital Transformation Strategy. Providers must hold or be eligible for PROTECTED level IRAP certification.',
    agency: 'Department of Finance', state: 'FED',
    value_min: 500000, value_max: 50000000,
    publish_date: '2024-11-01', close_date: '2025-01-15', status: 'open',
    categories: ['43230000', '43232000', '81111803'],
    documents: [{ name: 'RFT Document', url: 'https://www.tenders.gov.au/atm/show/ATM2024-001' }],
    raw_url: 'https://www.tenders.gov.au/atm/show/ATM2024-001', created_at: '2024-11-01T00:00:00Z',
    score: { fit_score: 88, category_score: 92, value_score: 85, compliance_score: 90, geo_score: 95, competitive_score: 75, agency_score: 85, win_probability: 72.5, bid_recommendation: 'bid', reasoning: 'Excellent category alignment. IRAP certification meets mandatory requirement. Contract value within preferred range.' },
  },
  {
    id: 't-002', portal_id: 'ATM2024-002',
    title: 'Cybersecurity Incident Response Services',
    description: 'The Australian Signals Directorate requires cybersecurity incident response services including threat hunting, digital forensics, malware analysis and remediation. CREST certification is mandatory.',
    agency: 'Australian Signals Directorate', state: 'FED',
    value_min: 2000000, value_max: 8000000,
    publish_date: '2024-11-15', close_date: '2025-02-28', status: 'open',
    categories: ['81111500', '81111501', '81111502'],
    documents: [{ name: 'Statement of Requirements', url: 'https://www.tenders.gov.au/atm/show/ATM2024-002' }],
    raw_url: 'https://www.tenders.gov.au/atm/show/ATM2024-002', created_at: '2024-11-15T00:00:00Z',
    score: { fit_score: 82, category_score: 95, value_score: 78, compliance_score: 95, geo_score: 90, competitive_score: 65, agency_score: 80, win_probability: 65.0, bid_recommendation: 'bid', reasoning: 'Strong match on cybersecurity capabilities. CREST certification met. Competitive landscape includes large incumbents.' },
  },
  {
    id: 't-003', portal_id: 'ATM2024-003',
    title: 'Digital Transformation Advisory Services',
    description: 'Services Australia seeks a strategic partner for digital transformation advisory services including modernisation of welfare payment systems, agile delivery coaching and enterprise architecture review.',
    agency: 'Services Australia', state: 'FED',
    value_min: 1500000, value_max: 6000000,
    publish_date: '2024-10-20', close_date: '2025-01-31', status: 'open',
    categories: ['80101500', '80111500', '81111500'],
    documents: [{ name: 'RFT Package', url: 'https://www.tenders.gov.au/atm/show/ATM2024-003' }],
    raw_url: 'https://www.tenders.gov.au/atm/show/ATM2024-003', created_at: '2024-10-20T00:00:00Z',
    score: { fit_score: 75, category_score: 80, value_score: 82, compliance_score: 70, geo_score: 85, competitive_score: 70, agency_score: 72, win_probability: 55.0, bid_recommendation: 'maybe', reasoning: 'Good alignment with digital transformation capability. Competition will be intense from big 4 consultancies. Consider consortium approach.' },
  },
  {
    id: 't-004', portal_id: 'ATM2024-004',
    title: 'Data Analytics Platform and Services',
    description: 'The Australian Bureau of Statistics invites tenders for a modern data analytics platform supporting national statistical collections with real-time ingestion, modelling tools and visualisation dashboards. ISO 27001 required.',
    agency: 'Australian Bureau of Statistics', state: 'FED',
    value_min: 3000000, value_max: 12000000,
    publish_date: '2024-11-05', close_date: '2025-03-14', status: 'open',
    categories: ['80111500', '43232000', '43230000'],
    documents: [{ name: 'RFT Documentation', url: 'https://www.tenders.gov.au/atm/show/ATM2024-004' }],
    raw_url: 'https://www.tenders.gov.au/atm/show/ATM2024-004', created_at: '2024-11-05T00:00:00Z',
    score: null,
  },
  {
    id: 't-005', portal_id: 'ATM2024-006',
    title: 'Defence Information Management System Upgrade',
    description: 'Department of Defence seeks providers for a major information management system upgrade across Air Force, Army and Navy commands. Migration of legacy TRIM to SharePoint Online at PROTECTED classification.',
    agency: 'Department of Defence', state: 'FED',
    value_min: 5000000, value_max: 20000000,
    publish_date: '2024-09-15', close_date: '2025-04-30', status: 'open',
    categories: ['43230000', '81111500', '43232000'],
    documents: [{ name: 'RFT Package', url: 'https://www.tenders.gov.au/atm/show/ATM2024-006' }],
    raw_url: 'https://www.tenders.gov.au/atm/show/ATM2024-006', created_at: '2024-09-15T00:00:00Z',
    score: null,
  },
  {
    id: 't-006', portal_id: 'NSW-PP-2024-0891',
    title: 'NSW Health Electronic Medical Records System',
    description: 'NSW Health seeks a comprehensive EMR solution to be deployed across 220 public hospitals and health facilities statewide. Requirements include clinical documentation, medication management, pathology ordering and patient flow management.',
    agency: 'NSW Health', state: 'NSW',
    value_min: 25000000, value_max: 150000000,
    publish_date: '2024-11-10', close_date: '2025-06-30', status: 'open',
    categories: ['85120000', '80111500', '43232000'],
    documents: [{ name: 'RFT NSW Health EMR', url: 'https://tenders.procurement.nsw.gov.au/show/NSW-PP-2024-0891' }],
    raw_url: 'https://tenders.procurement.nsw.gov.au/show/NSW-PP-2024-0891', created_at: '2024-11-10T00:00:00Z',
    score: null,
  },
  {
    id: 't-007', portal_id: 'NSW-PP-2024-0894',
    title: 'Cybersecurity Managed Services - NSW Government Cluster',
    description: 'Department of Customer Service seeks a Managed SOC provider for 24/7 threat monitoring, SIEM management, vulnerability scanning, penetration testing and security awareness training. Essential 8 mandatory.',
    agency: 'NSW Department of Customer Service', state: 'NSW',
    value_min: 3000000, value_max: 9000000,
    publish_date: '2024-11-20', close_date: '2025-03-31', status: 'open',
    categories: ['81111500', '81111501', '43232000'],
    documents: [{ name: 'RFT Documentation', url: 'https://tenders.procurement.nsw.gov.au/show/NSW-PP-2024-0894' }],
    raw_url: 'https://tenders.procurement.nsw.gov.au/show/NSW-PP-2024-0894', created_at: '2024-11-20T00:00:00Z',
    score: { fit_score: 84, category_score: 90, value_score: 80, compliance_score: 88, geo_score: 78, competitive_score: 82, agency_score: 82, win_probability: 68.0, bid_recommendation: 'bid', reasoning: 'Excellent fit for managed SOC services. NSW geographic presence is a strength. Essential 8 compliance requirement met.' },
  },
  {
    id: 't-008', portal_id: 'VIC-T-2024-1201',
    title: 'Victorian Schools Digital Infrastructure Program',
    description: 'Department of Education Victoria seeks providers for digital infrastructure upgrades to 500 government schools including NBN/fibre upgrades, Wi-Fi replacement, classroom display technology and device management.',
    agency: 'Department of Education Victoria', state: 'VIC',
    value_min: 20000000, value_max: 80000000,
    publish_date: '2024-11-08', close_date: '2025-05-16', status: 'open',
    categories: ['43230000', '43232000', '43222500'],
    documents: [{ name: 'EOI Documentation', url: 'https://www.tenders.vic.gov.au/tender/show/VIC-T-2024-1201' }],
    raw_url: 'https://www.tenders.vic.gov.au/tender/show/VIC-T-2024-1201', created_at: '2024-11-08T00:00:00Z',
    score: null,
  },
  {
    id: 't-009', portal_id: 'VIC-T-2024-1203',
    title: 'Health Analytics and Reporting Platform',
    description: 'Department of Health Victoria requires a population health analytics platform supporting epidemiological modelling and automated reports for ministerial briefings.',
    agency: 'Department of Health Victoria', state: 'VIC',
    value_min: 2000000, value_max: 7000000,
    publish_date: '2024-11-25', close_date: '2025-04-11', status: 'open',
    categories: ['80111500', '43232000', '85120000'],
    documents: [{ name: 'Statement of Requirements', url: 'https://www.tenders.vic.gov.au/tender/show/VIC-T-2024-1203' }],
    raw_url: 'https://www.tenders.vic.gov.au/tender/show/VIC-T-2024-1203', created_at: '2024-11-25T00:00:00Z',
    score: null,
  },
  {
    id: 't-010', portal_id: 'VIC-T-2024-1204',
    title: 'Enterprise Resource Planning - Whole of Victorian Government',
    description: 'Department of Treasury and Finance seeks ERP advisory and implementation services for Victorian Government agencies migrating to SAP S/4HANA including readiness assessment, implementation and change management.',
    agency: 'Department of Treasury and Finance Victoria', state: 'VIC',
    value_min: 1000000, value_max: 15000000,
    publish_date: '2024-10-30', close_date: '2025-02-07', status: 'open',
    categories: ['80101500', '80111500', '81111500'],
    documents: [{ name: 'RFT ERP Services', url: 'https://www.tenders.vic.gov.au/tender/show/VIC-T-2024-1204' }],
    raw_url: 'https://www.tenders.vic.gov.au/tender/show/VIC-T-2024-1204', created_at: '2024-10-30T00:00:00Z',
    score: null,
  },
  {
    id: 't-011', portal_id: 'QLD-QT-2024-0567',
    title: 'Queensland Health Digital Records Modernisation',
    description: 'Queensland Health invites tenders for digital health records modernisation. Phase 1 covers replacement of legacy document management systems across 16 Hospital and Health Services with a cloud-native solution.',
    agency: 'Queensland Health', state: 'QLD',
    value_min: 6000000, value_max: 22000000,
    publish_date: '2024-11-12', close_date: '2025-03-21', status: 'open',
    categories: ['85120000', '43230000', '80111500'],
    documents: [{ name: 'RFT QH Digital Records', url: 'https://qtenders.epw.qld.gov.au/show/QLD-QT-2024-0567' }],
    raw_url: 'https://qtenders.epw.qld.gov.au/show/QLD-QT-2024-0567', created_at: '2024-11-12T00:00:00Z',
    score: null,
  },
  {
    id: 't-012', portal_id: 'QLD-QT-2024-0569',
    title: 'Cybersecurity Advisory Services Panel - QLD Government',
    description: 'QGCIO seeks a Cybersecurity Advisory Services Panel for security architecture review, IRAP assessments, penetration testing, security strategy development and cyber uplift programs.',
    agency: 'Queensland Government Chief Information Office', state: 'QLD',
    value_min: 500000, value_max: 5000000,
    publish_date: '2024-11-01', close_date: '2025-02-28', status: 'open',
    categories: ['81111500', '81111501', '81111502', '80101500'],
    documents: [{ name: 'Panel Establishment Documents', url: 'https://qtenders.epw.qld.gov.au/show/QLD-QT-2024-0569' }],
    raw_url: 'https://qtenders.epw.qld.gov.au/show/QLD-QT-2024-0569', created_at: '2024-11-01T00:00:00Z',
    score: { fit_score: 79, category_score: 85, value_score: 75, compliance_score: 85, geo_score: 80, competitive_score: 75, agency_score: 78, win_probability: 60.0, bid_recommendation: 'bid', reasoning: 'Good match for cybersecurity panel. IRAP experience is highly relevant. Queensland presence needed — consider partnering.' },
  },
  {
    id: 't-013', portal_id: 'ACT-GT-2024-0178',
    title: 'ACT Government Digital Identity Framework Implementation',
    description: 'ACTDDT requires implementation services for the ACT Digital Identity Framework including myGovID integration, attribute exchange services, trust framework governance and agency onboarding support.',
    agency: 'ACT Digital, Data and Technology', state: 'ACT',
    value_min: 2000000, value_max: 6000000,
    publish_date: '2024-11-22', close_date: '2025-03-07', status: 'open',
    categories: ['81111500', '43230000', '80111500'],
    documents: [{ name: 'RFT Digital Identity', url: 'https://www.act.gov.au/tenders/show/ACT-GT-2024-0178' }],
    raw_url: 'https://www.act.gov.au/tenders/show/ACT-GT-2024-0178', created_at: '2024-11-22T00:00:00Z',
    score: null,
  },
];

export const BIDS: Bid[] = [
  { id: 'b-001', tender_id: 't-001', stage: 'bidding', notes: 'Strong fit — preparing solution architecture and pricing.', updated_at: '2024-11-20T00:00:00Z', tender: TENDERS[0], score: TENDERS[0].score },
  { id: 'b-002', tender_id: 't-002', stage: 'qualifying', notes: 'Need to verify CREST certification requirements.', updated_at: '2024-11-18T00:00:00Z', tender: TENDERS[1], score: TENDERS[1].score },
  { id: 'b-003', tender_id: 't-007', stage: 'spotted', notes: 'High score — reviewing tender documents.', updated_at: '2024-11-22T00:00:00Z', tender: TENDERS[6], score: TENDERS[6].score },
  { id: 'b-004', tender_id: 't-012', stage: 'submitted', notes: 'Submitted 15 Nov 2024. Awaiting evaluation outcome.', updated_at: '2024-11-15T00:00:00Z', tender: TENDERS[11], score: TENDERS[11].score },
  { id: 'b-005', tender_id: 't-013', stage: 'qualifying', notes: 'Good fit for digital identity capability.', updated_at: '2024-11-25T00:00:00Z', tender: TENDERS[12], score: TENDERS[12].score },
];

export const SUPPLIERS: Supplier[] = [
  {
    id: 'sup-001', abn: '12 345 678 901', name: 'CloudSecure Technologies Pty Ltd',
    category_codes: ['81111500', '81111501', '43230000'],
    certifications: ['ISO27001', 'CREST', 'IRAP', 'ASD Essential 8 ML3'],
    pricing_data: { day_rate_junior: 1200, day_rate_senior: 1800, day_rate_principal: 2500, currency: 'AUD' },
  },
  {
    id: 'sup-002', abn: '23 456 789 012', name: 'DataBridge Solutions Pty Ltd',
    category_codes: ['80111500', '43232000', '43230000'],
    certifications: ['ISO27001', 'ISO9001', 'CMMI Level 3'],
    pricing_data: { day_rate_junior: 1100, day_rate_senior: 1650, day_rate_principal: 2200, currency: 'AUD' },
  },
  {
    id: 'sup-003', abn: '34 567 890 123', name: 'GovTech Consulting Group',
    category_codes: ['80101500', '80111500', '81111500'],
    certifications: ['ISO27001', 'IRAP', 'NV1 Cleared Staff'],
    pricing_data: { day_rate_junior: 1300, day_rate_senior: 2000, day_rate_principal: 2800, currency: 'AUD' },
  },
  {
    id: 'sup-004', abn: '45 678 901 234', name: 'Nexus Infrastructure Pty Ltd',
    category_codes: ['43230000', '43232000', '43222500'],
    certifications: ['ISO27001', 'ISO9001', 'AS/NZS 4801'],
    pricing_data: { day_rate_junior: 900, day_rate_senior: 1400, day_rate_principal: 1900, currency: 'AUD' },
  },
  {
    id: 'sup-005', abn: '56 789 012 345', name: 'HealthIT Partners Australia',
    category_codes: ['85120000', '43232000', '80111500'],
    certifications: ['ISO27001', 'HL7 FHIR', 'ISO13485'],
    pricing_data: { day_rate_junior: 1200, day_rate_senior: 1750, day_rate_principal: 2400, currency: 'AUD' },
  },
];

export const REPORTS: Report[] = [
  {
    id: 'r-001', report_type: 'market_analysis',
    title: 'Q4 2024 Federal ICT Market Analysis',
    content: `# Q4 2024 Federal ICT Market Analysis

## Executive Summary

The federal ICT procurement market shows strong activity in Q4 2024 with **$180M+** in open opportunities across cloud, cybersecurity and digital transformation categories.

## Key Trends

### Cloud Computing
- Whole of Government Cloud Panel re-tender represents largest single opportunity at $50M
- Strong push towards PROTECTED-level workloads
- Multi-cloud strategies becoming standard

### Cybersecurity
- ASD-funded cyber uplift programs driving $20M+ in new opportunities
- Essential 8 compliance now mandatory across most federal agencies
- Incident response capability in high demand

### Digital Transformation
- Services Australia and ATO leading major transformation programs
- Agile delivery expertise continues to command premium rates

## Opportunity Pipeline

| Category | # Tenders | Total Value |
|----------|-----------|-------------|
| Cloud & Infrastructure | 4 | $85M |
| Cybersecurity | 3 | $25M |
| Digital Transformation | 3 | $35M |
| Data & Analytics | 2 | $20M |

## Recommendations

1. Prioritise Cloud Panel submission — high win probability
2. Pursue ASD cyber response contract as differentiating reference
3. Monitor Services Australia pipeline for Phase 2 opportunities`,
    created_at: '2024-11-20T10:00:00Z',
  },
  {
    id: 'r-002', report_type: 'bid_analysis',
    title: 'AusTender Cloud Panel — Bid/No-Bid Analysis',
    content: `# Bid/No-Bid Analysis: WofG Cloud Computing Services Panel

**Tender:** ATM2024-001 | **Agency:** Department of Finance | **Close:** 15 Jan 2025

## Recommendation: BID ✓

### Scoring Summary

| Dimension | Score |
|-----------|-------|
| Category Fit | 92 |
| Compliance | 90 |
| Value Alignment | 85 |
| Geography | 95 |
| Competitive Position | 75 |
| Agency Relationship | 85 |
| **Overall** | **88** |

### Strengths
- Current IRAP Protected certification directly meets mandatory requirement
- Existing WofG panel participation demonstrates compliance track record
- Cloud migration experience with 3 Commonwealth agencies

### Action Items
- [ ] Confirm IRAP certificate validity dates
- [ ] Identify 3 Commonwealth cloud references
- [ ] Prepare PROTECTED workload case studies`,
    created_at: '2024-11-21T14:00:00Z',
  },
];

export const METRICS = {
  total_active_tenders: 13,
  avg_fit_score: 82,
  bids_in_progress: 5,
  deadlines_this_week: 2,
  new_this_week: 4,
  high_score_count: 8,
};

export const CAPABILITY_PROFILE = {
  id: 'cp-001',
  name: 'IT Services & Consulting',
  unspsc_categories: ['43230000', '80101500', '80111500', '43232000', '81111500'],
  certifications: ['ISO27001', 'IRAP', 'ASD Essential 8', 'CREST'],
  geo_regions: ['ACT', 'NSW', 'VIC', 'QLD', 'FED'],
  min_contract_value: 100000,
  max_contract_value: 10000000,
  description: 'Specialising in government ICT transformation, cloud migration, cybersecurity and digital services.',
};
