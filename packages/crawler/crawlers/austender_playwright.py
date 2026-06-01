"""
AusTender live crawler using Playwright.
Scrapes https://www.tenders.gov.au/atm (public, no login required).
"""
from __future__ import annotations
import json, logging, time, re
from datetime import datetime
from playwright.sync_api import sync_playwright, TimeoutError as PWTimeout

logger = logging.getLogger(__name__)

BASE_URL = "https://www.tenders.gov.au"
ATM_LIST_URL = f"{BASE_URL}/atm"

def parse_value(text):
    """Parse value strings like '$500,000 to $2,000,000' or '$1.5M'."""
    if not text:
        return None, None
    text = text.replace(',', '').replace('$', '').strip()
    m_range = re.search(r'([\d.]+)\s*(?:million|M)?\s*to\s*([\d.]+)\s*(?:million|M)?', text, re.I)
    if m_range:
        seg = text[m_range.start():m_range.end()].upper()
        factor = 1_000_000 if 'M' in seg or 'MILLION' in text.lower() else 1
        lo = float(m_range.group(1)) * factor
        hi = float(m_range.group(2)) * factor
        return lo, hi
    m_single = re.search(r'([\d.]+)\s*(million|M|k|K)?', text, re.I)
    if m_single:
        v = float(m_single.group(1))
        suffix = (m_single.group(2) or '').upper()
        if suffix in ('M', 'MILLION'):
            v *= 1_000_000
        elif suffix == 'K':
            v *= 1_000
        return v, v
    return None, None

def parse_date(text):
    """Parse date strings to YYYY-MM-DD."""
    if not text:
        return ''
    text = text.strip()
    # Handle "2-Jun-2026 12:00 pm (ACT Local Time)" style
    m = re.search(r'(\d{1,2})[- ]([A-Za-z]{3})[- ](\d{4})', text)
    if m:
        try:
            return datetime.strptime(f"{m.group(1)} {m.group(2)} {m.group(3)}", '%d %b %Y').strftime('%Y-%m-%d')
        except ValueError:
            pass
    for fmt in ('%d/%m/%Y', '%d %b %Y', '%d %B %Y', '%Y-%m-%d', '%d-%m-%Y'):
        try:
            return datetime.strptime(text, fmt).strftime('%Y-%m-%d')
        except ValueError:
            continue
    m2 = re.search(r'(\d{1,2})[/-](\d{1,2})[/-](\d{2,4})', text)
    if m2:
        d, mo, y = m2.groups()
        if len(y) == 2:
            y = '20' + y
        try:
            return datetime.strptime(f"{d}/{mo}/{y}", '%d/%m/%Y').strftime('%Y-%m-%d')
        except Exception:
            pass
    return text[:10] if len(text) >= 10 else text

def _parse_records_from_text(body_text):
    """
    Parse ATM records from the page text.
    The page renders blocks like:
        Title
        ATM ID: S-EST10723
        Close Date & Time: 2-Jun-2026 12:00 pm (ACT Local Time)
        Agency: Department of Defence - DSRG
        Category: Building construction...
        Description: ...
    """
    tenders = []
    # Split on "ATM ID:" markers
    sections = re.split(r'\nATM ID:\n', body_text)
    if len(sections) < 2:
        # Try alternate format
        sections = re.split(r'ATM ID:', body_text)

    for i, section in enumerate(sections[1:], 1):  # skip intro
        lines = [l.strip() for l in section.split('\n') if l.strip()]
        if not lines:
            continue

        atm_id = lines[0].strip()
        if not atm_id or len(atm_id) > 50:
            continue

        # title is the last non-empty line of the previous section
        prev_section = sections[i - 1]
        prev_lines = [l.strip() for l in prev_section.split('\n') if l.strip()]
        title = prev_lines[-1] if prev_lines else atm_id

        # Skip navigation/header lines
        if title in ('Sort', 'Search', 'Full Details', 'Search Results', 'Subscribe to Feeds'):
            continue
        if len(title) < 3 or title.lower().startswith('showing '):
            continue

        # Extract fields — labels and values are on separate lines
        close_date = ''
        agency = 'Commonwealth of Australia'
        category = ''
        description = ''
        guid = None

        i2 = 1
        while i2 < len(lines):
            line = lines[i2]
            if line == 'Close Date & Time:' and i2 + 1 < len(lines):
                close_date = parse_date(lines[i2 + 1])
                i2 += 2
            elif line == 'Agency:' and i2 + 1 < len(lines):
                agency = lines[i2 + 1][:200]
                i2 += 2
            elif line == 'Category:' and i2 + 1 < len(lines):
                category = lines[i2 + 1]
                i2 += 2
            elif line == 'Description:' and i2 + 1 < len(lines):
                description = lines[i2 + 1]
                i2 += 2
            elif line.startswith('Last Updated:'):
                break
            else:
                i2 += 1

        if not description:
            description = title

        tenders.append({
            'portal_id': f"ATM-{atm_id}",
            'title': title[:500],
            'description': description[:5000],
            'agency': agency,
            'state': 'FED',
            'value_min': None,
            'value_max': None,
            'publish_date': datetime.utcnow().strftime('%Y-%m-%d'),
            'close_date': close_date,
            'status': 'open',
            'categories': json.dumps([category] if category else []),
            'documents': json.dumps([]),
            'raw_url': f"https://www.tenders.gov.au/atm?atmId={atm_id}",
            '_atm_id_raw': atm_id,  # used to build detail URL
            '_guid': guid,
        })

    return tenders

def _scrape_atm_page(page):
    """Scrape ATM listings from the rendered HTML using DOM selectors."""
    tenders = []
    try:
        page.wait_for_selector('.basic-search-results-list, .search-results, #search-results, dl, .atm-result', timeout=5000)
    except Exception:
        pass

    # Also try to extract GUIDs from anchor hrefs on the page
    guid_map = {}
    try:
        links = page.query_selector_all('a[href*="/Atm/Show/"]')
        for link in links:
            href = link.get_attribute('href') or ''
            m = re.search(r'/Atm/Show/([a-f0-9-]{36})', href, re.I)
            if m:
                guid = m.group(1)
                # Try to find nearby ATM ID text
                text = link.inner_text().strip()
                if text:
                    guid_map[text] = guid
    except Exception as e:
        logger.debug(f"GUID extraction error: {e}")

    body_text = page.inner_text('body')
    tenders = _parse_records_from_text(body_text)

    # Attach GUIDs and build proper detail URLs
    for t in tenders:
        raw_id = t.pop('_atm_id_raw', '')
        guid = t.pop('_guid', None)
        # Try to find guid from the page links
        if not guid:
            guid = guid_map.get(raw_id)
        if guid:
            t['raw_url'] = f"{BASE_URL}/Atm/Show/{guid}"
            t['_guid'] = guid
        else:
            t['_guid'] = None

    if tenders:
        logger.info(f"Scraped {len(tenders)} ATM records from page text")
    else:
        # Fallback: try DOM approach
        logger.warning("Text parsing yielded 0 results, trying DOM approach")
        # Look for each ATM block - the page uses a definition list or similar
        items = page.query_selector_all('li, .result-item, .atm-item, article')
        logger.info(f"DOM fallback found {len(items)} items")
        for item in items:
            try:
                text = item.inner_text()
                if 'ATM ID:' not in text:
                    continue
                m = re.search(r'ATM ID:\s*([\w-]+)', text)
                if not m:
                    continue
                atm_id = m.group(1)
                lines = [l.strip() for l in text.split('\n') if l.strip()]
                title = lines[0] if lines else atm_id
                close_date_m = re.search(r'Close Date.*?:\s*(.+?)(?:\n|$)', text)
                agency_m = re.search(r'Agency:\s*(.+?)(?:\n|$)', text)
                cat_m = re.search(r'Category:\s*(.+?)(?:\n|$)', text)
                tenders.append({
                    'portal_id': f"ATM-{atm_id}",
                    'title': title[:500],
                    'description': text[:2000],
                    'agency': agency_m.group(1).strip()[:200] if agency_m else 'Commonwealth of Australia',
                    'state': 'FED',
                    'value_min': None,
                    'value_max': None,
                    'publish_date': datetime.utcnow().strftime('%Y-%m-%d'),
                    'close_date': parse_date(close_date_m.group(1)) if close_date_m else '',
                    'status': 'open',
                    'categories': json.dumps([cat_m.group(1).strip()] if cat_m else []),
                    'documents': json.dumps([]),
                    'raw_url': f"https://www.tenders.gov.au/atm?atmId={atm_id}",
                    '_guid': None,
                })
            except Exception as e:
                logger.debug(f"DOM parse error: {e}")

    return tenders


def crawl_tender_detail(page, url: str) -> dict:
    """Visit a single tender detail page and extract all fields."""
    try:
        page.goto(url, wait_until='networkidle', timeout=20000)
        page.wait_for_timeout(1000)
    except Exception as e:
        logger.warning(f"Detail page load error for {url}: {e}")
        return {}

    text = page.inner_text('body')

    def extract_field(label: str, text: str, multiline: bool = False) -> str:
        """Extract a field value following a label on the next line."""
        # Pattern: label on its own line, value on next line(s)
        escaped = re.escape(label)
        if multiline:
            # Grab everything until the next known label or end
            pattern = rf'{escaped}\s*\n([\s\S]*?)(?=\n(?:ATM ID|Agency|Category|Close Date|Publish Date|Location|ATM Type|Multi Agency|Panel Arrangement|Multi-stage|Description|Other Instructions|Conditions for Participation|Timeframe for Delivery|Address for Lodgement|Contact Details|Addenda|Documents)[\s:]*\n|$)'
        else:
            pattern = rf'{escaped}\s*\n([^\n]+)'
        m = re.search(pattern, text, re.IGNORECASE)
        if m:
            return m.group(1).strip()
        # Also try inline colon format: "Label: value"
        pattern2 = rf'{escaped}[:\s]+([^\n]+)'
        m2 = re.search(pattern2, text, re.IGNORECASE)
        return m2.group(1).strip() if m2 else ''

    # Extract structured fields
    atm_id = extract_field('ATM ID', text)
    agency = extract_field('Agency', text)
    category_raw = extract_field('Category', text)
    close_date_raw = extract_field('Close Date & Time', text)
    publish_date_raw = extract_field('Publish Date', text)
    location = extract_field('Location', text)
    atm_type = extract_field('ATM Type', text)
    multi_agency = extract_field('Multi Agency Access', text)
    panel_arrangement = extract_field('Panel Arrangement', text)
    multi_stage = extract_field('Multi-stage', text)

    # Multiline fields
    description = extract_field('Description', text, multiline=True)
    other_instructions = extract_field('Other Instructions', text, multiline=True)
    conditions = extract_field('Conditions for Participation', text, multiline=True)
    timeframe = extract_field('Timeframe for Delivery', text, multiline=True)
    address = extract_field('Address for Lodgement', text, multiline=True)
    addenda = extract_field('Addenda Available', text)

    # Contact details — try to find email
    contact_block = extract_field('Contact Details', text, multiline=True)
    contact_name = ''
    contact_email = ''
    if contact_block:
        email_m = re.search(r'[\w.+-]+@[\w.-]+\.[a-zA-Z]{2,}', contact_block)
        contact_email = email_m.group(0) if email_m else ''
        # Name is typically the first line of contact block
        name_lines = [l.strip() for l in contact_block.split('\n') if l.strip()]
        if name_lines:
            contact_name = name_lines[0]

    # Parse UNSPSC code and name from category_raw like "72100000 - Building construction..."
    unspsc_code = ''
    unspsc_name = ''
    if category_raw:
        cat_m = re.match(r'(\d{8})\s*[-–]\s*(.*)', category_raw)
        if cat_m:
            unspsc_code = cat_m.group(1)
            unspsc_name = cat_m.group(2).strip()
        else:
            unspsc_name = category_raw

    # Try to get title from page heading
    title = ''
    try:
        h1 = page.query_selector('h1, h2, .tender-title, .atm-title')
        if h1:
            title = h1.inner_text().strip()
    except Exception:
        pass

    return {
        'atm_id': atm_id,
        'title': title,
        'agency': agency,
        'category_raw': category_raw,
        'unspsc_code': unspsc_code,
        'unspsc_name': unspsc_name,
        'close_date': parse_date(close_date_raw),
        'publish_date': parse_date(publish_date_raw),
        'location': location,
        'atm_type': atm_type,
        'multi_agency': multi_agency,
        'panel_arrangement': panel_arrangement,
        'multi_stage': multi_stage,
        'description': description,
        'other_instructions': other_instructions,
        'conditions_for_participation': conditions,
        'timeframe_for_delivery': timeframe,
        'address_for_lodgement': address,
        'addenda_available': addenda,
        'contact_name': contact_name,
        'contact_email': contact_email,
        'raw_url': url,
    }


def crawl_austender(max_pages=10, headless=True, fetch_details=False):
    """
    Crawl AusTender open ATMs using a real browser.
    Returns list of tender dicts ready for DB insertion.

    Args:
        max_pages: Maximum number of list pages to scrape
        headless: Run browser headless
        fetch_details: If True, visit each tender detail page for full data
    """
    tenders = []
    existing_ids = set()

    with sync_playwright() as p:
        browser = p.chromium.launch(headless=headless)
        context = browser.new_context(
            user_agent='Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36',
            viewport={'width': 1280, 'height': 800},
            locale='en-AU',
        )
        page = context.new_page()

        try:
            logger.info(f"Loading {ATM_LIST_URL}")
            page.goto(ATM_LIST_URL, wait_until='networkidle', timeout=30000)
            page.wait_for_timeout(2000)

            current_page = 1
            while current_page <= max_pages:
                logger.info(f"Scraping page {current_page}")
                page_tenders = _scrape_atm_page(page)

                new_count = 0
                for t in page_tenders:
                    if t['portal_id'] not in existing_ids:
                        tenders.append(t)
                        existing_ids.add(t['portal_id'])
                        new_count += 1

                logger.info(f"Page {current_page}: {len(page_tenders)} found, {new_count} new")

                if new_count == 0:
                    break

                # Find and click the "Next" page link
                next_link = page.query_selector('a:has-text("Next"), [rel="next"], .next a, a[title="Next page"]')
                if not next_link:
                    # Try the pagination links
                    pagination = page.query_selector_all('.pagination a, nav a')
                    next_link = None
                    for a in pagination:
                        txt = (a.inner_text() or '').strip()
                        if txt == 'Next' or txt == '>':
                            next_link = a
                            break

                if not next_link:
                    logger.info("No next page link found — stopping pagination")
                    break

                next_link.click()
                page.wait_for_load_state('networkidle')
                page.wait_for_timeout(1500)
                current_page += 1
                time.sleep(1.0)  # respectful crawl delay

            # Optionally fetch detail pages
            if fetch_details and tenders:
                logger.info(f"Fetching detail pages for {len(tenders)} tenders...")
                detail_page = context.new_page()
                enriched = 0
                for t in tenders:
                    detail_url = t.get('raw_url', '')
                    # Only visit if the URL is a proper detail URL (has GUID) or has ATM ID we can use
                    if not detail_url:
                        continue

                    # If URL is the list search URL, try building detail URL
                    if '/Atm/Show/' not in detail_url:
                        # Skip — we don't have the GUID from list page
                        # Try to extract GUID from page links
                        guid = t.get('_guid')
                        if guid:
                            detail_url = f"{BASE_URL}/Atm/Show/{guid}"
                        else:
                            logger.debug(f"No detail URL for {t['portal_id']}, skipping")
                            continue

                    logger.info(f"Fetching detail: {t['portal_id']} — {detail_url}")
                    detail = crawl_tender_detail(detail_page, detail_url)
                    if detail:
                        # Merge detail data into the tender record
                        if detail.get('description'):
                            t['description'] = detail['description'][:5000]
                        if detail.get('title') and len(detail['title']) > len(t.get('title', '')):
                            t['title'] = detail['title'][:500]
                        if detail.get('agency'):
                            t['agency'] = detail['agency'][:200]
                        if detail.get('close_date'):
                            t['close_date'] = detail['close_date']
                        if detail.get('publish_date'):
                            t['publish_date'] = detail['publish_date']
                        if detail.get('unspsc_code'):
                            t['categories'] = json.dumps([detail['unspsc_code']])

                        # Store detail fields in a details dict
                        t['details'] = {
                            'atm_type': detail.get('atm_type', ''),
                            'location': detail.get('location', ''),
                            'unspsc_code': detail.get('unspsc_code', ''),
                            'unspsc_name': detail.get('unspsc_name', ''),
                            'category_raw': detail.get('category_raw', ''),
                            'conditions_for_participation': detail.get('conditions_for_participation', ''),
                            'timeframe_for_delivery': detail.get('timeframe_for_delivery', ''),
                            'other_instructions': detail.get('other_instructions', ''),
                            'address_for_lodgement': detail.get('address_for_lodgement', ''),
                            'contact_name': detail.get('contact_name', ''),
                            'contact_email': detail.get('contact_email', ''),
                            'multi_agency': detail.get('multi_agency', ''),
                            'panel_arrangement': detail.get('panel_arrangement', ''),
                            'multi_stage': detail.get('multi_stage', ''),
                            'addenda_available': detail.get('addenda_available', ''),
                            'publish_date': detail.get('publish_date', ''),
                        }
                        enriched += 1
                    time.sleep(0.8)

                detail_page.close()
                logger.info(f"Detail enrichment complete: {enriched}/{len(tenders)} tenders enriched")

        except PWTimeout:
            logger.error("Timeout loading AusTender — site may be slow")
        except Exception as e:
            logger.error(f"Crawler error: {e}", exc_info=True)
        finally:
            browser.close()

    # Clean up internal-only fields
    for t in tenders:
        t.pop('_guid', None)

    logger.info(f"AusTender crawl complete: {len(tenders)} tenders")
    return tenders
