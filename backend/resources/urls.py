from django.urls import path
from .views import (
    ResourceCategoryListCreateView,
    ResourceListView,
    PublicResourceDetailView,
    ResourceListCreateView,
    ResourceDetailView,
)

urlpatterns = [
    path('resources/categories/', ResourceCategoryListCreateView.as_view(), name='resource-categories'),
    path('resources/', ResourceListView.as_view(), name='resource-list'),
    path('resources/<int:pk>/', PublicResourceDetailView.as_view(), name='resource-detail'),
    path('admin/resources/', ResourceListCreateView.as_view(), name='admin-resource-list'),
    path('admin/resources/<int:pk>/', ResourceDetailView.as_view(), name='admin-resource-detail'),
]
