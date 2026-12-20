
from datetime import timedelta

from django.conf import settings
from django.db import models
from core.models import TimeStampedModel


class GameSession(TimeStampedModel):

    class Level(models.TextChoices):
        EASY = 'easy', 'Легко'
        MEDIUM = 'medium', 'Средне'
        HARD = 'hard', 'Сложно'

    user = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name='game_sessions',
        verbose_name='Игрок'
    )

    game_state = models.JSONField(
        default=dict,
        blank=True,
        verbose_name='Состояние игры'
    )

    score = models.PositiveIntegerField(
        default=0,
        verbose_name='Очки'
    )

    level = models.CharField(
        max_length=10,
        choices=Level.choices,
        default=Level.EASY,
        verbose_name='Уровень сложности'
    )

    time_played = models.DurationField(
        default=timedelta,
        verbose_name='Время игры'
    )

    is_completed = models.BooleanField(
        default=False,
        verbose_name='Игра завершена'
    )

    def __str__(self):
        return f'{self.user.username} — {self.score} очков'

    class Meta:
        verbose_name = 'Игровая сессия'
        verbose_name_plural = 'Игровые сессии'
        ordering = ['-created_at']


class Leaderboard(TimeStampedModel):
    """Запись в таблице лидеров."""

    user = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name='leaderboard_entries',
        verbose_name='Игрок'
    )

    game_session = models.ForeignKey(
        GameSession,
        on_delete=models.CASCADE,
        related_name='leaderboard_entries',
        verbose_name='Игровая сессия'
    )

    score = models.PositiveIntegerField(
        default=0,
        verbose_name='Результат'
    )

    rank = models.PositiveIntegerField(
        default=0,
        verbose_name='Место в рейтинге'
    )

    level = models.CharField(
        max_length=10,
        choices=GameSession.Level.choices,
        verbose_name='Уровень сложности'
    )

    date_achieved = models.DateTimeField(
        auto_now_add=True,
        verbose_name='Дата достижения результата'
    )

    def __str__(self):
        return f'{self.user.username} — {self.score} очков'

    class Meta:
        verbose_name = 'Таблица лидеров'
        verbose_name_plural = 'Таблица лидеров'
        ordering = ['rank', '-score']


class Achievement(TimeStampedModel):

    title = models.CharField(
        max_length=100,
        verbose_name='Название'
    )

    description = models.TextField(
        verbose_name='Описание'
    )

    icon = models.ImageField(
        upload_to='achievements/',
        blank=True,
        null=True,
        verbose_name='Изображение'
    )

    points_required = models.PositiveIntegerField(
        default=0,
        verbose_name='Необходимое количество очков'
    )

    def __str__(self):
        return self.title

    class Meta:
        verbose_name = 'Достижение'
        verbose_name_plural = 'Достижения'


class UserAchievement(TimeStampedModel):

    user = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name='achievements',
        verbose_name='Игрок'
    )

    achievement = models.ForeignKey(
        Achievement,
        on_delete=models.CASCADE,
        related_name='users',
        verbose_name='Достижение'
    )

    awarded_at = models.DateTimeField(
        auto_now_add=True,
        verbose_name='Дата получения'
    )

    class Meta:
        verbose_name = 'Достижение пользователя'
        verbose_name_plural = 'Достижения пользователей'
        constraints = [
            models.UniqueConstraint(
                fields=['user', 'achievement'],
                name='unique_user_achievement'
            )
        ]

    def __str__(self):
        return f'{self.user.username}: {self.achievement.title}'


class DailyTask(TimeStampedModel):

    title = models.CharField(
        max_length=150,
        verbose_name='Название'
    )

    description = models.TextField(
        verbose_name='Описание'
    )

    target_value = models.PositiveIntegerField(
        default=1,
        verbose_name='Целевое значение'
    )

    reward_points = models.PositiveIntegerField(
        default=0,
        verbose_name='Награда'
    )

    is_active = models.BooleanField(
        default=True,
        verbose_name='Активно'
    )

    def __str__(self):
        return self.title

    class Meta:
        verbose_name = 'Ежедневное задание'
        verbose_name_plural = 'Ежедневные задания'


class UserDailyTask(TimeStampedModel):

    user = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name='daily_tasks',
        verbose_name='Игрок'
    )

    task = models.ForeignKey(
        DailyTask,
        on_delete=models.CASCADE,
        related_name='assignments',
        verbose_name='Задание'
    )

    assigned_date = models.DateField(
        verbose_name='Дата назначения'
    )

    progress = models.PositiveIntegerField(
        default=0,
        verbose_name='Прогресс'
    )

    is_completed = models.BooleanField(
        default=False,
        verbose_name='Выполнено'
    )

    completed_at = models.DateTimeField(
        blank=True,
        null=True,
        verbose_name='Дата выполнения'
    )

    class Meta:
        verbose_name = 'Задание игрока'
        verbose_name_plural = 'Задания игроков'
        constraints = [
            models.UniqueConstraint(
                fields=['user', 'task', 'assigned_date'],
                name='unique_daily_task_per_user'
            )
        ]

    def __str__(self):
        return f'{self.user.username}: {self.task.title}'
