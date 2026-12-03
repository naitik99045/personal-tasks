package com.qwenton.chronotask;

import android.app.PendingIntent;
import android.appwidget.AppWidgetManager;
import android.appwidget.AppWidgetProvider;
import android.content.ComponentName;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.os.Build;
import android.view.View;
import android.widget.RemoteViews;

import org.json.JSONArray;
import org.json.JSONObject;

public class ChronoTasksWidgetProvider extends AppWidgetProvider {

    public static final String PREFS_NAME = "ChronoWidgetPrefs";
    public static final String ACTION_REFRESH = "com.qwenton.chronotask.ACTION_REFRESH_WIDGET";

    @Override
    public void onReceive(Context context, Intent intent) {
        super.onReceive(context, intent);
        if (ACTION_REFRESH.equals(intent.getAction())) {
            AppWidgetManager appWidgetManager = AppWidgetManager.getInstance(context);
            int[] ids = appWidgetManager.getAppWidgetIds(new ComponentName(context, ChronoTasksWidgetProvider.class));
            onUpdate(context, appWidgetManager, ids);
        }
    }

    private String formatLiveTime(long deadlineMs, long nowMs) {
        long diff = deadlineMs - nowMs;
        if (diff <= 0) {
            long overdueMins = Math.max(1, Math.abs(diff) / (60 * 1000));
            if (overdueMins >= 60) {
                return "Late " + (overdueMins / 60) + "h";
            }
            return "Late " + overdueMins + "m";
        }
        long totalMins = Math.max(1, diff / (60 * 1000));
        long days = totalMins / (60 * 24);
        long hours = (totalMins % (60 * 24)) / 60;
        long mins = totalMins % 60;
        if (days > 0) {
            return days + "d " + hours + "h";
        } else if (hours > 0) {
            return hours + "h " + mins + "m";
        }
        return mins + "m";
    }

    private int getStatusColor(long deadlineMs, long nowMs) {
        long diff = deadlineMs - nowMs;
        if (diff <= 0) return 0xFFE5484D; // Red overdue
        if (diff <= 15 * 60 * 1000) return 0xFFE0A24B; // Amber urgent
        return 0xFF6392F2; // Calm blue on track
    }

    @Override
    public void onUpdate(Context context, AppWidgetManager appWidgetManager, int[] appWidgetIds) {
        SharedPreferences prefs = context.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE);
        int score = prefs.getInt("score", 100);
        String sprintText = prefs.getString("sprintText", "Daily tasks");
        long sprintEndMs = prefs.getLong("sprintEndMs", 0L);
        int sprintDays = prefs.getInt("sprintDurationDays", 0);
        String tasksJson = prefs.getString("tasksJson", "[]");
        long nowMs = System.currentTimeMillis();

        if (sprintEndMs > 0 && sprintDays > 0) {
            long sDiff = sprintEndMs - nowMs;
            if (sDiff <= 0) {
                sprintText = sprintDays + "d sprint ended";
            } else {
                long days = sDiff / (1000L * 60 * 60 * 24);
                long hours = (sDiff % (1000L * 60 * 60 * 24)) / (1000L * 60 * 60);
                sprintText = sprintDays + "d sprint · " + days + "d " + hours + "h left";
            }
        }

        int piFlags = Build.VERSION.SDK_INT >= Build.VERSION_CODES.M
            ? PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE
            : PendingIntent.FLAG_UPDATE_CURRENT;

        int[] rowIds = { R.id.task_row_1, R.id.task_row_2, R.id.task_row_3, R.id.task_row_4 };
        int[] dotIds = { R.id.task_1_dot, R.id.task_2_dot, R.id.task_3_dot, R.id.task_4_dot };
        int[] titleIds = { R.id.task_1_title, R.id.task_2_title, R.id.task_3_title, R.id.task_4_title };
        int[] deadlineIds = { R.id.task_1_deadline, R.id.task_2_deadline, R.id.task_3_deadline, R.id.task_4_deadline };

        for (int appWidgetId : appWidgetIds) {
            RemoteViews views = new RemoteViews(context.getPackageName(), R.layout.widget_tasks_desk);

            views.setTextViewText(R.id.widget_desk_score, score + " pts");
            views.setTextViewText(R.id.widget_desk_sprint, sprintText);

            try {
                JSONArray tasksArray = new JSONArray(tasksJson);
                int count = tasksArray.length();

                if (count == 0) {
                    for (int rowId : rowIds) {
                        views.setViewVisibility(rowId, View.GONE);
                    }
                    views.setViewVisibility(R.id.widget_no_tasks, View.VISIBLE);
                } else {
                    views.setViewVisibility(R.id.widget_no_tasks, View.GONE);
                    for (int i = 0; i < 4; i++) {
                        if (i < count) {
                            JSONObject taskObj = tasksArray.getJSONObject(i);
                            String taskId = taskObj.optString("id", "");
                            String taskTitle = taskObj.optString("title", "Task");
                            long deadlineMs = taskObj.optLong("deadlineMs", 0L);

                            String timeText = deadlineMs > 0
                                ? formatLiveTime(deadlineMs, nowMs)
                                : taskObj.optString("deadlineText", "Active");
                            int dotColor = deadlineMs > 0
                                ? getStatusColor(deadlineMs, nowMs)
                                : 0xFF6392F2;
                            int timeColor = (deadlineMs > 0 && deadlineMs <= nowMs)
                                ? 0xFFE5484D
                                : (deadlineMs > 0 && (deadlineMs - nowMs) <= 15 * 60 * 1000)
                                    ? 0xFFE0A24B
                                    : 0xFFA1A1A6;

                            views.setTextViewText(titleIds[i], taskTitle);
                            views.setTextViewText(deadlineIds[i], timeText);
                            views.setTextColor(dotIds[i], dotColor);
                            views.setTextColor(deadlineIds[i], timeColor);
                            views.setViewVisibility(rowIds[i], View.VISIBLE);

                            Intent rowIntent = new Intent(context, MainActivity.class);
                            rowIntent.setFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_CLEAR_TOP);
                            rowIntent.putExtra("openTaskId", taskId);
                            PendingIntent rowPendingIntent = PendingIntent.getActivity(context, 200 + i, rowIntent, piFlags);
                            views.setOnClickPendingIntent(rowIds[i], rowPendingIntent);
                        } else {
                            views.setViewVisibility(rowIds[i], View.GONE);
                        }
                    }
                }
            } catch (Exception e) {
                for (int rowId : rowIds) {
                    views.setViewVisibility(rowId, View.GONE);
                }
                views.setViewVisibility(R.id.widget_no_tasks, View.VISIBLE);
            }

            // Refresh widget timers directly on home screen
            Intent refreshIntent = new Intent(context, ChronoTasksWidgetProvider.class);
            refreshIntent.setAction(ACTION_REFRESH);
            PendingIntent refreshPendingIntent = PendingIntent.getBroadcast(context, 103, refreshIntent, piFlags);
            views.setOnClickPendingIntent(R.id.widget_btn_refresh, refreshPendingIntent);

            // 1-tap (+) Add Task shortcut
            Intent addIntent = new Intent(context, MainActivity.class);
            addIntent.setFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_CLEAR_TOP);
            addIntent.putExtra("openModal", "create_task");
            PendingIntent addPendingIntent = PendingIntent.getActivity(context, 101, addIntent, piFlags);
            views.setOnClickPendingIntent(R.id.widget_btn_add_task, addPendingIntent);

            // Tap header/root -> open app
            Intent rootIntent = new Intent(context, MainActivity.class);
            rootIntent.setFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_CLEAR_TOP);
            PendingIntent rootPendingIntent = PendingIntent.getActivity(context, 102, rootIntent, piFlags);
            views.setOnClickPendingIntent(R.id.widget_desk_root, rootPendingIntent);

            appWidgetManager.updateAppWidget(appWidgetId, views);
        }
    }
}
