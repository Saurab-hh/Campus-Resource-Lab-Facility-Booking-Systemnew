from rest_framework import serializers
from .models import Resource, ResourceCategory


class ResourceCategorySerializer(serializers.ModelSerializer):
    class Meta:
        model = ResourceCategory
        fields = ['id', 'name', 'slug', 'description', 'icon']


class ResourceSerializer(serializers.ModelSerializer):
    category_name = serializers.CharField(source='category.name', read_only=True)
    resource_type_display = serializers.CharField(source='get_resource_type_display', read_only=True)

    class Meta:
        model = Resource
        fields = [
            'id',
            'name',
            'category',
            'category_name',
            'resource_type',
            'resource_type_display',
            'building',
            'room_number',
            'location',
            'capacity',
            'description',
            'facilities',
            'equipment',
            'image',
            'operating_hours_start',
            'operating_hours_end',
            'max_booking_hours',
            'booking_rules',
            'status',
            'is_active',
            'created_at',
        ]
