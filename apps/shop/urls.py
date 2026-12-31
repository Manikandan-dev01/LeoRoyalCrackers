from django.urls import path
from .views import ShopAuthAPI

urlpatterns = [
    path("shop-auth/", ShopAuthAPI.as_view(), name="shop-auth-list"),
    path("shop-auth/<int:pk>/", ShopAuthAPI.as_view(), name="shop-auth-detail"),
]
