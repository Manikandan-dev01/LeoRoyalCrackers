"""
Employee/views.py – Re-exports modular views and token helpers from apps package.
"""

from common.tokens import (
    generate_admin_token,
    verify_admin_token,
    get_admin_from_request,
)
from common.responses import err_response as _err
from apps.authentication.views import Students, VerifyAdminAPIView
from apps.products.views import ProductAPIView, ProductTypesAPIView
from apps.customers.views import CustomerAPIView, CustomerProductsAPIView
from apps.offers.views import OfferAPIView, OfferProductsAPIView
from apps.shop.views import ShopAuthAPI

__all__ = [
    "generate_admin_token",
    "verify_admin_token",
    "get_admin_from_request",
    "_err",
    "Students",
    "VerifyAdminAPIView",
    "ProductAPIView",
    "ProductTypesAPIView",
    "CustomerAPIView",
    "CustomerProductsAPIView",
    "OfferAPIView",
    "OfferProductsAPIView",
    "ShopAuthAPI",
]
