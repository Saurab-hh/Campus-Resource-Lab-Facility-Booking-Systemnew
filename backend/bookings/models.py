import uuid
from django.conf import settings
from django.db import models
from django.db.models import Q, F


class StudentGroup(models.Model):
    name = models.CharField(max_length=100)
    code = models.CharField(max_length=30, unique=True)
    department = models.CharField(max_length=100)
    year = models.PositiveSmallIntegerField()
    section = models.CharField(max_length=10, blank=True)
    strength = models.PositiveIntegerField(default=0)
    is_active = models.BooleanField(default=True)

    def __str__(self):
        return f"{self.code} - {self.name}"


class Booking(models.Model):

    STATUS_CHOICES = [
        ('PENDING', 'Pending'),
        ('APPROVED', 'Approved'),
        ('REJECTED', 'Rejected'),
        ('CANCELLED', 'Cancelled'),
        ('COMPLETED', 'Completed'),
        ('NO_SHOW', 'No Show'),
    ]

    PRIORITY_CHOICES = [
        (1, 'University Examinations'),
        (2, 'Official University Events'),
        (3, 'Faculty Academic Activities'),
        (4, 'Student Events'),
        (5, 'General Requests'),
    ]

    RECURRENCE_CHOICES = [
        ('NONE', 'One-time'),
        ('DAILY', 'Daily'),
        ('WEEKLY', 'Weekly'),
        ('MONTHLY', 'Monthly'),
    ]

    reference_id = models.CharField(max_length=24, unique=True, blank=True, null=True)

    resource = models.ForeignKey(
        'resources.Resource',
        on_delete=models.PROTECT,
        related_name='bookings'
    )

    requested_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.PROTECT,
        related_name='booking_requests'
    )

    faculty = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.PROTECT,
        related_name='faculty_bookings',
        null=True,
        blank=True
    )

    student_group = models.ForeignKey(
        StudentGroup,
        on_delete=models.PROTECT,
        related_name='bookings',
        null=True,
        blank=True
    )

    subject = models.CharField(max_length=150)
    purpose = models.TextField()

    date = models.DateField()
    start_time = models.TimeField()
    end_time = models.TimeField()
    priority = models.PositiveSmallIntegerField(choices=PRIORITY_CHOICES, default=5)
    participants_count = models.PositiveIntegerField(default=1)
    additional_requirements = models.TextField(blank=True)
    recurrence_type = models.CharField(max_length=10, choices=RECURRENCE_CHOICES, default='NONE')
    recurrence_end_date = models.DateField(null=True, blank=True)
    agreed_to_policies = models.BooleanField(default=True)

    status = models.CharField(
        max_length=10,
        choices=STATUS_CHOICES,
        default='PENDING'
    )

    reviewed_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.PROTECT,
        related_name='reviewed_bookings',
        null=True,
        blank=True
    )

    reviewed_at = models.DateTimeField(null=True, blank=True)
    rejection_reason = models.TextField(blank=True)

    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ['-created_at']
        indexes = [
            models.Index(fields=['resource', 'date', 'status']),
            models.Index(fields=['faculty', 'date']),
            models.Index(fields=['student_group', 'date']),
        ]
        constraints = [
            models.CheckConstraint(
                condition=Q(end_time__gt=F('start_time')),
                name='booking_end_after_start'
            )
        ]

    def save(self, *args, **kwargs):
        if not self.reference_id:
            self.reference_id = f"CRB-{uuid.uuid4().hex[:8].upper()}"
        super().save(*args, **kwargs)

    def __str__(self):
        return f"{self.subject} - {self.date} ({self.status})"


class TimetableEntry(models.Model):

    CLASS_TYPE_CHOICES = [
        ('REGULAR', 'Regular Class'),
        ('MAKEUP', 'Makeup Class'),
    ]

    resource = models.ForeignKey(
        'resources.Resource',
        on_delete=models.PROTECT,
        related_name='timetable_entries'
    )

    faculty = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.PROTECT,
        related_name='timetable_entries'
    )

    student_group = models.ForeignKey(
        StudentGroup,
        on_delete=models.PROTECT,
        related_name='timetable_entries'
    )

    subject = models.CharField(max_length=150)

    class_type = models.CharField(
        max_length=10,
        choices=CLASS_TYPE_CHOICES,
        default='REGULAR'
    )

    date = models.DateField()
    start_time = models.TimeField()
    end_time = models.TimeField()

    is_active = models.BooleanField(default=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ['date', 'start_time']
        indexes = [
            models.Index(fields=['resource', 'date']),
            models.Index(fields=['faculty', 'date']),
            models.Index(fields=['student_group', 'date']),
        ]
        constraints = [
            models.CheckConstraint(
                condition=Q(end_time__gt=F('start_time')),
                name='timetable_end_after_start'
            )
        ]

    def __str__(self):
        return f"{self.subject} - {self.date} ({self.class_type})"


class Maintenance(models.Model):
    resource = models.ForeignKey(
        'resources.Resource',
        on_delete=models.CASCADE,
        related_name='maintenance_schedules'
    )
    start_date = models.DateField()
    end_date = models.DateField()
    reason = models.TextField()
    is_active = models.BooleanField(default=True)
    created_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name='created_maintenances'
    )
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ['-start_date']
        indexes = [models.Index(fields=['resource', 'start_date', 'end_date'])]

    def __str__(self):
        return f"{self.resource.name}: {self.start_date} to {self.end_date}"


class Notification(models.Model):
    TYPE_CHOICES = [
        ('BOOKING_APPROVED', 'Booking Approved'),
        ('BOOKING_REJECTED', 'Booking Rejected'),
        ('BOOKING_CANCELLED', 'Booking Cancelled'),
        ('REMINDER', 'Upcoming Booking Reminder'),
        ('MAINTENANCE', 'Resource Maintenance'),
        ('MODIFICATION', 'Booking Modified'),
    ]

    user = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name='notifications'
    )
    title = models.CharField(max_length=150)
    message = models.TextField()
    notification_type = models.CharField(max_length=25, choices=TYPE_CHOICES, default='MODIFICATION')
    is_read = models.BooleanField(default=False)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ['-created_at']
        indexes = [models.Index(fields=['user', 'is_read'])]

    def __str__(self):
        return f"{self.user.username}: {self.title}"


class BookingApproval(models.Model):
    DECISION_CHOICES = [
        ('APPROVED', 'Approved'),
        ('REJECTED', 'Rejected'),
    ]

    booking = models.ForeignKey(
        Booking,
        on_delete=models.CASCADE,
        related_name='approvals'
    )
    administrator = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        null=True,
        related_name='booking_decisions'
    )
    decision = models.CharField(max_length=10, choices=DECISION_CHOICES)
    remarks = models.TextField(blank=True)
    decided_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ['-decided_at']


class BookingCheckIn(models.Model):
    booking = models.OneToOneField(
        Booking,
        on_delete=models.CASCADE,
        related_name='checkin'
    )
    qr_token = models.CharField(max_length=64, unique=True)
    qr_image = models.ImageField(upload_to='qrcodes/', null=True, blank=True)
    check_in_time = models.DateTimeField(null=True, blank=True)
    check_out_time = models.DateTimeField(null=True, blank=True)
    is_verified = models.BooleanField(default=False)
    verified_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name='verified_checkins'
    )
    created_at = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return f"CheckIn {self.booking.reference_id} (verified={self.is_verified})"


class AuditLog(models.Model):
    user = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name='audit_logs'
    )
    action = models.CharField(max_length=100)
    related_object = models.CharField(max_length=150)
    details = models.TextField(blank=True)
    timestamp = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ['-timestamp']

    def __str__(self):
        return f"{self.action} - {self.related_object}"


class Waitlist(models.Model):
    STATUS_CHOICES = [
        ('WAITING', 'Waiting'),
        ('NOTIFIED', 'Notified'),
        ('CANCELLED', 'Cancelled'),
    ]

    resource = models.ForeignKey(
        'resources.Resource',
        on_delete=models.CASCADE,
        related_name='waitlist_entries',
    )
    user = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name='waitlist_entries',
    )
    date = models.DateField()
    start_time = models.TimeField()
    end_time = models.TimeField()
    purpose = models.TextField(blank=True)
    status = models.CharField(max_length=15, choices=STATUS_CHOICES, default='WAITING')
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ['created_at']
        indexes = [models.Index(fields=['resource', 'date', 'status'])]

    def __str__(self):
        return f"Waitlist: {self.user.username} -> {self.resource.name} ({self.date})"