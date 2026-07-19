"""
ScamShield Role-Based Access Control (RBAC) Middleware.

Hackathon implementation: simple header-based role verification.
Production path: Replace with OAuth2 + SAML for agency SSO integration.

PRODUCTION EXTENSION NOTES:
───────────────────────────
1. Replace X-Officer-Role header with JWT tokens from an OAuth2 provider
   (e.g., Keycloak, Auth0, or agency-internal Active Directory via SAML).
2. Roles would map to agency designations:
   - 'viewer'  → Beat constable, call center operator (read-only dashboard)
   - 'analyst' → Cyber cell inspector (read + feedback + report generation)
   - 'admin'   → SP/DCP-level officer (full access + case escalation + audit)
3. Add row-level security: analysts only see cases from their district/state.
4. Implement MFA for admin-level access.
5. Integrate with NIC (National Informatics Centre) SSO for pan-India deployment.
"""

from enum import Enum
from fastapi import Header, HTTPException, Depends


class OfficerRole(str, Enum):
    VIEWER = "viewer"      # Read-only dashboard access
    ANALYST = "analyst"    # Can review cases, generate reports, submit feedback
    ADMIN = "admin"        # Full access including case deletion and system config


# Simple demo credentials (in production: JWT validation against IdP)
DEMO_TOKENS = {
    "viewer-token-demo": OfficerRole.VIEWER,
    "analyst-token-demo": OfficerRole.ANALYST,
    "admin-token-demo": OfficerRole.ADMIN,
}

ROLE_HIERARCHY = {
    OfficerRole.VIEWER: 0,
    OfficerRole.ANALYST: 1,
    OfficerRole.ADMIN: 2,
}


def get_current_role(
    x_officer_role: str = Header(default="analyst", alias="X-Officer-Role"),
    x_auth_token: str = Header(default="analyst-token-demo", alias="X-Auth-Token"),
) -> OfficerRole:
    """
    Resolve the officer's role from request headers.
    In production, this would validate a JWT and extract claims.
    """
    # Validate token
    token_role = DEMO_TOKENS.get(x_auth_token)
    if token_role is None:
        raise HTTPException(status_code=401, detail="Invalid authentication token")

    # Validate claimed role matches token permissions
    try:
        claimed = OfficerRole(x_officer_role)
    except ValueError:
        raise HTTPException(status_code=400, detail=f"Invalid role: {x_officer_role}")

    if ROLE_HIERARCHY[claimed] > ROLE_HIERARCHY[token_role]:
        raise HTTPException(status_code=403, detail="Insufficient privileges for requested role")

    return claimed


def require_analyst(role: OfficerRole = Depends(get_current_role)) -> OfficerRole:
    """Dependency: requires analyst or admin role."""
    if ROLE_HIERARCHY[role] < ROLE_HIERARCHY[OfficerRole.ANALYST]:
        raise HTTPException(status_code=403, detail="Analyst or Admin role required")
    return role


def require_admin(role: OfficerRole = Depends(get_current_role)) -> OfficerRole:
    """Dependency: requires admin role."""
    if role != OfficerRole.ADMIN:
        raise HTTPException(status_code=403, detail="Admin role required")
    return role
