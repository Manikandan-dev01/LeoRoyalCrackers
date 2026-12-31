from unittest import TestCase
from unittest.mock import patch, MagicMock
from common.tokens import generate_admin_token, verify_admin_token
from .models import SignUp
from .serializers import SignUpSerializer
from .views import Students
from rest_framework.test import APIRequestFactory


class AuthenticationUnitTest(TestCase):
    def test_token_generation_format(self):
        token = generate_admin_token(1, "TestAdmin")
        self.assertIsInstance(token, str)
        self.assertIn(":", token)

    def test_invalid_token(self):
        self.assertIsNone(verify_admin_token("invalid.token.here"))
        self.assertIsNone(verify_admin_token(""))
        self.assertIsNone(verify_admin_token(None))

    def test_signup_model_fields_do_not_contain_shopopen(self):
        field_names = [f.name for f in SignUp._meta.fields]
        self.assertNotIn("shopOpen", field_names)
        self.assertEqual(field_names, ["id", "name", "age", "gender", "password", "confirmpassword"])

    def test_signup_serializer_validation_and_creation(self):
        data = {
            "name": "Divya",
            "age": 26,
            "gender": "Female",
            "password": "securepassword",
            "confirmpassword": "securepassword",
        }
        serializer = SignUpSerializer(data=data)
        self.assertTrue(serializer.is_valid(), serializer.errors)

        with patch.object(SignUp.objects, "create") as mock_create:
            mock_user = MagicMock()
            mock_user.id = 15
            mock_user.name = "Divya"
            mock_user.age = 26
            mock_user.gender = "Female"
            mock_create.return_value = mock_user

            user = serializer.save()
            self.assertEqual(user.name, "Divya")
            mock_create.assert_called_once()
            call_kwargs = mock_create.call_args.kwargs
            # Verify shopOpen is not passed
            self.assertNotIn("shopOpen", call_kwargs)
            self.assertEqual(call_kwargs["name"], "Divya")
            self.assertEqual(call_kwargs["age"], 26)
            self.assertEqual(call_kwargs["gender"], "Female")

    def test_students_post_registration_success(self):
        factory = APIRequestFactory()
        payload = {
            "name": "Divya",
            "age": 26,
            "gender": "Female",
            "password": "securepassword",
            "confirmpassword": "securepassword",
        }
        request = factory.post("/Student/", payload, format="json")

        with patch.object(SignUp.objects, "create") as mock_create:
            mock_user = MagicMock()
            mock_user.id = 15
            mock_user.name = "Divya"
            mock_user.age = 26
            mock_user.gender = "Female"
            mock_create.return_value = mock_user

            view = Students.as_view()
            response = view(request)
            self.assertEqual(response.status_code, 201)
            self.assertEqual(response.data["message"], "User Created Successfully")
            self.assertEqual(response.data["data"]["name"], "Divya")
            self.assertIn("token", response.data)

