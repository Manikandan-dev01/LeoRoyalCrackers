from rest_framework import serializers
from .models import ShopAuth


class ShopAuthSerializer(serializers.ModelSerializer):
    class Meta:
        model = ShopAuth
        fields = ['id', 'ShopFlag']
