import logging
from django.db import IntegrityError
from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework import status

from common.responses import err_response
from common.tokens import get_admin_from_request
from .models import Product, ProductTypes
from .serializers import ProductDataSerializer, ProductTypesSerializer
from .services import soft_delete_product

logger = logging.getLogger(__name__)


class ProductAPIView(APIView):
    """
    CRUD API for Products.
    """

    def get(self, request):
        product_id = request.GET.get("id")
        if product_id:
            product = Product.objects.filter(id=product_id, flag=True).first()
            if product:
                return Response(
                    {"message": "Product retrieved successfully", "data": ProductDataSerializer(product).data},
                    status=status.HTTP_200_OK,
                )
            return err_response("Product not found", status.HTTP_404_NOT_FOUND)

        products = Product.objects.all().order_by("-id")
        return Response(
            {"message": "Products retrieved successfully", "data": ProductDataSerializer(products, many=True).data},
            status=status.HTTP_200_OK,
        )

    def post(self, request):
        serializer = ProductDataSerializer(data=request.data)
        if serializer.is_valid():
            serializer.save()
            return Response(
                {"message": "Product Created Successfully", "data": serializer.data},
                status=status.HTTP_201_CREATED,
            )
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)

    def put(self, request):
        product_id = request.data.get("id")
        if not product_id:
            return err_response("Product ID is required for update")

        product = Product.objects.filter(id=product_id).first()
        if not product:
            return err_response("Product not found", status.HTTP_404_NOT_FOUND)

        serializer = ProductDataSerializer(product, data=request.data, partial=True)
        if serializer.is_valid():
            serializer.save()
            return Response(
                {"message": "Product Updated Successfully", "data": serializer.data},
                status=status.HTTP_200_OK,
            )
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)

    def delete(self, request):
        product_id = request.GET.get("id")
        if not product_id:
            return err_response("Product ID is required for deletion")

        if soft_delete_product(product_id):
            return Response({"message": "Product Deleted Successfully"}, status=status.HTTP_200_OK)
        return err_response("Product not found", status.HTTP_404_NOT_FOUND)


class ProductTypesAPIView(APIView):
    """
    CRUD API for Product Types (Categories).
    """

    def get(self, request):
        type_id = request.GET.get("id")
        if type_id:
            pt = ProductTypes.objects.filter(id=type_id).first()
            if pt:
                return Response(
                    {"message": "Product type retrieved successfully", "data": ProductTypesSerializer(pt).data},
                    status=status.HTTP_200_OK,
                )
            return err_response("Product type not found", status.HTTP_404_NOT_FOUND)

        pts = ProductTypes.objects.all().order_by("-id")
        return Response(
            {"message": "Product types retrieved successfully", "data": ProductTypesSerializer(pts, many=True).data},
            status=status.HTTP_200_OK,
        )

    def post(self, request):
        serializer = ProductTypesSerializer(data=request.data)
        if serializer.is_valid():
            try:
                serializer.save()
                return Response(
                    {"message": "Product Type Created Successfully", "data": serializer.data},
                    status=status.HTTP_201_CREATED,
                )
            except IntegrityError:
                return err_response("Product type already exists")
            except Exception:
                logger.exception("Error creating product type")
                return err_response("Failed to create product type. Please try again.")
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)

    def put(self, request):
        type_id = request.data.get("id")
        if not type_id:
            return err_response("Product Type ID is required for update")

        pt = ProductTypes.objects.filter(id=type_id).first()
        if not pt:
            return err_response("Product type not found", status.HTTP_404_NOT_FOUND)

        serializer = ProductTypesSerializer(pt, data=request.data)
        if serializer.is_valid():
            serializer.save()
            return Response(
                {"message": "Product Type Updated Successfully", "data": serializer.data},
                status=status.HTTP_200_OK,
            )
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)

    def patch(self, request):
        return self.put(request)

    def delete(self, request):
        type_id = request.GET.get("id")
        if not type_id:
            return err_response("Product Type ID is required for deletion")

        pt = ProductTypes.objects.filter(id=type_id).first()
        if not pt:
            return err_response("Product type not found", status.HTTP_404_NOT_FOUND)

        pt.delete()
        return Response({"message": "Product Type Deleted Successfully"}, status=status.HTTP_200_OK)
