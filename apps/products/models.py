from django.db import models


class Product(models.Model):
    id = models.BigAutoField(primary_key=True)
    product_name = models.CharField(max_length=255)
    product_type = models.CharField(max_length=100)
    mrp_price = models.DecimalField(max_digits=10, decimal_places=2)
    offers = models.DecimalField(max_digits=5, decimal_places=2, null=True, blank=True)
    net_amount = models.DecimalField(max_digits=10, decimal_places=2)
    stock_date = models.DateField()
    product_image = models.TextField(null=True, blank=True)
    product_description = models.TextField(null=True, blank=True)
    flag = models.BooleanField(default=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        db_table = 'product'
        app_label = 'Employee'

    def __str__(self):
        return self.product_name


class ProductTypes(models.Model):
    id = models.BigAutoField(primary_key=True)
    type_name = models.CharField(max_length=255, unique=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        db_table = 'product_types'
        app_label = 'Employee'

    def __str__(self):
        return self.type_name
