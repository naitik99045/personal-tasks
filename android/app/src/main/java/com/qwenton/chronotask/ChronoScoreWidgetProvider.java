package com.qwenton.chronotask;

import android.app.PendingIntent;
import android.appwidget.AppWidgetManager;
import android.appwidget.AppWidgetProvider;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.widget.RemoteViews;

public class ChronoScoreWidgetProvider extends AppWidgetProvider {

    public static final String PREFS_NAME = "ChronoWidgetPrefs";

    @Override
    public void onUpdate(Context context, AppWidgetManager appWidgetManager, int[] appWidgetIds) {
        SharedPreferences prefs = context.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE);
        int score = prefs.getInt("score", 100);
        String tier = prefs.getString("tier", "Punctual");
        int completed = prefs.getInt("tasksCompleted", 0);
        int missed = prefs.getInt("tasksMissed", 0);

        for (int appWidgetId : appWidgetIds) {
            RemoteViews views = new RemoteViews(context.getPackageName(), R.layout.widget_score_glance);

            // Update text views
            views.setTextViewText(R.id.widget_score_value, String.valueOf(score));
            views.setTextViewText(R.id.widget_score_tier, tier);
            views.setTextViewText(R.id.widget_score_stats, completed + " Done • " + missed + " Missed");

            // Dynamic color tint for score
            if (score >= 100) {
                views.setTextColor(R.id.widget_score_value, 0xFFF1F5F9); // Light glare-free white
                views.setTextColor(R.id.widget_score_tier, 0xFF3B82F6); // Brand primary blue
            } else if (score >= 50) {
                views.setTextColor(R.id.widget_score_value, 0xFFF59E0B); // Amber warning
                views.setTextColor(R.id.widget_score_tier, 0xFFF59E0B);
            } else {
                views.setTextColor(R.id.widget_score_value, 0xFFEF4444); // Red penalty
                views.setTextColor(R.id.widget_score_tier, 0xFFEF4444);
            }

            // Click root -> Open App
            Intent intent = new Intent(context, MainActivity.class);
            intent.setFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_CLEAR_TOP);
            intent.putExtra("navigate", "score");
            PendingIntent pendingIntent = PendingIntent.getActivity(
                context,
                0,
                intent,
                PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE
            );
            views.setOnClickPendingIntent(R.id.widget_score_root, pendingIntent);

            appWidgetManager.updateAppWidget(appWidgetId, views);
        }
    }
}
