from django.urls import path
from .views import WhatsAppOrderAPIView

urlpatterns = [
    path("whatsapp-order/", WhatsAppOrderAPIView.as_view(), name="whatsapp-order-api"),
]
