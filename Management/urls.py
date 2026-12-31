"""
Management/urls.py – Leo Crackers URL Configuration (Modular routing)
"""

from django.urls import path, include

urlpatterns = [
    # --- Authentication (Student SignUp, Login, Verification) ---
    path("", include("apps.authentication.urls")),

    # --- Products & Product Types ---
    path("", include("apps.products.urls")),

    # --- Customers & Customer Orders ---
    path("", include("apps.customers.urls")),

    # --- Offers & Offer Bundles ---
    path("", include("apps.offers.urls")),

    # --- WhatsApp Cloud API Order Forwarding ---
    path("", include("apps.orders.urls")),

    # --- Shop Auth & Operating Status ---
    path("", include("apps.shop.urls")),
]
