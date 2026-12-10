package io.github.enesthehacker.ucaylar;

import android.app.AlarmManager;
import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.content.pm.PackageManager;
import android.os.Build;
import org.json.JSONArray;
import org.json.JSONObject;
import java.util.Calendar;
import java.util.Locale;

/** The daily reminder: an inexact alarm at the chosen time that posts the day's saying. */
public class Reminder extends BroadcastReceiver {
    static final String ACTION = "io.github.enesthehacker.ucaylar.REMIND";
    static final String CHANNEL = "gunluk";

    static SharedPreferences prefs(Context c) {
        return c.getSharedPreferences("hatirlatma", Context.MODE_PRIVATE);
    }

    /** First launch: remind every evening at 21:00 until the person changes it. */
    static void firstRun(Context c) {
        SharedPreferences p = prefs(c);
        if (!p.contains("on")) p.edit().putBoolean("on", true).putInt("h", 21).putInt("m", 0).apply();
    }

    static boolean isOn(Context c) {
        return prefs(c).getBoolean("on", false);
    }

    static boolean allowed(Context c) {
        if (Build.VERSION.SDK_INT >= 33 && c.checkSelfPermission(MainActivity.NOTIF) != PackageManager.PERMISSION_GRANTED) return false;
        NotificationManager nm = (NotificationManager) c.getSystemService(Context.NOTIFICATION_SERVICE);
        return nm == null || nm.areNotificationsEnabled();
    }

    static String state(Context c) {
        SharedPreferences p = prefs(c);
        return "{\"on\":" + p.getBoolean("on", false) + ",\"h\":" + p.getInt("h", 21) + ",\"m\":" + p.getInt("m", 0)
                + ",\"perm\":" + allowed(c) + "}";
    }

    static void set(Context c, boolean on, int h, int m) {
        h = Math.max(0, Math.min(23, h));
        m = Math.max(0, Math.min(59, m));
        prefs(c).edit().putBoolean("on", on).putInt("h", h).putInt("m", m).apply();
        if (on) schedule(c); else cancel(c);
    }

    static PendingIntent pending(Context c) {
        Intent i = new Intent(c, Reminder.class).setAction(ACTION);
        return PendingIntent.getBroadcast(c, 0, i, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
    }

    static void schedule(Context c) {
        SharedPreferences p = prefs(c);
        Calendar t = Calendar.getInstance();
        t.set(Calendar.HOUR_OF_DAY, p.getInt("h", 21));
        t.set(Calendar.MINUTE, p.getInt("m", 0));
        t.set(Calendar.SECOND, 0);
        t.set(Calendar.MILLISECOND, 0);
        if (t.getTimeInMillis() <= System.currentTimeMillis() + 1000) t.add(Calendar.DAY_OF_YEAR, 1);
        AlarmManager am = (AlarmManager) c.getSystemService(Context.ALARM_SERVICE);
        if (am != null) am.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, t.getTimeInMillis(), pending(c));
    }

    static void cancel(Context c) {
        AlarmManager am = (AlarmManager) c.getSystemService(Context.ALARM_SERVICE);
        if (am != null) am.cancel(pending(c));
    }

    @Override
    public void onReceive(Context c, Intent intent) {
        String a = intent.getAction();
        if (ACTION.equals(a)) {
            if (isOn(c)) {
                post(c);
                schedule(c);
            }
        } else if (Intent.ACTION_BOOT_COMPLETED.equals(a) || Intent.ACTION_MY_PACKAGE_REPLACED.equals(a)) {
            if (isOn(c)) schedule(c);
        }
    }

    static String today() {
        Calendar d = Calendar.getInstance();
        return String.format(Locale.US, "%04d-%02d-%02d", d.get(Calendar.YEAR), d.get(Calendar.MONTH) + 1, d.get(Calendar.DAY_OF_MONTH));
    }

    static void post(Context c) {
        NotificationManager nm = (NotificationManager) c.getSystemService(Context.NOTIFICATION_SERVICE);
        if (nm == null) return;
        if (Build.VERSION.SDK_INT >= 26) {
            NotificationChannel ch = new NotificationChannel(CHANNEL, "Günlük hatırlatma", NotificationManager.IMPORTANCE_DEFAULT);
            ch.setDescription("Her gün seçtiğin saatte günün sözü");
            nm.createNotificationChannel(ch);
        }
        String day = today();
        String title = "Bugünün tanesini unutma";
        String text = "Alışkanlıklarını işaretle ve günün muhasebesini yaz.";
        try {
            JSONArray days = new JSONArray(prefs(c).getString("days", "[]"));
            for (int i = 0; i < days.length(); i++) {
                JSONObject o = days.getJSONObject(i);
                if (day.equals(o.optString("k"))) {
                    text = "“" + o.optString("t") + "” " + o.optString("s");
                    String special = o.optString("n");
                    if (special.length() > 0) title = special + " · " + title;
                    break;
                }
            }
        } catch (Exception ignored) { }
        if (day.equals(prefs(c).getString("doneDay", ""))) title = "Bugünün tanesi tesbihte, elhamdülillah";

        Intent open = new Intent(c, MainActivity.class).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_CLEAR_TOP);
        PendingIntent tap = PendingIntent.getActivity(c, 1, open, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
        Notification.Builder b = Build.VERSION.SDK_INT >= 26 ? new Notification.Builder(c, CHANNEL) : new Notification.Builder(c);
        b.setSmallIcon(R.drawable.ic_stat)
                .setColor(0xFF1D4FA3)
                .setContentTitle(title)
                .setContentText(text)
                .setStyle(new Notification.BigTextStyle().bigText(text))
                .setContentIntent(tap)
                .setAutoCancel(true);
        try { nm.notify(1, b.build()); } catch (SecurityException ignored) { }
    }
}
