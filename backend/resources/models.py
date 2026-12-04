from django.db import models


class ResourceCategory(models.Model):
    name = models.CharField(max_length=80, unique=True)
    slug = models.SlugField(max_length=80, unique=True)
    description = models.TextField(blank=True)
    icon = models.CharField(max_length=50, blank=True, default='building')

    class Meta:
        verbose_name_plural = 'Resource Categories'
        ordering = ['name']

    def __str__(self):
        return self.name


class Resource(models.Model):
    RESOURCE_TYPES = [
        ('CLASSROOM', 'Classroom'),
        ('COMPUTER_LAB', 'Computer Laboratory'),
        ('SCIENCE_LAB', 'Science Laboratory'),
        ('CONFERENCE_ROOM', 'Conference Room'),
        ('SEMINAR_HALL', 'Seminar Hall'),
        ('AUDITORIUM', 'Auditorium'),
        ('PLAYGROUND', 'Playground'),
        ('SPORTS_FACILITY', 'Sports Facility'),
        ('MEETING_ROOM', 'Meeting Room'),
        ('OTHER', 'Other Campus Facility'),
        # Legacy choices kept for compatibility
        ('LAB', 'Laboratory'),
        ('EQUIPMENT', 'Equipment'),
    ]

    STATUS_CHOICES = [
        ('ACTIVE', 'Active'),
        ('MAINTENANCE', 'Under Maintenance'),
        ('DISABLED', 'Disabled'),
    ]

    name = models.CharField(max_length=120)
    category = models.ForeignKey(
        ResourceCategory,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name='resources',
    )
    resource_type = models.CharField(max_length=25, choices=RESOURCE_TYPES, default='CLASSROOM')
    building = models.CharField(max_length=100, blank=True, default='Main Block')
    room_number = models.CharField(max_length=40, blank=True)
    location = models.CharField(max_length=150)
    capacity = models.PositiveIntegerField(default=0)
    description = models.TextField(blank=True)
    facilities = models.JSONField(default=list, blank=True)
    equipment = models.JSONField(default=list, blank=True)
    image = models.ImageField(upload_to='resources/', null=True, blank=True)
    operating_hours_start = models.TimeField(default='08:00:00')
    operating_hours_end = models.TimeField(default='20:00:00')
    max_booking_hours = models.PositiveIntegerField(default=4)
    booking_rules = models.TextField(
        blank=True,
        default='Please leave the space clean and check in within 15 minutes of your booking start time.',
    )
    status = models.CharField(max_length=15, choices=STATUS_CHOICES, default='ACTIVE')
    is_active = models.BooleanField(default=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        indexes = [
            models.Index(fields=['resource_type', 'is_active']),
            models.Index(fields=['building']),
        ]

    def __str__(self):
        return f"{self.name} - {self.location}"
