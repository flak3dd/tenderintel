"""
Sync crawled tenders into PostgreSQL.
"""
from __future__ import annotations
import json, logging, uuid
import psycopg2
from psycopg2.extras import execute_values
import os
from dotenv import load_dotenv

load_dotenv()
logger = logging.getLogger(__name__)

DATABASE_URL = os.environ.get('DATABASE_URL', 'postgresql://tenderintel:tenderintel@localhost:5432/tenderintel')

def get_conn():
    return psycopg2.connect(DATABASE_URL)

def ensure_schema(conn):
    """Ensure the details and requirements columns exist on the tenders table."""
    cur = conn.cursor()
    cur.execute("""
        ALTER TABLE tenders ADD COLUMN IF NOT EXISTS details JSONB DEFAULT '{}';
    """)
    cur.execute("""
        ALTER TABLE tenders ADD COLUMN IF NOT EXISTS requirements JSONB DEFAULT NULL;
    """)
    conn.commit()
    cur.close()

def upsert_tenders(tenders: list[dict]) -> tuple[int, int]:
    """
    Upsert tenders into the database.
    Returns (inserted, updated) counts.
    """
    if not tenders:
        return 0, 0

    inserted = updated = 0
    try:
        conn = get_conn()
        ensure_schema(conn)
        cur = conn.cursor()

        for t in tenders:
            # Check existing
            cur.execute('SELECT id FROM tenders WHERE portal_id = %s', (t['portal_id'],))
            existing = cur.fetchone()

            details_json = json.dumps(t.get('details', {})) if t.get('details') is not None else json.dumps({})

            if existing:
                # Update
                cur.execute('''
                    UPDATE tenders SET
                        title = %s, description = %s, agency = %s, state = %s,
                        value_min = %s, value_max = %s, publish_date = %s, close_date = %s,
                        status = %s, categories = %s, documents = %s, raw_url = %s,
                        details = %s
                    WHERE portal_id = %s
                ''', (
                    t['title'], t['description'], t['agency'], t['state'],
                    t.get('value_min'), t.get('value_max'),
                    t['publish_date'] or None, t['close_date'] or None,
                    t['status'],
                    t['categories'] if isinstance(t['categories'], str) else json.dumps(t['categories']),
                    t['documents'] if isinstance(t['documents'], str) else json.dumps(t['documents']),
                    t['raw_url'], details_json, t['portal_id']
                ))
                updated += 1
            else:
                # Insert
                tender_id = str(uuid.uuid4())
                cur.execute('''
                    INSERT INTO tenders (id, portal_id, title, description, agency, state,
                        value_min, value_max, publish_date, close_date, status, categories, documents, raw_url, details)
                    VALUES (%s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s)
                ''', (
                    tender_id, t['portal_id'], t['title'], t['description'],
                    t['agency'], t['state'],
                    t.get('value_min'), t.get('value_max'),
                    t['publish_date'] or None, t['close_date'] or None,
                    t['status'],
                    t['categories'] if isinstance(t['categories'], str) else json.dumps(t['categories']),
                    t['documents'] if isinstance(t['documents'], str) else json.dumps(t['documents']),
                    t['raw_url'], details_json
                ))
                inserted += 1

        conn.commit()
        cur.close()
        conn.close()
        logger.info(f"DB sync: {inserted} inserted, {updated} updated")
    except Exception as e:
        logger.error(f"DB sync failed: {e}", exc_info=True)

    return inserted, updated

def clear_all_data():
    """Clear all tender/bid/score data from the database."""
    try:
        conn = get_conn()
        cur = conn.cursor()
        cur.execute('DELETE FROM bids')
        cur.execute('DELETE FROM tender_scores')
        cur.execute('DELETE FROM tenders')
        cur.execute('DELETE FROM suppliers')
        cur.execute('DELETE FROM reports')
        conn.commit()
        cur.close()
        conn.close()
        logger.info("All data cleared from database")
        return True
    except Exception as e:
        logger.error(f"Clear failed: {e}")
        return False

def get_stats() -> dict:
    """Get current DB stats."""
    try:
        conn = get_conn()
        cur = conn.cursor()
        stats = {}
        for table in ['tenders', 'bids', 'tender_scores', 'suppliers']:
            cur.execute(f'SELECT COUNT(*) FROM {table}')
            stats[table] = cur.fetchone()[0]
        cur.close()
        conn.close()
        return stats
    except Exception as e:
        return {'error': str(e)}
