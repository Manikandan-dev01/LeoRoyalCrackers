from django.urls import path
from .views import Students, VerifyAdminAPIView

urlpatterns = [
    path("Student/", Students.as_view(), name="student-api"),
    path("Student/verify/", VerifyAdminAPIView.as_view(), name="student-verify-api"),
    path("admin/verify/", VerifyAdminAPIView.as_view(), name="admin-verify-api"),
]
