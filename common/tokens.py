"""
common/tokens.py – Cryptographic Token Helpers for Admin RBAC
"""

from django.core.signing import TimestampSigner, BadSignature, SignatureExpired
from django.apps import apps


def _get_signer():
    return TimestampSigner()


def generate_admin_token(user_id: int, username: str) -> str:
    """Generate a tamper-proof timestamped auth token for an admin user."""
    return _get_signer().sign(f"{user_id}:{username}")


def verify_admin_token(token: str, max_age: int = 86400 * 7) -> dict | None:
    """Verify an admin auth token. Returns user dict if valid and not expired, else None."""
    if not token:
        return None
    try:
        val = _get_signer().unsign(token, max_age=max_age)
        user_id, username = val.split(":", 1)
        user_id_int = int(user_id)
        try:
            SignUp = apps.get_model("Employee", "SignUp")
            user = SignUp.objects.filter(id=user_id_int).first()
            if user:
                return {
                    "id": user.id,
                    "name": user.name,
                    "age": user.age,
                    "gender": user.gender,
                    "role": "admin",
                }
        except Exception:
            pass

        return {
            "id": user_id_int,
            "name": username,
            "role": "admin",
        }
    except (BadSignature, SignatureExpired, ValueError, Exception):
        return None


def get_admin_from_request(request) -> dict | None:
    """Extract and verify the admin token from Authorization header or params."""
    auth_header = (
        request.headers.get("Authorization")
        or request.META.get("HTTP_AUTHORIZATION")
        or request.META.get("HTTP_X_AUTHORIZATION")
        or ""
    ).strip()
    token = None
    if auth_header.lower().startswith("bearer "):
        token = auth_header[7:].strip().strip('"\'')
    elif auth_header.lower().startswith("token "):
        token = auth_header[6:].strip().strip('"\'')
    elif "token" in request.GET:
        token = request.GET.get("token")
    elif hasattr(request, "data") and isinstance(request.data, dict) and "token" in request.data:
        token = request.data.get("token")

    return verify_admin_token(token)
