"""
Vietnamese text preprocessing utilities.

Basic text cleaning and normalization for TF-IDF input.
This is intentionally lightweight — for production Vietnamese NLP,
consider integrating underthesea or pyvi.
"""

import re
import unicodedata


def normalize_text(text: str) -> str:
    """
    Normalize Vietnamese text for TF-IDF:
    1. Unicode NFC normalization
    2. Lowercase
    3. Remove special characters (keep Vietnamese diacritics)
    4. Collapse whitespace
    """
    if not text:
        return ""

    # NFC normalization for consistent Vietnamese characters
    text = unicodedata.normalize("NFC", text)

    # Lowercase
    text = text.lower()

    # Remove URLs
    text = re.sub(r"https?://\S+", "", text)

    # Remove HTML tags
    text = re.sub(r"<[^>]+>", "", text)

    # Keep only letters (including Vietnamese), digits, and spaces
    text = re.sub(r"[^\w\s]", " ", text)

    # Collapse multiple spaces
    text = re.sub(r"\s+", " ", text).strip()

    return text


# Common Vietnamese stopwords (minimal set)
VIETNAMESE_STOPWORDS = {
    "và", "của", "có", "là", "trong", "được", "cho", "với",
    "các", "một", "những", "này", "đã", "không", "từ", "đến",
    "để", "theo", "về", "trên", "khi", "tại", "bị", "hay",
    "nhưng", "hoặc", "nếu", "thì", "vì", "do", "như", "mà",
    "cũng", "đó", "ra", "vào", "lên", "rất", "sẽ", "đang",
}


def remove_stopwords(text: str) -> str:
    """Remove common Vietnamese stopwords."""
    words = text.split()
    return " ".join(w for w in words if w not in VIETNAMESE_STOPWORDS)


def preprocess(text: str) -> str:
    """Full preprocessing pipeline: normalize → remove stopwords."""
    return remove_stopwords(normalize_text(text))
