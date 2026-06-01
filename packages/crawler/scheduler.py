"""EventBridge-style crawler scheduler for TenderIntel AU.

Runs crawlers on their configured intervals and dispatches results
to the enrichment pipeline.
"""

import json
import logging
import os
import signal
import time
from dataclasses import dataclass, field
from datetime import datetime, timedelta
from threading import Event, Thread
from typing import Callable

logger = logging.getLogger(__name__)


@dataclass
class CrawlerSchedule:
    name: str
    crawler_factory: Callable
    interval_minutes: int
    enabled: bool = True
    last_run: datetime | None = None
    next_run: datetime = field(default_factory=datetime.utcnow)
    run_count: int = 0
    error_count: int = 0


class CrawlerScheduler:
    """
    EventBridge-style scheduler for crawler fleet management.

    Runs each crawler on its configured interval and passes
    results to registered handlers.
    """

    def __init__(self):
        self._schedules: list[CrawlerSchedule] = []
        self._handlers: list[Callable] = []
        self._stop_event = Event()
        self._thread: Thread | None = None
        self._fingerprints: dict[str, str] = {}
        self._fingerprint_file = os.environ.get("FINGERPRINT_FILE", "/tmp/tenderintel_fingerprints.json")
        self._load_fingerprints()

    def _load_fingerprints(self) -> None:
        """Load stored fingerprints from disk."""
        try:
            with open(self._fingerprint_file) as f:
                self._fingerprints = json.load(f)
            logger.info(f"Loaded {len(self._fingerprints)} fingerprints")
        except FileNotFoundError:
            pass
        except Exception as e:
            logger.warning(f"Could not load fingerprints: {e}")

    def _save_fingerprints(self) -> None:
        """Persist fingerprints to disk."""
        try:
            with open(self._fingerprint_file, "w") as f:
                json.dump(self._fingerprints, f)
        except Exception as e:
            logger.warning(f"Could not save fingerprints: {e}")

    def register_crawler(
        self,
        name: str,
        crawler_factory: Callable,
        interval_minutes: int = 60,
        enabled: bool = True,
    ) -> None:
        """Register a crawler with the scheduler."""
        schedule = CrawlerSchedule(
            name=name,
            crawler_factory=crawler_factory,
            interval_minutes=interval_minutes,
            enabled=enabled,
        )
        self._schedules.append(schedule)
        logger.info(f"Registered crawler '{name}' with interval {interval_minutes}m")

    def register_handler(self, handler: Callable) -> None:
        """Register a handler to receive crawled tenders."""
        self._handlers.append(handler)

    def _dispatch(self, tenders: list, source: str) -> None:
        """Dispatch tenders to all registered handlers."""
        for handler in self._handlers:
            try:
                handler(tenders, source)
            except Exception as e:
                logger.error(f"Handler error for source {source}: {e}", exc_info=True)

    def _run_crawler(self, schedule: CrawlerSchedule) -> None:
        """Run a single crawler and dispatch results."""
        logger.info(f"Running crawler: {schedule.name}")
        start_time = time.time()

        try:
            crawler = schedule.crawler_factory()
            new_tenders, _ = crawler.crawl_with_change_detection(self._fingerprints)

            # Update fingerprints
            for tender in new_tenders:
                if tender.fingerprint:
                    self._fingerprints[tender.portal_id] = tender.fingerprint
            self._save_fingerprints()

            elapsed = time.time() - start_time
            schedule.last_run = datetime.utcnow()
            schedule.next_run = datetime.utcnow() + timedelta(minutes=schedule.interval_minutes)
            schedule.run_count += 1

            logger.info(
                f"Crawler '{schedule.name}' completed in {elapsed:.1f}s: "
                f"{len(new_tenders)} new/changed tenders"
            )

            if new_tenders:
                self._dispatch(new_tenders, schedule.name)

        except Exception as e:
            schedule.error_count += 1
            logger.error(f"Crawler '{schedule.name}' failed: {e}", exc_info=True)

    def _scheduler_loop(self) -> None:
        """Main scheduling loop."""
        logger.info("Scheduler started")

        while not self._stop_event.is_set():
            now = datetime.utcnow()

            for schedule in self._schedules:
                if not schedule.enabled:
                    continue
                if now >= schedule.next_run:
                    self._run_crawler(schedule)

            # Check every 30 seconds
            self._stop_event.wait(timeout=30)

        logger.info("Scheduler stopped")

    def start(self, blocking: bool = False) -> None:
        """Start the scheduler."""
        if self._thread and self._thread.is_alive():
            logger.warning("Scheduler is already running")
            return

        self._stop_event.clear()
        self._thread = Thread(target=self._scheduler_loop, daemon=not blocking, name="CrawlerScheduler")
        self._thread.start()

        if blocking:
            try:
                self._thread.join()
            except KeyboardInterrupt:
                self.stop()

    def stop(self) -> None:
        """Stop the scheduler gracefully."""
        logger.info("Stopping scheduler...")
        self._stop_event.set()
        if self._thread:
            self._thread.join(timeout=30)

    def status(self) -> list[dict]:
        """Return status of all registered crawlers."""
        return [
            {
                "name": s.name,
                "enabled": s.enabled,
                "interval_minutes": s.interval_minutes,
                "last_run": s.last_run.isoformat() if s.last_run else None,
                "next_run": s.next_run.isoformat(),
                "run_count": s.run_count,
                "error_count": s.error_count,
            }
            for s in self._schedules
        ]


def create_default_scheduler() -> CrawlerScheduler:
    """Create and configure the default scheduler with all portal crawlers."""
    from crawlers.austender import AusTenderCrawler
    from crawlers.procurepoint_nsw import ProcurePointNSWCrawler
    from pipeline.enricher import TenderEnricher

    scheduler = CrawlerScheduler()
    enricher = TenderEnricher()

    def handle_tenders(tenders, source):
        """Process and enrich crawled tenders."""
        logger.info(f"Processing {len(tenders)} tenders from {source}")
        for tender in tenders:
            try:
                enrichment = enricher.enrich(
                    portal_id=tender.portal_id,
                    agency=tender.agency,
                    categories=tender.categories,
                    state=tender.state,
                )
                logger.debug(f"Enriched {tender.portal_id}: {len(enrichment.matching_suppliers)} matching suppliers")
                # TODO: persist to database
            except Exception as e:
                logger.error(f"Enrichment failed for {tender.portal_id}: {e}")

    scheduler.register_handler(handle_tenders)

    # AusTender: run every hour
    scheduler.register_crawler(
        name="austender",
        crawler_factory=AusTenderCrawler,
        interval_minutes=60,
        enabled=True,
    )

    # ProcurePoint NSW: run every 2 hours (heavier Playwright-based)
    scheduler.register_crawler(
        name="procurepoint_nsw",
        crawler_factory=ProcurePointNSWCrawler,
        interval_minutes=120,
        enabled=True,
    )

    return scheduler


if __name__ == "__main__":
    logging.basicConfig(
        level=logging.INFO,
        format="%(asctime)s %(name)s %(levelname)s %(message)s",
    )

    # Handle graceful shutdown
    scheduler = create_default_scheduler()

    def shutdown_handler(signum, frame):
        scheduler.stop()

    signal.signal(signal.SIGTERM, shutdown_handler)
    signal.signal(signal.SIGINT, shutdown_handler)

    logger.info("TenderIntel AU Crawler Scheduler starting...")
    scheduler.start(blocking=True)
