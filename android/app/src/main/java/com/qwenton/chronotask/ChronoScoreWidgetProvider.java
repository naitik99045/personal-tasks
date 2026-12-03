package com.qwenton.chronotask;

import android.app.PendingIntent;
import android.appwidget.AppWidgetManager;
import android.appwidget.AppWidgetProvider;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.os.Build;
import android.widget.RemoteViews;

import org.json.JSONArray;

public class ChronoScoreWidgetProvider extends AppWidgetProvider {

    public static final String PREFS_NAME = "ChronoWidgetPrefs";

    @Override
    public void onUpdate(Context context, AppWidgetManager appWidgetManager, int[] appWidgetIds) {
        SharedPreferences prefs = context.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE);
        int score = prefs.getInt("score", 100);
        String tier = prefs.getString("tier", "Punctual");
        int completed = prefs.getInt("tasksCompleted", 0);
        int missed = prefs.getInt("tasksMissed", 0);
        String tasksJson = prefs.getString("allPendingTasksJson", prefs.getString("tasksJson", "[]"));

        int pendingCount = 0;
        try {
            pendingCount = new JSONArray(tasksJson).length();
        } catch (Exception ignored) {
        }

        int piFlags = Build.VERSION.SDK_INT >= Build.VERSION_CODES.M
            ? PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE
            : PendingIntent.FLAG_UPDATE_CURRENT;

        for (int appWidgetId : appWidgetIds) {
            RemoteViews views = new RemoteViews(context.getPackageName(), R.layout.widget_score_glance);

            views.setTextViewText(R.id.widget_score_value, String.valueOf(score));
            views.setTextViewText(R.id.widget_score_tier, tier);
            views.setTextViewText(
                R.id.widget_score_stats,
                pendingCount + " pending · " + completed + " done · " + missed + " missed"
            );

            if (score >= 150) {
                views.setTextColor(R.id.widget_score_value, 0xFFEDEDED);
                views.setTextColor(R.id.widget_score_tier, 0xFF4CC38A);
            } else if (score >= 100) {
                views.setTextColor(R.id.widget_score_value, 0xFFEDEDED);
                views.setTextColor(R.id.widget_score_tier, 0xFF6392F2);
            } else if (score >= 50) {
                views.setTextColor(R.id.widget_score_value, 0xFFE0A24B);
                views.setTextColor(R.id.widget_score_tier, 0xFFE0A24B);
            } else {
                views.setTextColor(R.id.widget_score_value, 0xFFE5484D);
                views.setTextColor(R.id.widget_score_tier, 0xFFE5484D);
            }

            Intent intent = new Intent(context, MainActivity.class);
            intent.setFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_CLEAR_TOP);
            intent.putExtra("navigate", "score");
            PendingIntent pendingIntent = PendingIntent.getActivity(context, 100, intent, piFlags);
            views.setOnClickPendingIntent(R.id.widget_score_root, pendingIntent);

            appWidgetManager.updateAppWidget(appWidgetId, views);
        }
    }
}
