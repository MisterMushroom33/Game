from django.utils import timezone
from django.db import transaction
from rest_framework.exceptions import ValidationError
from rest_framework import viewsets, generics
from rest_framework.permissions import AllowAny, IsAuthenticated
from rest_framework.decorators import action
from rest_framework.response import Response
from .services import update_game_result
from .tasks import assign_daily_tasks
from .tasks import update_daily_task_progress


from .models import (
    GameSession,
    Leaderboard,
    Achievement,
    UserAchievement,
    DailyTask,
    UserDailyTask
)

from .serializers import (
    GameSessionSerializer,
    LeaderboardSerializer,
    AchievementSerializer,
    UserAchievementSerializer,
    DailyTaskSerializer,
    UserDailyTaskSerializer
)


class GameSessionViewSet(viewsets.ModelViewSet):

    serializer_class = GameSessionSerializer
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        return GameSession.objects.filter(
            user=self.request.user
        )

    @transaction.atomic
    def perform_create(self, serializer):
        session = serializer.save(user=self.request.user)

        update_game_result(session)

        if session.is_completed:
            assign_daily_tasks(session.user)

            update_daily_task_progress(
                session.user,
                progress_value=session.score
            )

    @transaction.atomic
    def perform_update(self, serializer):
        previous_session = GameSession.objects.select_for_update().get(
            pk=serializer.instance.pk,
            user=self.request.user
        )

        if previous_session.is_completed:
            raise ValidationError(
                'Завершённую игровую сессию нельзя изменять.'
            )

        serializer.instance = previous_session
        session = serializer.save(user=self.request.user)

        update_game_result(session)

        if session.is_completed:
            assign_daily_tasks(session.user)

            update_daily_task_progress(
                session.user,
                progress_value=session.score
            )

    @action(detail=False, methods=['get'], url_path='latest')
    def latest(self, request):

        session = self.get_queryset().order_by('-created_at').first()

        if session is None:
            return Response(
                {'detail': 'Сохранения пока отсутствуют.'},
                status=404
            )

        serializer = self.get_serializer(session)
        return Response(serializer.data)

class LeaderboardViewSet(viewsets.ReadOnlyModelViewSet):

    queryset = Leaderboard.objects.select_related('user').all()
    serializer_class = LeaderboardSerializer
    permission_classes = [AllowAny]

    filterset_fields = ['level', 'date_achieved']
    ordering_fields = ['score', 'rank', 'date_achieved']
    ordering = ['rank', '-score']


class AchievementViewSet(viewsets.ReadOnlyModelViewSet):

    queryset = Achievement.objects.all()
    serializer_class = AchievementSerializer
    permission_classes = [AllowAny]


class UserAchievementListView(generics.ListAPIView):

    serializer_class = UserAchievementSerializer
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        return UserAchievement.objects.filter(
            user=self.request.user
        ).select_related('achievement')


class DailyTaskViewSet(viewsets.ReadOnlyModelViewSet):

    serializer_class = DailyTaskSerializer
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        return DailyTask.objects.filter(is_active=True)


class UserDailyTaskListView(generics.ListAPIView):

    serializer_class = UserDailyTaskSerializer
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        assign_daily_tasks(self.request.user)

        return UserDailyTask.objects.filter(
            user=self.request.user,
            assigned_date=timezone.localdate()
        ).select_related('task')