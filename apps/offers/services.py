from django.db import transaction
from .models import OfferSingleData, OfferProducts


def create_offer_with_products(data: dict, products_list: list) -> OfferSingleData:
    offer_id = data.get("offer_id")
    banner_image = data.get("banner_image", "")

    with transaction.atomic():
        if products_list:
            total_products = len(products_list)
            total_quantity = sum(int(p.get("quantity", 1)) for p in products_list)
            total_mrp = sum(float(p.get("mrp_price", 0)) for p in products_list)
            total_netprice = sum(float(p.get("net_price", 0)) for p in products_list)
        else:
            total_products = int(data.get("total_products", 0) or 0)
            total_quantity = int(data.get("total_quantity", 0) or 0)
            total_mrp = float(data.get("total_mrp", 0) or 0)
            total_netprice = float(data.get("total_netprice", 0) or 0)

        offer_single = OfferSingleData.objects.create(
            offer_id=offer_id,
            total_products=total_products,
            total_quantity=total_quantity,
            total_mrp=total_mrp,
            total_netprice=total_netprice,
            banner_image=banner_image,
        )

        if products_list:
            OfferProducts.objects.bulk_create([
                OfferProducts(
                    offer=offer_single,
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

        return offer_single
