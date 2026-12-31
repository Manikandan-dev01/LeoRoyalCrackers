import logging
from django.db import transaction
from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework import status

from common.responses import err_response
from .models import OfferSingleData, OfferProducts
from .serializers import OfferSingleDataSerializer
from .services import create_offer_with_products

logger = logging.getLogger(__name__)


class OfferAPIView(APIView):
    """OfferSingleData table – GET / POST / PUT / PATCH / DELETE"""

    def get(self, request):
        offer_id = request.GET.get("offer_id")
        if offer_id:
            offer = OfferSingleData.objects.prefetch_related("products").filter(offer_id=offer_id).first()
            if offer:
                return Response(
                    {"message": "Offer retrieved successfully", "data": OfferSingleDataSerializer(offer).data},
                    status=status.HTTP_200_OK,
                )
            return err_response("Offer not found", status.HTTP_404_NOT_FOUND)

        offers = OfferSingleData.objects.prefetch_related("products").order_by("-id")
        return Response(
            {"message": "Offers retrieved successfully", "data": OfferSingleDataSerializer(offers, many=True).data},
            status=status.HTTP_200_OK,
        )

    def post(self, request):
        data = request.data or {}
        offer_id = data.get("offer_id")
        products_list = data.get("products", [])

        if not offer_id:
            return err_response("offer_id is required")

        if OfferSingleData.objects.filter(offer_id=offer_id).exists():
            return err_response("offer_id already exists")

        try:
            offer_single = create_offer_with_products(data, products_list)
            return Response(
                {"message": "Offer created successfully", "data": OfferSingleDataSerializer(offer_single).data},
                status=status.HTTP_201_CREATED,
            )
        except Exception:
            logger.exception("Error creating offer: %s", offer_id)
            return err_response("Failed to create offer. Please try again.")

    def put(self, request):
        offer_id = request.data.get("offer_id")
        if not offer_id:
            return err_response("offer_id is required for update")

        offer = OfferSingleData.objects.filter(offer_id=offer_id).first()
        if not offer:
            return err_response("Offer not found", status.HTTP_404_NOT_FOUND)

        serializer = OfferSingleDataSerializer(offer, data=request.data, partial=True)
        if serializer.is_valid():
            serializer.save()
            return Response(
                {"message": "Offer Data Updated Successfully", "data": serializer.data},
                status=status.HTTP_200_OK,
            )
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)

    def patch(self, request):
        return self.put(request)

    def delete(self, request):
        offer_id = request.GET.get("offer_id")
        if not offer_id:
            return err_response("offer_id is required for deletion")

        offer = OfferSingleData.objects.filter(offer_id=offer_id).first()
        if not offer:
            return err_response("Offer not found", status.HTTP_404_NOT_FOUND)

        offer.delete()   # CASCADE deletes related OfferProducts
        return Response(
            {"message": "Offer and related products deleted successfully"},
            status=status.HTTP_200_OK,
        )


class OfferProductsAPIView(APIView):
    """OfferProducts table – GET / POST / DELETE"""

    def get(self, request):
        offer_id = request.GET.get("offer_id")
        qs = OfferProducts.objects.all()
        if offer_id:
            qs = qs.filter(offer_id=offer_id)
        data = list(
            qs.order_by("id").values(
                "id", "offer_id", "product_type", "product_name",
                "quantity", "mrp_price", "offer_price", "net_price", "product_image",
            )
        )
        return Response(
            {"message": "Offer products retrieved successfully", "data": data},
            status=status.HTTP_200_OK,
        )

    def post(self, request):
        offer_id = request.data.get("offer_id")
        products_list = request.data.get("products", [])

        if not offer_id or not products_list:
            return err_response("offer_id and products array are required")

        try:
            with transaction.atomic():
                OfferProducts.objects.bulk_create([
                    OfferProducts(
                        offer_id=offer_id,
                        product_type=p.get("product_type"),
                        product_name=p.get("product_name"),
                        quantity=p.get("quantity", 1),
                        mrp_price=p.get("mrp_price", 0),
                        offer_price=p.get("offer_price", 0),
                        net_price=p.get("net_price", 0),
                        product_image=p.get("product_image", ""),
                    )
                    for p in products_list
                ])
            return Response(
                {"message": "Offer products inserted successfully", "count": len(products_list)},
                status=status.HTTP_201_CREATED,
            )
        except Exception:
            logger.exception("Error inserting offer products for offer_id: %s", offer_id)
            return err_response("Failed to insert offer products. Please try again.")

    def delete(self, request):
        offer_id = request.GET.get("offer_id")
        if not offer_id:
            return err_response("offer_id is required for deletion")

        deleted, _ = OfferProducts.objects.filter(offer_id=offer_id).delete()
        return Response(
            {"message": "Offer products deleted successfully", "count": deleted},
            status=status.HTTP_200_OK,
        )
