from rest_framework import serializers

from .models import (
    GameSession,
    Leaderboard,
    Achievement,
    UserAchievement,
    DailyTask,
    UserDailyTask
)


class GameSessionSerializer(serializers.ModelSerializer):
    username = serializers.CharField(
        source='user.username',
        read_only=True
    )

    class Meta:
        model = GameSession
        fields = (
            'id',
            'username',
            'game_state',
            'score',
            'level',
            'time_played',
            'is_completed',
            'created_at',
            'updated_at'
        )
        read_only_fields = (
            'id',
            'username',
            'created_at',
            'updated_at'
        )


class LeaderboardSerializer(serializers.ModelSerializer):
    username = serializers.CharField(
        source='user.username',
        read_only=True
    )

    class Meta:
        model = Leaderboard
        fields = (
            'id',
            'username',
            'score',
            'rank',
            'level',
            'date_achieved'
        )
        read_only_fields = fields


class AchievementSerializer(serializers.ModelSerializer):
    class Meta:
        model = Achievement
        fields = (
            'id',
            'title',
            'description',
            'icon',
            'points_required'
        )


class UserAchievementSerializer(serializers.ModelSerializer):
    achievement = AchievementSerializer(read_only=True)

    class Meta:
        model = UserAchievement
        fields = ('id', 'achievement', 'awarded_at')


class DailyTaskSerializer(serializers.ModelSerializer):
    class Meta:
        model = DailyTask
        fields = (
            'id',
            'title',
            'description',
            'target_value',
            'reward_points'
        )


class UserDailyTaskSerializer(serializers.ModelSerializer):
    task = DailyTaskSerializer(read_only=True)

    class Meta:
        model = UserDailyTask
        fields = (
            'id',
            'task',
            'assigned_date',
            'progress',
            'is_completed',
            'completed_at'
        )
        read_only_fields = fields
