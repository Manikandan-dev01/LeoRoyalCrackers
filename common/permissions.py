"""
common/permissions.py – DRF permissions for Admin authorization
"""

from rest_framework.permissions import BasePermission
from .tokens import get_admin_from_request


class IsAdminUserAuthenticated(BasePermission):
    """
    Allows access only to authenticated admin users with a valid cryptographic token.
    """

    def has_permission(self, request, view):
        admin = get_admin_from_request(request)
        if admin:
            request.admin_user = admin
            return True
        return False
