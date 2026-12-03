package com.qwenton.chronotask;

import android.Manifest;
import android.app.AlarmManager;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.content.pm.PackageManager;
import android.os.Build;
import androidx.core.app.NotificationCompat;
import androidx.core.content.ContextCompat;
import org.json.JSONArray;
import org.json.JSONObject;
import java.util.Calendar;

public class MorningBriefingScheduler {

    public static final String PREFS_NAME = "ChronoWidgetPrefs";
    public static final String KEY_ENABLED = "morningBriefingEnabled";
    public static final String KEY_HOUR = "morningBriefingHour";
    public static final String KEY_MINUTE = "morningBriefingMinute";
    public static final String CHANNEL_ID = "chronotask_alarms";
    private static final int ALARM_REQUEST_CODE = 7007;
    private static final int NOTIFICATION_ID = 7008;

    public static void ensureChannel(Context context) {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            NotificationManager nm = (NotificationManager) context.getSystemService(Context.NOTIFICATION_SERVICE);
            if (nm != null) {
                NotificationChannel channel = new NotificationChannel(
                    CHANNEL_ID,
                    "ChronoTask Alarms & Morning Briefing",
                    NotificationManager.IMPORTANCE_HIGH
                );
                channel.setDescription("Daily 7:00 AM pending task summaries and deadline alerts");
                channel.enableVibration(true);
                nm.createNotificationChannel(channel);
            }
        }
    }

    public static void scheduleDailyMorningBriefing(Context context, boolean enabled, int hour, int minute) {
        SharedPreferences prefs = context.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE);
        prefs.edit()
            .putBoolean(KEY_ENABLED, enabled)
            .putInt(KEY_HOUR, hour)
            .putInt(KEY_MINUTE, minute)
            .apply();

        AlarmManager alarmManager = (AlarmManager) context.getSystemService(Context.ALARM_SERVICE);
        if (alarmManager == null) return;

        Intent intent = new Intent(context, MorningBriefingReceiver.class);
        int flags = Build.VERSION.SDK_INT >= Build.VERSION_CODES.M
            ? PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE
            : PendingIntent.FLAG_UPDATE_CURRENT;
        PendingIntent pendingIntent = PendingIntent.getBroadcast(context, ALARM_REQUEST_CODE, intent, flags);

        alarmManager.cancel(pendingIntent);

        if (!enabled) {
            return;
        }

        Calendar now = Calendar.getInstance();
        Calendar target = Calendar.getInstance();
        target.set(Calendar.HOUR_OF_DAY, hour);
        target.set(Calendar.MINUTE, minute);
        target.set(Calendar.SECOND, 0);
        target.set(Calendar.MILLISECOND, 0);

        if (target.getTimeInMillis() <= now.getTimeInMillis() + 5000) {
            target.add(Calendar.DAY_OF_YEAR, 1);
        }

        long triggerAtMillis = target.getTimeInMillis();

        try {
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {
                if (alarmManager.canScheduleExactAlarms()) {
                    alarmManager.setExactAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, triggerAtMillis, pendingIntent);
                } else {
                    alarmManager.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, triggerAtMillis, pendingIntent);
                }
            } else if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) {
                alarmManager.setExactAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, triggerAtMillis, pendingIntent);
            } else {
                alarmManager.setExact(AlarmManager.RTC_WAKEUP, triggerAtMillis, pendingIntent);
            }
        } catch (SecurityException se) {
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) {
                alarmManager.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, triggerAtMillis, pendingIntent);
            } else {
                alarmManager.set(AlarmManager.RTC_WAKEUP, triggerAtMillis, pendingIntent);
            }
        }
    }

    public static void scheduleIfEnabled(Context context) {
        SharedPreferences prefs = context.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE);
        boolean enabled = prefs.getBoolean(KEY_ENABLED, true);
        int hour = prefs.getInt(KEY_HOUR, 7);
        int minute = prefs.getInt(KEY_MINUTE, 0);
        scheduleDailyMorningBriefing(context, enabled, hour, minute);
    }

    public static String formatTimePending(long deadlineMs, long nowMs) {
        long diff = deadlineMs - nowMs;
        if (diff <= 0) {
            long overdueMins = Math.max(1, Math.abs(diff) / (60 * 1000));
            if (overdueMins >= 60) {
                long h = overdueMins / 60;
                long m = overdueMins % 60;
                return "Overdue " + h + "h " + m + "m";
            }
            return "Overdue " + overdueMins + "m";
        }
        long totalMins = Math.max(1, diff / (60 * 1000));
        long days = totalMins / (60 * 24);
        long hours = (totalMins % (60 * 24)) / 60;
        long mins = totalMins % 60;
        if (days > 0) {
            return days + "d " + hours + "h left";
        } else if (hours > 0) {
            return hours + "h " + mins + "m left";
        }
        return mins + "m left";
    }

    public static void buildAndShowMorningBriefingNow(Context context) {
        ensureChannel(context);

        if (Build.VERSION.SDK_INT >= 33) {
            if (ContextCompat.checkSelfPermission(context, Manifest.permission.POST_NOTIFICATIONS)
                != PackageManager.PERMISSION_GRANTED) {
                return;
            }
        }

        SharedPreferences prefs = context.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE);
        String tasksJson = prefs.getString("allPendingTasksJson", prefs.getString("tasksJson", "[]"));
        int score = prefs.getInt("score", 100);

        String title;
        String summary;
        StringBuilder details = new StringBuilder();
        long nowMs = System.currentTimeMillis();

        try {
            JSONArray array = new JSONArray(tasksJson);
            int count = array.length();

            if (count == 0) {
                title = "Morning briefing: No pending tasks";
                summary = "All tasks cleared. Current score: " + score + " pts.";
                details.append("Your task list is clear for today. Add new tasks to keep your score moving up.");
            } else {
                title = count == 1
                    ? "Morning briefing: 1 pending task"
                    : "Morning briefing: " + count + " pending tasks";

                String firstDue = "";
                int limit = Math.min(count, 6);
                for (int i = 0; i < limit; i++) {
                    JSONObject obj = array.getJSONObject(i);
                    String taskTitle = obj.optString("title", "Task");
                    long deadlineMs = obj.optLong("deadlineMs", 0L);
                    String timeStr = deadlineMs > 0
                        ? formatTimePending(deadlineMs, nowMs)
                        : obj.optString("deadlineText", "Active");
                    if (i == 0) {
                        firstDue = timeStr;
                    }
                    if (i > 0) details.append("\n");
                    details.append("• ").append(taskTitle).append(" — ").append(timeStr);
                }
                if (count > 6) {
                    details.append("\n+ ").append(count - 6).append(" more pending tasks");
                }
                summary = "Next due: " + firstDue + " • Score: " + score + " pts";
            }
        } catch (Exception e) {
            title = "Morning briefing";
            summary = "Check your pending tasks in ChronoTask. Score: " + score + " pts.";
            details.append(summary);
        }

        Intent openIntent = new Intent(context, MainActivity.class);
        openIntent.setFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_CLEAR_TOP);
        openIntent.putExtra("navigate", "active");
        int piFlags = Build.VERSION.SDK_INT >= Build.VERSION_CODES.M
            ? PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE
            : PendingIntent.FLAG_UPDATE_CURRENT;
        PendingIntent contentIntent = PendingIntent.getActivity(context, 7009, openIntent, piFlags);

        int iconRes = context.getApplicationInfo().icon;
        NotificationCompat.Builder builder = new NotificationCompat.Builder(context, CHANNEL_ID)
            .setSmallIcon(iconRes)
            .setContentTitle(title)
            .setContentText(summary)
            .setStyle(new NotificationCompat.BigTextStyle()
                .setBigContentTitle(title)
                .bigText(details.toString())
                .setSummaryText("Score: " + score + " pts"))
            .setPriority(NotificationCompat.PRIORITY_HIGH)
            .setCategory(NotificationCompat.CATEGORY_REMINDER)
            .setAutoCancel(true)
            .setContentIntent(contentIntent);

        NotificationManager nm = (NotificationManager) context.getSystemService(Context.NOTIFICATION_SERVICE);
        if (nm != null) {
            nm.notify(NOTIFICATION_ID, builder.build());
        }
    }
}
