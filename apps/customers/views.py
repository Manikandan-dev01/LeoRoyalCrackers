import logging
from django.db import transaction
from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework import status

from common.responses import err_response
from .models import Customer, CustomerProducts
from .serializers import CustomerSerializer
from .services import create_customer_with_products

logger = logging.getLogger(__name__)


class CustomerAPIView(APIView):
    """Customer main table – POST, GET, PUT"""

    def get(self, request):
        customer_uid = request.GET.get("customer_uid")
        status_param = request.GET.get("status")

        if customer_uid:
            customer = (
                Customer.objects
                .prefetch_related("products")
                .filter(customer_uid=customer_uid)
                .first()
            )
            if customer:
                return Response(
                    {"message": "Customer retrieved successfully", "data": CustomerSerializer(customer).data},
                    status=status.HTTP_200_OK,
                )
            return err_response("Customer not found", status.HTTP_404_NOT_FOUND)

        customers = Customer.objects.filter(flag=True).order_by("-id")
        if status_param == "pending":
            customers = customers.filter(sentTocustomer__iexact="pending")
        elif status_param == "completed":
            customers = customers.filter(sentTocustomer__iexact="completed")

        customers = customers.prefetch_related("products")
        return Response(
            {"message": "Customers retrieved successfully", "data": CustomerSerializer(customers, many=True).data},
            status=status.HTTP_200_OK,
        )

    def post(self, request):
        data = request.data or {}
        customer_uid = data.get("customer_uid")
        products_list = data.get("products", [])

        if not customer_uid:
            return err_response("customer_uid is required")

        existing_customer = Customer.objects.filter(customer_uid=customer_uid).first()
        if existing_customer:
            serializer = CustomerSerializer(existing_customer, data=data, partial=True)
            if serializer.is_valid():
                serializer.save()
                return Response(
                    {"message": "Customer updated successfully", "data": serializer.data},
                    status=status.HTTP_200_OK,
                )
            return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)

        try:
            customer = create_customer_with_products(data, products_list)
            return Response(
                {"message": "Customer created successfully", "data": CustomerSerializer(customer).data},
                status=status.HTTP_201_CREATED,
            )
        except Exception:
            logger.exception("Error creating customer uid: %s", customer_uid)
            return err_response("Failed to create customer. Please try again.")

    def put(self, request):
        customer_uid = request.data.get("customer_uid")
        if not customer_uid:
            return err_response("Customer UID is required for update")

        customer = Customer.objects.filter(customer_uid=customer_uid).first()
        if not customer:
            return err_response("Customer not found", status.HTTP_404_NOT_FOUND)

        data = request.data.copy() if hasattr(request.data, "copy") else dict(request.data)
        if "customerName" in data and "cus_name" not in data:
            data["cus_name"] = data["customerName"]
        if "phoneNumber" in data and "cus_mobileNumber" not in data:
            data["cus_mobileNumber"] = data["phoneNumber"]
        if "phone" in data and "cus_mobileNumber" not in data:
            data["cus_mobileNumber"] = data["phone"]
        if "mobile" in data and "cus_mobileNumber" not in data:
            data["cus_mobileNumber"] = data["mobile"]

        serializer = CustomerSerializer(customer, data=data, partial=True)
        if serializer.is_valid():
            serializer.save()
            return Response(
                {"message": "Customer Updated Successfully", "data": serializer.data},
                status=status.HTTP_200_OK,
            )
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)

    def delete(self, request):
        customer_uid = request.GET.get("customer_uid") or (request.data and request.data.get("customer_uid"))
        customer_id = request.GET.get("id") or (request.data and request.data.get("id"))

        customer = None
        if customer_uid:
            customer = Customer.objects.filter(customer_uid=customer_uid).first()
        elif customer_id:
            customer = Customer.objects.filter(id=customer_id).first()

        if not customer:
            return err_response("Customer not found", status.HTTP_404_NOT_FOUND)

        # Soft delete (flag=False) to preserve historical transactions and relationships
        customer.flag = False
        customer.save()
        return Response(
            {"message": "Customer order deleted successfully", "customer_uid": customer.customer_uid},
            status=status.HTTP_200_OK,
        )


class CustomerProductsAPIView(APIView):
    """CustomerProducts table – GET / POST"""

    def get(self, request):
        customer_uid = request.GET.get("customer_uid")
        qs = CustomerProducts.objects.all()
        if customer_uid:
            qs = qs.filter(customer_uid=customer_uid)
        return Response(
            {"message": "Customer products retrieved successfully", "data": list(qs.values())},
            status=status.HTTP_200_OK,
        )

    def post(self, request):
        customer_uid = request.data.get("customer_uid")
        products_list = request.data.get("products", [])

        if not customer_uid or not products_list:
            return err_response("customer_uid and products array are required")

        try:
            with transaction.atomic():
                CustomerProducts.objects.filter(customer_id=customer_uid).delete()
                CustomerProducts.objects.bulk_create([
                    CustomerProducts(
                        customer_id=customer_uid,
                        product_id=p.get("product_id"),
                        product_type=p.get("product_type"),
                        product_name=p.get("product_name"),
                        quantity=p.get("quantity", 1),
                        mrp_price=p.get("mrp_price", 0),
                        offers=p.get("offers", 0),
                        net_amount=p.get("net_amount", 0),
                        has_offer=p.get("has_offer", False),
                    )
                    for p in products_list
                ])
            return Response(
                {"message": "Customer products saved successfully", "count": len(products_list)},
                status=status.HTTP_201_CREATED,
            )
        except Exception:
            logger.exception("Error inserting customer products for uid: %s", customer_uid)
            return err_response("Failed to insert customer products. Please try again.")
