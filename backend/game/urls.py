from django.urls import path, include
from rest_framework.routers import DefaultRouter

from .views import (
    GameSessionViewSet,
    LeaderboardViewSet,
    AchievementViewSet,
    UserAchievementListView,
    DailyTaskViewSet,
    UserDailyTaskListView
)


router = DefaultRouter()

router.register('sessions', GameSessionViewSet, basename='sessions')
router.register('leaderboard', LeaderboardViewSet, basename='leaderboard')
router.register('achievements', AchievementViewSet, basename='achievements')
router.register('daily-tasks', DailyTaskViewSet, basename='daily-tasks')


urlpatterns = [
    path('', include(router.urls)),
    path(
        'my-achievements/',
        UserAchievementListView.as_view(),
        name='my-achievements'
    ),
    path(
        'my-daily-tasks/',
        UserDailyTaskListView.as_view(),
        name='my-daily-tasks'
    ),
]
