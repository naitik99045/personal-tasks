package com.qwenton.chronotask;

import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;

public class MorningBriefingReceiver extends BroadcastReceiver {
    @Override
    public void onReceive(Context context, Intent intent) {
        MorningBriefingScheduler.buildAndShowMorningBriefingNow(context);
        // Re-schedule for tomorrow at 7:00 AM
        MorningBriefingScheduler.scheduleIfEnabled(context);
    }
}
