from django.test import TestCase
from django.utils import timezone
from rest_framework.test import APIClient

from .models import Component, Payment, Vehicle, VehicleIssue
from .serializers import ComponentSerializer, VehicleIssueSerializer


class BaseServiceCenterTestCase(TestCase):
    def setUp(self):
        self.client = APIClient()
        self.component = Component.objects.create(
            name="Brake Pad",
            component_type="new",
            description="Front brake pad replacement",
            price=2500,
        )
        self.repair_service = Component.objects.create(
            name="Engine Tuning",
            component_type="repair",
            description="Engine repair service",
            price=1500,
        )
        self.vehicle = Vehicle.objects.create(
            vehicle_number="MH12AB1234",
            owner_name="Rohan",
            model="Honda City",
            issue_description="Brake noise",
        )


class ModelBehaviorTests(BaseServiceCenterTestCase):
    def test_vehicle_issue_total_cost_property(self):
        issue = VehicleIssue.objects.create(
            vehicle=self.vehicle,
            title="Brake Inspection",
            details="Replace worn-out pads",
            selected_component=self.component,
            labor_charge=500,
            status="resolved",
        )
        self.assertEqual(issue.total_cost, 3000)

    def test_vehicle_issue_defaults(self):
        issue = VehicleIssue.objects.create(
            vehicle=self.vehicle,
            title="General Inspection",
            labor_charge=100,
        )
        self.assertEqual(issue.status, "pending")
        self.assertEqual(issue.total_cost, 100)


class ApiFlowTests(BaseServiceCenterTestCase):
    def test_component_vehicle_issue_creation_via_api(self):
        component_response = self.client.post(
            "/api/components/",
            {
                "name": "Headlight",
                "component_type": "new",
                "description": "Front headlight",
                "price": "2000.00",
            },
            format="json",
        )
        self.assertEqual(component_response.status_code, 201)

        vehicle_response = self.client.post(
            "/api/vehicles/",
            {
                "vehicle_number": "MH14CD5678",
                "owner_name": "Amit",
                "model": "Creta",
                "issue_description": "Light not working",
            },
            format="json",
        )
        self.assertEqual(vehicle_response.status_code, 201)

        issue_response = self.client.post(
            "/api/vehicle-issues/",
            {
                "vehicle": vehicle_response.data["id"],
                "title": "Headlight Replacement",
                "details": "Right side damaged",
                "selected_component": component_response.data["id"],
                "labor_charge": "300.00",
                "status": "in_progress",
            },
            format="json",
        )
        self.assertEqual(issue_response.status_code, 201)
        self.assertEqual(issue_response.data["selected_component_name"], "Headlight")

    def test_calculate_payment_marks_vehicle_completed_when_paid(self):
        VehicleIssue.objects.create(
            vehicle=self.vehicle,
            title="Brake Inspection",
            details="Replace worn-out pads",
            selected_component=self.component,
            labor_charge=500,
            status="resolved",
        )

        response = self.client.post(
            f"/api/vehicles/{self.vehicle.id}/calculate-payment/",
            {"tax_percentage": 18, "is_paid": True},
            format="json",
        )
        self.assertEqual(response.status_code, 200)
        self.assertEqual(str(response.data["subtotal"]), "3000.00")
        self.assertEqual(str(response.data["tax_amount"]), "540.00")
        self.assertEqual(str(response.data["total_amount"]), "3540.00")

        self.vehicle.refresh_from_db()
        self.assertTrue(self.vehicle.is_completed)

    def test_calculate_payment_returns_404_for_unknown_vehicle(self):
        response = self.client.post(
            "/api/vehicles/999999/calculate-payment/",
            {"tax_percentage": 18, "is_paid": True},
            format="json",
        )
        self.assertEqual(response.status_code, 404)
        self.assertEqual(response.data["detail"], "Vehicle not found.")

    def test_revenue_stats_counts_calculated_and_paid_payments(self):
        VehicleIssue.objects.create(
            vehicle=self.vehicle,
            title="Engine Service",
            details="Tune-up",
            selected_component=self.repair_service,
            labor_charge=500,
            status="resolved",
        )
        paid_response = self.client.post(
            f"/api/vehicles/{self.vehicle.id}/calculate-payment/",
            {"tax_percentage": 10, "is_paid": True},
            format="json",
        )
        self.assertEqual(paid_response.status_code, 200)

        second_vehicle = Vehicle.objects.create(
            vehicle_number="MH01EF1010",
            owner_name="Vikram",
            model="i20",
            issue_description="Engine noise",
        )
        VehicleIssue.objects.create(
            vehicle=second_vehicle,
            title="Engine Diagnose",
            selected_component=self.repair_service,
            labor_charge=200,
            status="pending",
        )
        self.client.post(
            f"/api/vehicles/{second_vehicle.id}/calculate-payment/",
            {"tax_percentage": 5, "is_paid": False},
            format="json",
        )

        Payment.objects.filter(vehicle=self.vehicle).update(paid_at=timezone.now())

        revenue_response = self.client.get("/api/revenue-stats/")
        self.assertEqual(revenue_response.status_code, 200)
        self.assertGreaterEqual(len(revenue_response.data["daily"]), 1)
        self.assertGreaterEqual(len(revenue_response.data["monthly"]), 1)
        self.assertGreaterEqual(len(revenue_response.data["yearly"]), 1)
        daily_total = sum(float(item["revenue"]) for item in revenue_response.data["daily"])
        self.assertGreater(daily_total, 0)


class SerializerValidationTests(BaseServiceCenterTestCase):
    def test_component_serializer_valid_data(self):
        serializer = ComponentSerializer(
            data={
                "name": "Oil Filter",
                "component_type": "new",
                "description": "Genuine oil filter",
                "price": "450.00",
            }
        )
        self.assertTrue(serializer.is_valid(), serializer.errors)

    def test_component_serializer_invalid_choice(self):
        serializer = ComponentSerializer(
            data={
                "name": "Invalid Part",
                "component_type": "old",
                "description": "Invalid type",
                "price": "100.00",
            }
        )
        self.assertFalse(serializer.is_valid())
        self.assertIn("component_type", serializer.errors)

    def test_vehicle_issue_serializer_requires_vehicle_and_title(self):
        serializer = VehicleIssueSerializer(
            data={
                "details": "No vehicle and no title",
                "labor_charge": "200.00",
                "status": "pending",
            }
        )
        self.assertFalse(serializer.is_valid())
        self.assertIn("vehicle", serializer.errors)
        self.assertIn("title", serializer.errors)

    def test_api_validation_for_missing_vehicle_fields(self):
        response = self.client.post(
            "/api/vehicles/",
            {
                "owner_name": "Only Owner",
                "model": "XUV700",
                "issue_description": "Missing vehicle number",
            },
            format="json",
        )
        self.assertEqual(response.status_code, 400)
        self.assertIn("vehicle_number", response.data)
