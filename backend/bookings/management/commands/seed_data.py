from datetime import date, time, timedelta
from django.contrib.auth import get_user_model
from django.core.management.base import BaseCommand

from bookings.models import Booking, Notification
from resources.models import Resource, ResourceCategory

User = get_user_model()


class Command(BaseCommand):
    help = 'Seed initial campus resource booking data for all roles (STUDENT, FACULTY, ADMIN).'

    def handle(self, *args, **options):
        # 1. Users for all 3 roles
        users_spec = [
            ('student1', 'STUDENT', 'Computer Science', 'student1@campus.edu', False),
            ('faculty1', 'FACULTY', 'Computer Science', 'faculty1@campus.edu', False),
            ('admin1', 'ADMIN', 'Administration', 'admin1@campus.edu', True),
        ]
        created_users = {}
        for username, role, dept, email, is_staff in users_spec:
            user, created = User.objects.get_or_create(
                username=username,
                defaults={
                    'role': role,
                    'department': dept,
                    'email': email,
                    'is_staff': is_staff,
                    'is_superuser': is_staff,
                },
            )
            if created:
                user.set_password('password123')
                user.save()
            created_users[role] = user

        # 2. Categories
        categories_spec = [
            ('Classrooms', 'classrooms', 'Standard lecture classrooms'),
            ('Computer Laboratories', 'computer-labs', 'High-spec computing labs'),
            ('Seminar Halls', 'seminar-halls', 'Auditoriums and seminar halls'),
            ('Conference Rooms', 'conference-rooms', 'Meeting and conference rooms'),
            ('Sports Facilities', 'sports-facilities', 'Playgrounds and indoor courts'),
        ]
        cats = {}
        for name, slug, desc in categories_spec:
            cat, _ = ResourceCategory.objects.get_or_create(
                slug=slug,
                defaults={'name': name, 'description': desc},
            )
            cats[slug] = cat

        # 3. Resources
        resources_spec = [
            ('Room 101 - Smart Classroom', 'CLASSROOM', 'classrooms', 'Academic Block A', '101', 60, ['Projector', 'AC', 'Wi-Fi']),
            ('AI & ML Computer Lab', 'COMPUTER_LAB', 'computer-labs', 'Tech Center', '204', 45, ['Workstations', 'AC', 'Smart Board']),
            ('Main Seminar Hall', 'SEMINAR_HALL', 'seminar-halls', 'Admin Block', 'G01', 200, ['Audio System', 'Stage', 'AC']),
            ('Board Conference Room', 'CONFERENCE_ROOM', 'conference-rooms', 'Admin Block', '302', 20, ['Video Conferencing', 'Whiteboard', 'AC']),
            ('University Cricket Ground', 'PLAYGROUND', 'sports-facilities', 'Sports Complex', 'Field 1', 150, ['Floodlights', 'Pavilion']),
        ]
        created_resources = []
        for name, rtype, cat_slug, building, room, cap, facilities in resources_spec:
            res, _ = Resource.objects.get_or_create(
                name=name,
                defaults={
                    'resource_type': rtype,
                    'category': cats[cat_slug],
                    'building': building,
                    'room_number': room,
                    'location': f'{building}, {room}',
                    'capacity': cap,
                    'facilities': facilities,
                    'equipment': facilities,
                    'status': 'ACTIVE',
                    'is_active': True,
                },
            )
            created_resources.append(res)

        # 4. Sample Bookings
        today = date.today()
        if not Booking.objects.exists() and created_resources:
            Booking.objects.create(
                resource=created_resources[0],
                requested_by=created_users['STUDENT'],
                subject='CS Study Group',
                purpose='Group project discussion',
                date=today + timedelta(days=1),
                start_time=time(10, 0),
                end_time=time(12, 0),
                priority=4,
                participants_count=12,
                status='PENDING',
            )
            Booking.objects.create(
                resource=created_resources[1],
                requested_by=created_users['FACULTY'],
                faculty=created_users['FACULTY'],
                subject='Deep Learning Workshop',
                purpose='Hands-on lab session for final year students',
                date=today + timedelta(days=2),
                start_time=time(14, 0),
                end_time=time(16, 0),
                priority=3,
                participants_count=40,
                status='APPROVED',
            )

        # 5. Sample Notification
        if not Notification.objects.exists():
            Notification.objects.create(
                user=created_users['STUDENT'],
                title='Welcome to CampusBook',
                message='You can browse resources, check availability, and submit booking requests.',
                notification_type='MODIFICATION',
            )

        self.stdout.write(self.style.SUCCESS('Seeded users (student1, faculty1, admin1 / password123), categories, resources, and bookings.'))
