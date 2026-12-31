from django.db import models


class ShopAuth(models.Model):
    id = models.BigAutoField(primary_key=True)
    ShopFlag = models.IntegerField(default=1)  # 1 = Open, 0 = Close

    class Meta:
        db_table = 'shopauth'
        app_label = 'Employee'

    def __str__(self):
        status = "Open" if self.ShopFlag == 1 else "Closed"
        return f"Shop ID: {self.id} - Status: {status}"
