import logging
from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework import status

from common.tokens import generate_admin_token, get_admin_from_request
from common.responses import err_response, success_response
from .models import SignUp
from .serializers import SignUpSerializer
from .services import authenticate_admin_user

logger = logging.getLogger(__name__)


class Students(APIView):
    """
    POST /Student/ – Register a new admin OR login via POST payload
    GET  /Student/ – Admin login via query params (?name=...&password=...)
    """

    def post(self, request):
        data = request.data or {}

        # 1. Handle login if password provided without confirmpassword
        if ("username" in data or "name" in data) and "password" in data and "confirmpassword" not in data:
            name = (data.get("username") or data.get("name") or "").strip()
            password = data.get("password", "")
            auth_result = authenticate_admin_user(name, password)
            if auth_result:
                return Response(
                    {
                        "message": "Login successful",
                        "token": auth_result["token"],
                        "user_details": auth_result["user_details"],
                    },
                    status=status.HTTP_200_OK,
                )
            return err_response("Invalid name or password", status.HTTP_401_UNAUTHORIZED)

        # 2. Otherwise handle registration
        serializer = SignUpSerializer(data=data)
        if serializer.is_valid():
            try:
                user = serializer.save()
            except Exception as e:
                logger.exception("Error creating user during registration: %s", e)
                return err_response(f"Registration failed: {e}", status.HTTP_400_BAD_REQUEST)

            safe_data = {
                "id": user.id,
                "name": user.name,
                "age": user.age,
                "gender": user.gender,
                "role": "admin",
            }
            token = generate_admin_token(user.id, user.name)
            return Response(
                {"message": "User Created Successfully", "token": token, "data": safe_data},
                status=status.HTTP_201_CREATED,
            )
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)

    def get(self, request):
        name = request.GET.get("name", "").strip()
        password = request.GET.get("password", "")

        if not name or not password:
            return err_response("Name and password are required", status.HTTP_400_BAD_REQUEST)

        auth_result = authenticate_admin_user(name, password)
        if auth_result:
            return Response(
                {
                    "message": "Login successful",
                    "token": auth_result["token"],
                    "user_details": auth_result["user_details"],
                },
                status=status.HTTP_200_OK,
            )

        return err_response("Invalid name or password", status.HTTP_401_UNAUTHORIZED)


class VerifyAdminAPIView(APIView):
    """
    GET /Student/verify/ – Validate the currently held admin auth token
    """

    def get(self, request):
        admin = get_admin_from_request(request)
        if admin:
            return Response(
                {"message": "Admin session is valid", "valid": True, "user": admin},
                status=status.HTTP_200_OK,
            )
        return Response(
            {"message": "Unauthorized: Session is invalid or expired.", "valid": False},
            status=status.HTTP_401_UNAUTHORIZED,
        )
