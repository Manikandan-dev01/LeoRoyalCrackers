from django.urls import path
from .views import CustomerAPIView, CustomerProductsAPIView

urlpatterns = [
    path("customers/", CustomerAPIView.as_view(), name="customers-api"),
    path("customer-products/", CustomerProductsAPIView.as_view(), name="customer-products-api"),
]
