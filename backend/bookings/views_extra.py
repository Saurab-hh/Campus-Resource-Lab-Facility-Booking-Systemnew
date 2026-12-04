from datetime import timedelta
from django.contrib.auth import get_user_model
from django.db.models import Count
from django.db.models.functions import ExtractHour, TruncMonth
from django.utils import timezone
from rest_framework import generics, serializers, status
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from accounts.permissions import IsAdminRole
from resources.models import Resource
from .models import Booking, BookingCheckIn, Maintenance, Notification, Waitlist
from .services import (
    check_booking_conflicts,
    check_maintenance_conflict,
    create_notification,
    generate_booking_qr,
    log_action,
)

User = get_user_model()


class MaintenanceSerializer(serializers.ModelSerializer):
    resource_name = serializers.CharField(source='resource.name', read_only=True)

    class Meta:
        model = Maintenance
        fields = [
            'id',
            'resource',
            'resource_name',
            'start_date',
            'end_date',
            'reason',
            'is_active',
            'created_at',
        ]

    def validate(self, attrs):
        if attrs['end_date'] < attrs['start_date']:
            raise serializers.ValidationError({'end_date': 'End date must be on or after start date.'})
        return attrs


class NotificationSerializer(serializers.ModelSerializer):
    class Meta:
        model = Notification
        fields = ['id', 'title', 'message', 'notification_type', 'is_read', 'created_at']


class MaintenanceListCreateView(generics.ListCreateAPIView):
    queryset = Maintenance.objects.select_related('resource').all()
    serializer_class = MaintenanceSerializer

    def get_permissions(self):
        if self.request.method == 'POST':
            return [IsAdminRole()]
        return [IsAuthenticated()]

    def perform_create(self, serializer):
        maintenance = serializer.save(created_by=self.request.user)
        maintenance.resource.status = 'MAINTENANCE'
        maintenance.resource.save(update_fields=['status'])
        log_action(
            user=self.request.user,
            action='SCHEDULE_MAINTENANCE',
            related_object=f"Resource:{maintenance.resource.id}",
            details=maintenance.reason,
        )


class MaintenanceDetailView(generics.RetrieveUpdateDestroyAPIView):
    queryset = Maintenance.objects.select_related('resource').all()
    serializer_class = MaintenanceSerializer
    permission_classes = [IsAdminRole]

    def perform_destroy(self, instance):
        resource = instance.resource
        instance.is_active = False
        instance.save(update_fields=['is_active'])
        if not Maintenance.objects.filter(resource=resource, is_active=True).exists():
            resource.status = 'ACTIVE'
            resource.save(update_fields=['status'])


class NotificationListView(generics.ListAPIView):
    serializer_class = NotificationSerializer
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        return Notification.objects.filter(user=self.request.user)


class NotificationMarkReadView(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request, pk):
        Notification.objects.filter(pk=pk, user=request.user).update(is_read=True)
        return Response({'status': 'read'})


class NotificationMarkAllReadView(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request):
        Notification.objects.filter(user=request.user, is_read=False).update(is_read=True)
        return Response({'status': 'all_read'})


class AdminAnalyticsView(APIView):
    permission_classes = [IsAdminRole]

    def get(self, request):
        total_users = User.objects.count()
        total_resources = Resource.objects.count()
        active_resources = Resource.objects.filter(is_active=True, status='ACTIVE').count()
        maintenance_resources = Resource.objects.filter(status='MAINTENANCE').count()
        total_bookings = Booking.objects.count()
        pending_approvals = Booking.objects.filter(status='PENDING').count()

        monthly_trends = [
            {
                'month': item['month'].strftime('%b %Y') if item['month'] else 'N/A',
                'bookings': item['count'],
            }
            for item in Booking.objects.annotate(month=TruncMonth('date'))
            .values('month')
            .annotate(count=Count('id'))
            .order_by('month')
        ]

        most_booked = [
            {'name': item['resource__name'], 'bookings': item['count']}
            for item in Booking.objects.values('resource__name')
            .annotate(count=Count('id'))
            .order_by('-count')[:6]
        ]

        category_dist = [
            {'category': item['resource_type'], 'count': item['count']}
            for item in Resource.objects.filter(is_active=True)
            .values('resource_type')
            .annotate(count=Count('id'))
        ]

        approval_stats = [
            {'status': item['status'], 'count': item['count']}
            for item in Booking.objects.values('status').annotate(count=Count('id'))
        ]

        peak_hours = [
            {'hour': f"{item['hour']:02d}:00", 'bookings': item['count']}
            for item in Booking.objects.annotate(hour=ExtractHour('start_time'))
            .values('hour')
            .annotate(count=Count('id'))
            .order_by('hour')
        ]

        return Response({
            'overview': {
                'total_users': total_users,
                'total_resources': total_resources,
                'active_resources': active_resources,
                'maintenance_resources': maintenance_resources,
                'total_bookings': total_bookings,
                'pending_approvals': pending_approvals,
            },
            'monthly_trends': monthly_trends,
            'most_booked_resources': most_booked,
            'category_distribution': category_dist,
            'approval_stats': approval_stats,
            'peak_hours': peak_hours,
        })


class BookingQRView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request, pk):
        try:
            booking = Booking.objects.get(pk=pk)
        except Booking.DoesNotExist:
            return Response({'error': 'Booking not found.'}, status=status.HTTP_404_NOT_FOUND)

        if booking.requested_by != request.user and request.user.role != 'ADMIN':
            return Response({'error': 'Permission denied.'}, status=status.HTTP_403_FORBIDDEN)

        if booking.status != 'APPROVED':
            return Response({'error': 'QR code is only available for approved bookings.'}, status=status.HTTP_400_BAD_REQUEST)

        checkin = generate_booking_qr(booking)
        qr_url = request.build_absolute_uri(checkin.qr_image.url) if checkin.qr_image else None
        return Response({
            'reference_id': booking.reference_id,
            'qr_token': checkin.qr_token,
            'qr_image': qr_url,
            'is_verified': checkin.is_verified,
            'check_in_time': checkin.check_in_time,
            'check_out_time': checkin.check_out_time,
        })


class VerifyQRView(APIView):
    permission_classes = [IsAdminRole]

    def post(self, request):
        token = request.data.get('qr_token', '').strip()
        ref_id = request.data.get('reference_id', '').strip()

        checkin = None
        if token:
            checkin = BookingCheckIn.objects.select_related('booking', 'booking__resource', 'booking__requested_by').filter(qr_token=token).first()
        elif ref_id:
            checkin = BookingCheckIn.objects.select_related('booking', 'booking__resource', 'booking__requested_by').filter(booking__reference_id=ref_id).first()

        if not checkin:
            return Response({'error': 'Invalid QR token or booking reference ID.'}, status=status.HTTP_404_NOT_FOUND)

        if checkin.is_verified:
            return Response({'error': 'Booking has already been verified and checked in.'}, status=status.HTTP_400_BAD_REQUEST)

        checkin.is_verified = True
        checkin.verified_by = request.user
        if not checkin.check_in_time:
            checkin.check_in_time = timezone.now()
        checkin.save()

        log_action(
            user=request.user,
            action='VERIFY_QR',
            related_object=f"Booking:{checkin.booking.reference_id}",
        )
        return Response({
            'message': 'QR code verified successfully.',
            'reference_id': checkin.booking.reference_id,
            'resource': checkin.booking.resource.name,
            'user': checkin.booking.requested_by.username,
            'check_in_time': checkin.check_in_time,
        })


class CheckInView(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request, pk):
        try:
            booking = Booking.objects.get(pk=pk, requested_by=request.user)
        except Booking.DoesNotExist:
            return Response({'error': 'Booking not found.'}, status=status.HTTP_404_NOT_FOUND)

        if booking.status != 'APPROVED':
            return Response({'error': 'Only approved bookings can be checked in.'}, status=status.HTTP_400_BAD_REQUEST)

        checkin = generate_booking_qr(booking)
        if checkin.check_in_time:
            return Response({'error': 'Already checked in.'}, status=status.HTTP_400_BAD_REQUEST)

        checkin.check_in_time = timezone.now()
        checkin.is_verified = True
        checkin.save()
        return Response({'message': 'Checked in successfully.', 'check_in_time': checkin.check_in_time})


class CheckOutView(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request, pk):
        try:
            booking = Booking.objects.get(pk=pk, requested_by=request.user)
        except Booking.DoesNotExist:
            return Response({'error': 'Booking not found.'}, status=status.HTTP_404_NOT_FOUND)

        checkin = getattr(booking, 'checkin', None)
        if not checkin or not checkin.check_in_time:
            return Response({'error': 'You must check in before checking out.'}, status=status.HTTP_400_BAD_REQUEST)

        if checkin.check_out_time:
            return Response({'error': 'Already checked out.'}, status=status.HTTP_400_BAD_REQUEST)

        checkin.check_out_time = timezone.now()
        checkin.save()
        booking.status = 'COMPLETED'
        booking.save(update_fields=['status'])
        create_notification(
            user=request.user,
            title='Booking Completed',
            message=f'You have checked out of {booking.resource.name} ({booking.reference_id}).',
            notification_type='MODIFICATION',
        )
        return Response({'message': 'Checked out successfully.', 'check_out_time': checkin.check_out_time})


class RecommendResourcesView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        date_val = request.query_params.get('date')
        start_val = request.query_params.get('start_time')
        end_val = request.query_params.get('end_time')
        min_cap = int(request.query_params.get('min_capacity') or 0)
        rtype = request.query_params.get('resource_type', '')
        exclude_id = request.query_params.get('exclude_resource_id')

        qs = Resource.objects.filter(is_active=True, status='ACTIVE')
        if min_cap > 0:
            qs = qs.filter(capacity__gte=min_cap)
        if exclude_id:
            qs = qs.exclude(id=exclude_id)

        results = []
        for res in qs:
            if date_val and check_maintenance_conflict(resource=res, date=date_val):
                continue
            if date_val and start_val and end_val:
                if check_booking_conflicts(
                    resource=res,
                    date=date_val,
                    start_time=start_val,
                    end_time=end_val,
                ):
                    continue
            score = 0
            if rtype and res.resource_type == rtype:
                score += 50
            if min_cap > 0:
                score += max(0, 30 - abs(res.capacity - min_cap))
            results.append((score, res))

        results.sort(key=lambda x: x[0], reverse=True)
        return Response([
            {
                'id': r.id,
                'name': r.name,
                'resource_type': r.resource_type,
                'location': r.location,
                'building': r.building,
                'capacity': r.capacity,
                'facilities': r.facilities,
                'score': s,
            }
            for s, r in results[:6]
        ])


class WaitlistSerializer(serializers.ModelSerializer):
    resource_name = serializers.CharField(source='resource.name', read_only=True)

    class Meta:
        model = Waitlist
        fields = [
            'id',
            'resource',
            'resource_name',
            'date',
            'start_time',
            'end_time',
            'purpose',
            'status',
            'created_at',
        ]
        read_only_fields = ['status', 'created_at']


class WaitlistListCreateView(generics.ListCreateAPIView):
    serializer_class = WaitlistSerializer
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        return Waitlist.objects.select_related('resource').filter(user=self.request.user)

    def perform_create(self, serializer):
        serializer.save(user=self.request.user)
