from rest_framework import serializers
from django.contrib.auth.hashers import make_password
from .models import SignUp


class SignUpSerializer(serializers.ModelSerializer):
    password = serializers.CharField(write_only=True, min_length=6)
    confirmpassword = serializers.CharField(write_only=True, min_length=6)

    class Meta:
        model = SignUp
        fields = ["id", "name", "age", "gender", "password", "confirmpassword"]
        read_only_fields = ["id"]

    def validate(self, attrs):
        if attrs["password"] != attrs["confirmpassword"]:
            raise serializers.ValidationError({"confirmpassword": "Passwords do not match."})
        return attrs

    def create(self, validated_data):
        password = validated_data.pop("password")
        validated_data.pop("confirmpassword")
        # Store only the hashed password; confirmpassword is not persisted.
        return SignUp.objects.create(
            **validated_data,
            password=make_password(password),
            confirmpassword="",
        )
