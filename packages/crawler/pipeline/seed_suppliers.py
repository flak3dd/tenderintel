"""Seed supplier/contractor data from public knowledge."""
import psycopg2, uuid, json, os, sys
sys.path.insert(0, os.path.join(os.path.dirname(__file__), '..'))
from dotenv import load_dotenv
load_dotenv(os.path.join(os.path.dirname(__file__), '../../../.env'))

DATABASE_URL = os.environ.get('DATABASE_URL', 'postgresql://tenderintel:tenderintel@localhost:5432/tenderintel')

SUPPLIERS = [
    {
        'abn': '83 914 942 957',
        'name': 'Accenture Australia Pty Ltd',
        'category_codes': ['80101500', '81111810', '80110000', '81112100'],
        'certifications': ['ISO 27001', 'IRAP', 'ASD Essential 8'],
        'pricing_data': {
            'senior_consultant_day': 2800,
            'principal_day': 3500,
            'graduate_day': 900,
            'day_rate_junior': 900,
            'day_rate_senior': 2800,
            'day_rate_principal': 3500,
            'currency': 'AUD',
            'specialties': ['Digital transformation', 'Cloud migration', 'ERP', 'AI/ML']
        },
        'capabilities': 'Large-scale government digital transformation, SAP/Oracle ERP implementations, cloud migration, AI/ML platforms, cybersecurity consulting. Strong federal government presence with major whole-of-government panel appointments.',
    },
    {
        'abn': '75 008 476 539',
        'name': 'Deloitte Touche Tohmatsu',
        'category_codes': ['80101500', '81111810', '80111500', '80141600'],
        'certifications': ['ISO 27001', 'IRAP'],
        'pricing_data': {
            'senior_consultant_day': 2600,
            'principal_day': 3200,
            'graduate_day': 950,
            'day_rate_junior': 950,
            'day_rate_senior': 2600,
            'day_rate_principal': 3200,
            'currency': 'AUD',
            'specialties': ['Strategy consulting', 'Technology advisory', 'Audit', 'Risk']
        },
        'capabilities': 'Strategy, technology advisory, digital government, data analytics, risk management, audit. Significant federal and state government portfolio.',
    },
    {
        'abn': '99 124 588 661',
        'name': 'DXC Technology Australia Pty Ltd',
        'category_codes': ['43230000', '81111810', '81111500', '43232000'],
        'certifications': ['ISO 27001', 'IRAP', 'ISO 9001', 'DISP'],
        'pricing_data': {
            'managed_services_monthly': 180000,
            'senior_engineer_day': 1900,
            'day_rate_junior': 800,
            'day_rate_senior': 1900,
            'day_rate_principal': 2500,
            'currency': 'AUD',
            'specialties': ['Managed IT services', 'Legacy modernisation', 'Cloud', 'ERP']
        },
        'capabilities': 'IT managed services, legacy system modernisation, cloud hosting, ERP (SAP, Oracle), service desk. Major government outsourcing contracts.',
    },
    {
        'abn': '58 615 243 649',
        'name': 'Leidos Australia Pty Ltd',
        'category_codes': ['43230000', '81111500', '95101500', '81112100'],
        'certifications': ['DISP', 'ISO 27001', 'ISO 9001', 'CMMI Level 3'],
        'pricing_data': {
            'senior_engineer_day': 2100,
            'program_manager_day': 2400,
            'day_rate_junior': 900,
            'day_rate_senior': 2100,
            'day_rate_principal': 2700,
            'currency': 'AUD',
            'specialties': ['Defence ICT', 'Intelligence systems', 'Engineering', 'Analytics']
        },
        'capabilities': 'Defence and national security ICT, intelligence systems, data analytics, engineering services. Cleared staff at all levels including Top Secret.',
    },
    {
        'abn': '74 003 621 818',
        'name': 'IBM Australia Ltd',
        'category_codes': ['43230000', '81111810', '81111500', '43232000'],
        'certifications': ['ISO 27001', 'IRAP', 'ISO 9001'],
        'pricing_data': {
            'consulting_day': 2500,
            'managed_services_monthly': 200000,
            'day_rate_junior': 850,
            'day_rate_senior': 2500,
            'day_rate_principal': 3200,
            'currency': 'AUD',
            'specialties': ['Cloud (IBM Cloud)', 'AI/Watson', 'Security', 'Mainframe']
        },
        'capabilities': 'Cloud infrastructure, AI and analytics, cybersecurity, mainframe modernisation, managed services. Longstanding government relationships.',
    },
    {
        'abn': '93 076 175 453',
        'name': 'Datacom Systems (AU) Pty Ltd',
        'category_codes': ['43230000', '81111810', '81111500'],
        'certifications': ['ISO 27001', 'ISO 9001', 'Microsoft Gold'],
        'pricing_data': {
            'managed_services_monthly': 120000,
            'senior_engineer_day': 1850,
            'day_rate_junior': 750,
            'day_rate_senior': 1850,
            'day_rate_principal': 2300,
            'currency': 'AUD',
            'specialties': ['Cloud (AWS, Azure)', 'Managed IT', 'Service desk', 'Consulting']
        },
        'capabilities': 'Cloud infrastructure (AWS/Azure), managed IT services, service desk, Microsoft 365, consulting. Mid-market government focus.',
    },
    {
        'abn': '57 100 560 013',
        'name': 'NTT Australia Pty Ltd',
        'category_codes': ['43230000', '81111500', '83101500'],
        'certifications': ['ISO 27001', 'ISO 9001'],
        'pricing_data': {
            'managed_services_monthly': 150000,
            'network_solution_day': 1700,
            'day_rate_junior': 700,
            'day_rate_senior': 1700,
            'day_rate_principal': 2200,
            'currency': 'AUD',
            'specialties': ['Network', 'Cloud', 'Cybersecurity', 'Managed services']
        },
        'capabilities': 'Managed network services, cloud connectivity, cybersecurity operations, unified communications.',
    },
    {
        'abn': '26 008 607 989',
        'name': 'KPMG Australia',
        'category_codes': ['80101500', '80111500', '81111810', '80141600'],
        'certifications': ['ISO 27001'],
        'pricing_data': {
            'senior_consultant_day': 2400,
            'director_day': 3000,
            'day_rate_junior': 900,
            'day_rate_senior': 2400,
            'day_rate_principal': 3000,
            'currency': 'AUD',
            'specialties': ['Advisory', 'Audit', 'Tax', 'Technology risk']
        },
        'capabilities': 'Management consulting, technology advisory, risk and compliance, digital transformation, audit.',
    },
    {
        'abn': '51 192 786 709',
        'name': 'PwC Australia',
        'category_codes': ['80101500', '80111500', '81111810', '80141600'],
        'certifications': ['ISO 27001'],
        'pricing_data': {
            'senior_consultant_day': 2500,
            'director_day': 3100,
            'day_rate_junior': 950,
            'day_rate_senior': 2500,
            'day_rate_principal': 3100,
            'currency': 'AUD',
            'specialties': ['Digital', 'Cloud', 'Deals advisory', 'Workforce transformation']
        },
        'capabilities': 'Digital transformation, cloud strategy, workforce, deals advisory, audit. Strong federal government advisory practice.',
    },
    {
        'abn': '12 004 044 937',
        'name': 'Fujitsu Australia Limited',
        'category_codes': ['43230000', '81111810', '81111500', '43232000'],
        'certifications': ['ISO 27001', 'IRAP', 'ISO 9001'],
        'pricing_data': {
            'managed_services_monthly': 160000,
            'senior_engineer_day': 1800,
            'day_rate_junior': 750,
            'day_rate_senior': 1800,
            'day_rate_principal': 2400,
            'currency': 'AUD',
            'specialties': ['IT outsourcing', 'Cloud', 'End user computing', 'Service desk']
        },
        'capabilities': 'IT outsourcing, cloud migration, data centre, end user computing, service desk. Major government managed services provider.',
    },
    {
        'abn': '31 004 235 463',
        'name': 'Ventia Services Group',
        'category_codes': ['72100000', '72101500', '72102000', '81141600'],
        'certifications': ['ISO 9001', 'ISO 14001', 'ISO 45001'],
        'pricing_data': {
            'construction_sqm': 850,
            'maintenance_annual': 450000,
            'day_rate_junior': 600,
            'day_rate_senior': 1200,
            'day_rate_principal': 1800,
            'currency': 'AUD',
            'specialties': ['Building construction', 'Facilities management', 'Civil works', 'Defence infrastructure']
        },
        'capabilities': 'Building construction, civil works, facilities management, Defence estate maintenance. Major government infrastructure contractor.',
    },
    {
        'abn': '11 120 612 541',
        'name': 'Lendlease Building Pty Ltd',
        'category_codes': ['72100000', '72101500', '72102000'],
        'certifications': ['ISO 9001', 'ISO 14001', 'ISO 45001'],
        'pricing_data': {
            'construction_sqm': 1200,
            'project_management_pct': 8,
            'day_rate_junior': 700,
            'day_rate_senior': 1500,
            'day_rate_principal': 2200,
            'currency': 'AUD',
            'specialties': ['Commercial construction', 'Defence construction', 'Major projects']
        },
        'capabilities': 'Major building construction, commercial and government facilities, project management.',
    },
    {
        'abn': '42 096 670 965',
        'name': 'Palo Alto Networks Australia Pty Ltd',
        'category_codes': ['81111500', '81111507', '43232600'],
        'certifications': ['ISO 27001', 'IRAP'],
        'pricing_data': {
            'soc_retainer_monthly': 55000,
            'endpoint_per_month': 22,
            'day_rate_junior': 900,
            'day_rate_senior': 2200,
            'day_rate_principal': 3000,
            'currency': 'AUD',
            'specialties': ['SIEM', 'MDR', 'Zero Trust', 'Firewall', 'SOC']
        },
        'capabilities': 'Managed Detection & Response (MDR), SIEM/SOAR, zero-trust architecture, next-gen firewall. IRAP-assessed for government environments.',
    },
    {
        'abn': '98 000 835 566',
        'name': 'Oracle Corporation Australia Pty Ltd',
        'category_codes': ['43230000', '43231500', '81111810'],
        'certifications': ['ISO 27001', 'ISO 9001'],
        'pricing_data': {
            'cloud_monthly': 80000,
            'consulting_day': 2200,
            'day_rate_junior': 850,
            'day_rate_senior': 2200,
            'day_rate_principal': 2900,
            'currency': 'AUD',
            'specialties': ['Database', 'ERP (Oracle Cloud)', 'HCM', 'Cloud infrastructure']
        },
        'capabilities': 'Oracle Cloud ERP/HCM/CX, database, Oracle Cloud Infrastructure (OCI). Major government ERP and database vendor.',
    },
    {
        'abn': '29 130 023 891',
        'name': 'Amazon Web Services Australia Pty Ltd',
        'category_codes': ['43230000', '43231500', '81111810'],
        'certifications': ['ISO 27001', 'IRAP', 'FedRAMP equivalent'],
        'pricing_data': {
            'cloud_monthly': 50000,
            'professional_services_day': 2000,
            'day_rate_junior': 800,
            'day_rate_senior': 2000,
            'day_rate_principal': 2700,
            'currency': 'AUD',
            'specialties': ['Cloud IaaS/PaaS', 'Data analytics', 'AI/ML', 'Security']
        },
        'capabilities': 'AWS cloud infrastructure, data lakes, AI/ML platforms, security services. IRAP-assessed at PROTECTED level.',
    },
]


def seed():
    conn = psycopg2.connect(DATABASE_URL)
    cur = conn.cursor()

    # Ensure capabilities column exists
    cur.execute("""
        ALTER TABLE suppliers ADD COLUMN IF NOT EXISTS capabilities TEXT DEFAULT '';
    """)
    conn.commit()

    inserted = 0
    updated = 0
    for s in SUPPLIERS:
        cur.execute('SELECT id FROM suppliers WHERE abn = %s', (s['abn'],))
        existing = cur.fetchone()
        if existing:
            cur.execute('''
                UPDATE suppliers SET
                    name = %s, category_codes = %s::jsonb, certifications = %s::jsonb,
                    pricing_data = %s, capabilities = %s
                WHERE abn = %s
            ''', (
                s['name'],
                json.dumps(s['category_codes']),
                json.dumps(s['certifications']),
                json.dumps(s['pricing_data']),
                s.get('capabilities', ''),
                s['abn'],
            ))
            updated += 1
        else:
            supplier_id = str(uuid.uuid4())
            cur.execute('''
                INSERT INTO suppliers (id, abn, name, category_codes, certifications, pricing_data, capabilities)
                VALUES (%s, %s, %s, %s::jsonb, %s::jsonb, %s, %s)
            ''', (
                supplier_id,
                s['abn'],
                s['name'],
                json.dumps(s['category_codes']),
                json.dumps(s['certifications']),
                json.dumps(s['pricing_data']),
                s.get('capabilities', ''),
            ))
            inserted += 1

    conn.commit()
    cur.close()
    conn.close()
    print(f"Suppliers seeded: {inserted} inserted, {updated} updated")


if __name__ == '__main__':
    seed()
