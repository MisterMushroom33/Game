from django.db import transaction

from .models import (
    GameSession,
    Leaderboard,
    Achievement,
    UserAchievement
)


@transaction.atomic
def update_game_result(session):

    if not session.is_completed:
        Leaderboard.objects.filter(game_session=session).delete()
        return

    leaderboard_entry, created = Leaderboard.objects.update_or_create(
        game_session=session,
        defaults={
            'user': session.user,
            'score': session.score,
            'level': session.level
        }
    )

    entries = Leaderboard.objects.filter(
        level=session.level
    ).order_by('-score', 'date_achieved')

    for entry in entries:
        entry.rank = (
            Leaderboard.objects.filter(
                level=session.level,
                score__gt=entry.score
            ).count() + 1
        )
        entry.save(update_fields=['rank'])

    achievements = Achievement.objects.filter(
        points_required__lte=session.score
    )

    for achievement in achievements:
        UserAchievement.objects.get_or_create(
            user=session.user,
            achievement=achievement
        )
