from rest_framework import generics
from rest_framework.permissions import AllowAny, IsAuthenticated

from .models import UserProfile
from .serializers import (
    UserRegistrationSerializer,
    UserProfileSerializer
)


class UserRegistrationView(generics.CreateAPIView):

    serializer_class = UserRegistrationSerializer
    permission_classes = [AllowAny]


class UserProfileView(generics.RetrieveUpdateAPIView):

    serializer_class = UserProfileSerializer
    permission_classes = [IsAuthenticated]

    def get_object(self):
        return self.request.user.profile


class PublicProfileView(generics.RetrieveAPIView):

    serializer_class = UserProfileSerializer
    permission_classes = [AllowAny]

    def get_object(self):
        return generics.get_object_or_404(
            UserProfile,
            user__username=self.kwargs['username']
        )
