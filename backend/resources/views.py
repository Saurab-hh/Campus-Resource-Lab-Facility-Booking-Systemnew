from django.db.models import Q
from rest_framework import generics
from rest_framework.permissions import IsAuthenticated

from accounts.permissions import IsAdminRole
from .models import Resource, ResourceCategory
from .serializers import ResourceSerializer, ResourceCategorySerializer


class ResourceCategoryListCreateView(generics.ListCreateAPIView):
    queryset = ResourceCategory.objects.all()
    serializer_class = ResourceCategorySerializer

    def get_permissions(self):
        if self.request.method == 'POST':
            return [IsAdminRole()]
        return [IsAuthenticated()]


class ResourceListView(generics.ListAPIView):
    serializer_class = ResourceSerializer
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        qs = Resource.objects.select_related('category').filter(is_active=True)
        q = self.request.query_params.get('q')
        category = self.request.query_params.get('category')
        resource_type = self.request.query_params.get('resource_type')
        building = self.request.query_params.get('building')
        min_capacity = self.request.query_params.get('min_capacity')
        status_param = self.request.query_params.get('status')

        if q:
            qs = qs.filter(
                Q(name__icontains=q)
                | Q(location__icontains=q)
                | Q(building__icontains=q)
                | Q(description__icontains=q)
            )
        if category:
            qs = qs.filter(category_id=category)
        if resource_type:
            qs = qs.filter(resource_type=resource_type)
        if building:
            qs = qs.filter(building__icontains=building)
        if min_capacity:
            try:
                qs = qs.filter(capacity__gte=int(min_capacity))
            except ValueError:
                pass
        if status_param:
            qs = qs.filter(status=status_param.upper())

        return qs.order_by('resource_type', 'name')


class PublicResourceDetailView(generics.RetrieveAPIView):
    queryset = Resource.objects.select_related('category').filter(is_active=True)
    serializer_class = ResourceSerializer
    permission_classes = [IsAuthenticated]


class ResourceListCreateView(generics.ListCreateAPIView):
    queryset = Resource.objects.select_related('category').all().order_by('-created_at')
    serializer_class = ResourceSerializer
    permission_classes = [IsAdminRole]


class ResourceDetailView(generics.RetrieveUpdateDestroyAPIView):
    queryset = Resource.objects.select_related('category').all()
    serializer_class = ResourceSerializer
    permission_classes = [IsAdminRole]

    def perform_destroy(self, instance):
        instance.is_active = False
        instance.status = 'DISABLED'
        instance.save(update_fields=['is_active', 'status'])
