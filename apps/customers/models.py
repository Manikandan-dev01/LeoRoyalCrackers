from django.db import models


class Customer(models.Model):
    customer_uid = models.CharField(max_length=50, unique=True, db_column='customer_uid', db_index=True)
    cus_name = models.CharField(max_length=255, db_column='cus_name', null=True, blank=True)
    cus_mobileNumber = models.CharField(max_length=20, db_column='cus_mobilenumber', null=True, blank=True)
    state = models.CharField(max_length=255, db_column='state', null=True, blank=True)
    area = models.CharField(max_length=255, db_column='area', null=True, blank=True)
    city = models.CharField(max_length=100, db_column='city', null=True, blank=True)
    note = models.TextField(db_column='note', null=True, blank=True)
    Hand_fee = models.DecimalField(max_digits=10, decimal_places=2, db_column='hand_fee', null=True, blank=True, default=0)

    total_products = models.IntegerField(default=0, db_column='total_products')
    total_mrp = models.DecimalField(max_digits=10, decimal_places=2, default=0.00, db_column='total_mrp')
    total_net_amount = models.DecimalField(max_digits=10, decimal_places=2, default=0.00, db_column='total_net_amount')

    Payment = models.CharField(max_length=100, db_column='payment', null=True, blank=True, default='No')
    sentTocustomer = models.CharField(max_length=20, default='Pending', db_column='sent_to_customer', null=True, blank=True)
    flag = models.BooleanField(default=True, db_column='flag')
    created_at = models.DateTimeField(auto_now_add=True, db_column='created_at')

    class Meta:
        db_table = 'customer'
        app_label = 'Employee'

    def __str__(self):
        return f"{self.cus_name} ({self.customer_uid})"


class CustomerProducts(models.Model):
    id = models.BigAutoField(primary_key=True)
    customer = models.ForeignKey(Customer, to_field='customer_uid', on_delete=models.CASCADE, related_name='products', db_column='customer_uid')
    product_id = models.IntegerField(db_column='product_id', null=True, blank=True)
    product_type = models.CharField(max_length=100, db_column='product_type', null=True, blank=True)
    product_name = models.CharField(max_length=255, db_column='product_name', null=True, blank=True)
    quantity = models.IntegerField(default=1, db_column='quantity')
    mrp_price = models.DecimalField(max_digits=10, decimal_places=2, db_column='mrp_price', null=True, blank=True)
    offers = models.DecimalField(max_digits=5, decimal_places=2, db_column='offers', null=True, blank=True)
    net_amount = models.DecimalField(max_digits=10, decimal_places=2, db_column='net_amount', null=True, blank=True)
    has_offer = models.BooleanField(default=False, db_column='has_offer')

    class Meta:
        db_table = 'customer_products'
        app_label = 'Employee'
