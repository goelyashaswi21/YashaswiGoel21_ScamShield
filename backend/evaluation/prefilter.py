"""
Lightweight Pre-filter for ScamShield
=====================================
A fast, cheap rule-based check that can immediately clear obviously benign
messages (e.g. very short casual texts or clear automated alerts) without a full LLM call.
"""

def is_benign_prefilter(text: str) -> tuple[bool, float, str]:
    """
    Checks if a message is obviously benign.
    Returns: (is_benign, confidence, reason)
    """
    t = text.lower().strip()
    
    # 1. Very short messages are usually benign (unless they contain specific link/phishing patterns)
    if len(t) < 30:
        # Check against scary keywords just in case
        scary_keywords = ["police", "arrest", "cbi", "otp", "pin", "link", "http", "click", "lottery", "win", "prize"]
        if not any(k in t for k in scary_keywords):
            return True, 0.95, "Short message with no high-risk keywords"

    # 2. Specific known safe patterns
    safe_patterns = [
        "school portal", 
        "marksheet", 
        "dinner on me", 
        "weather:", 
        "happy birthday", 
        "promotion", 
        "train pnr", 
        "status: confirmed"
    ]
    
    # Needs to match specific phrases but NOT have risk indicators
    risk_indicators = ["link", "http", "pin", "otp", "urgent", "blocked", "suspended", "arrest"]
    
    if any(p in t for p in safe_patterns) and not any(r in t for r in risk_indicators):
        return True, 0.90, "Matches known safe conversational patterns"
        
    return False, 0.0, ""
