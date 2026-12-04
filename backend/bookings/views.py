from django.utils.dateparse import parse_date, parse_time
from django.db import transaction
from django.utils import timezone
from resources.models import Resource
from rest_framework import generics, status
from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework.permissions import IsAuthenticated
from .models import Booking, StudentGroup, TimetableEntry
from .serializers import BookingSerializer, StudentGroupSerializer
from .services import check_booking_conflicts


class IsAdminUser(IsAuthenticated):
    """
    Allows access only to staff users or users
    having the ADMIN application role.
    """

    def has_permission(self, request, view):
        return (
            super().has_permission(request, view)
            and (
                request.user.is_staff
                or request.user.role == 'ADMIN'
            )
        )


class BookingListCreateView(generics.ListCreateAPIView):

    serializer_class = BookingSerializer
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        user = self.request.user

        if user.is_staff or user.role == 'ADMIN':
            return Booking.objects.select_related(
                'resource',
                'requested_by',
                'faculty',
                'student_group'
            )

        return Booking.objects.filter(
            requested_by=user
        ).select_related(
            'resource',
            'faculty',
            'student_group'
        )

    def perform_create(self, serializer):
        serializer.save(requested_by=self.request.user)


class BookingReviewView(APIView):

    permission_classes = [IsAdminUser]

    def patch(self, request, pk):

        action = request.data.get('action')
        rejection_reason = request.data.get(
            'rejection_reason', ''
        )

        if action not in ['APPROVE', 'REJECT']:
            return Response(
                {'error': 'Action must be APPROVE or REJECT.'},
                status=status.HTTP_400_BAD_REQUEST
            )

        with transaction.atomic():

            try:
                booking = Booking.objects.select_for_update().get(
                    pk=pk
                )
            except Booking.DoesNotExist:
                return Response(
                    {'error': 'Booking not found.'},
                    status=status.HTTP_404_NOT_FOUND
                )

            if booking.status != 'PENDING':
                return Response(
                    {'error': 'Only pending bookings can be reviewed.'},
                    status=status.HTTP_400_BAD_REQUEST
                )

            if action == 'APPROVE':

                conflicts = check_booking_conflicts(
                    resource=booking.resource,
                    date=booking.date,
                    start_time=booking.start_time,
                    end_time=booking.end_time,
                    faculty=booking.faculty,
                    student_group=booking.student_group,
                    exclude_booking_id=booking.id
                )

                if conflicts:
                    return Response(
                        {
                            'error': 'Booking cannot be approved due to scheduling conflicts.',
                            'conflicts': conflicts
                        },
                        status=status.HTTP_400_BAD_REQUEST
                    )

                booking.status = 'APPROVED'

            else:

                if not rejection_reason.strip():
                    return Response(
                        {
                            'error': 'Please provide a rejection reason.'
                        },
                        status=status.HTTP_400_BAD_REQUEST
                    )

                booking.status = 'REJECTED'
                booking.rejection_reason = rejection_reason.strip()

            booking.reviewed_by = request.user
            booking.reviewed_at = timezone.now()

            booking.save()

        return Response(
            {
                'message': f'Booking {booking.status.lower()} successfully.',
                'booking': BookingSerializer(booking).data
            },
            status=status.HTTP_200_OK
        )


class StudentGroupListView(generics.ListAPIView):

    queryset = StudentGroup.objects.filter(is_active=True)
    serializer_class = StudentGroupSerializer
    permission_classes = [IsAuthenticated]


class TimetableListView(generics.ListAPIView):

    queryset = TimetableEntry.objects.filter(
        is_active=True
    ).select_related(
        'resource', 'faculty', 'student_group'
    )

    permission_classes = [IsAuthenticated]

    def get_serializer_class(self):
        from rest_framework import serializers

        class TimetableSerializer(serializers.ModelSerializer):

            resource_name = serializers.CharField(
                source='resource.name',
                read_only=True
            )

            faculty_name = serializers.CharField(
                source='faculty.username',
                read_only=True
            )

            group_name = serializers.CharField(
                source='student_group.name',
                read_only=True
            )

            class Meta:
                model = TimetableEntry
                fields = '__all__'

        return TimetableSerializer

class AdminDashboardView(APIView):
    permission_classes = [IsAdminUser]

    def get(self, request):
        data = {
            'total_resources': Resource.objects.count(),
            'active_resources': Resource.objects.filter(is_active=True).count(),
            'total_bookings': Booking.objects.count(),
            'pending_bookings': Booking.objects.filter(status='PENDING').count(),
            'approved_bookings': Booking.objects.filter(status='APPROVED').count(),
            'rejected_bookings': Booking.objects.filter(status='REJECTED').count(),
            'cancelled_bookings': Booking.objects.filter(status='CANCELLED').count(),
        }

        return Response(data, status=status.HTTP_200_OK)

class BookingCancelView(APIView):
    permission_classes = [IsAuthenticated]

    def patch(self, request, pk):
        try:
            booking = Booking.objects.get(
                pk=pk,
                requested_by=request.user
            )
        except Booking.DoesNotExist:
            return Response(
                {'error': 'Booking not found.'},
                status=status.HTTP_404_NOT_FOUND
            )

        if booking.status != 'PENDING':
            return Response(
                {'error': 'Only pending bookings can be cancelled.'},
                status=status.HTTP_400_BAD_REQUEST
            )

        booking.status = 'CANCELLED'
        booking.save(update_fields=['status', 'updated_at'])

        return Response(
            {'message': 'Booking cancelled successfully.'},
            status=status.HTTP_200_OK
        )

class ResourceAvailabilityView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        resource_id = request.query_params.get('resource')
        booking_date = parse_date(request.query_params.get('date', ''))
        start_time = parse_time(request.query_params.get('start_time', ''))
        end_time = parse_time(request.query_params.get('end_time', ''))

        if not all([resource_id, booking_date, start_time, end_time]):
            return Response(
                {'error': 'Please provide resource, date, start_time and end_time.'},
                status=status.HTTP_400_BAD_REQUEST
            )

        if end_time <= start_time:
            return Response(
                {'error': 'End time must be later than start time.'},
                status=status.HTTP_400_BAD_REQUEST
            )

        if booking_date < timezone.localdate():
            return Response(
                {'error': 'Date cannot be in the past.'},
                status=status.HTTP_400_BAD_REQUEST
            )

        try:
            resource = Resource.objects.get(
                pk=resource_id,
                is_active=True
            )
        except (Resource.DoesNotExist, ValueError):
            return Response(
                {'error': 'Active resource not found.'},
                status=status.HTTP_404_NOT_FOUND
            )

        conflicts = check_booking_conflicts(
            resource=resource,
            date=booking_date,
            start_time=start_time,
            end_time=end_time
        )

        return Response({
            'resource': resource.name,
            'date': str(booking_date),
            'start_time': str(start_time),
            'end_time': str(end_time),
            'available': len(conflicts) == 0,
            'conflicts': conflicts
        }, status=status.HTTP_200_OK)