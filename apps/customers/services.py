from django.db import transaction
from .models import Customer, CustomerProducts


def create_customer_with_products(data: dict, products_list: list) -> Customer:
    """
    Atomically creates a parent Customer row and related CustomerProducts rows.
    """
    total_products = int(data.get("total_products", 0) or 0)
    total_mrp = float(data.get("total_mrp", 0) or 0)
    total_net_amount = float(data.get("total_net_amount", 0) or 0)

    with transaction.atomic():
        customer = Customer.objects.create(
            customer_uid=data.get("customer_uid"),
            cus_name=data.get("cus_name"),
            cus_mobileNumber=data.get("cus_mobileNumber"),
            state=data.get("state"),
            city=data.get("city"),
            area=data.get("area"),
            note=data.get("note"),
            Hand_fee=data.get("Hand_fee", 0),
            Payment=data.get("Payment", "No"),
            sentTocustomer=data.get("sentTocustomer", "Pending"),
            total_products=total_products,
            total_mrp=total_mrp,
            total_net_amount=total_net_amount,
            flag=data.get("flag", True),
        )

        if products_list:
            CustomerProducts.objects.bulk_create([
                CustomerProducts(
                    customer=customer,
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

        return customer
