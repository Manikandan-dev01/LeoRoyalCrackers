from rest_framework import serializers
from .models import Customer, CustomerProducts


class CustomerProductsSerializer(serializers.ModelSerializer):
    class Meta:
        model = CustomerProducts
        fields = [
            "id", "customer", "product_id", "product_type", "product_name",
            "quantity", "mrp_price", "offers", "net_amount", "has_offer",
        ]
        read_only_fields = ["customer"]


class CustomerSerializer(serializers.ModelSerializer):
    products = CustomerProductsSerializer(many=True, read_only=True)

    class Meta:
        model = Customer
        fields = "__all__"
