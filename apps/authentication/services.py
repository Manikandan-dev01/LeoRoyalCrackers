import logging
from django.contrib.auth.hashers import check_password
from common.tokens import generate_admin_token
from .models import SignUp

logger = logging.getLogger(__name__)


def authenticate_admin_user(name: str, password: str) -> dict | None:
    """
    Validates admin credentials and generates a signed token.
    Returns dict with user details and token on success, None on failure.
    """
    if not name or not password:
        return None

    try:
        user = SignUp.objects.filter(name=name.strip()).only("id", "name", "age", "gender", "password").first()
    except Exception:
        logger.exception("DB error during login for user: %s", name)
        return None

    if user and check_password(password, user.password):
        token = generate_admin_token(user.id, user.name)
        return {
            "token": token,
            "user_details": {
                "id": user.id,
                "name": user.name,
                "age": user.age,
                "gender": user.gender,
                "role": "admin",
            },
        }

    return None
