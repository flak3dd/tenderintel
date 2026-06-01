"""NSW ProcurePoint Playwright crawler scaffold."""
from __future__ import annotations

import logging
import re
from typing import Any

from .base import BaseCrawler, CrawlerConfig, TenderDocument

logger = logging.getLogger(__name__)

PROCUREPOINT_BASE = "https://tenders.procurement.nsw.gov.au"


class ProcurePointNSWCrawler(BaseCrawler):
    """
    Playwright-based crawler for NSW ProcurePoint tender portal.

    ProcurePoint does not have a public REST API, so we use Playwright
    for browser automation to extract tender listings.

    Usage:
        crawler = ProcurePointNSWCrawler()
        tenders = crawler.crawl()
    """

    def __init__(self):
        config = CrawlerConfig(
            portal_id="procurepoint_nsw",
            base_url=PROCUREPOINT_BASE,
            rate_limit_delay=3.0,  # Be more conservative with Playwright
            max_retries=2,
        )
        super().__init__(config)
        self._init_robots_parser()

    def _get_browser_context(self):
        """Create a Playwright browser context with appropriate settings."""
        try:
            from playwright.sync_api import sync_playwright  # type: ignore[import]
            playwright = sync_playwright().start()
            browser = playwright.chromium.launch(headless=True)
            context = browser.new_context(
                user_agent=self.config.user_agent,
                viewport={"width": 1280, "height": 720},
                java_script_enabled=True,
            )
            return playwright, browser, context
        except ImportError:
            logger.error("Playwright not installed. Run: pip install playwright && playwright install chromium")
            raise

    def _parse_tender_row(self, row_data: dict[str, Any]) -> TenderDocument | None:
        """Parse a tender row from the ProcurePoint search results."""
        try:
            # Extract value range from display string like "$1M - $5M"
            value_min, value_max = self._parse_value_range(row_data.get("value", ""))

            portal_id = f"NSW-PP-{row_data.get('ref_number', '')}"
            raw_url = f"{PROCUREPOINT_BASE}/tender/show/{row_data.get('ref_number', '')}"

            return TenderDocument(
                portal_id=portal_id,
                title=row_data.get("title", ""),
                description=row_data.get("description", ""),
                agency=row_data.get("agency", ""),
                state="NSW",
                value_min=value_min,
                value_max=value_max,
                publish_date=row_data.get("publish_date", ""),
                close_date=row_data.get("close_date", ""),
                status=row_data.get("status", "open"),
                categories=row_data.get("categories", []),
                documents=[],
                raw_url=raw_url,
                raw_data=row_data,
            )
        except Exception as e:
            logger.error(f"Failed to parse ProcurePoint row: {e}")
            return None

    def _parse_value_range(self, value_str: str) -> tuple[float | None, float | None]:
        """Parse value range string like '$500K - $2M' into numeric values."""
        if not value_str:
            return None, None

        def parse_value(s: str) -> float | None:
            s = s.strip().replace(",", "").replace("$", "").replace("AUD", "").strip()
            match = re.match(r"([\d.]+)\s*([KMB]?)", s, re.IGNORECASE)
            if not match:
                return None
            num = float(match.group(1))
            suffix = match.group(2).upper()
            if suffix == "K":
                num *= 1_000
            elif suffix == "M":
                num *= 1_000_000
            elif suffix == "B":
                num *= 1_000_000_000
            return num

        parts = re.split(r"\s*[-–]\s*", value_str)
        if len(parts) >= 2:
            return parse_value(parts[0]), parse_value(parts[1])
        elif len(parts) == 1:
            val = parse_value(parts[0])
            return val, val
        return None, None

    def crawl(self) -> list[TenderDocument]:
        """
        Crawl ProcurePoint NSW for open tenders using Playwright.

        Returns:
            List of TenderDocument instances
        """
        tenders = []
        playwright, browser, context = None, None, None

        try:
            playwright, browser, context = self._get_browser_context()
            page = context.new_page()

            # Navigate to search page
            search_url = f"{PROCUREPOINT_BASE}/search?status=open&sort=published_desc"
            logger.info(f"Navigating to ProcurePoint search: {search_url}")

            if not self._can_fetch(search_url):
                logger.warning(f"robots.txt disallows: {search_url}")
                return []

            self._rate_limit()
            page.goto(search_url, wait_until="networkidle", timeout=30000)

            # Wait for results to load
            page.wait_for_selector(".tender-list, .search-results, [data-testid='tender-card']", timeout=15000)

            # Extract tender cards - selectors may need updating per actual site structure
            page_num = 1
            while True:
                logger.info(f"Extracting tenders from page {page_num}")

                # Extract all tender rows on current page
                rows = page.evaluate("""
                    () => {
                        const cards = document.querySelectorAll('.tender-list-item, .result-item, article.tender');
                        return Array.from(cards).map(card => {
                            const link = card.querySelector('a.title, h2 a, .tender-title a');
                            const agency = card.querySelector('.agency, .buyer-name, [data-field="agency"]');
                            const value = card.querySelector('.contract-value, .value-range, [data-field="value"]');
                            const closeDate = card.querySelector('.close-date, .closing-date, [data-field="close_date"]');
                            const publishDate = card.querySelector('.publish-date, [data-field="publish_date"]');

                            return {
                                title: link ? link.textContent.trim() : '',
                                url: link ? link.href : '',
                                agency: agency ? agency.textContent.trim() : '',
                                value: value ? value.textContent.trim() : '',
                                close_date: closeDate ? closeDate.getAttribute('data-date') || closeDate.textContent.trim() : '',
                                publish_date: publishDate ? publishDate.getAttribute('data-date') || publishDate.textContent.trim() : '',
                                ref_number: link ? (link.href.match(/\\/([^/]+)$/) || [])[1] : '',
                                status: 'open',
                            };
                        });
                    }
                """)

                for row in rows:
                    if row.get("title"):
                        tender = self._parse_tender_row(row)
                        if tender:
                            self._rate_limit()
                            detail = self._get_tender_detail_from_page(page, tender.raw_url)
                            if detail:
                                tender.description = detail.get("description", tender.description)
                                tender.categories = detail.get("categories", tender.categories)
                                tender.documents = detail.get("documents", [])
                            tenders.append(tender)

                # Try to navigate to next page
                next_btn = page.query_selector('a[aria-label="Next page"], .pagination-next, [data-action="next"]')
                if not next_btn or not next_btn.is_enabled():
                    break

                self._rate_limit()
                next_btn.click()
                page.wait_for_load_state("networkidle")
                page_num += 1

                # Safety limit
                if page_num > 20:
                    logger.warning("Hit page safety limit (20). Stopping pagination.")
                    break

        except Exception as e:
            logger.error(f"ProcurePoint crawl failed: {e}", exc_info=True)
        finally:
            if context:
                context.close()
            if browser:
                browser.close()
            if playwright:
                playwright.stop()

        logger.info(f"ProcurePoint NSW crawl complete: {len(tenders)} tenders")
        return tenders

    def _get_tender_detail_from_page(self, page, url: str) -> dict[str, Any] | None:
        """Extract detailed info from tender detail page."""
        if not self._can_fetch(url):
            return None

        try:
            page.goto(url, wait_until="domcontentloaded", timeout=20000)
            page.wait_for_selector(".tender-detail, main article, [data-testid='tender-detail']", timeout=10000)

            return page.evaluate("""
                () => {
                    const desc = document.querySelector('.description, [data-field="description"], #tender-description');
                    const cats = document.querySelectorAll('.category-code, [data-field="category"]');
                    const docs = document.querySelectorAll('.document-list a, .attachments a, .tender-documents a');

                    return {
                        description: desc ? desc.textContent.trim() : '',
                        categories: Array.from(cats).map(c => c.textContent.trim()).filter(Boolean),
                        documents: Array.from(docs).map(d => ({
                            name: d.textContent.trim(),
                            url: d.href,
                        })),
                    };
                }
            """)
        except Exception as e:
            logger.warning(f"Could not fetch detail for {url}: {e}")
            return None

    def get_tender_detail(self, portal_id: str) -> TenderDocument | None:
        """Fetch detailed information for a specific ProcurePoint tender."""
        ref = portal_id.replace("NSW-PP-", "")
        url = f"{PROCUREPOINT_BASE}/tender/show/{ref}"

        playwright, browser, context = None, None, None
        try:
            playwright, browser, context = self._get_browser_context()
            page = context.new_page()
            detail = self._get_tender_detail_from_page(page, url)
            if not detail:
                return None

            return TenderDocument(
                portal_id=portal_id,
                title=detail.get("title", ""),
                description=detail.get("description", ""),
                agency=detail.get("agency", ""),
                state="NSW",
                value_min=None,
                value_max=None,
                publish_date="",
                close_date="",
                status="open",
                categories=detail.get("categories", []),
                documents=detail.get("documents", []),
                raw_url=url,
                raw_data=detail,
            )
        except Exception as e:
            logger.error(f"Failed to get detail for {portal_id}: {e}")
            return None
        finally:
            if context:
                context.close()
            if browser:
                browser.close()
            if playwright:
                playwright.stop()
