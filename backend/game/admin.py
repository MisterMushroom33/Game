from django.contrib import admin, messages
from django.contrib.admin.helpers import ActionForm
from django import forms
from django.http import HttpResponse
from openpyxl import Workbook

from .models import (
    GameSession,
    Leaderboard,
    Achievement,
    UserAchievement,
    DailyTask,
    UserDailyTask
)


def create_export_form(model):

    choices = [
        (field.name, field.verbose_name)
        for field in model._meta.concrete_fields
    ]

    class ExportForm(ActionForm):
        export_fields = forms.MultipleChoiceField(
            choices=choices,
            required=False,
            label='Поля для экспорта',
            widget=forms.CheckboxSelectMultiple
        )

    return ExportForm


@admin.action(description='Экспортировать выбранные записи в Excel')
def export_selected_to_xlsx(modeladmin, request, queryset):

    selected_fields = request.POST.getlist('export_fields')

    if not selected_fields:
        modeladmin.message_user(
            request,
            'Выберите хотя бы одно поле для экспорта.',
            level=messages.ERROR
        )
        return None

    valid_fields = {
        field.name: field
        for field in modeladmin.model._meta.concrete_fields
    }

    selected_fields = [
        name for name in selected_fields
        if name in valid_fields
    ]

    if not selected_fields:
        modeladmin.message_user(
            request,
            'Не выбрано ни одного допустимого поля.',
            level=messages.ERROR
        )
        return None

    workbook = Workbook()
    worksheet = workbook.active
    worksheet.title = 'Экспорт данных'

    worksheet.append([
        str(valid_fields[name].verbose_name)
        for name in selected_fields
    ])

    for obj in queryset:
        row = []

        for name in selected_fields:
            value = getattr(obj, name)

            if value is not None:
                value = str(value)

            row.append(value)

        worksheet.append(row)

    response = HttpResponse(
        content_type=(
            'application/vnd.openxmlformats-officedocument.'
            'spreadsheetml.sheet'
        )
    )

    response['Content-Disposition'] = (
        'attachment; filename="game_export.xlsx"'
    )

    workbook.save(response)

    return response


class ExportAdminMixin:
    actions = [export_selected_to_xlsx]


@admin.register(GameSession)
class GameSessionAdmin(ExportAdminMixin, admin.ModelAdmin):
    list_display = (
        'id', 'user', 'score', 'level',
        'is_completed', 'created_at'
    )
    list_filter = ('level', 'is_completed', 'created_at')
    search_fields = ('user__username',)
    readonly_fields = ('created_at', 'updated_at')


@admin.register(Leaderboard)
class LeaderboardAdmin(ExportAdminMixin, admin.ModelAdmin):
    list_display = (
        'user', 'score', 'rank', 'level', 'date_achieved'
    )
    list_filter = ('level', 'date_achieved')
    search_fields = ('user__username',)
    readonly_fields = ('created_at', 'updated_at', 'date_achieved')


@admin.register(Achievement)
class AchievementAdmin(ExportAdminMixin, admin.ModelAdmin):
    list_display = ('title', 'points_required', 'created_at')
    search_fields = ('title',)
    readonly_fields = ('created_at', 'updated_at')


@admin.register(UserAchievement)
class UserAchievementAdmin(ExportAdminMixin, admin.ModelAdmin):
    list_display = ('user', 'achievement', 'awarded_at')
    search_fields = ('user__username', 'achievement__title')
    list_filter = ('awarded_at',)
    readonly_fields = ('created_at', 'updated_at', 'awarded_at')
    autocomplete_fields = ('user', 'achievement')



@admin.register(DailyTask)
class DailyTaskAdmin(ExportAdminMixin, admin.ModelAdmin):
    list_display = (
        'title', 'target_value', 'reward_points', 'is_active'
    )
    list_filter = ('is_active',)
    search_fields = ('title',)


@admin.register(UserDailyTask)
class UserDailyTaskAdmin(ExportAdminMixin, admin.ModelAdmin):
    list_display = (
        'user', 'task', 'assigned_date',
        'progress', 'is_completed'
    )
    list_filter = ('assigned_date', 'is_completed')
    search_fields = ('user__username', 'task__title')
