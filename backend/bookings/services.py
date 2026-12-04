
from io import BytesIO
import uuid
import qrcode
from django.core.files.base import ContentFile
from django.db.models import Q

from .models import Booking, TimetableEntry, Maintenance, Notification, BookingCheckIn, AuditLog


def check_booking_conflicts(
    *,
    resource,
    date,
    start_time,
    end_time,
    faculty=None,
    student_group=None,
    exclude_booking_id=None
):
    conflicts = []

    overlap_filter = Q(
        date=date,
        start_time__lt=end_time,
        end_time__gt=start_time
    )

    sources = [
        (Booking, 'booking'),
        (TimetableEntry, 'timetable')
    ]

    for model, source in sources:

        queryset = model.objects.filter(overlap_filter)

        if model == Booking:
            queryset = queryset.filter(status='APPROVED')

            if exclude_booking_id is not None:
                queryset = queryset.exclude(
                    id=exclude_booking_id
                )
        else:
            queryset = queryset.filter(is_active=True)

        if queryset.filter(resource=resource).exists():
            conflicts.append(
                f"Room is already occupied by an existing {source}."
            )

        if faculty and queryset.filter(faculty=faculty).exists():
            conflicts.append(
                f"Faculty already has another class during this time ({source})."
            )

        if student_group and queryset.filter(student_group=student_group).exists():
            conflicts.append(
                f"Student group already has another class during this time ({source})."
            )

    return conflicts


def check_maintenance_conflict(*, resource, date):
    return Maintenance.objects.filter(
        resource=resource,
        is_active=True,
        start_date__lte=date,
        end_date__gte=date,
    ).exists()


def create_notification(*, user, title, message, notification_type='MODIFICATION'):
    if not user:
        return None
    return Notification.objects.create(
        user=user,
        title=title,
        message=message,
        notification_type=notification_type,
    )


def generate_booking_qr(booking):
    checkin, created = BookingCheckIn.objects.get_or_create(
        booking=booking,
        defaults={'qr_token': uuid.uuid4().hex}
    )
    if not checkin.qr_image:
        payload = f"CRB:{booking.reference_id}:{checkin.qr_token}"
        img = qrcode.make(payload)
        buf = BytesIO()
        img.save(buf, format='PNG')
        checkin.qr_image.save(
            f"qr_{booking.reference_id}.png",
            ContentFile(buf.getvalue()),
            save=True,
        )
    return checkin


def log_action(*, user, action, related_object, details=''):
    return AuditLog.objects.create(
        user=user,
        action=action,
        related_object=related_object,
        details=details,
    )
