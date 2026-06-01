"""Base crawler class for TenderIntel AU."""
from __future__ import annotations

import hashlib
import json
import time
import urllib.robotparser
from abc import ABC, abstractmethod
from dataclasses import dataclass, field
from datetime import datetime
from typing import Any
import logging

logger = logging.getLogger(__name__)


@dataclass
class CrawlerConfig:
    portal_id: str
    base_url: str
    rate_limit_delay: float = 2.0  # seconds between requests
    max_retries: int = 3
    retry_backoff: float = 2.0
    respect_robots_txt: bool = True
    user_agent: str = "TenderIntel-Crawler/1.0 (+https://tenderintel.com.au/bot)"


@dataclass
class TenderDocument:
    portal_id: str
    title: str
    description: str
    agency: str
    state: str
    value_min: float | None
    value_max: float | None
    publish_date: str
    close_date: str
    status: str
    categories: list[str]
    documents: list[dict[str, str]]
    raw_url: str
    raw_data: dict[str, Any] = field(default_factory=dict)
    fingerprint: str | None = None
    crawled_at: str = field(default_factory=lambda: datetime.utcnow().isoformat())

    def compute_fingerprint(self) -> str:
        """Compute SHA-256 fingerprint for change detection."""
        content = json.dumps({
            "title": self.title,
            "description": self.description,
            "close_date": self.close_date,
            "status": self.status,
        }, sort_keys=True)
        self.fingerprint = hashlib.sha256(content.encode()).hexdigest()
        return self.fingerprint


class BaseCrawler(ABC):
    """Base class for all TenderIntel portal crawlers."""

    def __init__(self, config: CrawlerConfig):
        self.config = config
        self._robots_parser: urllib.robotparser.RobotFileParser | None = None
        self._last_request_time: float = 0.0
        logger.info(f"Initialising crawler for portal: {config.portal_id}")

    def _init_robots_parser(self) -> None:
        """Initialise robots.txt parser."""
        if not self.config.respect_robots_txt:
            return
        robots_url = f"{self.config.base_url}/robots.txt"
        try:
            parser = urllib.robotparser.RobotFileParser()
            parser.set_url(robots_url)
            parser.read()
            self._robots_parser = parser
            logger.debug(f"Loaded robots.txt from {robots_url}")
        except Exception as e:
            logger.warning(f"Could not load robots.txt from {robots_url}: {e}")

    def _can_fetch(self, url: str) -> bool:
        """Check if URL can be fetched per robots.txt."""
        if not self.config.respect_robots_txt or self._robots_parser is None:
            return True
        return self._robots_parser.can_fetch(self.config.user_agent, url)

    def _rate_limit(self) -> None:
        """Apply rate limiting between requests."""
        elapsed = time.time() - self._last_request_time
        if elapsed < self.config.rate_limit_delay:
            sleep_time = self.config.rate_limit_delay - elapsed
            logger.debug(f"Rate limiting: sleeping {sleep_time:.2f}s")
            time.sleep(sleep_time)
        self._last_request_time = time.time()

    def _retry_with_backoff(self, fn, *args, **kwargs) -> Any:
        """Execute function with exponential backoff retry."""
        for attempt in range(self.config.max_retries):
            try:
                return fn(*args, **kwargs)
            except Exception as e:
                if attempt == self.config.max_retries - 1:
                    raise
                wait = self.config.retry_backoff ** attempt
                logger.warning(f"Attempt {attempt + 1} failed: {e}. Retrying in {wait:.1f}s")
                time.sleep(wait)
        return None

    def has_changed(self, tender: TenderDocument, stored_fingerprint: str | None) -> bool:
        """Check if a tender has changed since last crawl."""
        current = tender.compute_fingerprint()
        changed = current != stored_fingerprint
        if changed:
            logger.info(f"Change detected for tender {tender.portal_id}")
        return changed

    @abstractmethod
    def crawl(self) -> list[TenderDocument]:
        """Crawl the portal and return a list of tender documents."""
        ...

    @abstractmethod
    def get_tender_detail(self, portal_id: str) -> TenderDocument | None:
        """Fetch detail for a specific tender."""
        ...

    def crawl_with_change_detection(
        self,
        stored_fingerprints: dict[str, str] | None = None,
    ) -> tuple[list[TenderDocument], list[TenderDocument]]:
        """
        Crawl and return (new_or_changed, unchanged) tender lists.

        Args:
            stored_fingerprints: Dict of portal_id -> fingerprint from previous crawl

        Returns:
            Tuple of (new_or_changed_tenders, unchanged_tenders)
        """
        stored_fingerprints = stored_fingerprints or {}
        all_tenders = self.crawl()
        new_or_changed = []
        unchanged = []

        for tender in all_tenders:
            tender.compute_fingerprint()
            stored = stored_fingerprints.get(tender.portal_id)
            if stored is None or tender.fingerprint != stored:
                new_or_changed.append(tender)
            else:
                unchanged.append(tender)

        logger.info(
            f"{self.config.portal_id}: {len(new_or_changed)} new/changed, "
            f"{len(unchanged)} unchanged tenders"
        )
        return new_or_changed, unchanged
