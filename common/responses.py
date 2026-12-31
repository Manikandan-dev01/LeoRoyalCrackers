"""
common/responses.py – Standardized API responses
"""

from rest_framework import status
from rest_framework.response import Response


def err_response(message: str, http_status=status.HTTP_400_BAD_REQUEST) -> Response:
    """Standardized error response (never exposes raw server exceptions)."""
    return Response({"message": message}, status=http_status)


def success_response(message: str, data=None, http_status=status.HTTP_200_OK, **kwargs) -> Response:
    """Standardized success response."""
    payload = {"message": message}
    if data is not None:
        payload["data"] = data
    payload.update(kwargs)
    return Response(payload, status=http_status)
