from django.db import transaction
from .models import Product, ProductTypes


def get_all_active_products():
    return Product.objects.all().order_by("-id")


def get_product_by_id(product_id: int):
    return Product.objects.filter(id=product_id, flag=True).first()


def soft_delete_product(product_id: int) -> bool:
    product = Product.objects.filter(id=product_id).first()
    if not product:
        return False
    product.flag = False
    product.save(update_fields=["flag"])
    return True


def get_all_product_types():
    return ProductTypes.objects.all().order_by("-id")
