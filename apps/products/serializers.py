from rest_framework import serializers
from .models import Product, ProductTypes


class ProductDataSerializer(serializers.ModelSerializer):
    class Meta:
        model = Product
        fields = "__all__"


class ProductTypesSerializer(serializers.ModelSerializer):
    class Meta:
        model = ProductTypes
        fields = "__all__"
