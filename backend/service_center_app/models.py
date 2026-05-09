from django.db import models


class Component(models.Model):
    COMPONENT_TYPE_CHOICES = [
        ("new", "New"),
        ("repair", "Repair Service"),
    ]

    name = models.CharField(max_length=120)
    component_type = models.CharField(max_length=20, choices=COMPONENT_TYPE_CHOICES)
    description = models.TextField(blank=True)
    price = models.DecimalField(max_digits=10, decimal_places=2)
    created_at = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return f"{self.name} ({self.component_type})"


class Vehicle(models.Model):
    vehicle_number = models.CharField(max_length=30, unique=True)
    owner_name = models.CharField(max_length=120)
    model = models.CharField(max_length=120)
    issue_description = models.TextField()
    is_completed = models.BooleanField(default=False)
    created_at = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return f"{self.vehicle_number} - {self.owner_name}"


class VehicleIssue(models.Model):
    STATUS_CHOICES = [
        ("pending", "Pending"),
        ("in_progress", "In Progress"),
        ("resolved", "Resolved"),
    ]

    vehicle = models.ForeignKey(Vehicle, on_delete=models.CASCADE, related_name="issues")
    title = models.CharField(max_length=150)
    details = models.TextField(blank=True)
    selected_component = models.ForeignKey(
        Component,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="vehicle_issues",
    )
    labor_charge = models.DecimalField(max_digits=10, decimal_places=2, default=0)
    status = models.CharField(max_length=20, choices=STATUS_CHOICES, default="pending")
    created_at = models.DateTimeField(auto_now_add=True)

    @property
    def total_cost(self):
        component_price = self.selected_component.price if self.selected_component else 0
        return component_price + self.labor_charge

    def __str__(self):
        return f"{self.vehicle.vehicle_number} - {self.title}"


class Payment(models.Model):
    vehicle = models.OneToOneField(Vehicle, on_delete=models.CASCADE, related_name="payment")
    subtotal = models.DecimalField(max_digits=10, decimal_places=2)
    tax_percentage = models.DecimalField(max_digits=5, decimal_places=2, default=18)
    tax_amount = models.DecimalField(max_digits=10, decimal_places=2)
    total_amount = models.DecimalField(max_digits=10, decimal_places=2)
    is_paid = models.BooleanField(default=False)
    paid_at = models.DateTimeField(null=True, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return f"{self.vehicle.vehicle_number} - {self.total_amount}"
