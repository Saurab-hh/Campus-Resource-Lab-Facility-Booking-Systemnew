
from django.contrib import admin
from .models import StudentGroup, Booking, TimetableEntry


@admin.register(StudentGroup)
class StudentGroupAdmin(admin.ModelAdmin):
    list_display = (
        'name', 'code', 'department',
        'year', 'section', 'strength', 'is_active'
    )
    list_filter = ('department', 'year', 'is_active')
    search_fields = ('name', 'code', 'department')


@admin.register(Booking)
class BookingAdmin(admin.ModelAdmin):
    list_display = (
        'subject', 'resource', 'requested_by',
        'faculty', 'date', 'start_time',
        'end_time', 'status'
    )
    list_filter = ('status', 'date')
    search_fields = ('subject', 'purpose')
    readonly_fields = ('created_at', 'updated_at')


@admin.register(TimetableEntry)
class TimetableEntryAdmin(admin.ModelAdmin):
    list_display = (
        'subject', 'resource', 'faculty',
        'student_group', 'date',
        'start_time', 'end_time', 'class_type'
    )
    list_filter = ('class_type', 'date')
    search_fields = ('subject',)
