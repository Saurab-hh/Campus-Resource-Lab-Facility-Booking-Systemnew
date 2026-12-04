from django.utils import timezone
from rest_framework import serializers

from .models import Booking, StudentGroup, TimetableEntry
from .services import check_booking_conflicts


class StudentGroupSerializer(serializers.ModelSerializer):

    class Meta:
        model = StudentGroup
        fields = '__all__'


class BookingSerializer(serializers.ModelSerializer):

    class Meta:
        model = Booking
        fields = [
            'id',
            'resource',
            'requested_by',
            'faculty',
            'student_group',
            'subject',
            'purpose',
            'date',
            'start_time',
            'end_time',
            'status',
            'created_at',
        ]

        read_only_fields = [
            'id',
            'requested_by',
            'status',
            'created_at',
        ]

    def validate(self, attrs):

        resource = attrs.get(
            'resource',
            getattr(self.instance, 'resource', None)
        )

        faculty = attrs.get(
            'faculty',
            getattr(self.instance, 'faculty', None)
        )

        student_group = attrs.get(
            'student_group',
            getattr(self.instance, 'student_group', None)
        )

        date = attrs.get(
            'date',
            getattr(self.instance, 'date', None)
        )

        start_time = attrs.get(
            'start_time',
            getattr(self.instance, 'start_time', None)
        )

        end_time = attrs.get(
            'end_time',
            getattr(self.instance, 'end_time', None)
        )

        if start_time and end_time and end_time <= start_time:
            raise serializers.ValidationError({
                'end_time': 'End time must be later than start time.'
            })

        if date and date < timezone.localdate():
            raise serializers.ValidationError({
            'date': 'Booking date cannot be in the past.'
        })

        if resource and not resource.is_active:
            raise serializers.ValidationError({
            'resource': 'This resource is currently inactive.'
        })

        conflicts = check_booking_conflicts(
            resource=resource,
            date=date,
            start_time=start_time,
            end_time=end_time,
            faculty=faculty,
            student_group=student_group,
            exclude_booking_id=(
                self.instance.id if self.instance else None
            )
        )

        if conflicts:
            raise serializers.ValidationError({
                'booking_conflicts': conflicts
            })

        return attrs
