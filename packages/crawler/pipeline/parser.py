"""Document parsing pipeline for TenderIntel AU.

Extracts text from PDF/DOCX tender documents and uses Claude API
for structured field extraction.
"""

import io
import logging
import os
import re
import urllib.request
from dataclasses import dataclass
from pathlib import Path
from typing import Any

import anthropic

logger = logging.getLogger(__name__)

ANTHROPIC_API_KEY = os.environ.get("ANTHROPIC_API_KEY", "")


@dataclass
class ParsedDocument:
    filename: str
    raw_text: str
    structured_fields: dict[str, Any]
    page_count: int = 0
    word_count: int = 0


EXTRACTION_SYSTEM_PROMPT = """You are an expert at extracting structured information from Australian Government tender documents.

Extract the following fields from the tender document text:
- title: The official tender title
- reference_number: The tender reference/ID number
- agency: The procuring agency name
- description: A concise 2-3 sentence description of what is being procured
- close_date: The tender closing date (ISO format YYYY-MM-DD if possible)
- value_min: Minimum contract value in AUD (number only, no currency symbols)
- value_max: Maximum contract value in AUD (number only, no currency symbols)
- unspsc_codes: List of UNSPSC category codes mentioned
- mandatory_requirements: List of mandatory requirements/certifications
- evaluation_criteria: List of evaluation criteria and weightings
- contact_name: Primary contact name
- contact_email: Primary contact email

Return ONLY valid JSON with these fields. Use null for fields not found."""


class DocumentParser:
    """Parse tender documents (PDF, DOCX) and extract structured fields using Claude."""

    def __init__(self):
        self.client = anthropic.Anthropic(api_key=ANTHROPIC_API_KEY)

    def download_document(self, url: str, timeout: int = 30) -> bytes | None:
        """Download a document from a URL."""
        try:
            req = urllib.request.Request(
                url,
                headers={"User-Agent": "TenderIntel-Crawler/1.0"},
            )
            with urllib.request.urlopen(req, timeout=timeout) as response:
                return response.read()
        except Exception as e:
            logger.error(f"Failed to download document from {url}: {e}")
            return None

    def extract_text_from_pdf(self, content: bytes, filename: str = "document.pdf") -> str:
        """Extract text from PDF bytes using pypdf."""
        try:
            import pypdf  # type: ignore[import]
            reader = pypdf.PdfReader(io.BytesIO(content))
            texts = []
            for page in reader.pages:
                text = page.extract_text()
                if text:
                    texts.append(text)
            return "\n\n".join(texts)
        except ImportError:
            logger.error("pypdf not installed. Run: pip install pypdf")
            return ""
        except Exception as e:
            logger.error(f"Failed to extract text from PDF {filename}: {e}")
            return ""

    def extract_text_from_docx(self, content: bytes, filename: str = "document.docx") -> str:
        """Extract text from DOCX bytes using python-docx."""
        try:
            import docx  # type: ignore[import]
            document = docx.Document(io.BytesIO(content))
            paragraphs = [p.text for p in document.paragraphs if p.text.strip()]
            # Also extract text from tables
            for table in document.tables:
                for row in table.rows:
                    for cell in row.cells:
                        if cell.text.strip():
                            paragraphs.append(cell.text.strip())
            return "\n\n".join(paragraphs)
        except ImportError:
            logger.error("python-docx not installed. Run: pip install python-docx")
            return ""
        except Exception as e:
            logger.error(f"Failed to extract text from DOCX {filename}: {e}")
            return ""

    def extract_text(self, content: bytes, filename: str) -> str:
        """Extract text from document based on file extension."""
        ext = Path(filename).suffix.lower()
        if ext == ".pdf":
            return self.extract_text_from_pdf(content, filename)
        elif ext in (".docx", ".doc"):
            return self.extract_text_from_docx(content, filename)
        else:
            # Try to decode as plain text
            try:
                return content.decode("utf-8", errors="ignore")
            except Exception:
                return ""

    def extract_fields_with_claude(self, text: str, filename: str = "") -> dict[str, Any]:
        """Use Claude to extract structured fields from document text."""
        if not text.strip():
            return {}

        # Truncate very long documents to fit context window
        max_chars = 100_000
        if len(text) > max_chars:
            text = text[:max_chars] + "\n\n[... document truncated ...]"

        try:
            import json
            response = self.client.messages.create(
                model="claude-sonnet-4-6",
                max_tokens=2048,
                system=[
                    {
                        "type": "text",
                        "text": EXTRACTION_SYSTEM_PROMPT,
                        "cache_control": {"type": "ephemeral"},
                    }
                ],
                messages=[
                    {
                        "role": "user",
                        "content": f"Extract structured fields from this tender document:\n\nFilename: {filename}\n\n{text}",
                    }
                ],
            )

            result_text = response.content[0].text if response.content else ""
            # Strip markdown code blocks if present
            result_text = re.sub(r"```(?:json)?\n?", "", result_text).strip()
            return json.loads(result_text)

        except Exception as e:
            logger.error(f"Claude extraction failed for {filename}: {e}")
            return {}

    def parse_document(self, url: str, filename: str) -> ParsedDocument | None:
        """Download and parse a tender document."""
        logger.info(f"Parsing document: {filename} from {url}")

        content = self.download_document(url)
        if not content:
            return None

        raw_text = self.extract_text(content, filename)
        if not raw_text:
            logger.warning(f"No text extracted from {filename}")
            return ParsedDocument(
                filename=filename,
                raw_text="",
                structured_fields={},
            )

        word_count = len(raw_text.split())
        structured = self.extract_fields_with_claude(raw_text, filename)

        return ParsedDocument(
            filename=filename,
            raw_text=raw_text,
            structured_fields=structured,
            word_count=word_count,
        )

    def parse_tender_documents(
        self,
        documents: list[dict[str, str]],
    ) -> list[ParsedDocument]:
        """Parse multiple tender documents and return extracted fields."""
        results = []
        for doc in documents:
            url = doc.get("url", "")
            name = doc.get("name", "document")
            if not url:
                continue

            # Guess filename from URL if not provided
            filename = url.split("/")[-1] if "." in url.split("/")[-1] else f"{name}.pdf"
            parsed = self.parse_document(url, filename)
            if parsed:
                results.append(parsed)

        return results
