package com.qwenton.chronotask;

import android.app.PendingIntent;
import android.appwidget.AppWidgetManager;
import android.appwidget.AppWidgetProvider;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.view.View;
import android.widget.RemoteViews;

import org.json.JSONArray;
import org.json.JSONObject;

public class ChronoTasksWidgetProvider extends AppWidgetProvider {

    public static final String PREFS_NAME = "ChronoWidgetPrefs";

    @Override
    public void onUpdate(Context context, AppWidgetManager appWidgetManager, int[] appWidgetIds) {
        SharedPreferences prefs = context.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE);
        int score = prefs.getInt("score", 100);
        String sprintText = prefs.getString("sprintText", "3-Day Sprint Active");
        String tasksJson = prefs.getString("tasksJson", "[]");

        for (int appWidgetId : appWidgetIds) {
            RemoteViews views = new RemoteViews(context.getPackageName(), R.layout.widget_tasks_desk);

            // Update Header Values
            views.setTextViewText(R.id.widget_desk_score, score + " PTS");
            views.setTextViewText(R.id.widget_desk_sprint, sprintText);

            // Parse and render up to 3 tasks
            try {
                JSONArray tasksArray = new JSONArray(tasksJson);
                int count = tasksArray.length();

                if (count == 0) {
                    views.setViewVisibility(R.id.task_row_1, View.GONE);
                    views.setViewVisibility(R.id.task_row_2, View.GONE);
                    views.setViewVisibility(R.id.task_row_3, View.GONE);
                    views.setViewVisibility(R.id.widget_no_tasks, View.VISIBLE);
                } else {
                    views.setViewVisibility(R.id.widget_no_tasks, View.GONE);

                    // Row 1
                    if (count >= 1) {
                        JSONObject t1 = tasksArray.getJSONObject(0);
                        views.setTextViewText(R.id.task_1_title, t1.optString("title", "Active Task"));
                        views.setTextViewText(R.id.task_1_deadline, t1.optString("deadlineText", "Active"));
                        views.setViewVisibility(R.id.task_row_1, View.VISIBLE);
                    } else {
                        views.setViewVisibility(R.id.task_row_1, View.GONE);
                    }

                    // Row 2
                    if (count >= 2) {
                        JSONObject t2 = tasksArray.getJSONObject(1);
                        views.setTextViewText(R.id.task_2_title, t2.optString("title", "Active Task"));
                        views.setTextViewText(R.id.task_2_deadline, t2.optString("deadlineText", "Active"));
                        views.setViewVisibility(R.id.task_row_2, View.VISIBLE);
                    } else {
                        views.setViewVisibility(R.id.task_row_2, View.GONE);
                    }

                    // Row 3
                    if (count >= 3) {
                        JSONObject t3 = tasksArray.getJSONObject(2);
                        views.setTextViewText(R.id.task_3_title, t3.optString("title", "Active Task"));
                        views.setTextViewText(R.id.task_3_deadline, t3.optString("deadlineText", "Active"));
                        views.setViewVisibility(R.id.task_row_3, View.VISIBLE);
                    } else {
                        views.setViewVisibility(R.id.task_row_3, View.GONE);
                    }
                }
            } catch (Exception e) {
                views.setViewVisibility(R.id.task_row_1, View.GONE);
                views.setViewVisibility(R.id.task_row_2, View.GONE);
                views.setViewVisibility(R.id.task_row_3, View.GONE);
                views.setViewVisibility(R.id.widget_no_tasks, View.VISIBLE);
            }

            // Click 1-Tap (+) Add Task
            Intent addIntent = new Intent(context, MainActivity.class);
            addIntent.setFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_CLEAR_TOP);
            addIntent.putExtra("openModal", "create_task");
            PendingIntent addPendingIntent = PendingIntent.getActivity(
                context,
                101,
                addIntent,
                PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE
            );
            views.setOnClickPendingIntent(R.id.widget_btn_add_task, addPendingIntent);

            // Click Root -> Open App
            Intent rootIntent = new Intent(context, MainActivity.class);
            rootIntent.setFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_CLEAR_TOP);
            PendingIntent rootPendingIntent = PendingIntent.getActivity(
                context,
                102,
                rootIntent,
                PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE
            );
            views.setOnClickPendingIntent(R.id.widget_desk_root, rootPendingIntent);

            appWidgetManager.updateAppWidget(appWidgetId, views);
        }
    }
}
