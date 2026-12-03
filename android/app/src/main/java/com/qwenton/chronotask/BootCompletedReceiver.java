package com.qwenton.chronotask;

import android.appwidget.AppWidgetManager;
import android.content.BroadcastReceiver;
import android.content.ComponentName;
import android.content.Context;
import android.content.Intent;

public class BootCompletedReceiver extends BroadcastReceiver {
    @Override
    public void onReceive(Context context, Intent intent) {
        MorningBriefingScheduler.scheduleIfEnabled(context);

        Intent scoreIntent = new Intent(context, ChronoScoreWidgetProvider.class);
        scoreIntent.setAction(AppWidgetManager.ACTION_APPWIDGET_UPDATE);
        int[] scoreIds = AppWidgetManager.getInstance(context)
            .getAppWidgetIds(new ComponentName(context, ChronoScoreWidgetProvider.class));
        scoreIntent.putExtra(AppWidgetManager.EXTRA_APPWIDGET_IDS, scoreIds);
        context.sendBroadcast(scoreIntent);

        Intent tasksIntent = new Intent(context, ChronoTasksWidgetProvider.class);
        tasksIntent.setAction(AppWidgetManager.ACTION_APPWIDGET_UPDATE);
        int[] tasksIds = AppWidgetManager.getInstance(context)
            .getAppWidgetIds(new ComponentName(context, ChronoTasksWidgetProvider.class));
        tasksIntent.putExtra(AppWidgetManager.EXTRA_APPWIDGET_IDS, tasksIds);
        context.sendBroadcast(tasksIntent);
    }
}
