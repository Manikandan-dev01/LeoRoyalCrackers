from django.urls import path
from .views import OfferAPIView, OfferProductsAPIView

urlpatterns = [
    path("offers/", OfferAPIView.as_view(), name="offers-api"),
    path("offer-products/", OfferProductsAPIView.as_view(), name="offer-products-api"),
]
