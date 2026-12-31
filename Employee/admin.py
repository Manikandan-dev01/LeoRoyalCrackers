from django.contrib import admin
from .models import Customer, CustomerProducts, OfferProducts, OfferSingleData, Product, ProductTypes, SignUp

admin.site.register(SignUp)
admin.site.register(Product)
admin.site.register(Customer)
admin.site.register(CustomerProducts)
admin.site.register(OfferSingleData)
admin.site.register(OfferProducts)
admin.site.register(ProductTypes)
