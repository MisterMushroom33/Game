from django.db import transaction
from django.utils import timezone

from .models import DailyTask, UserDailyTask
from users.models import UserProfile


def assign_daily_tasks(user):

    today = timezone.localdate()
    tasks = DailyTask.objects.filter(is_active=True)

    assignments = []

    for task in tasks:
        assignment, created = UserDailyTask.objects.get_or_create(
            user=user,
            task=task,
            assigned_date=today
        )
        assignments.append(assignment)

    return assignments


@transaction.atomic
def update_daily_task_progress(user, progress_value=1):

    today = timezone.localdate()

    assignments = UserDailyTask.objects.select_for_update().filter(
        user=user,
        assigned_date=today,
        is_completed=False
    ).select_related('task')

    profile, created = UserProfile.objects.get_or_create(user=user)

    for assignment in assignments:
        assignment.progress += progress_value

        if assignment.progress >= assignment.task.target_value:
            assignment.progress = assignment.task.target_value
            assignment.is_completed = True
            assignment.completed_at = timezone.now()

            profile.points_balance += assignment.task.reward_points
            profile.save(update_fields=['points_balance'])

        assignment.save(
            update_fields=[
                'progress',
                'is_completed',
                'completed_at',
                'updated_at'
            ]
        )

    return assignments
