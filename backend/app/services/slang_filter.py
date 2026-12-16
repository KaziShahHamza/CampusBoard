"""
Local English, Bangla, and Banglish Slang & Obfuscation Detector.

Provides fast (<1ms) Layer-1 content moderation that catches direct and
obfuscated profanity across English, Romanized Bangla (Banglish), and Bengali
Unicode script—handling leetspeak, Unicode Cf/Bidi invisible characters,
diacritics, repeated letters, punctuation splitting, and spaced-out letters.
"""

import re
import unicodedata
from dataclasses import dataclass

from app.services.slang_lexicon import (
    BANGLA_UNICODE_SLANG,
    BANGLISH_COMPOUND_STEMS,
    BANGLISH_EXACT_SLANG,
    BANGLISH_PHRASES,
    ENGLISH_COMPOUND_STEMS,
    ENGLISH_EXACT_SLANG,
    MASKED_SLANG_PATTERNS,
)

# Combining Grapheme Joiner stripped alongside Unicode Cf format characters
_CGJ_CHAR = "\u034f"

# Leetspeak and symbol translation table for Latin obfuscation
_LEET_TRANS = str.maketrans(
    {
        "@": "a",
        "4": "a",
        "0": "o",
        "1": "i",
        "!": "i",
        "3": "e",
        "$": "s",
        "5": "s",
        "7": "t",
        "8": "b",
        "+": "t",
    }
)

# Regex matching runs of 3+ repeated characters (e.g. "fuuuuck" -> "fuuck")
_REPEAT_3_RE = re.compile(r"(.)\1{2,}")

# Regex matching runs of 2+ repeated characters (e.g. "shaaala" -> "shala")
_REPEAT_2_RE = re.compile(r"(.)\1+")

# Regex matching whitespace-separated single letters (e.g. "f u c k" or "f\tu\tc\tk")
_SPACED_LETTERS_RE = re.compile(r"(?<![a-z])(?:[a-z]\s+){2,}[a-z](?![a-z])")

# Regex splitting text into tokens while keeping intra-word separators intact
_RAW_TOKEN_RE = re.compile(r"[^\s,;:!?()\[\]{}\"']+")

# Regex keeping only ASCII letters inside a normalized Latin token
_ALPHA_ONLY_RE = re.compile(r"[^a-z]")

# Regex collapsing multiple whitespace characters to a single space
_WHITESPACE_RE = re.compile(r"\s+")

# Precompiled Bengali boundary patterns for O(n) Unicode slang checks
_BANGLA_PATTERNS: tuple[re.Pattern[str], ...] = tuple(
    re.compile(rf"(?<![\u0980-\u09ff]){re.escape(term)}(?![\u0980-\u09ff])")
    for term in BANGLA_UNICODE_SLANG
)

# Precompiled multi-word Banglish phrase boundary patterns
_BANGLISH_PHRASE_PATTERNS: tuple[re.Pattern[str], ...] = tuple(
    re.compile(rf"(?<![a-z]){re.escape(phrase)}(?![a-z])") for phrase in BANGLISH_PHRASES
)


# Structured decision returned by the local slang filter
@dataclass(frozen=True)
class LocalFilterResult:
    allowed: bool
    reason: str | None = None
    category: str | None = None


# Strip all Unicode Cf format/Bidi characters and apply NFKC normalization
def strip_invisible_and_normalize(text: str) -> str:
    cleaned = "".join(ch for ch in text if unicodedata.category(ch) != "Cf" and ch != _CGJ_CHAR)
    return unicodedata.normalize("NFKC", cleaned)


# Fold Latin diacritics (e.g. shït -> shit, bókachoda -> bokachoda)
def _fold_latin_diacritics(text: str) -> str:
    decomposed = unicodedata.normalize("NFKD", text)
    return "".join(ch for ch in decomposed if unicodedata.category(ch) != "Mn")


# Normalize Latin text by folding diacritics, decoding leetspeak, and collapsing spaced letters
def normalize_latin_text(text: str) -> str:
    base = strip_invisible_and_normalize(text)
    lowered = _fold_latin_diacritics(base).lower().translate(_LEET_TRANS)
    collapsed_spaced = _SPACED_LETTERS_RE.sub(
        lambda match: _WHITESPACE_RE.sub("", match.group(0)),
        lowered,
    )
    return _WHITESPACE_RE.sub(" ", collapsed_spaced).strip()


# Generate candidate de-obfuscated forms for a single Latin token
def expand_token_variants(raw_token: str) -> set[str]:
    alpha_token = _ALPHA_ONLY_RE.sub("", raw_token)
    if not alpha_token:
        return set()
    return {
        alpha_token,
        _REPEAT_3_RE.sub(r"\1\1", alpha_token),
        _REPEAT_2_RE.sub(r"\1", alpha_token),
    }


# Check normalized Bengali Unicode text against the Bangla slang lexicon
def _check_bangla_unicode(clean_text: str) -> LocalFilterResult | None:
    compact = _WHITESPACE_RE.sub(" ", clean_text)
    for pattern in _BANGLA_PATTERNS:
        if pattern.search(compact):
            return LocalFilterResult(
                allowed=False,
                reason="Content contains inappropriate Bangla slang or abusive language.",
                category="bangla_slang",
            )
    return None


# Check raw text against explicit censored/masked slang patterns (e.g. f*ck, kh*nk*)
def _check_masked_patterns(clean_text: str) -> LocalFilterResult | None:
    for pattern in MASKED_SLANG_PATTERNS:
        if pattern.search(clean_text):
            return LocalFilterResult(
                allowed=False,
                reason="Content contains obfuscated profanity or inappropriate slang.",
                category="obfuscated_slang",
            )
    return None


# Run full local Layer-1 moderation on user-submitted text
def check_local_slang(text: str) -> LocalFilterResult:
    if not text or not text.strip():
        return LocalFilterResult(allowed=True)

    clean_text = strip_invisible_and_normalize(text)

    # 1. Check Bengali Unicode script slangs (preserves Bengali vowel signs)
    bangla_hit = _check_bangla_unicode(clean_text)
    if bangla_hit is not None:
        return bangla_hit

    # 2. Check masked/censored profanity patterns (f*cking, sh*tty, kh*nk*)
    masked_hit = _check_masked_patterns(clean_text)
    if masked_hit is not None:
        return masked_hit

    # 3. Normalize Latin/diacritic/leetspeak/spaced-out text
    latin_text = normalize_latin_text(clean_text)

    # 4. Check multi-word Banglish phrases on both raw and de-repeated forms
    latin_collapsed = _REPEAT_2_RE.sub(r"\1", latin_text)
    for phrase_re in _BANGLISH_PHRASE_PATTERNS:
        if phrase_re.search(latin_text) or phrase_re.search(latin_collapsed):
            return LocalFilterResult(
                allowed=False,
                reason="Content contains inappropriate Banglish slang or abusive language.",
                category="banglish_slang",
            )

    # 5. Inspect each token (handling punctuation splits like f.u.c.k and repeats)
    for raw_token in _RAW_TOKEN_RE.findall(latin_text):
        variants = expand_token_variants(raw_token)
        for variant in variants:
            if variant in ENGLISH_EXACT_SLANG or any(
                stem in variant for stem in ENGLISH_COMPOUND_STEMS
            ):
                return LocalFilterResult(
                    allowed=False,
                    reason="Content contains inappropriate English profanity or slang.",
                    category="english_slang",
                )
            if variant in BANGLISH_EXACT_SLANG or any(
                stem in variant for stem in BANGLISH_COMPOUND_STEMS
            ):
                return LocalFilterResult(
                    allowed=False,
                    reason="Content contains inappropriate Banglish slang or abusive language.",
                    category="banglish_slang",
                )

    return LocalFilterResult(allowed=True)
