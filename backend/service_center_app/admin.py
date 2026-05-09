from django.contrib import admin

from .models import Component, Payment, Vehicle, VehicleIssue

admin.site.register(Component)
admin.site.register(Vehicle)
admin.site.register(VehicleIssue)
admin.site.register(Payment)
