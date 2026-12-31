from rest_framework import serializers
from .models import OfferProducts, OfferSingleData


class OfferProductsSerializer(serializers.ModelSerializer):
    class Meta:
        model = OfferProducts
        fields = [
            "id", "offer", "product_type", "product_name", "quantity",
            "mrp_price", "offer_price", "net_price", "product_image",
        ]
        read_only_fields = ["offer"]


class OfferSingleDataSerializer(serializers.ModelSerializer):
    products = OfferProductsSerializer(many=True, read_only=True)

    class Meta:
        model = OfferSingleData
        fields = [
            "id", "offer_id", "total_products", "total_quantity",
            "total_mrp", "total_netprice", "banner_image", "created_at", "products",
        ]
