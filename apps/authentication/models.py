from django.db import models


class SignUp(models.Model):
    id = models.BigAutoField(primary_key=True)
    name = models.CharField(max_length=100)
    age = models.IntegerField()
    gender = models.CharField(max_length=15)
    password = models.CharField(max_length=255)
    confirmpassword = models.CharField(max_length=255)

    class Meta:
        db_table = 'signup'
        app_label = 'Employee'

    def __str__(self):
        return self.name
