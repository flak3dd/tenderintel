-- TenderIntel AU - Seed Data
-- Realistic Australian Government Tender Data

-- Seed default user
INSERT INTO users (id, email, org_name, subscription_tier) VALUES
  ('00000000-0000-0000-0000-000000000001', 'demo@example.com', 'Acme Technology Pty Ltd', 'professional')
ON CONFLICT (id) DO NOTHING;

-- Seed capability profile
INSERT INTO capability_profiles (user_id, name, unspsc_categories, certifications, geo_regions, min_contract_value, max_contract_value, description) VALUES
  ('00000000-0000-0000-0000-000000000001',
   'IT Services & Consulting',
   '["43230000","80101500","80111500","43232000","81111500"]',
   '["ISO27001","IRAP","ASD Essential 8","CREST"]',
   '["ACT","NSW","VIC","QLD","FED"]',
   100000,
   10000000,
   'Specialising in government ICT transformation, cloud migration, cybersecurity and digital services.')
ON CONFLICT DO NOTHING;

-- Seed tenders (Federal)
INSERT INTO tenders (portal_id, title, description, agency, state, value_min, value_max, publish_date, close_date, status, categories, documents, raw_url) VALUES

-- Federal - AusTender
('ATM2024-001', 'Whole of Government Cloud Computing Services Panel',
 'The Department of Finance seeks to establish a Whole of Government Cloud Computing Services Panel to provide Infrastructure as a Service (IaaS), Platform as a Service (PaaS) and Software as a Service (SaaS) solutions for Australian Government entities. The panel will support the Government''s Cloud First Policy and Digital Transformation Strategy. Providers must hold or be eligible for PROTECTED level IRAP certification.',
 'Department of Finance', 'FED', 500000, 50000000,
 '2024-11-01', '2025-01-15', 'open',
 '["43230000","43232000","81111803"]',
 '[{"name":"RFT Document","url":"https://www.tenders.gov.au/atm/show/ATM2024-001"}]',
 'https://www.tenders.gov.au/atm/show/ATM2024-001'),

('ATM2024-002', 'Cybersecurity Incident Response Services',
 'The Australian Signals Directorate (ASD) requires cybersecurity incident response services to support Commonwealth entities experiencing cyber security incidents. Services include threat hunting, digital forensics, malware analysis, and remediation support. Providers must hold current CREST certification and ASD Essential 8 ML3 compliance.',
 'Australian Signals Directorate', 'FED', 2000000, 8000000,
 '2024-11-15', '2025-02-28', 'open',
 '["81111500","81111501","81111502"]',
 '[{"name":"Statement of Requirements","url":"https://www.tenders.gov.au/atm/show/ATM2024-002"}]',
 'https://www.tenders.gov.au/atm/show/ATM2024-002'),

('ATM2024-003', 'Digital Transformation Advisory Services',
 'Services Australia seeks a strategic partner for digital transformation advisory services. The successful provider will assist in the modernisation of welfare payment systems, user experience design, agile delivery coaching and enterprise architecture review. Must demonstrate prior experience with large-scale government digital transformation programs exceeding $50M.',
 'Services Australia', 'FED', 1500000, 6000000,
 '2024-10-20', '2025-01-31', 'open',
 '["80101500","80111500","81111500"]',
 '[{"name":"RFT Package","url":"https://www.tenders.gov.au/atm/show/ATM2024-003"}]',
 'https://www.tenders.gov.au/atm/show/ATM2024-003'),

('ATM2024-004', 'Data Analytics Platform and Services',
 'The Australian Bureau of Statistics (ABS) invites tenders for the provision of a modern data analytics platform to support national statistical collections. Requirements include real-time data ingestion, statistical modelling tools, data visualisation dashboards, and integration with existing ABS data lakes. ISO 27001 certification required.',
 'Australian Bureau of Statistics', 'FED', 3000000, 12000000,
 '2024-11-05', '2025-03-14', 'open',
 '["80111500","43232000","43230000"]',
 '[{"name":"RFT Documentation","url":"https://www.tenders.gov.au/atm/show/ATM2024-004"}]',
 'https://www.tenders.gov.au/atm/show/ATM2024-004'),

('ATM2024-005', 'IT Service Management Tooling - ITIL v4',
 'The Department of Home Affairs requires an enterprise ITSM platform supporting ITIL v4 practices including incident, problem, change, asset and configuration management. The solution must integrate with existing Microsoft Azure and ServiceNow environments and support 5,000+ users across multiple security domains.',
 'Department of Home Affairs', 'FED', 800000, 3500000,
 '2024-10-01', '2024-12-20', 'closed',
 '["43230000","43232000"]',
 '[{"name":"Statement of Work","url":"https://www.tenders.gov.au/atm/show/ATM2024-005"}]',
 'https://www.tenders.gov.au/atm/show/ATM2024-005'),

('ATM2024-006', 'Defence Information Management System Upgrade',
 'Department of Defence seeks providers for a major information management system upgrade across Air Force, Army and Navy commands. Project involves migration of legacy TRIM/HPE Content Manager instances to Microsoft SharePoint Online at PROTECTED classification, with custom defence-specific workflow development.',
 'Department of Defence', 'FED', 5000000, 20000000,
 '2024-09-15', '2025-04-30', 'open',
 '["43230000","81111500","43232000"]',
 '[{"name":"RFT Package","url":"https://www.tenders.gov.au/atm/show/ATM2024-006"}]',
 'https://www.tenders.gov.au/atm/show/ATM2024-006'),

-- NSW - ProcurePoint
('NSW-PP-2024-0891', 'NSW Health Electronic Medical Records System',
 'NSW Health seeks a comprehensive Electronic Medical Records (EMR) solution to be deployed across 220 public hospitals and health facilities statewide. The solution must support clinical documentation, medication management, pathology and radiology ordering, and patient flow management. Integration with existing HealtheNet infrastructure required.',
 'NSW Health', 'NSW', 25000000, 150000000,
 '2024-11-10', '2025-06-30', 'open',
 '["85120000","80111500","43232000"]',
 '[{"name":"RFT NSW Health EMR","url":"https://tenders.procurement.nsw.gov.au/show/NSW-PP-2024-0891"}]',
 'https://tenders.procurement.nsw.gov.au/show/NSW-PP-2024-0891'),

('NSW-PP-2024-0892', 'Sydney Metro West ICT Infrastructure',
 'Transport for NSW requires ICT infrastructure design and implementation for the Sydney Metro West project. Scope includes station communications systems, CCTV, passenger information displays, ticketing integration and operations control centre infrastructure. Must comply with NSW Government ICT Strategy and Transportation for NSW standards.',
 'Transport for NSW', 'NSW', 8000000, 35000000,
 '2024-10-25', '2025-02-14', 'open',
 '["43230000","43232000","43222500"]',
 '[{"name":"Project Brief","url":"https://tenders.procurement.nsw.gov.au/show/NSW-PP-2024-0892"}]',
 'https://tenders.procurement.nsw.gov.au/show/NSW-PP-2024-0892'),

('NSW-PP-2024-0893', 'Regional Roads Maintenance Services - Northern NSW',
 'NSW Department of Regional NSW seeks road maintenance contractors for Northern Region including New England, Northern Tablelands and Far North Coast. Services include routine maintenance, pothole repair, line marking, drainage maintenance and emergency response. Estimated 4-year contract.',
 'Department of Regional NSW', 'NSW', 15000000, 60000000,
 '2024-09-01', '2024-11-30', 'open',
 '["72100000","72101500","72102000"]',
 '[{"name":"Tender Brief","url":"https://tenders.procurement.nsw.gov.au/show/NSW-PP-2024-0893"}]',
 'https://tenders.procurement.nsw.gov.au/show/NSW-PP-2024-0893'),

('NSW-PP-2024-0894', 'Cybersecurity Managed Services - NSW Government Cluster',
 'Department of Customer Service (NSW) seeks a provider of Managed Security Operations Centre (SOC) services for the Customer Service cluster agencies. Services include 24/7 threat monitoring, SIEM management, vulnerability scanning, penetration testing and security awareness training. ISO 27001 and Essential 8 compliance mandatory.',
 'NSW Department of Customer Service', 'NSW', 3000000, 9000000,
 '2024-11-20', '2025-03-31', 'open',
 '["81111500","81111501","43232000"]',
 '[{"name":"RFT Documentation","url":"https://tenders.procurement.nsw.gov.au/show/NSW-PP-2024-0894"}]',
 'https://tenders.procurement.nsw.gov.au/show/NSW-PP-2024-0894'),

-- VIC - Tenders VIC
('VIC-T-2024-1201', 'Victorian Schools Digital Infrastructure Program',
 'Department of Education Victoria seeks providers to deliver digital infrastructure upgrades to 500 government schools across metropolitan and regional Victoria. Works include NBN/fibre connectivity upgrades, Wi-Fi infrastructure replacement, classroom display technology, and device management solutions.',
 'Department of Education Victoria', 'VIC', 20000000, 80000000,
 '2024-11-08', '2025-05-16', 'open',
 '["43230000","43232000","43222500"]',
 '[{"name":"EOI Documentation","url":"https://www.tenders.vic.gov.au/tender/show/VIC-T-2024-1201"}]',
 'https://www.tenders.vic.gov.au/tender/show/VIC-T-2024-1201'),

('VIC-T-2024-1202', 'Melbourne Metro Tunnel SCADA Systems',
 'Metro Tunnel Creative Precinct Partnership requires SCADA and industrial control systems for the Melbourne Metro Tunnel project. Scope covers tunnel ventilation control, emergency management systems, power distribution SCADA, and integration with existing Victorian rail network control infrastructure.',
 'Metro Tunnel Creative Precinct Partnership', 'VIC', 12000000, 45000000,
 '2024-10-14', '2025-01-24', 'open',
 '["43230000","39120000","43222500"]',
 '[{"name":"RFT Package","url":"https://www.tenders.vic.gov.au/tender/show/VIC-T-2024-1202"}]',
 'https://www.tenders.vic.gov.au/tender/show/VIC-T-2024-1202'),

('VIC-T-2024-1203', 'Health Analytics and Reporting Platform',
 'Department of Health Victoria requires a population health analytics and reporting platform to support evidence-based policy decisions. Platform must integrate data from multiple health datasets, support epidemiological modelling, generate automated reports for ministerial briefings, and provide self-service analytics for clinical researchers.',
 'Department of Health Victoria', 'VIC', 2000000, 7000000,
 '2024-11-25', '2025-04-11', 'open',
 '["80111500","43232000","85120000"]',
 '[{"name":"Statement of Requirements","url":"https://www.tenders.vic.gov.au/tender/show/VIC-T-2024-1203"}]',
 'https://www.tenders.vic.gov.au/tender/show/VIC-T-2024-1203'),

('VIC-T-2024-1204', 'Enterprise Resource Planning - Whole of Victorian Government',
 'Department of Treasury and Finance seeks to establish a panel for ERP advisory and implementation services to support Victorian Government agencies migrating to SAP S/4HANA. Services include readiness assessment, implementation support, data migration, change management and post go-live hypercare.',
 'Department of Treasury and Finance Victoria', 'VIC', 1000000, 15000000,
 '2024-10-30', '2025-02-07', 'open',
 '["80101500","80111500","81111500"]',
 '[{"name":"RFT ERP Services","url":"https://www.tenders.vic.gov.au/tender/show/VIC-T-2024-1204"}]',
 'https://www.tenders.vic.gov.au/tender/show/VIC-T-2024-1204'),

-- QLD
('QLD-QT-2024-0567', 'Queensland Health Digital Records Modernisation',
 'Queensland Health invites tenders for the digital health records modernisation program. Phase 1 covers replacement of legacy document management systems across 16 Hospital and Health Services with a cloud-native solution. Must be hosted within Australian data centres and comply with Queensland Government Information Security Policy.',
 'Queensland Health', 'QLD', 6000000, 22000000,
 '2024-11-12', '2025-03-21', 'open',
 '["85120000","43230000","80111500"]',
 '[{"name":"RFT QH Digital Records","url":"https://qtenders.epw.qld.gov.au/show/QLD-QT-2024-0567"}]',
 'https://qtenders.epw.qld.gov.au/show/QLD-QT-2024-0567'),

('QLD-QT-2024-0568', 'Brisbane Metro Bus ICT Systems',
 'Brisbane City Council requires ICT systems for the Brisbane Metro rapid transit network. Scope includes passenger information systems, real-time arrival prediction, mobile ticketing integration, CCTV and security systems, and operations control centre software.',
 'Brisbane City Council', 'QLD', 4000000, 14000000,
 '2024-10-18', '2025-01-10', 'open',
 '["43230000","43232000","43222500"]',
 '[{"name":"Project Brief","url":"https://qtenders.epw.qld.gov.au/show/QLD-QT-2024-0568"}]',
 'https://qtenders.epw.qld.gov.au/show/QLD-QT-2024-0568'),

('QLD-QT-2024-0569', 'Cybersecurity Advisory Services Panel - QLD Government',
 'Queensland Government Chief Information Office (QGCIO) seeks to establish a Cybersecurity Advisory Services Panel. Services include security architecture review, IRAP assessments, penetration testing, security strategy development and cyber uplift programs. Panel period 3 years with 2 one-year extension options.',
 'Queensland Government Chief Information Office', 'QLD', 500000, 5000000,
 '2024-11-01', '2025-02-28', 'open',
 '["81111500","81111501","81111502","80101500"]',
 '[{"name":"Panel Establishment Documents","url":"https://qtenders.epw.qld.gov.au/show/QLD-QT-2024-0569"}]',
 'https://qtenders.epw.qld.gov.au/show/QLD-QT-2024-0569'),

-- WA
('WA-MR-2024-0234', 'WA Health Telehealth Platform',
 'WA Country Health Service requires a telehealth and remote patient monitoring platform to improve healthcare access for regional and remote Western Australia. Platform must support video consultations, remote monitoring of vital signs, clinical decision support and integration with WA Health''s Patient Administration System.',
 'WA Country Health Service', 'WA', 3000000, 10000000,
 '2024-11-18', '2025-04-04', 'open',
 '["85120000","43232000","80111500"]',
 '[{"name":"RFT Telehealth Platform","url":"https://www.tenders.wa.gov.au/show/WA-MR-2024-0234"}]',
 'https://www.tenders.wa.gov.au/show/WA-MR-2024-0234'),

-- SA
('SA-GBX-2024-0445', 'SA Government Enterprise Architecture Review',
 'Department for Industry, Innovation and Science (SA) seeks an enterprise architecture review and future-state roadmap for the South Australian Government ICT landscape. Services include current-state assessment, stakeholder interviews, gap analysis, technology strategy development and implementation roadmap with business case support.',
 'Department for Industry, Innovation and Science SA', 'SA', 800000, 2500000,
 '2024-10-28', '2025-01-17', 'open',
 '["80101500","80111500","81111500"]',
 '[{"name":"Statement of Work","url":"https://www.tenders.sa.gov.au/show/SA-GBX-2024-0445"}]',
 'https://www.tenders.sa.gov.au/show/SA-GBX-2024-0445'),

-- ACT
('ACT-GT-2024-0178', 'ACT Government Digital Identity Framework Implementation',
 'ACT Digital, Data and Technology (ACTDDT) requires implementation services for the ACT Government Digital Identity Framework. Project includes identity proofing integration with myGovID, attribute exchange services, trust framework governance, developer portal, and agency onboarding support.',
 'ACT Digital, Data and Technology', 'ACT', 2000000, 6000000,
 '2024-11-22', '2025-03-07', 'open',
 '["81111500","43230000","80111500"]',
 '[{"name":"RFT Digital Identity","url":"https://www.act.gov.au/tenders/show/ACT-GT-2024-0178"}]',
 'https://www.act.gov.au/tenders/show/ACT-GT-2024-0178'),

-- Awarded
('ATM2023-099', 'Whole of Government Microsoft Licensing',
 'Department of Finance - Microsoft Enterprise Licensing Agreement for all Commonwealth entities. Awarded to Microsoft Australia Pty Ltd.',
 'Department of Finance', 'FED', 100000000, 500000000,
 '2023-01-01', '2023-06-30', 'awarded',
 '["43230000","43232000"]',
 '[]',
 'https://www.tenders.gov.au/cn/show/ATM2023-099');

-- Seed suppliers
INSERT INTO suppliers (abn, name, category_codes, certifications, pricing_data) VALUES
  ('12345678901', 'CloudSecure Technologies Pty Ltd',
   '["81111500","81111501","43230000"]',
   '["ISO27001","CREST","IRAP","ASD Essential 8 ML3"]',
   '{"day_rate_junior": 1200, "day_rate_senior": 1800, "day_rate_principal": 2500, "currency": "AUD"}'),

  ('23456789012', 'DataBridge Solutions Pty Ltd',
   '["80111500","43232000","43230000"]',
   '["ISO27001","ISO9001","CMMI Level 3"]',
   '{"day_rate_junior": 1100, "day_rate_senior": 1650, "day_rate_principal": 2200, "currency": "AUD"}'),

  ('34567890123', 'GovTech Consulting Group',
   '["80101500","80111500","81111500"]',
   '["ISO27001","IRAP","NV1 Cleared Staff"]',
   '{"day_rate_junior": 1300, "day_rate_senior": 2000, "day_rate_principal": 2800, "currency": "AUD"}'),

  ('45678901234', 'Nexus Infrastructure Pty Ltd',
   '["43230000","43232000","43222500"]',
   '["ISO27001","ISO9001","AS/NZS 4801"]',
   '{"day_rate_junior": 900, "day_rate_senior": 1400, "day_rate_principal": 1900, "currency": "AUD"}'),

  ('56789012345', 'HealthIT Partners Australia',
   '["85120000","43232000","80111500"]',
   '["ISO27001","HL7 FHIR","ISO13485"]',
   '{"day_rate_junior": 1200, "day_rate_senior": 1750, "day_rate_principal": 2400, "currency": "AUD"}')
ON CONFLICT (abn) DO NOTHING;

-- Seed demo bid pipeline
INSERT INTO bids (user_id, tender_id, stage, notes)
SELECT
  '00000000-0000-0000-0000-000000000001',
  t.id,
  s.stage,
  s.notes
FROM tenders t
JOIN (VALUES
  ('ATM2024-001', 'bidding', 'Strong fit - preparing solution architecture and pricing.'),
  ('ATM2024-002', 'qualifying', 'Need to verify CREST certification requirements with BD team.'),
  ('NSW-PP-2024-0894', 'spotted', 'High score - reviewing tender documents.'),
  ('QLD-QT-2024-0569', 'submitted', 'Submitted 15 Nov 2024. Awaiting evaluation outcome.'),
  ('ACT-GT-2024-0178', 'qualifying', 'Good fit for digital identity capability.')
) AS s(portal_id, stage, notes) ON t.portal_id = s.portal_id
ON CONFLICT (user_id, tender_id) DO NOTHING;

-- Seed tender scores for demo user
INSERT INTO tender_scores (tender_id, user_id, fit_score, category_score, value_score, compliance_score, geo_score, competitive_score, agency_score, win_probability, bid_recommendation, reasoning)
SELECT
  t.id,
  '00000000-0000-0000-0000-000000000001',
  s.fit_score, s.category_score, s.value_score, s.compliance_score, s.geo_score, s.competitive_score, s.agency_score, s.win_probability, s.bid_recommendation, s.reasoning
FROM tenders t
JOIN (VALUES
  ('ATM2024-001', 88, 92, 85, 90, 95, 75, 85, 72.5, 'bid', 'Excellent category alignment with cloud computing requirements. Company holds IRAP certification which is mandatory. Contract value within preferred range. Federal agency relationship is a strength. Recommend bid with a focus on PROTECTED workload differentiation.'),
  ('ATM2024-002', 82, 95, 78, 95, 90, 65, 80, 65.0, 'bid', 'Strong match on cybersecurity capabilities. CREST certification requirement is met. Competitive landscape includes large incumbents but niche expertise in ASD-level engagements is differentiating. Recommend bid.'),
  ('ATM2024-003', 75, 80, 82, 70, 85, 70, 72, 55.0, 'maybe', 'Good alignment with digital transformation advisory capabilities. Contract value is attractive. Competition will be intense with big 4 consulting firms. Recommend consortium approach with complementary partner to strengthen bid.'),
  ('NSW-PP-2024-0894', 84, 90, 80, 88, 78, 88, 82, 68.0, 'bid', 'Excellent fit for managed SOC services. NSW geographic presence is a strength. Essential 8 compliance requirement is met. Value range aligns well with company capacity. Recommend strong bid with references from similar NSW agencies.'),
  ('QLD-QT-2024-0569', 79, 85, 75, 85, 80, 75, 78, 60.0, 'bid', 'Good match for cybersecurity panel. IRAP experience is highly relevant. Panel arrangements reduce bid cost. Queensland presence needed - consider partnering with local firm.')
) AS s(portal_id, fit_score, category_score, value_score, compliance_score, geo_score, competitive_score, agency_score, win_probability, bid_recommendation, reasoning)
ON t.portal_id = s.portal_id
ON CONFLICT (tender_id, user_id) DO NOTHING;

-- Seed reports
INSERT INTO reports (user_id, report_type, title, content) VALUES
  ('00000000-0000-0000-0000-000000000001', 'market_analysis',
   'Q4 2024 Federal ICT Market Analysis',
   '# Q4 2024 Federal ICT Market Analysis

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
| Data & Analytics | 2 | $20M |

## Recommendations

1. Prioritise Cloud Panel submission - high win probability
2. Pursue ASD cyber response contract as differentiating reference
3. Monitor Services Australia pipeline for Phase 2 opportunities
'),

  ('00000000-0000-0000-0000-000000000001', 'bid_analysis',
   'AusTender Cloud Panel - Bid/No-Bid Analysis',
   '# Bid/No-Bid Analysis: Whole of Government Cloud Computing Services Panel

**Tender:** ATM2024-001
**Agency:** Department of Finance
**Value:** $500K - $50M
**Close Date:** 15 January 2025

## Recommendation: BID ✓

### Scoring Summary

| Dimension | Score | Weight | Weighted |
|-----------|-------|--------|---------|
| Category Fit | 92 | 30% | 27.6 |
| Value Alignment | 85 | 20% | 17.0 |
| Compliance | 90 | 20% | 18.0 |
| Geography | 95 | 10% | 9.5 |
| Competitive Position | 75 | 10% | 7.5 |
| Agency Relationship | 85 | 10% | 8.5 |
| **Overall** | **88** | | |

### Strengths
- Current IRAP Protected certification directly meets mandatory requirement
- Existing WofG panel participation demonstrates compliance track record
- Cloud migration experience with 3 Commonwealth agencies

### Risks
- Large incumbents (AWS, Microsoft, Salesforce) dominate cloud panel
- Resource availability for panel obligations needs confirmation

### Action Items
- [ ] Confirm IRAP certificate validity dates
- [ ] Identify 3 Commonwealth cloud references
- [ ] Prepare PROTECTED workload case studies
- [ ] Submit EOI by 22 December 2024
');
