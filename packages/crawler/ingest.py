#!/usr/bin/env python3
"""
TenderIntel AU — Live Data Ingestion Runner

Usage:
    python ingest.py              # Run all crawlers and sync to DB
    python ingest.py --clear      # Clear all data first, then ingest
    python ingest.py --stats      # Show DB stats
    python ingest.py --dry-run    # Crawl but don't write to DB
    python ingest.py --detail     # Also fetch full detail page for each tender
    python ingest.py --detail --max-pages 3  # 3 list pages with details
"""
import argparse, logging, sys, os
sys.path.insert(0, os.path.dirname(__file__))

from dotenv import load_dotenv
load_dotenv(os.path.join(os.path.dirname(__file__), '../../.env'))

logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s [%(levelname)s] %(name)s: %(message)s',
    datefmt='%Y-%m-%d %H:%M:%S',
)
logger = logging.getLogger('ingest')

def run():
    parser = argparse.ArgumentParser(description='TenderIntel AU data ingest')
    parser.add_argument('--clear', action='store_true', help='Clear all data before ingesting')
    parser.add_argument('--stats', action='store_true', help='Show DB stats and exit')
    parser.add_argument('--dry-run', action='store_true', help='Crawl only, no DB write')
    parser.add_argument('--detail', action='store_true', help='Fetch full detail page for each tender')
    parser.add_argument('--max-pages', type=int, default=10, help='Max pages to crawl per portal')
    args = parser.parse_args()

    import importlib.util, os as _os
    _spec = importlib.util.spec_from_file_location(
        "db_sync",
        _os.path.join(_os.path.dirname(__file__), "pipeline", "db_sync.py")
    )
    _mod = importlib.util.module_from_spec(_spec)
    _spec.loader.exec_module(_mod)
    clear_all_data = _mod.clear_all_data
    get_stats = _mod.get_stats
    upsert_tenders = _mod.upsert_tenders

    if args.stats:
        stats = get_stats()
        print('\nDB Stats:')
        for k, v in stats.items():
            print(f'  {k}: {v}')
        return

    if args.clear:
        logger.info('Clearing all data...')
        if clear_all_data():
            logger.info('Data cleared')
        else:
            logger.error('Clear failed (DB may not be running)')

    # --- Run crawlers ---
    all_tenders = []

    # 1. AusTender (Federal)
    logger.info('=== Crawling AusTender (Federal) ===')
    if args.detail:
        logger.info('Detail mode enabled — will visit each tender detail page')
    try:
        from crawlers.austender_playwright import crawl_austender
        tenders = crawl_austender(max_pages=args.max_pages, fetch_details=args.detail)
        logger.info(f'AusTender: {len(tenders)} tenders')
        if args.detail:
            with_details = sum(1 for t in tenders if t.get('details'))
            logger.info(f'  Tenders with full details: {with_details}')
        all_tenders.extend(tenders)
    except Exception as e:
        logger.error(f'AusTender crawler failed: {e}')

    logger.info(f'\nTotal tenders crawled: {len(all_tenders)}')

    if args.dry_run:
        logger.info('Dry run — not writing to DB')
        for t in all_tenders[:5]:
            logger.info(f"  [{t['status']}] {t['title'][:80]} — {t['agency']}")
            if t.get('details'):
                d = t['details']
                logger.info(f"    ATM Type: {d.get('atm_type')} | Location: {d.get('location')} | Contact: {d.get('contact_email')}")
        return

    if not all_tenders:
        logger.warning('No tenders crawled. DB unchanged.')
        return

    # Sync to DB
    logger.info('Syncing to database...')
    inserted, updated = upsert_tenders(all_tenders)
    logger.info(f'Sync complete: {inserted} new, {updated} updated')

    # Show stats
    stats = get_stats()
    print('\nDB Stats after ingest:')
    for k, v in stats.items():
        print(f'  {k}: {v}')

if __name__ == '__main__':
    run()
