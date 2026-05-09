from decimal import Decimal

from django.db.models import Count, Sum
from django.db.models.functions import Coalesce, ExtractMonth, ExtractYear, TruncDate
from django.utils import timezone
from rest_framework import status, viewsets
from rest_framework.decorators import api_view
from rest_framework.response import Response

from .models import Component, Payment, Vehicle, VehicleIssue
from .serializers import (
    ComponentSerializer,
    PaymentSerializer,
    VehicleIssueSerializer,
    VehicleSerializer,
)


class ComponentViewSet(viewsets.ModelViewSet):
    queryset = Component.objects.all().order_by("-created_at")
    serializer_class = ComponentSerializer


class VehicleViewSet(viewsets.ModelViewSet):
    queryset = Vehicle.objects.all().prefetch_related("issues").order_by("-created_at")
    serializer_class = VehicleSerializer


class VehicleIssueViewSet(viewsets.ModelViewSet):
    queryset = (
        VehicleIssue.objects.select_related("vehicle", "selected_component")
        .all()
        .order_by("-created_at")
    )
    serializer_class = VehicleIssueSerializer


class PaymentViewSet(viewsets.ModelViewSet):
    queryset = Payment.objects.select_related("vehicle").all().order_by("-created_at")
    serializer_class = PaymentSerializer


@api_view(["POST"])
def calculate_payment(request, vehicle_id):
    try:
        vehicle = Vehicle.objects.get(pk=vehicle_id)
    except Vehicle.DoesNotExist:
        return Response(
            {"detail": "Vehicle not found."},
            status=status.HTTP_404_NOT_FOUND,
        )

    issues = vehicle.issues.select_related("selected_component").all()
    subtotal = sum((issue.total_cost for issue in issues), Decimal("0.00"))
    tax_percentage = Decimal(str(request.data.get("tax_percentage", "18")))
    tax_amount = (subtotal * tax_percentage) / Decimal("100")
    total_amount = subtotal + tax_amount

    payment, _ = Payment.objects.update_or_create(
        vehicle=vehicle,
        defaults={
            "subtotal": subtotal,
            "tax_percentage": tax_percentage,
            "tax_amount": tax_amount,
            "total_amount": total_amount,
            "is_paid": bool(request.data.get("is_paid", False)),
            "paid_at": timezone.now() if request.data.get("is_paid") else None,
        },
    )
    if payment.is_paid and not vehicle.is_completed:
        vehicle.is_completed = True
        vehicle.save(update_fields=["is_completed"])

    return Response(PaymentSerializer(payment).data, status=status.HTTP_200_OK)


@api_view(["GET"])
def revenue_stats(request):
    payment_qs = Payment.objects.annotate(revenue_date=Coalesce("paid_at", "created_at"))

    daily = (
        payment_qs.annotate(day=TruncDate("revenue_date"))
        .values("day")
        .annotate(revenue=Sum("total_amount"), count=Count("id"))
        .order_by("day")
    )
    monthly = (
        payment_qs.annotate(
            year=ExtractYear("revenue_date"),
            month=ExtractMonth("revenue_date"),
        )
        .values("year", "month")
        .annotate(revenue=Sum("total_amount"), count=Count("id"))
        .order_by("year", "month")
    )
    yearly = (
        payment_qs.annotate(year=ExtractYear("revenue_date"))
        .values("year")
        .annotate(revenue=Sum("total_amount"), count=Count("id"))
        .order_by("year")
    )

    return Response(
        {
            "daily": list(daily),
            "monthly": list(monthly),
            "yearly": list(yearly),
        }
    )
