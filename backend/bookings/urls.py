
from django.urls import path

from .views import (
    BookingListCreateView,
    BookingReviewView,
    ResourceAvailabilityView,
    StudentGroupListView,
    TimetableListView,
    AdminDashboardView,
    BookingCancelView,
)
from .views_extra import (
    MaintenanceListCreateView,
    MaintenanceDetailView,
    NotificationListView,
    NotificationMarkReadView,
    NotificationMarkAllReadView,
    AdminAnalyticsView,
    BookingQRView,
    VerifyQRView,
    CheckInView,
    CheckOutView,
    RecommendResourcesView,
    WaitlistListCreateView,
)

urlpatterns = [
    path('bookings/', BookingListCreateView.as_view(), name='booking-list-create'),
    path('bookings/<int:pk>/review/', BookingReviewView.as_view(), name='booking-review'),
    path('bookings/<int:pk>/cancel/', BookingCancelView.as_view(), name='booking-cancel'),
    path('student-groups/', StudentGroupListView.as_view(), name='student-group-list'),
    path('timetable/', TimetableListView.as_view(), name='timetable-list'),
    path('availability/',ResourceAvailabilityView.as_view(),name='resource-availability'),
    path('admin/dashboard/', AdminDashboardView.as_view(), name='admin-dashboard'),
    path('resources/availability/', ResourceAvailabilityView.as_view(), name='resource-availability'),
    path('admin/maintenance/', MaintenanceListCreateView.as_view(), name='maintenance-list-create'),
    path('admin/maintenance/<int:pk>/', MaintenanceDetailView.as_view(), name='maintenance-detail'),
    path('admin/analytics/', AdminAnalyticsView.as_view(), name='admin-analytics'),
    path('admin/qr/verify/', VerifyQRView.as_view(), name='qr-verify'),
    path('notifications/', NotificationListView.as_view(), name='notification-list'),
    path('notifications/<int:pk>/read/', NotificationMarkReadView.as_view(), name='notification-read'),
    path('notifications/read-all/', NotificationMarkAllReadView.as_view(), name='notification-read-all'),
    path('bookings/<int:pk>/qr/', BookingQRView.as_view(), name='booking-qr'),
    path('bookings/<int:pk>/check-in/', CheckInView.as_view(), name='booking-check-in'),
    path('bookings/<int:pk>/check-out/', CheckOutView.as_view(), name='booking-check-out'),
    path('resources/recommend/', RecommendResourcesView.as_view(), name='resource-recommend'),
    path('waitlist/', WaitlistListCreateView.as_view(), name='waitlist-list-create'),
]
