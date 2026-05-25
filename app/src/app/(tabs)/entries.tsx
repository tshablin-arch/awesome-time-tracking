import { useCallback, useState } from "react";
import { ActivityIndicator, FlatList, Pressable, Text, View } from "react-native";
import { useFocusEffect } from "expo-router";
import { supabase } from "@/lib/supabase";
import { useAuth } from "@/lib/auth";
import type { TimeEntryWithRefs } from "@/types";

export default function TimesheetScreen() {
  const { session } = useAuth();
  const userId = session!.user.id;
  const [entries, setEntries] = useState<TimeEntryWithRefs[]>([]);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    const weekAgo = new Date();
    weekAgo.setDate(weekAgo.getDate() - 7);
    const { data } = await supabase
      .from("time_entries")
      .select("*, jobs(name), cost_codes(code, description)")
      .eq("user_id", userId)
      .gte("started_at", weekAgo.toISOString())
      .order("started_at", { ascending: false });
    setEntries((data as TimeEntryWithRefs[]) ?? []);
    setLoading(false);
  }, [userId]);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load]),
  );

  const weeklyMs = entries.reduce((sum, e) => sum + durationMs(e), 0);

  if (loading) {
    return (
      <View style={{ flex: 1, justifyContent: "center", alignItems: "center" }}>
        <ActivityIndicator size="large" />
      </View>
    );
  }

  return (
    <View style={{ flex: 1 }}>
      <View style={{ padding: 20, borderBottomWidth: 1, borderColor: "#eee" }}>
        <Text style={{ color: "#666" }}>Last 7 days</Text>
        <Text style={{ fontSize: 32, fontWeight: "800" }}>{formatHours(weeklyMs)}</Text>
      </View>
      <FlatList
        data={entries}
        keyExtractor={(e) => e.id}
        contentContainerStyle={{ padding: 16, gap: 10 }}
        ListEmptyComponent={
          <Text style={{ color: "#888", textAlign: "center", marginTop: 40 }}>
            No entries in the last 7 days.
          </Text>
        }
        renderItem={({ item }) => (
          <View style={{ borderWidth: 1, borderColor: "#eee", borderRadius: 8, padding: 14 }}>
            <View style={{ flexDirection: "row", justifyContent: "space-between" }}>
              <Text style={{ fontWeight: "600", fontSize: 16 }}>
                {item.jobs?.name ?? "Job"}
              </Text>
              <Text style={{ fontWeight: "600" }}>
                {item.ended_at ? formatHours(durationMs(item)) : "running"}
              </Text>
            </View>
            <Text style={{ color: "#666", marginTop: 2 }}>
              {item.cost_codes ? `${item.cost_codes.code} — ${item.cost_codes.description}` : ""}
            </Text>
            <Text style={{ color: "#999", marginTop: 4, fontSize: 12 }}>
              {formatRange(item.started_at, item.ended_at)}
            </Text>
          </View>
        )}
      />
      <Pressable
        onPress={() => supabase.auth.signOut()}
        style={{ padding: 16, alignItems: "center", borderTopWidth: 1, borderColor: "#eee" }}
      >
        <Text style={{ color: "#cb2431", fontWeight: "600" }}>Sign out</Text>
      </Pressable>
    </View>
  );
}

function durationMs(e: { started_at: string; ended_at: string | null }) {
  const end = e.ended_at ? new Date(e.ended_at).getTime() : Date.now();
  return Math.max(0, end - new Date(e.started_at).getTime());
}

function formatHours(ms: number) {
  return `${(ms / 3_600_000).toFixed(2)} h`;
}

function formatRange(start: string, end: string | null) {
  const opts: Intl.DateTimeFormatOptions = {
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  };
  const s = new Date(start).toLocaleString(undefined, opts);
  if (!end) return `${s} → …`;
  const e = new Date(end).toLocaleTimeString(undefined, {
    hour: "numeric",
    minute: "2-digit",
  });
  return `${s} → ${e}`;
}
