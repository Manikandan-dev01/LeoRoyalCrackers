from django.urls import path
from .views import ProductAPIView, ProductTypesAPIView

urlpatterns = [
    path("products/", ProductAPIView.as_view(), name="products-api"),
    path("product-types/", ProductTypesAPIView.as_view(), name="product-types-api"),
]
