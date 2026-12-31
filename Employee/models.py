"""
Employee/models.py – Re-exports modular models from apps package.
Preserves existing model references and database table mapping.
"""
# change
from apps.authentication.models import SignUp
from apps.products.models import Product, ProductTypes
from apps.customers.models import Customer, CustomerProducts
from apps.offers.models import OfferSingleData, OfferProducts
from apps.shop.models import ShopAuth

__all__ = [
    "SignUp",
    "Product",
    "ProductTypes",
    "Customer",
    "CustomerProducts",
    "OfferSingleData",
    "OfferProducts",
    "ShopAuth",
]
