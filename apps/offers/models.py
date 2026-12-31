from django.db import models


class OfferSingleData(models.Model):
    id = models.BigAutoField(primary_key=True)
    offer_id = models.CharField(max_length=100, unique=True, db_index=True)
    total_products = models.IntegerField(default=0)
    total_quantity = models.IntegerField(default=0)
    total_mrp = models.DecimalField(max_digits=10, decimal_places=2, default=0.00)
    total_netprice = models.DecimalField(max_digits=10, decimal_places=2, default=0.00)
    banner_image = models.TextField(null=True, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        db_table = 'offer_single_data'
        app_label = 'Employee'

    def __str__(self):
        return f"Offer {self.offer_id}"


class OfferProducts(models.Model):
    id = models.BigAutoField(primary_key=True)
    offer = models.ForeignKey(OfferSingleData, to_field='offer_id', on_delete=models.CASCADE, related_name='products', db_column='offer_id')
    product_type = models.CharField(max_length=100)
    product_name = models.CharField(max_length=255)
    quantity = models.IntegerField(default=1)
    mrp_price = models.DecimalField(max_digits=10, decimal_places=2)
    offer_price = models.DecimalField(max_digits=10, decimal_places=2)
    net_price = models.DecimalField(max_digits=10, decimal_places=2)
    product_image = models.TextField(null=True, blank=True)

    class Meta:
        db_table = 'offer_products'
        app_label = 'Employee'
