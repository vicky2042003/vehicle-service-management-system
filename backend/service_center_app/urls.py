from django.urls import include, path
from rest_framework.routers import DefaultRouter

from .views import (
    ComponentViewSet,
    PaymentViewSet,
    VehicleIssueViewSet,
    VehicleViewSet,
    calculate_payment,
    revenue_stats,
)

router = DefaultRouter()
router.register(r"components", ComponentViewSet)
router.register(r"vehicles", VehicleViewSet)
router.register(r"vehicle-issues", VehicleIssueViewSet)
router.register(r"payments", PaymentViewSet)

urlpatterns = [
    path("", include(router.urls)),
    path("vehicles/<int:vehicle_id>/calculate-payment/", calculate_payment),
    path("revenue-stats/", revenue_stats),
]
