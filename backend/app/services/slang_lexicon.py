"""
English, Bangla, and Banglish Slang Lexicon for CampusBoard Moderation.

Maintains categorized profanity, slurs, and obfuscated slang patterns across
English, Romanized Bangla (Banglish), and Bengali Unicode script while keeping
word-boundary matching separate from unambiguous compound stems to avoid false
positives on normal academic campus discussions.
"""

import re

# Single-word English profanity and slurs matched on normalized word boundaries
ENGLISH_EXACT_SLANG: frozenset[str] = frozenset(
    {
        "fuck",
        "fuk",
        "fck",
        "fvck",
        "phuck",
        "shit",
        "shyt",
        "shitty",
        "shitting",
        "bullshit",
        "bitch",
        "biatch",
        "btch",
        "asshole",
        "arsehole",
        "bastard",
        "dick",
        "dickhead",
        "cock",
        "pussy",
        "cunt",
        "slut",
        "whore",
        "motherfucker",
        "mofo",
        "mf",
        "dumbass",
        "jackass",
        "retard",
        "retarded",
        "stfu",
        "gtfo",
        "kys",
    }
)

# Unambiguous English compound stems safe to match inside glued words
ENGLISH_COMPOUND_STEMS: tuple[str, ...] = (
    "fuck",
    "bitch",
    "motherfuck",
    "bullshit",
    "asshole",
    "dickhead",
)

# Single-word Romanized Bangla (Banglish) slangs matched on word boundaries
BANGLISH_EXACT_SLANG: frozenset[str] = frozenset(
    {
        "bokachoda",
        "bokacoda",
        "bkcd",
        "madarchod",
        "madarcod",
        "mc",
        "bainchod",
        "behenchod",
        "bc",
        "choda",
        "coda",
        "chudi",
        "chud",
        "chudna",
        "khanki",
        "khankir",
        "magi",
        "magir",
        "harami",
        "haramjada",
        "haramzada",
        "shala",
        "shali",
        "sala",
        "sali",
        "baal",
        "baler",
        "gandu",
        "gaandu",
        "chutiya",
        "cutiya",
        "randi",
        "hoga",
        "hogar",
        "kutta",
        "kuttar",
        "shuor",
        "suor",
        "suorer",
        "bolod",
        "aball",
        "abal",
        "chagol",
        "bessa",
        "besha",
        "noti",
        "nangta",
    }
)

# Multi-word Banglish abusive phrases matched after whitespace normalization
BANGLISH_PHRASES: tuple[str, ...] = (
    "kuttar baccha",
    "kuttar bacha",
    "suorer baccha",
    "shuorer baccha",
    "khankir pola",
    "khankir chele",
    "magir pola",
    "tor ma",
    "tor maa",
    "tor bap",
    "bal fel",
    "baal fel",
    "baler kotha",
    "hoga mara",
)

# Unambiguous Banglish stems safe to detect inside joined/compound strings
BANGLISH_COMPOUND_STEMS: tuple[str, ...] = (
    "bokachod",
    "bokacod",
    "madarchod",
    "madarcod",
    "bainchod",
    "behenchod",
    "haramjad",
    "haramzad",
    "khankir",
    "chutiya",
)

# Bengali Unicode script slangs and abusive phrases
BANGLA_UNICODE_SLANG: tuple[str, ...] = (
    "বোকাচোদা",
    "মাদারচোদ",
    "বাইনচোদ",
    "বেহেনচোদ",
    "খানকি",
    "খানকির",
    "মাগি",
    "মাগির",
    "হারামি",
    "হারামজাদা",
    "শালা",
    "শালি",
    "গান্ডু",
    "চুতিয়া",
    "চুতিয়া",
    "কুত্তার বাচ্চা",
    "শুয়োরের বাচ্চা",
    "শুয়োরের বাচ্চা",
    "রান্ডি",
    "বেশ্যা",
    "চোদা",
    "চুদি",
    "হোগা",
    "বালের",
)

# Regex patterns catching deliberately censored/masked profanity (e.g. f*ck, sh*tty, kh*nk*)
MASKED_SLANG_PATTERNS: tuple[re.Pattern[str], ...] = (
    re.compile(r"\bf[\W_*#@0-9]{1,3}c?k(?:ing|ed|er|s)?\b", re.IGNORECASE),
    re.compile(r"\bs[\W_*#@0-9]{1,2}h[\W_*#@0-9]{1,2}t(?:ty|ting|s)?\b", re.IGNORECASE),
    re.compile(r"\bsh[\W_*#@0-9]{1,2}t(?:ty|ting|s)?\b", re.IGNORECASE),
    re.compile(r"\bb[\W_*#@0-9]{1,3}tch(?:ing|ed|es|y)?\b", re.IGNORECASE),
    re.compile(r"\ba[\W_*#@0-9]{1,2}shole(?:s)?\b", re.IGNORECASE),
    re.compile(r"\bb[\W_*#@0-9]{1,2}k[\W_*#@0-9]{1,2}ch[\W_*#@0-9]{1,2}d\w*\b", re.IGNORECASE),
    re.compile(r"\bm[\W_*#@0-9]{1,2}d[\W_*#@0-9]{1,2}rch[\W_*#@0-9]{1,2}d\b", re.IGNORECASE),
    re.compile(r"\bkh[\W_*#@0-9]{1,2}nk[\W_*#@0-9]{1,2}(?![a-z])", re.IGNORECASE),
)
