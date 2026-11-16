package com.qwenton.chronotask;

import android.appwidget.AppWidgetManager;
import android.content.ComponentName;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;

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
                editor.putString("sprintText", call.getString("sprintText", "Sprint Standby"));
            }
            if (call.hasOption("tasksJson")) {
                editor.putString("tasksJson", call.getString("tasksJson", "[]"));
            }

            editor.apply();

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
    public void getLaunchIntent(PluginCall call) {
        JSObject ret = new JSObject();
        try {
            if (getActivity() != null && getActivity().getIntent() != null) {
                Intent intent = getActivity().getIntent();
                String openModal = intent.getStringExtra("openModal");
                String navigate = intent.getStringExtra("navigate");
                ret.put("openModal", openModal != null ? openModal : "");
                ret.put("navigate", navigate != null ? navigate : "");
            } else {
                ret.put("openModal", "");
                ret.put("navigate", "");
            }
            call.resolve(ret);
        } catch (Exception e) {
            ret.put("openModal", "");
            ret.put("navigate", "");
            call.resolve(ret);
        }
    }

    @PluginMethod
    public void clearLaunchIntent(PluginCall call) {
        try {
            if (getActivity() != null && getActivity().getIntent() != null) {
                getActivity().getIntent().removeExtra("openModal");
                getActivity().getIntent().removeExtra("navigate");
            }
            JSObject ret = new JSObject();
            ret.put("success", true);
            call.resolve(ret);
        } catch (Exception e) {
            call.resolve();
        }
    }
}
