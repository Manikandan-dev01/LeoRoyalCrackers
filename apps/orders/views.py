"""
apps/orders/views.py – WhatsApp Cloud API Order Forwarding Service
"""

import logging
import requests
from django.conf import settings
from rest_framework import status
from rest_framework.parsers import FormParser, MultiPartParser
from rest_framework.response import Response
from rest_framework.views import APIView

logger = logging.getLogger(__name__)

MAX_PDF_SIZE_BYTES = 10 * 1024 * 1024  # 10 MB limit


class WhatsAppOrderAPIView(APIView):
    """
    POST /whatsapp-order/
    Receives order PDF from React and forwards it to the shop's WhatsApp number.
    """

    parser_classes = [MultiPartParser, FormParser]

    def post(self, request):
        pdf = request.FILES.get("file")
        if not pdf:
            return Response({"message": "PDF file is required"}, status=status.HTTP_400_BAD_REQUEST)

        # File validation: check file size
        if pdf.size > MAX_PDF_SIZE_BYTES:
            return Response(
                {"message": "File size exceeds the 10MB limit."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        # File validation: check file extension and content type
        if not pdf.name.lower().endswith(".pdf"):
            return Response(
                {"message": "Only PDF files are permitted."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        token = getattr(settings, "WHATSAPP_TOKEN", "")
        phone_id = getattr(settings, "WHATSAPP_PHONE_NUMBER_ID", "")
        to = getattr(settings, "WHATSAPP_TO", "")

        if not all([token, phone_id, to]):
            logger.warning("WhatsApp integration not configured – missing settings.")
            return Response(
                {"message": "WhatsApp integration is not configured on this server."},
                status=status.HTTP_501_NOT_IMPLEMENTED,
            )

        api_version = getattr(settings, "WHATSAPP_API_VERSION", "v21.0")
        graph = f"https://graph.facebook.com/{api_version}"
        headers = {"Authorization": f"Bearer {token}"}

        customer = request.data.get("customer_name", "")
        city = request.data.get("city", "")
        order_id = request.data.get("order_id", "")
        filename = pdf.name

        # 1) Upload the PDF to WhatsApp Media endpoint
        try:
            up = requests.post(
                f"{graph}/{phone_id}/media",
                headers=headers,
                data={"messaging_product": "whatsapp", "type": "application/pdf"},
                files={"file": (filename, pdf.read(), "application/pdf")},
                timeout=30,
            )
        except requests.RequestException:
            logger.exception("WhatsApp media upload request failed")
            return Response(
                {"message": "Failed to reach WhatsApp API. Please try again."},
                status=status.HTTP_502_BAD_GATEWAY,
            )

        if up.status_code != 200:
            logger.error("WhatsApp media upload failed: %s", up.status_code)
            return Response(
                {"message": "Media upload to WhatsApp failed."},
                status=status.HTTP_502_BAD_GATEWAY,
            )

        media_id = up.json().get("id")

        # 2) Send the document message
        template = getattr(settings, "WHATSAPP_TEMPLATE_NAME", "")
        if template:
            payload = {
                "messaging_product": "whatsapp",
                "to": to,
                "type": "template",
                "template": {
                    "name": template,
                    "language": {"code": getattr(settings, "WHATSAPP_TEMPLATE_LANG", "en")},
                    "components": [
                        {
                            "type": "header",
                            "parameters": [
                                {"type": "document", "document": {"id": media_id, "filename": filename}}
                            ],
                        },
                        {
                            "type": "body",
                            "parameters": [
                                {"type": "text", "text": customer or "-"},
                                {"type": "text", "text": city or "-"},
                                {"type": "text", "text": order_id or "-"},
                            ],
                        },
                    ],
                },
            }
        else:
            payload = {
                "messaging_product": "whatsapp",
                "to": to,
                "type": "document",
                "document": {
                    "id": media_id,
                    "filename": filename,
                    "caption": f"New order – {customer} ({city})",
                },
            }

        try:
            res = requests.post(
                f"{graph}/{phone_id}/messages",
                headers=headers,
                json=payload,
                timeout=30,
            )
        except requests.RequestException:
            logger.exception("WhatsApp send request failed")
            return Response(
                {"message": "Failed to send WhatsApp message. Please try again."},
                status=status.HTTP_502_BAD_GATEWAY,
            )

        if res.status_code != 200:
            logger.error("WhatsApp send failed: %s", res.status_code)
            return Response(
                {"message": "Failed to send WhatsApp message."},
                status=status.HTTP_502_BAD_GATEWAY,
            )

        return Response({"message": "Order PDF sent to WhatsApp"}, status=status.HTTP_200_OK)
