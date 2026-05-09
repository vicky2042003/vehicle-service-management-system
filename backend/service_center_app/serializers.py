from decimal import Decimal

from rest_framework import serializers

from .models import Component, Payment, Vehicle, VehicleIssue


class ComponentSerializer(serializers.ModelSerializer):
    class Meta:
        model = Component
        fields = "__all__"


class VehicleIssueSerializer(serializers.ModelSerializer):
    selected_component_name = serializers.CharField(
        source="selected_component.name", read_only=True
    )
    selected_component_price = serializers.DecimalField(
        source="selected_component.price",
        max_digits=10,
        decimal_places=2,
        read_only=True,
    )
    total_cost = serializers.DecimalField(max_digits=10, decimal_places=2, read_only=True)

    class Meta:
        model = VehicleIssue
        fields = [
            "id",
            "vehicle",
            "title",
            "details",
            "selected_component",
            "selected_component_name",
            "selected_component_price",
            "labor_charge",
            "status",
            "total_cost",
            "created_at",
        ]


class VehicleSerializer(serializers.ModelSerializer):
    issues = VehicleIssueSerializer(many=True, read_only=True)
    total_issue_cost = serializers.SerializerMethodField()

    class Meta:
        model = Vehicle
        fields = [
            "id",
            "vehicle_number",
            "owner_name",
            "model",
            "issue_description",
            "is_completed",
            "created_at",
            "issues",
            "total_issue_cost",
        ]

    def get_total_issue_cost(self, obj):
        total = Decimal("0.00")
        for issue in obj.issues.select_related("selected_component").all():
            total += issue.total_cost
        return total


class PaymentSerializer(serializers.ModelSerializer):
    vehicle_number = serializers.CharField(source="vehicle.vehicle_number", read_only=True)

    class Meta:
        model = Payment
        fields = "__all__"
        read_only_fields = ["paid_at", "created_at"]

