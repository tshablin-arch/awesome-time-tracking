import { useCallback, useEffect, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Pressable,
  ScrollView,
  Text,
  View,
} from "react-native";
import { useFocusEffect } from "expo-router";
import { supabase } from "@/lib/supabase";
import { useAuth } from "@/lib/auth";
import type { CostCode, Job, TimeEntry } from "@/types";

export default function ClockScreen() {
  const { session } = useAuth();
  const userId = session!.user.id;

  const [jobs, setJobs] = useState<Job[]>([]);
  const [costCodes, setCostCodes] = useState<CostCode[]>([]);
  const [openEntry, setOpenEntry] = useState<TimeEntry | null>(null);
  const [selectedJob, setSelectedJob] = useState<string | null>(null);
  const [selectedCode, setSelectedCode] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    const [jobsRes, codesRes, openRes] = await Promise.all([
      supabase.from("jobs").select("*").eq("active", true).order("name"),
      supabase.from("cost_codes").select("*").order("code"),
      supabase
        .from("time_entries")
        .select("*")
        .eq("user_id", userId)
        .is("ended_at", null)
        .maybeSingle(),
    ]);
    if (jobsRes.data) setJobs(jobsRes.data);
    if (codesRes.data) setCostCodes(codesRes.data);
    setOpenEntry(openRes.data ?? null);
    setLoading(false);
  }, [userId]);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load]),
  );

  async function clockIn() {
    if (!selectedJob || !selectedCode) {
      Alert.alert("Pick a job and cost code first.");
      return;
    }
    setBusy(true);
    const { error } = await supabase.from("time_entries").insert({
      user_id: userId,
      job_id: selectedJob,
      cost_code_id: selectedCode,
    });
    setBusy(false);
    if (error) {
      Alert.alert("Clock in failed", error.message);
      return;
    }
    setSelectedJob(null);
    setSelectedCode(null);
    load();
  }

  async function clockOut() {
    if (!openEntry) return;
    setBusy(true);
    const { error } = await supabase
      .from("time_entries")
      .update({ ended_at: new Date().toISOString() })
      .eq("id", openEntry.id);
    setBusy(false);
    if (error) {
      Alert.alert("Clock out failed", error.message);
      return;
    }
    load();
  }

  if (loading) {
    return (
      <View style={{ flex: 1, justifyContent: "center", alignItems: "center" }}>
        <ActivityIndicator size="large" />
      </View>
    );
  }

  if (openEntry) {
    return <ClockedIn entry={openEntry} jobs={jobs} costCodes={costCodes} busy={busy} onClockOut={clockOut} />;
  }

  // Cost codes valid for the chosen job: job-specific or global (job_id null).
  const availableCodes = costCodes.filter(
    (c) => c.job_id === null || c.job_id === selectedJob,
  );

  return (
    <ScrollView contentContainerStyle={{ padding: 20, gap: 20 }}>
      <Text style={{ fontSize: 22, fontWeight: "700" }}>Clock In</Text>

      <Text style={labelStyle}>Job</Text>
      <View style={{ gap: 8 }}>
        {jobs.length === 0 && <Text style={{ color: "#888" }}>No active jobs yet.</Text>}
        {jobs.map((job) => (
          <SelectRow
            key={job.id}
            label={job.name}
            sub={job.address ?? undefined}
            selected={selectedJob === job.id}
            onPress={() => {
              setSelectedJob(job.id);
              setSelectedCode(null);
            }}
          />
        ))}
      </View>

      {selectedJob && (
        <>
          <Text style={labelStyle}>Cost Code</Text>
          <View style={{ gap: 8 }}>
            {availableCodes.length === 0 && (
              <Text style={{ color: "#888" }}>No cost codes for this job.</Text>
            )}
            {availableCodes.map((code) => (
              <SelectRow
                key={code.id}
                label={code.code}
                sub={code.description}
                selected={selectedCode === code.id}
                onPress={() => setSelectedCode(code.id)}
              />
            ))}
          </View>
        </>
      )}

      <Pressable
        onPress={clockIn}
        disabled={busy || !selectedJob || !selectedCode}
        style={[
          primaryButton,
          (busy || !selectedJob || !selectedCode) && { opacity: 0.4 },
        ]}
      >
        {busy ? (
          <ActivityIndicator color="#fff" />
        ) : (
          <Text style={primaryButtonText}>Clock In</Text>
        )}
      </Pressable>
    </ScrollView>
  );
}

function ClockedIn({
  entry,
  jobs,
  costCodes,
  busy,
  onClockOut,
}: {
  entry: TimeEntry;
  jobs: Job[];
  costCodes: CostCode[];
  busy: boolean;
  onClockOut: () => void;
}) {
  const [now, setNow] = useState(Date.now());
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, []);

  const job = jobs.find((j) => j.id === entry.job_id);
  const code = costCodes.find((c) => c.id === entry.cost_code_id);
  const elapsedMs = now - new Date(entry.started_at).getTime();

  return (
    <View style={{ flex: 1, padding: 20, justifyContent: "center", gap: 16 }}>
      <Text style={{ color: "#22863a", fontWeight: "700", fontSize: 16 }}>
        ● On the clock
      </Text>
      <Text style={{ fontSize: 20, fontWeight: "600" }}>{job?.name ?? "Job"}</Text>
      <Text style={{ fontSize: 16, color: "#555" }}>
        {code ? `${code.code} — ${code.description}` : "Cost code"}
      </Text>
      <Text style={{ fontSize: 48, fontWeight: "800", fontVariant: ["tabular-nums"] }}>
        {formatDuration(elapsedMs)}
      </Text>
      <Pressable
        onPress={onClockOut}
        disabled={busy}
        style={[primaryButton, { backgroundColor: "#cb2431" }]}
      >
        {busy ? (
          <ActivityIndicator color="#fff" />
        ) : (
          <Text style={primaryButtonText}>Clock Out</Text>
        )}
      </Pressable>
    </View>
  );
}

function SelectRow({
  label,
  sub,
  selected,
  onPress,
}: {
  label: string;
  sub?: string;
  selected: boolean;
  onPress: () => void;
}) {
  return (
    <Pressable
      onPress={onPress}
      style={{
        borderWidth: 1,
        borderColor: selected ? "#1f6feb" : "#ddd",
        backgroundColor: selected ? "#eaf2ff" : "#fff",
        borderRadius: 8,
        padding: 14,
      }}
    >
      <Text style={{ fontWeight: "600", fontSize: 16 }}>{label}</Text>
      {sub ? <Text style={{ color: "#666", marginTop: 2 }}>{sub}</Text> : null}
    </Pressable>
  );
}

function formatDuration(ms: number) {
  const total = Math.max(0, Math.floor(ms / 1000));
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = total % 60;
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${pad(h)}:${pad(m)}:${pad(s)}`;
}

const labelStyle = { fontSize: 14, fontWeight: "600", color: "#444" } as const;
const primaryButton = {
  backgroundColor: "#1f6feb",
  borderRadius: 8,
  padding: 16,
  alignItems: "center",
} as const;
const primaryButtonText = { color: "#fff", fontWeight: "600", fontSize: 16 } as const;
