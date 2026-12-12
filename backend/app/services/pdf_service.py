"""
PDF generation service for SpecterAI legal documents and memos.
Uses fpdf2 with text shaping so both English and Hindi (Devanagari) render cleanly.
"""
import os
import re
from datetime import datetime
from typing import Optional

from fpdf import FPDF


_BUNDLED_FONT = os.path.abspath(
    os.path.join(os.path.dirname(__file__), "..", "assets", "fonts", "Kohinoor.ttc")
)

_FONT_CANDIDATES = [
    _BUNDLED_FONT,
    "/usr/share/fonts/truetype/noto/NotoSansDevanagari-Regular.ttf",
    "/usr/share/fonts/truetype/noto/NotoSans-Regular.ttf",
    "/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf",
    "/System/Library/Fonts/Kohinoor.ttc",
    "/System/Library/Fonts/Supplemental/Arial Unicode.ttf",
    "/System/Library/Fonts/Supplemental/Devanagari Sangam MN.ttc",
]


def _pick_unicode_font() -> Optional[str]:
    for path in _FONT_CANDIDATES:
        if os.path.exists(path):
            return path
    return None


def _strip_unsupported_chars(text: str) -> str:
    """Remove emojis / astral-plane symbols outside BMP so PDF fonts never fail."""
    return "".join(ch for ch in text if ord(ch) <= 0xFFFF)


_LATIN1_REPLACEMENTS = str.maketrans({
    "\u2022": "-",
    "\u2014": "-",
    "\u2013": "-",
    "\u2018": "'",
    "\u2019": "'",
    "\u201c": '"',
    "\u201d": '"',
    "\u2026": "...",
    "\u2194": "<->",
    "\u20b9": "Rs.",
    "\u00a7": "Sec.",
    "\u00a0": " ",
})


def _font_safe_text(text: str, use_unicode: bool) -> str:
    cleaned = _strip_unsupported_chars(text or "")
    if use_unicode:
        return cleaned
    return cleaned.translate(_LATIN1_REPLACEMENTS).encode("latin-1", "replace").decode("latin-1")


def _strip_inline_markdown(text: str) -> str:
    """Clean inline markdown bold/italic markers for plain PDF text."""
    text = re.sub(r"\*\*(.+?)\*\*", r"\1", text)
    text = re.sub(r"__(.+?)__", r"\1", text)
    text = re.sub(r"`([^`]+)`", r"\1", text)
    return _strip_unsupported_chars(text).strip()


def infer_document_title(content: str, fallback: str = "SpecterAI Legal Document") -> str:
    """Extract a clean title from the first meaningful line of legal text."""
    for raw_line in (content or "").splitlines():
        line = raw_line.strip()
        if not line:
            continue
        line = re.sub(r"^[#>\-\s]+", "", line)
        line = _strip_inline_markdown(line).strip("*#:.- ")
        if len(line) >= 4:
            return line[:110]
    return fallback


def sanitize_filename(title: str) -> str:
    """Create a safe ASCII filename for Content-Disposition download."""
    ascii_only = "".join(ch if (ch.isascii() and (ch.isalnum() or ch in " -_")) else "_" for ch in title)
    slug = re.sub(r"[\s_]+", "_", ascii_only).strip("_")
    if not slug:
        slug = "specterai_legal_document"
    return f"{slug[:64]}.pdf"


class _SpecterLegalPDF(FPDF):
    def __init__(self, doc_title: str, language: str = "en", unicode_font_path: Optional[str] = None):
        super().__init__(format="A4", unit="mm")
        self.doc_title = _strip_unsupported_chars(doc_title)
        self.language = "hi" if language == "hi" else "en"
        self.unicode_font_path = unicode_font_path
        self.font_family_name = "Helvetica"
        self.has_unicode_font = False

        self.set_margins(20, 22, 20)
        self.set_auto_page_break(auto=True, margin=20)

        if unicode_font_path:
            try:
                self.add_font("SpecterUnicode", "", unicode_font_path)
                self.add_font("SpecterUnicode", "B", unicode_font_path)
                self.set_text_shaping(True)
                self.font_family_name = "SpecterUnicode"
                self.has_unicode_font = True
            except Exception:
                self.font_family_name = "Helvetica"
                self.has_unicode_font = False

    def safe(self, text: str) -> str:
        return _font_safe_text(text, self.has_unicode_font)

    def header(self):
        self.set_font(self.font_family_name, "", 8.5)
        self.set_text_color(102, 97, 91)
        header_label = (
            "SPECTERAI  |  विधिक दस्तावेज़"
            if self.language == "hi" and self.has_unicode_font
            else "SPECTERAI  |  LEGAL DOCUMENTATION"
        )
        self.cell(0, 5, self.safe(header_label), align="L")
        self.ln(6)
        self.set_draw_color(60, 42, 30)
        self.set_line_width(0.4)
        self.line(20, self.get_y(), self.w - 20, self.get_y())
        self.ln(5)

    def footer(self):
        self.set_y(-14)
        self.set_draw_color(210, 200, 188)
        self.set_line_width(0.25)
        self.line(20, self.get_y(), self.w - 20, self.get_y())
        self.set_y(-12)
        self.set_font(self.font_family_name, "", 8)
        self.set_text_color(120, 114, 108)
        footer_left = (
            "SpecterAI विधिक बुद्धिमत्ता • गोपनीय"
            if self.language == "hi" and self.has_unicode_font
            else "SpecterAI Legal Intelligence • Confidential"
        )
        page_label = (
            f"पृष्ठ {self.page_no()} / {{nb}}"
            if self.language == "hi" and self.has_unicode_font
            else f"Page {self.page_no()} of {{nb}}"
        )
        self.cell(0, 6, self.safe(footer_left), align="L")
        self.set_x(20)
        self.cell(0, 6, self.safe(page_label), align="R")


def render_legal_pdf(
    content: str,
    title: Optional[str] = None,
    language: str = "en",
    generated_at: Optional[datetime] = None,
) -> tuple[bytes, str]:
    """
    Render legal text / markdown into a formatted PDF document.
    Returns (pdf_bytes, safe_filename).
    """
    lang = "hi" if language == "hi" else "en"
    doc_title = title.strip() if title and title.strip() else infer_document_title(content)
    date_str = (generated_at or datetime.utcnow()).strftime("%d %B %Y")
    font_path = _pick_unicode_font()

    pdf = _SpecterLegalPDF(doc_title=doc_title, language=lang, unicode_font_path=font_path)
    pdf.alias_nb_pages()
    pdf.add_page()

    # Document Title Block
    pdf.set_fill_color(250, 247, 242)
    pdf.set_draw_color(212, 169, 106)
    pdf.set_font(pdf.font_family_name, "B", 15)
    pdf.set_text_color(28, 25, 23)
    pdf.multi_cell(0, 7.5, pdf.safe(doc_title), align="L")
    pdf.ln(1.5)

    meta_text = (
        f"तैयार तिथि: {date_str}  •  भारतीय विधि संदर्भ"
        if lang == "hi" and pdf.has_unicode_font
        else f"Prepared: {date_str}  •  Indian Legal Framework"
    )
    pdf.set_font(pdf.font_family_name, "", 9)
    pdf.set_text_color(102, 97, 91)
    pdf.cell(0, 5, pdf.safe(meta_text), align="L")
    pdf.ln(7)

    pdf.set_draw_color(212, 169, 106)
    pdf.set_line_width(0.6)
    pdf.line(20, pdf.get_y(), 70, pdf.get_y())
    pdf.ln(6)

    # Render body lines
    lines = (content or "").splitlines()
    title_skipped = False

    for raw in lines:
        line = raw.rstrip()
        trimmed = line.strip()

        if not trimmed:
            pdf.ln(3)
            continue

        # Skip duplicate first line if it matches title
        clean_plain = _strip_inline_markdown(re.sub(r"^[#*\-\s]+", "", trimmed))
        if not title_skipped and clean_plain == _strip_unsupported_chars(doc_title):
            title_skipped = True
            continue
        title_skipped = True

        # Horizontal divider
        if re.match(r"^[-*_]{3,}$", trimmed):
            pdf.ln(2)
            pdf.set_draw_color(220, 212, 202)
            pdf.set_line_width(0.25)
            pdf.line(20, pdf.get_y(), pdf.w - 20, pdf.get_y())
            pdf.ln(4)
            continue

        # Markdown or numbered section heading
        is_md_heading = bool(re.match(r"^#{1,4}\s+", trimmed))
        is_numbered_heading = bool(
            re.match(r"^(?:\d{1,2}\.|[IVXLC]+\.|ARTICLE\s+\d+|SECTION\s+\d+|खंड\s+\d+|धारा\s+\d+)", trimmed, re.IGNORECASE)
            and len(trimmed) < 120
            and not trimmed.endswith(".")
        )
        is_bold_heading = bool(re.match(r"^\*\*[^*]{3,90}\*\*:?$", trimmed))

        if is_md_heading or is_numbered_heading or is_bold_heading:
            heading_text = _strip_inline_markdown(re.sub(r"^#{1,4}\s+", "", trimmed))
            pdf.ln(2.5)
            pdf.set_font(pdf.font_family_name, "B", 11.5)
            pdf.set_text_color(60, 42, 30)
            pdf.multi_cell(0, 6.2, pdf.safe(heading_text))
            pdf.ln(1)
            continue

        # Bullet point
        bullet_match = re.match(r"^[•\*\-\+]\s+(.*)$", trimmed)
        if bullet_match:
            bullet_body = _strip_inline_markdown(bullet_match.group(1))
            pdf.set_font(pdf.font_family_name, "", 10.2)
            pdf.set_text_color(28, 25, 23)
            pdf.set_x(24)
            pdf.multi_cell(pdf.w - 44, 5.6, pdf.safe(f"•  {bullet_body}"))
            pdf.ln(1)
            continue

        # Blockquote
        if trimmed.startswith(">"):
            quote_body = _strip_inline_markdown(trimmed.lstrip("> "))
            pdf.set_font(pdf.font_family_name, "", 9.8)
            pdf.set_text_color(85, 78, 72)
            pdf.set_x(26)
            pdf.multi_cell(pdf.w - 46, 5.5, pdf.safe(quote_body))
            pdf.ln(1.5)
            continue

        # Regular paragraph
        para_text = _strip_inline_markdown(trimmed)
        pdf.set_font(pdf.font_family_name, "", 10.3)
        pdf.set_text_color(28, 25, 23)
        pdf.set_x(20)
        pdf.multi_cell(0, 5.8, pdf.safe(para_text))
        pdf.ln(1.2)

    pdf_bytes = bytes(pdf.output())
    return pdf_bytes, sanitize_filename(doc_title)
