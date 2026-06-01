import { Tender, TenderScore, Bid, Supplier, CapabilityProfile, Report, DashboardMetrics } from './types.js';

export const MOCK_TENDERS: Tender[] = [
  {
    id: 't-001',
    portal_id: 'ATM2024-001',
    title: 'Whole of Government Cloud Computing Services Panel',
    description: 'The Department of Finance seeks to establish a Whole of Government Cloud Computing Services Panel to provide IaaS, PaaS and SaaS solutions. Providers must hold IRAP certification at PROTECTED level.',
    agency: 'Department of Finance',
    state: 'FED',
    value_min: 500000,
    value_max: 50000000,
    publish_date: '2024-11-01',
    close_date: '2025-01-15',
    status: 'open',
    categories: ['43230000', '43232000', '81111803'],
    documents: [{ name: 'RFT Document', url: 'https://www.tenders.gov.au/atm/show/ATM2024-001' }],
    raw_url: 'https://www.tenders.gov.au/atm/show/ATM2024-001',
    created_at: '2024-11-01T00:00:00Z',
  },
  {
    id: 't-002',
    portal_id: 'ATM2024-002',
    title: 'Cybersecurity Incident Response Services',
    description: 'The Australian Signals Directorate requires cybersecurity incident response services including threat hunting, digital forensics, malware analysis and remediation. CREST certification mandatory.',
    agency: 'Australian Signals Directorate',
    state: 'FED',
    value_min: 2000000,
    value_max: 8000000,
    publish_date: '2024-11-15',
    close_date: '2025-02-28',
    status: 'open',
    categories: ['81111500', '81111501', '81111502'],
    documents: [{ name: 'Statement of Requirements', url: 'https://www.tenders.gov.au/atm/show/ATM2024-002' }],
    raw_url: 'https://www.tenders.gov.au/atm/show/ATM2024-002',
    created_at: '2024-11-15T00:00:00Z',
  },
  {
    id: 't-003',
    portal_id: 'ATM2024-003',
    title: 'Digital Transformation Advisory Services',
    description: 'Services Australia seeks a strategic partner for digital transformation advisory services including modernisation of welfare payment systems, UX design, agile delivery coaching and enterprise architecture review.',
    agency: 'Services Australia',
    state: 'FED',
    value_min: 1500000,
    value_max: 6000000,
    publish_date: '2024-10-20',
    close_date: '2025-01-31',
    status: 'open',
    categories: ['80101500', '80111500', '81111500'],
    documents: [{ name: 'RFT Package', url: 'https://www.tenders.gov.au/atm/show/ATM2024-003' }],
    raw_url: 'https://www.tenders.gov.au/atm/show/ATM2024-003',
    created_at: '2024-10-20T00:00:00Z',
  },
  {
    id: 't-004',
    portal_id: 'ATM2024-004',
    title: 'Data Analytics Platform and Services',
    description: 'The Australian Bureau of Statistics invites tenders for a modern data analytics platform supporting national statistical collections with real-time data ingestion, statistical modelling tools and visualisation dashboards.',
    agency: 'Australian Bureau of Statistics',
    state: 'FED',
    value_min: 3000000,
    value_max: 12000000,
    publish_date: '2024-11-05',
    close_date: '2025-03-14',
    status: 'open',
    categories: ['80111500', '43232000', '43230000'],
    documents: [{ name: 'RFT Documentation', url: 'https://www.tenders.gov.au/atm/show/ATM2024-004' }],
    raw_url: 'https://www.tenders.gov.au/atm/show/ATM2024-004',
    created_at: '2024-11-05T00:00:00Z',
  },
  {
    id: 't-005',
    portal_id: 'NSW-PP-2024-0891',
    title: 'NSW Health Electronic Medical Records System',
    description: 'NSW Health seeks a comprehensive EMR solution to be deployed across 220 public hospitals. Requirements include clinical documentation, medication management, pathology ordering and patient flow management.',
    agency: 'NSW Health',
    state: 'NSW',
    value_min: 25000000,
    value_max: 150000000,
    publish_date: '2024-11-10',
    close_date: '2025-06-30',
    status: 'open',
    categories: ['85120000', '80111500', '43232000'],
    documents: [{ name: 'RFT NSW Health EMR', url: 'https://tenders.procurement.nsw.gov.au/show/NSW-PP-2024-0891' }],
    raw_url: 'https://tenders.procurement.nsw.gov.au/show/NSW-PP-2024-0891',
    created_at: '2024-11-10T00:00:00Z',
  },
  {
    id: 't-006',
    portal_id: 'NSW-PP-2024-0892',
    title: 'Sydney Metro West ICT Infrastructure',
    description: 'Transport for NSW requires ICT infrastructure for the Sydney Metro West project including station communications, CCTV, passenger information displays, ticketing integration and operations control centre infrastructure.',
    agency: 'Transport for NSW',
    state: 'NSW',
    value_min: 8000000,
    value_max: 35000000,
    publish_date: '2024-10-25',
    close_date: '2025-02-14',
    status: 'open',
    categories: ['43230000', '43232000', '43222500'],
    documents: [{ name: 'Project Brief', url: 'https://tenders.procurement.nsw.gov.au/show/NSW-PP-2024-0892' }],
    raw_url: 'https://tenders.procurement.nsw.gov.au/show/NSW-PP-2024-0892',
    created_at: '2024-10-25T00:00:00Z',
  },
  {
    id: 't-007',
    portal_id: 'NSW-PP-2024-0894',
    title: 'Cybersecurity Managed Services - NSW Government Cluster',
    description: 'Department of Customer Service seeks a provider for Managed SOC services including 24/7 threat monitoring, SIEM management, vulnerability scanning, penetration testing and security awareness training.',
    agency: 'NSW Department of Customer Service',
    state: 'NSW',
    value_min: 3000000,
    value_max: 9000000,
    publish_date: '2024-11-20',
    close_date: '2025-03-31',
    status: 'open',
    categories: ['81111500', '81111501', '43232000'],
    documents: [{ name: 'RFT Documentation', url: 'https://tenders.procurement.nsw.gov.au/show/NSW-PP-2024-0894' }],
    raw_url: 'https://tenders.procurement.nsw.gov.au/show/NSW-PP-2024-0894',
    created_at: '2024-11-20T00:00:00Z',
  },
  {
    id: 't-008',
    portal_id: 'VIC-T-2024-1201',
    title: 'Victorian Schools Digital Infrastructure Program',
    description: 'Department of Education Victoria seeks providers for digital infrastructure upgrades to 500 government schools including NBN connectivity upgrades, Wi-Fi replacement, classroom display technology and device management.',
    agency: 'Department of Education Victoria',
    state: 'VIC',
    value_min: 20000000,
    value_max: 80000000,
    publish_date: '2024-11-08',
    close_date: '2025-05-16',
    status: 'open',
    categories: ['43230000', '43232000', '43222500'],
    documents: [{ name: 'EOI Documentation', url: 'https://www.tenders.vic.gov.au/tender/show/VIC-T-2024-1201' }],
    raw_url: 'https://www.tenders.vic.gov.au/tender/show/VIC-T-2024-1201',
    created_at: '2024-11-08T00:00:00Z',
  },
  {
    id: 't-009',
    portal_id: 'VIC-T-2024-1203',
    title: 'Health Analytics and Reporting Platform',
    description: 'Department of Health Victoria requires a population health analytics platform supporting evidence-based policy decisions, epidemiological modelling and automated reports for ministerial briefings.',
    agency: 'Department of Health Victoria',
    state: 'VIC',
    value_min: 2000000,
    value_max: 7000000,
    publish_date: '2024-11-25',
    close_date: '2025-04-11',
    status: 'open',
    categories: ['80111500', '43232000', '85120000'],
    documents: [{ name: 'Statement of Requirements', url: 'https://www.tenders.vic.gov.au/tender/show/VIC-T-2024-1203' }],
    raw_url: 'https://www.tenders.vic.gov.au/tender/show/VIC-T-2024-1203',
    created_at: '2024-11-25T00:00:00Z',
  },
  {
    id: 't-010',
    portal_id: 'VIC-T-2024-1204',
    title: 'Enterprise Resource Planning - Whole of Victorian Government',
    description: 'Department of Treasury and Finance seeks ERP advisory and implementation services to support Victorian Government agencies migrating to SAP S/4HANA including readiness assessment, implementation and change management.',
    agency: 'Department of Treasury and Finance Victoria',
    state: 'VIC',
    value_min: 1000000,
    value_max: 15000000,
    publish_date: '2024-10-30',
    close_date: '2025-02-07',
    status: 'open',
    categories: ['80101500', '80111500', '81111500'],
    documents: [{ name: 'RFT ERP Services', url: 'https://www.tenders.vic.gov.au/tender/show/VIC-T-2024-1204' }],
    raw_url: 'https://www.tenders.vic.gov.au/tender/show/VIC-T-2024-1204',
    created_at: '2024-10-30T00:00:00Z',
  },
  {
    id: 't-011',
    portal_id: 'QLD-QT-2024-0567',
    title: 'Queensland Health Digital Records Modernisation',
    description: 'Queensland Health invites tenders for digital health records modernisation. Phase 1 covers replacement of legacy document management systems across 16 Hospital and Health Services with a cloud-native solution.',
    agency: 'Queensland Health',
    state: 'QLD',
    value_min: 6000000,
    value_max: 22000000,
    publish_date: '2024-11-12',
    close_date: '2025-03-21',
    status: 'open',
    categories: ['85120000', '43230000', '80111500'],
    documents: [{ name: 'RFT QH Digital Records', url: 'https://qtenders.epw.qld.gov.au/show/QLD-QT-2024-0567' }],
    raw_url: 'https://qtenders.epw.qld.gov.au/show/QLD-QT-2024-0567',
    created_at: '2024-11-12T00:00:00Z',
  },
  {
    id: 't-012',
    portal_id: 'QLD-QT-2024-0569',
    title: 'Cybersecurity Advisory Services Panel - QLD Government',
    description: 'QGCIO seeks a Cybersecurity Advisory Services Panel for security architecture review, IRAP assessments, penetration testing, security strategy development and cyber uplift programs.',
    agency: 'Queensland Government Chief Information Office',
    state: 'QLD',
    value_min: 500000,
    value_max: 5000000,
    publish_date: '2024-11-01',
    close_date: '2025-02-28',
    status: 'open',
    categories: ['81111500', '81111501', '81111502', '80101500'],
    documents: [{ name: 'Panel Establishment Documents', url: 'https://qtenders.epw.qld.gov.au/show/QLD-QT-2024-0569' }],
    raw_url: 'https://qtenders.epw.qld.gov.au/show/QLD-QT-2024-0569',
    created_at: '2024-11-01T00:00:00Z',
  },
  {
    id: 't-013',
    portal_id: 'ACT-GT-2024-0178',
    title: 'ACT Government Digital Identity Framework Implementation',
    description: 'ACTDDT requires implementation services for the ACT Digital Identity Framework including myGovID integration, attribute exchange services, trust framework governance and agency onboarding support.',
    agency: 'ACT Digital, Data and Technology',
    state: 'ACT',
    value_min: 2000000,
    value_max: 6000000,
    publish_date: '2024-11-22',
    close_date: '2025-03-07',
    status: 'open',
    categories: ['81111500', '43230000', '80111500'],
    documents: [{ name: 'RFT Digital Identity', url: 'https://www.act.gov.au/tenders/show/ACT-GT-2024-0178' }],
    raw_url: 'https://www.act.gov.au/tenders/show/ACT-GT-2024-0178',
    created_at: '2024-11-22T00:00:00Z',
  },
];

export const MOCK_SCORES: TenderScore[] = [
  {
    id: 's-001', tender_id: 't-001', user_id: 'u-001',
    fit_score: 88, category_score: 92, value_score: 85, compliance_score: 90,
    geo_score: 95, competitive_score: 75, agency_score: 85,
    win_probability: 72.5, bid_recommendation: 'bid',
    reasoning: 'Excellent category alignment with cloud computing requirements. Company holds IRAP certification which is mandatory. Contract value within preferred range. Federal agency relationship is a strength.',
    created_at: '2024-11-10T10:00:00Z',
  },
  {
    id: 's-002', tender_id: 't-002', user_id: 'u-001',
    fit_score: 82, category_score: 95, value_score: 78, compliance_score: 95,
    geo_score: 90, competitive_score: 65, agency_score: 80,
    win_probability: 65.0, bid_recommendation: 'bid',
    reasoning: 'Strong match on cybersecurity capabilities. CREST certification requirement is met. Competitive landscape includes large incumbents but niche expertise in ASD-level engagements is differentiating.',
    created_at: '2024-11-16T10:00:00Z',
  },
  {
    id: 's-003', tender_id: 't-003', user_id: 'u-001',
    fit_score: 75, category_score: 80, value_score: 82, compliance_score: 70,
    geo_score: 85, competitive_score: 70, agency_score: 72,
    win_probability: 55.0, bid_recommendation: 'maybe',
    reasoning: 'Good alignment with digital transformation advisory capabilities. Competition will be intense with big 4 consulting firms. Recommend consortium approach with complementary partner.',
    created_at: '2024-11-05T10:00:00Z',
  },
  {
    id: 's-004', tender_id: 't-007', user_id: 'u-001',
    fit_score: 84, category_score: 90, value_score: 80, compliance_score: 88,
    geo_score: 78, competitive_score: 82, agency_score: 82,
    win_probability: 68.0, bid_recommendation: 'bid',
    reasoning: 'Excellent fit for managed SOC services. NSW geographic presence is a strength. Essential 8 compliance requirement is met. Value range aligns well with company capacity.',
    created_at: '2024-11-22T10:00:00Z',
  },
  {
    id: 's-005', tender_id: 't-012', user_id: 'u-001',
    fit_score: 79, category_score: 85, value_score: 75, compliance_score: 85,
    geo_score: 80, competitive_score: 75, agency_score: 78,
    win_probability: 60.0, bid_recommendation: 'bid',
    reasoning: 'Good match for cybersecurity panel. IRAP experience is highly relevant. Panel arrangements reduce bid cost. Queensland presence needed - consider partnering with local firm.',
    created_at: '2024-11-05T10:00:00Z',
  },
];

export const MOCK_BIDS: Bid[] = [
  { id: 'b-001', user_id: 'u-001', tender_id: 't-001', stage: 'bidding', notes: 'Strong fit - preparing solution architecture and pricing.', created_at: '2024-11-10T00:00:00Z', updated_at: '2024-11-20T00:00:00Z' },
  { id: 'b-002', user_id: 'u-001', tender_id: 't-002', stage: 'qualifying', notes: 'Need to verify CREST certification requirements with BD team.', created_at: '2024-11-16T00:00:00Z', updated_at: '2024-11-18T00:00:00Z' },
  { id: 'b-003', user_id: 'u-001', tender_id: 't-007', stage: 'spotted', notes: 'High score - reviewing tender documents.', created_at: '2024-11-22T00:00:00Z', updated_at: '2024-11-22T00:00:00Z' },
  { id: 'b-004', user_id: 'u-001', tender_id: 't-012', stage: 'submitted', notes: 'Submitted 15 Nov 2024. Awaiting evaluation outcome.', created_at: '2024-11-01T00:00:00Z', updated_at: '2024-11-15T00:00:00Z' },
  { id: 'b-005', user_id: 'u-001', tender_id: 't-013', stage: 'qualifying', notes: 'Good fit for digital identity capability.', created_at: '2024-11-22T00:00:00Z', updated_at: '2024-11-25T00:00:00Z' },
];

export const MOCK_SUPPLIERS: Supplier[] = [
  {
    id: 'sup-001', abn: '12345678901', name: 'CloudSecure Technologies Pty Ltd',
    category_codes: ['81111500', '81111501', '43230000'],
    certifications: ['ISO27001', 'CREST', 'IRAP', 'ASD Essential 8 ML3'],
    pricing_data: { day_rate_junior: 1200, day_rate_senior: 1800, day_rate_principal: 2500, currency: 'AUD' },
    last_updated: '2024-11-01T00:00:00Z',
  },
  {
    id: 'sup-002', abn: '23456789012', name: 'DataBridge Solutions Pty Ltd',
    category_codes: ['80111500', '43232000', '43230000'],
    certifications: ['ISO27001', 'ISO9001', 'CMMI Level 3'],
    pricing_data: { day_rate_junior: 1100, day_rate_senior: 1650, day_rate_principal: 2200, currency: 'AUD' },
    last_updated: '2024-11-01T00:00:00Z',
  },
  {
    id: 'sup-003', abn: '34567890123', name: 'GovTech Consulting Group',
    category_codes: ['80101500', '80111500', '81111500'],
    certifications: ['ISO27001', 'IRAP', 'NV1 Cleared Staff'],
    pricing_data: { day_rate_junior: 1300, day_rate_senior: 2000, day_rate_principal: 2800, currency: 'AUD' },
    last_updated: '2024-11-01T00:00:00Z',
  },
  {
    id: 'sup-004', abn: '45678901234', name: 'Nexus Infrastructure Pty Ltd',
    category_codes: ['43230000', '43232000', '43222500'],
    certifications: ['ISO27001', 'ISO9001', 'AS/NZS 4801'],
    pricing_data: { day_rate_junior: 900, day_rate_senior: 1400, day_rate_principal: 1900, currency: 'AUD' },
    last_updated: '2024-11-01T00:00:00Z',
  },
  {
    id: 'sup-005', abn: '56789012345', name: 'HealthIT Partners Australia',
    category_codes: ['85120000', '43232000', '80111500'],
    certifications: ['ISO27001', 'HL7 FHIR', 'ISO13485'],
    pricing_data: { day_rate_junior: 1200, day_rate_senior: 1750, day_rate_principal: 2400, currency: 'AUD' },
    last_updated: '2024-11-01T00:00:00Z',
  },
];

export const MOCK_REPORTS: Report[] = [
  {
    id: 'r-001',
    user_id: 'u-001',
    report_type: 'market_analysis',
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
- Incident response capability in high demand post-2024 breach incidents

### Digital Transformation
- Services Australia and ATO leading major transformation programs
- Agile delivery expertise continues to command premium rates

## Opportunity Pipeline

| Category | # Tenders | Total Value |
|----------|-----------|-------------|
| Cloud & Infrastructure | 4 | $85M |
| Cybersecurity | 3 | $25M |
| Digital Transformation | 3 | $35M |
| Data & Analytics | 2 | $20M |`,
    created_at: '2024-11-20T10:00:00Z',
  },
  {
    id: 'r-002',
    user_id: 'u-001',
    report_type: 'bid_analysis',
    title: 'AusTender Cloud Panel - Bid/No-Bid Analysis',
    content: `# Bid/No-Bid Analysis: WofG Cloud Computing Services Panel

**Tender:** ATM2024-001
**Agency:** Department of Finance
**Close Date:** 15 January 2025

## Recommendation: BID ✓

### Scoring Summary

| Dimension | Score |
|-----------|-------|
| Category Fit | 92 |
| Compliance | 90 |
| Agency Relationship | 85 |
| Overall | **88** |

### Strengths
- Current IRAP Protected certification directly meets mandatory requirement
- Existing WofG panel participation demonstrates compliance track record

### Action Items
- [ ] Confirm IRAP certificate validity dates
- [ ] Identify 3 Commonwealth cloud references`,
    created_at: '2024-11-21T14:00:00Z',
  },
];

export const MOCK_CAPABILITY_PROFILE: CapabilityProfile = {
  id: 'cp-001',
  user_id: 'u-001',
  name: 'IT Services & Consulting',
  unspsc_categories: ['43230000', '80101500', '80111500', '43232000', '81111500'],
  certifications: ['ISO27001', 'IRAP', 'ASD Essential 8', 'CREST'],
  geo_regions: ['ACT', 'NSW', 'VIC', 'QLD', 'FED'],
  min_contract_value: 100000,
  max_contract_value: 10000000,
  description: 'Specialising in government ICT transformation, cloud migration, cybersecurity and digital services.',
};

export const MOCK_METRICS: DashboardMetrics = {
  total_active_tenders: 13,
  avg_fit_score: 82,
  bids_in_progress: 5,
  deadlines_this_week: 2,
  new_this_week: 4,
  high_score_count: 8,
};
