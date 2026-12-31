"""
Employee/whatsapp_order.py – Re-exports WhatsAppOrderAPIView from apps.orders.
"""

from apps.orders.views import WhatsAppOrderAPIView

__all__ = ["WhatsAppOrderAPIView"]
