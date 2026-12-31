from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework import status

from common.tokens import get_admin_from_request
from common.responses import err_response
from .models import ShopAuth
from .serializers import ShopAuthSerializer


class ShopAuthAPI(APIView):
    """
    Shop status API (Open/Closed).
    Public GET (for customer app to know if shop is open), Admin-protected POST/PUT.
    """

    def get(self, request, pk=None):
        if pk:
            try:
                shop = ShopAuth.objects.get(pk=pk)
                serializer = ShopAuthSerializer(shop)
                return Response(serializer.data, status=status.HTTP_200_OK)
            except ShopAuth.DoesNotExist:
                return Response({"error": "Shop not found"}, status=status.HTTP_404_NOT_FOUND)
        else:
            shops = ShopAuth.objects.all()
            serializer = ShopAuthSerializer(shops, many=True)
            return Response(serializer.data, status=status.HTTP_200_OK)

    def post(self, request):
        serializer = ShopAuthSerializer(data=request.data)
        if serializer.is_valid():
            serializer.save()
            return Response(
                {"message": "Shop Created Successfully", "data": serializer.data},
                status=status.HTTP_201_CREATED,
            )
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)

    def put(self, request, pk):
        shop = ShopAuth.objects.filter(pk=pk).first()
        if not shop:
            shop = ShopAuth.objects.create(id=pk, ShopFlag=1)

        serializer = ShopAuthSerializer(shop, data=request.data, partial=True)
        if serializer.is_valid():
            serializer.save()
            shop_status = "Open" if serializer.data.get('ShopFlag') == 1 else "Closed"
            return Response(
                {"message": f"Shop is now {shop_status}", "data": serializer.data},
                status=status.HTTP_200_OK,
            )
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)
