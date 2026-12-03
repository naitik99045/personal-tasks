package com.qwenton.chronotask;

import android.appwidget.AppWidgetManager;
import android.content.ComponentName;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.os.Build;

import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

@CapacitorPlugin(name = "WidgetBridge")
public class WidgetBridgePlugin extends Plugin {

    public static final String PREFS_NAME = "ChronoWidgetPrefs";

    @PluginMethod
    public void updateWidgetData(PluginCall call) {
        try {
            Context context = getContext();
            SharedPreferences prefs = context.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE);
            SharedPreferences.Editor editor = prefs.edit();

            if (call.hasOption("score")) {
                editor.putInt("score", call.getInt("score", 100));
            }
            if (call.hasOption("tier")) {
                editor.putString("tier", call.getString("tier", "Punctual"));
            }
            if (call.hasOption("tasksCompleted")) {
                editor.putInt("tasksCompleted", call.getInt("tasksCompleted", 0));
            }
            if (call.hasOption("tasksMissed")) {
                editor.putInt("tasksMissed", call.getInt("tasksMissed", 0));
            }
            if (call.hasOption("sprintText")) {
                editor.putString("sprintText", call.getString("sprintText", "Daily tasks"));
            }
            if (call.hasOption("sprintEndMs")) {
                long endMs = 0L;
                Object val = call.getData().opt("sprintEndMs");
                if (val instanceof Number) {
                    endMs = ((Number) val).longValue();
                }
                editor.putLong("sprintEndMs", endMs);
            }
            if (call.hasOption("sprintDurationDays")) {
                editor.putInt("sprintDurationDays", call.getInt("sprintDurationDays", 0));
            }
            if (call.hasOption("tasksJson")) {
                editor.putString("tasksJson", call.getString("tasksJson", "[]"));
            }
            if (call.hasOption("allPendingTasksJson")) {
                editor.putString("allPendingTasksJson", call.getString("allPendingTasksJson", "[]"));
            }

            editor.apply();

            // Ensure Daily 7:00 AM briefing stays armed
            MorningBriefingScheduler.scheduleIfEnabled(context);

            // Broadcast immediate update to ChronoScoreWidgetProvider
            Intent scoreIntent = new Intent(context, ChronoScoreWidgetProvider.class);
            scoreIntent.setAction(AppWidgetManager.ACTION_APPWIDGET_UPDATE);
            int[] scoreIds = AppWidgetManager.getInstance(context)
                .getAppWidgetIds(new ComponentName(context, ChronoScoreWidgetProvider.class));
            scoreIntent.putExtra(AppWidgetManager.EXTRA_APPWIDGET_IDS, scoreIds);
            context.sendBroadcast(scoreIntent);

            // Broadcast immediate update to ChronoTasksWidgetProvider
            Intent tasksIntent = new Intent(context, ChronoTasksWidgetProvider.class);
            tasksIntent.setAction(AppWidgetManager.ACTION_APPWIDGET_UPDATE);
            int[] tasksIds = AppWidgetManager.getInstance(context)
                .getAppWidgetIds(new ComponentName(context, ChronoTasksWidgetProvider.class));
            tasksIntent.putExtra(AppWidgetManager.EXTRA_APPWIDGET_IDS, tasksIds);
            context.sendBroadcast(tasksIntent);

            JSObject ret = new JSObject();
            ret.put("success", true);
            call.resolve(ret);
        } catch (Exception e) {
            call.reject("Failed to update widget data: " + e.getMessage(), e);
        }
    }

    @PluginMethod
    public void configureMorningBriefing(PluginCall call) {
        try {
            Context context = getContext();
            boolean enabled = call.getBoolean("enabled", true);
            int hour = call.getInt("hour", 7);
            int minute = call.getInt("minute", 0);

            MorningBriefingScheduler.scheduleDailyMorningBriefing(context, enabled, hour, minute);

            JSObject ret = new JSObject();
            ret.put("enabled", enabled);
            ret.put("hour", hour);
            ret.put("minute", minute);
            call.resolve(ret);
        } catch (Exception e) {
            call.reject("Failed to configure morning briefing: " + e.getMessage(), e);
        }
    }

    @PluginMethod
    public void getMorningBriefingStatus(PluginCall call) {
        try {
            Context context = getContext();
            SharedPreferences prefs = context.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE);
            JSObject ret = new JSObject();
            ret.put("enabled", prefs.getBoolean(MorningBriefingScheduler.KEY_ENABLED, true));
            ret.put("hour", prefs.getInt(MorningBriefingScheduler.KEY_HOUR, 7));
            ret.put("minute", prefs.getInt(MorningBriefingScheduler.KEY_MINUTE, 0));
            call.resolve(ret);
        } catch (Exception e) {
            JSObject ret = new JSObject();
            ret.put("enabled", true);
            ret.put("hour", 7);
            ret.put("minute", 0);
            call.resolve(ret);
        }
    }

    @PluginMethod
    public void testMorningBriefing(PluginCall call) {
        try {
            MorningBriefingScheduler.buildAndShowMorningBriefingNow(getContext());
            JSObject ret = new JSObject();
            ret.put("success", true);
            call.resolve(ret);
        } catch (Exception e) {
            call.reject("Failed to send morning briefing preview: " + e.getMessage(), e);
        }
    }

    @PluginMethod
    public void requestPinWidget(PluginCall call) {
        JSObject ret = new JSObject();
        try {
            Context context = getContext();
            String type = call.getString("type", "tasks");
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
                AppWidgetManager appWidgetManager = AppWidgetManager.getInstance(context);
                if (appWidgetManager != null && appWidgetManager.isRequestPinAppWidgetSupported()) {
                    ComponentName provider = "score".equals(type)
                        ? new ComponentName(context, ChronoScoreWidgetProvider.class)
                        : new ComponentName(context, ChronoTasksWidgetProvider.class);
                    boolean requested = appWidgetManager.requestPinAppWidget(provider, null, null);
                    ret.put("supported", true);
                    ret.put("requested", requested);
                    call.resolve(ret);
                    return;
                }
            }
            ret.put("supported", false);
            ret.put("requested", false);
            call.resolve(ret);
        } catch (Exception e) {
            ret.put("supported", false);
            ret.put("requested", false);
            call.resolve(ret);
        }
    }

    @PluginMethod
    public void getLaunchIntent(PluginCall call) {
        JSObject ret = new JSObject();
        try {
            if (getActivity() != null && getActivity().getIntent() != null) {
                Intent intent = getActivity().getIntent();
                String openModal = intent.getStringExtra("openModal");
                String navigate = intent.getStringExtra("navigate");
                String openTaskId = intent.getStringExtra("openTaskId");
                ret.put("openModal", openModal != null ? openModal : "");
                ret.put("navigate", navigate != null ? navigate : "");
                ret.put("openTaskId", openTaskId != null ? openTaskId : "");
            } else {
                ret.put("openModal", "");
                ret.put("navigate", "");
                ret.put("openTaskId", "");
            }
            call.resolve(ret);
        } catch (Exception e) {
            ret.put("openModal", "");
            ret.put("navigate", "");
            ret.put("openTaskId", "");
            call.resolve(ret);
        }
    }

    @PluginMethod
    public void clearLaunchIntent(PluginCall call) {
        try {
            if (getActivity() != null && getActivity().getIntent() != null) {
                getActivity().getIntent().removeExtra("openModal");
                getActivity().getIntent().removeExtra("navigate");
                getActivity().getIntent().removeExtra("openTaskId");
            }
            JSObject ret = new JSObject();
            ret.put("success", true);
            call.resolve(ret);
        } catch (Exception e) {
            call.resolve();
        }
    }
}
