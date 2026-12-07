"use client";

import { useState } from "react";
import type { FormEvent } from "react";
import {
  AlertTriangle,
  Check,
  CloudLightning,
  Compass,
  Copy,
  Droplets,
  Flame,
  HeartPulse,
  List,
  MapPin,
  PawPrint,
  PhoneCall,
  Radio,
  ShieldAlert,
  Siren,
  Users,
  Wifi,
} from "lucide-react";

import { StatusBadge, type BadgeVariant } from "@/components/status";
import { useToast } from "@/components/toast";
import { EmergencyCallModal } from "@/components/tourism/emergency-call-modal";
import { SectionHeader } from "@/components/ui/panel";
import { useRouteSafety, useSendEmergencyAlert } from "@/hooks/use-tourism";
import { cn } from "@/lib/utils";
import { formatApiError } from "@/services/api";
import type {
  TYPE_EMERGENCY_ALERT_PAYLOAD,
  TYPE_EMERGENCY_ALERT_RESPONSE,
  TYPE_EMERGENCY_CONTACT,
  TYPE_TRAIL_POST,
} from "@/types/tourism.type";
import { formatDateTime } from "@/utils/format";

const EMERGENCY_TYPES: {
  value: TYPE_EMERGENCY_ALERT_PAYLOAD["emergency_type"];
  label: string;
  shortLabel: string;
  icon: typeof HeartPulse;
}[] = [
  {
    value: "cedera",
    label: "Cedera / Evakuasi Medis",
    shortLabel: "Cedera / Medis",
    icon: HeartPulse,
  },
  {
    value: "tersesat",
    label: "Terpisah / Tersesat di Jalur",
    shortLabel: "Tersesat",
    icon: Compass,
  },
  {
    value: "satwa_agresif",
    label: "Pertemuan Satwa Agresif",
    shortLabel: "Satwa Agresif",
    icon: PawPrint,
  },
  {
    value: "cuaca_ekstrem",
    label: "Cuaca Ekstrem / Banjir / Longsor",
    shortLabel: "Cuaca Ekstrem",
    icon: CloudLightning,
  },
  {
    value: "kebakaran",
    label: "Titik Api / Kebakaran Hutan",
    shortLabel: "Kebakaran",
    icon: Flame,
  },
  {
    value: "lainnya",
    label: "Keadaan Darurat Lainnya",
    shortLabel: "Lainnya",
    icon: AlertTriangle,
  },
];

const STATUS_META: Record<
  "aman" | "waspada" | "darurat",
  { label: string; variant: BadgeVariant; accentBorder: string; headline: string }
> = {
  aman: {
    label: "Jalur Aman",
    variant: "success",
    accentBorder: "border-l-success",
    headline: "Koridor jalur terpantau normal tanpa ancaman aktif.",
  },
  waspada: {
    label: "Waspada AI",
    variant: "warning",
    accentBorder: "border-l-warning",
    headline: "Sensor AI mendeteksi aktivitas mencurigakan. Tingkatkan kewaspadaan di jalur.",
  },
  darurat: {
    label: "Siaga Darurat",
    variant: "danger",
    accentBorder: "border-l-danger",
    headline: "Status darurat aktif. Koordinasikan evakuasi dengan posko BBTNGL segera.",
  },
};

const THREAT_LABELS: Record<string, string> = {
  critical: "Kritis",
  high: "Tinggi",
  medium: "Sedang",
  low: "Rendah",
};

const formatSentenceCase = (value: string): string => {
  const trimmed = value.trim();
  return trimmed.length > 0
    ? trimmed.charAt(0).toUpperCase() + trimmed.slice(1)
    : trimmed;
};

export function TrailSafetyPanel({ slug }: { slug: string }) {
  const { showToast } = useToast();
  const safetyQuery = useRouteSafety(slug);
  const sosMutation = useSendEmergencyAlert(slug);

  const [sosOpen, setSosOpen] = useState(false);
  const [posCode, setPosCode] = useState("");
  const [selectedPostCode, setSelectedPostCode] = useState("");
  const [showAllPosts, setShowAllPosts] = useState(false);
  const [emergencyType, setEmergencyType] =
    useState<TYPE_EMERGENCY_ALERT_PAYLOAD["emergency_type"]>("cedera");
  const [description, setDescription] = useState("");
  const [coords, setCoords] = useState<{ lat: number; lon: number } | null>(null);
  const [lastSos, setLastSos] = useState<TYPE_EMERGENCY_ALERT_RESPONSE | null>(null);
  const [activeCall, setActiveCall] = useState<TYPE_EMERGENCY_CONTACT | null>(null);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  const safety = safetyQuery.data;
  if (safetyQuery.isLoading || !safety) {
    return (
      <section className="ui-panel p-5">
        <p className="text-sm text-muted">
          Memuat informasi keselamatan jalur, pos, dan kontak darurat...
        </p>
      </section>
    );
  }

  const statusMeta = STATUS_META[safety.trail_status];
  const posts = safety.post_details;
  const activePostCode =
    posts.some((p) => p.code === selectedPostCode)
      ? selectedPostCode
      : posts[0]?.code ?? "";
  const activePost = posts.find((p) => p.code === activePostCode) ?? posts[0];
  const effectiveSosPosCode =
    posts.some((p) => p.code === posCode)
      ? posCode
      : activePostCode || posts[0]?.code || "POS-1";

  const handleCopy = async (key: string, value: string, label: string) => {
    try {
      await navigator.clipboard.writeText(value);
      setCopiedKey(key);
      showToast(`${label} disalin: ${value}`, "success");
      setTimeout(() => {
        setCopiedKey((current) => (current === key ? null : current));
      }, 1800);
    } catch {
      showToast(`Gagal menyalin ${label.toLowerCase()}.`, "error");
    }
  };

  const handleOpenSosForPost = (code: string) => {
    setPosCode(code);
    setSosOpen(true);
    if (typeof window !== "undefined") {
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  };

  const handleCaptureGps = () => {
    if (!("geolocation" in navigator)) {
      showToast("GPS browser tidak tersedia.", "error");
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setCoords({ lat: pos.coords.latitude, lon: pos.coords.longitude });
        showToast("Koordinat GPS berhasil diambil.", "success");
      },
      () => {
        showToast("Gagal mengambil koordinat GPS.", "error");
      },
      { timeout: 8000 },
    );
  };

  const handleSubmitSos = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (description.trim().length < 5) {
      showToast("Tuliskan detail kondisi darurat minimal 5 karakter.", "error");
      return;
    }

    try {
      const res = await sosMutation.mutateAsync({
        pos_code: effectiveSosPosCode,
        emergency_type: emergencyType,
        description: description.trim(),
        latitude: coords?.lat ?? null,
        longitude: coords?.lon ?? null,
      });
      setLastSos(res.data);
      setDescription("");
      setSosOpen(false);
      showToast(
        `Sinyal darurat ${res.data.alert_code} terkirim ke ${res.data.notified_rangers} petugas.`,
        "success",
      );
    } catch (err) {
      showToast(formatApiError(err, "Gagal mengirim sinyal darurat."), "error");
    }
  };

  return (
    <div className="flex flex-col gap-6">
      {/* 1. Command Status Bar & Interactive SOS Dispatcher */}
      <section className={cn("ui-panel overflow-hidden border-l-2", statusMeta.accentBorder)}>
        <div className="flex flex-col gap-4 p-5 sm:p-6 lg:flex-row lg:items-center lg:justify-between">
          <div className="min-w-0 flex-1 space-y-2">
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5">
              <StatusBadge label={statusMeta.label} variant={statusMeta.variant} />
              <span className="text-xs tabular-nums text-muted">
                · {posts.length} Pos Jalur
              </span>
              <span className="text-xs tabular-nums text-muted">
                · {safety.ai_emergencies.length} Alert AI Aktif
              </span>
              <span className="text-xs tabular-nums text-muted">
                · {safety.emergency_contacts.length} Kontak Siaga
              </span>
            </div>

            <div>
              <h2 className="text-base font-semibold tracking-[-0.015em] text-ink sm:text-[17px]">
                Pusat Tanggap Darurat Jalur
              </h2>
              <p className="mt-0.5 text-sm leading-6 text-muted">
                {statusMeta.headline}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={handleCaptureGps}
              className="inline-flex h-10 items-center gap-2 rounded-lg border border-border bg-surface px-3.5 text-xs font-semibold text-ink transition-colors hover:border-line-strong hover:bg-surface-muted"
            >
              <MapPin aria-hidden="true" className="size-4 text-primary" />
              <span className="tabular-nums">
                {coords
                  ? `${coords.lat.toFixed(4)}, ${coords.lon.toFixed(4)}`
                  : "Ambil GPS Saya"}
              </span>
            </button>

            <button
              type="button"
              onClick={() => setSosOpen((prev) => !prev)}
              aria-expanded={sosOpen}
              className="inline-flex h-10 items-center gap-2 rounded-lg bg-danger px-4 text-xs font-semibold text-white transition-opacity hover:opacity-90"
            >
              <Siren aria-hidden="true" className="size-4" />
              <span>{sosOpen ? "Tutup Panel SOS" : "Kirim Sinyal Darurat (SOS)"}</span>
            </button>
          </div>
        </div>

        {/* Active SOS confirmation */}
        {lastSos ? (
          <div className="border-t border-danger/30 bg-danger-soft px-5 py-4 sm:px-6">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div className="space-y-1">
                <p className="flex items-center gap-2 text-sm font-semibold text-danger">
                  <ShieldAlert aria-hidden="true" className="size-4 shrink-0" />
                  <span>
                    Sinyal SOS {lastSos.alert_code} Aktif · {lastSos.pos_code} ({lastSos.notified_rangers} petugas diberi notifikasi)
                  </span>
                </p>
                {lastSos.nearest_contact ? (
                  <p className="text-xs text-ink">
                    Kontak terdekat: <strong>{lastSos.nearest_contact.name}</strong> ({lastSos.nearest_contact.phone})
                    {lastSos.nearest_contact.radio_channel
                      ? ` · ${lastSos.nearest_contact.radio_channel}`
                      : ""}
                  </p>
                ) : null}
              </div>
              {lastSos.nearest_contact ? (
                <button
                  type="button"
                  onClick={() => setActiveCall(lastSos.nearest_contact)}
                  className="inline-flex h-9 shrink-0 items-center gap-1.5 rounded-lg bg-danger px-3.5 text-xs font-semibold text-white hover:opacity-90"
                >
                  <PhoneCall aria-hidden="true" className="size-3.5" />
                  <span>Hubungi Posko Terdekat</span>
                </button>
              ) : null}
            </div>
          </div>
        ) : null}

        {/* Interactive One-Tap SOS Form */}
        {sosOpen ? (
          <form
            onSubmit={handleSubmitSos}
            className="space-y-5 border-t border-line bg-surface-muted/45 p-5 sm:p-6"
          >
            <div>
              <p className="mb-2.5 text-xs font-semibold text-ink">
                1. Pilih Jenis Keadaan Darurat
              </p>
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-6">
                {EMERGENCY_TYPES.map((item) => {
                  const Icon = item.icon;
                  const active = emergencyType === item.value;
                  return (
                    <button
                      key={item.value}
                      type="button"
                      onClick={() => setEmergencyType(item.value)}
                      aria-pressed={active}
                      className={cn(
                        "flex flex-col items-start gap-2 rounded-lg border p-3 text-left transition-colors",
                        active
                          ? "border-danger bg-danger/10 text-ink"
                          : "border-border bg-surface text-ink hover:border-line-strong hover:bg-surface-muted",
                      )}
                    >
                      <Icon
                        aria-hidden="true"
                        className={cn("size-4", active ? "text-danger" : "text-ink")}
                      />
                      <span className="text-xs font-semibold leading-tight">
                        {item.shortLabel}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {posts.length > 0 ? (
              <div>
                <p className="mb-2.5 text-xs font-semibold text-ink">
                  2. Pilih Posisi Pos Terdekat
                </p>
                <div className="flex flex-wrap gap-2">
                  {posts.map((p) => {
                    const selected = p.code === effectiveSosPosCode;
                    return (
                      <button
                        key={p.code}
                        type="button"
                        onClick={() => setPosCode(p.code)}
                        aria-pressed={selected}
                        className={cn(
                          "rounded-lg border px-3 py-2 text-left text-xs transition-colors",
                          selected
                            ? "border-danger bg-danger text-white font-semibold"
                            : "border-border bg-surface text-ink hover:border-line-strong hover:bg-surface-muted",
                        )}
                      >
                        <span className="font-semibold">{p.code}</span>
                        <span className="ml-1.5 opacity-90">{p.name}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            ) : null}

            <div>
              <label htmlFor="sos-desc" className="ui-label">
                3. Detail Situasi &amp; Jumlah Korban / Peserta
              </label>
              <textarea
                id="sos-desc"
                rows={2}
                required
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Contoh: 1 peserta terkilir di dekat Pos 1, butuh tandu evakuasi."
                className="ui-input"
              />
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-line pt-4">
              <p className="text-xs tabular-nums text-muted">
                {coords
                  ? `Koordinat aktif: ${coords.lat.toFixed(5)}, ${coords.lon.toFixed(5)}`
                  : "Tips: Klik 'Ambil GPS Saya' di atas agar lokasi presisi ikut terkirim."}
              </p>

              <button
                type="submit"
                disabled={sosMutation.isPending}
                className="inline-flex h-10 items-center gap-2 rounded-lg bg-danger px-4 text-xs font-semibold text-white transition-opacity hover:opacity-90 disabled:opacity-60"
              >
                <Siren aria-hidden="true" className="size-4" />
                <span>
                  {sosMutation.isPending
                    ? "Mengirim Sinyal SOS..."
                    : `Kirim Alert Darurat (${effectiveSosPosCode})`}
                </span>
              </button>
            </div>
          </form>
        ) : null}
      </section>

      {/* 2. Asymmetric Emergency Command Grid: Left = AI Alerts + Interactive Checkpoints, Right = Sticky Emergency Contacts */}
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-[minmax(0,1fr)_370px] xl:items-start">
        <div className="flex min-w-0 flex-col gap-6">
          {/* 2A. Pantauan Ancaman AI */}
          <section className="ui-panel overflow-hidden">
            <div className="border-b border-line bg-surface-muted/45 px-5 py-4 sm:px-6">
              <SectionHeader
                title="Pantauan Ancaman AI"
                description="Deteksi otomatis dari sensor bioakustik dan kamera jebak sepanjang koridor."
                action={
                  <span className="text-xs font-medium tabular-nums text-muted">
                    {safety.ai_emergencies.length} deteksi
                  </span>
                }
                className="mb-0"
              />
            </div>

            {safety.ai_emergencies.length === 0 ? (
              <div className="px-5 py-6 sm:px-6">
                <p className="text-sm text-muted">
                  Belum ada anomali berbahaya yang terdeteksi AI pada koridor jalur saat ini.
                </p>
              </div>
            ) : (
              <ul className="divide-y divide-line">
                {safety.ai_emergencies.map((alert) => {
                  const isSevere =
                    alert.threat_level === "critical" || alert.threat_level === "high";
                  const levelText =
                    THREAT_LABELS[alert.threat_level] ?? alert.threat_level;

                  return (
                    <li
                      key={alert.prediction_id}
                      className={cn(
                        "flex flex-col gap-2.5 border-l-2 px-5 py-4 sm:flex-row sm:items-start sm:justify-between sm:gap-4 sm:px-6",
                        isSevere ? "border-l-danger" : "border-l-warning",
                      )}
                    >
                      <div className="min-w-0 flex-1 space-y-1">
                        <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
                          <span className="text-sm font-semibold text-ink">
                            {formatSentenceCase(alert.label)}
                          </span>
                          {alert.detected_at ? (
                            <span className="text-xs tabular-nums text-muted">
                              · {formatDateTime(alert.detected_at)}
                            </span>
                          ) : null}
                        </div>
                        <p className="text-sm leading-6 text-ink-soft">
                          {alert.summary}
                        </p>
                      </div>

                      <StatusBadge
                        label={`${levelText}${alert.confidence !== null ? ` · ${alert.confidence}%` : ""}`}
                        variant={isSevere ? "danger" : "warning"}
                        className="shrink-0 self-start"
                      />
                    </li>
                  );
                })}
              </ul>
            )}
          </section>

          {/* 2B. Interactive Checkpoint Navigator */}
          <section className="ui-panel overflow-hidden">
            <div className="border-b border-line bg-surface-muted/45 px-5 py-4 sm:px-6">
              <SectionHeader
                title="Detail Pos & Titik Evakuasi Jalur"
                description="Pilih pos untuk membaca detail air, sinyal radio/seluler, kapasitas, dan fasilitas darurat."
                action={
                  posts.length > 1 ? (
                    <button
                      type="button"
                      onClick={() => setShowAllPosts((prev) => !prev)}
                      className="inline-flex items-center gap-1.5 rounded-md border border-border bg-surface px-2.5 py-1.5 text-xs font-medium text-ink transition-colors hover:border-line-strong hover:bg-surface-muted"
                    >
                      <List aria-hidden="true" className="size-3.5" />
                      <span>{showAllPosts ? "Mode Fokus Pos" : "Tampilkan Semua Pos"}</span>
                    </button>
                  ) : null
                }
                className="mb-0"
              />
            </div>

            {posts.length === 0 ? (
              <div className="px-5 py-6 sm:px-6">
                <p className="text-sm text-muted">
                  Belum ada informasi pos jalur untuk koridor ini.
                </p>
              </div>
            ) : showAllPosts ? (
              <ol className="divide-y divide-line">
                {posts.map((post) => (
                  <li key={post.code} className="p-5 sm:p-6">
                    <PostDetailCard
                      post={post}
                      onTriggerSos={() => handleOpenSosForPost(post.code)}
                    />
                  </li>
                ))}
              </ol>
            ) : (
              <div className="p-5 sm:p-6">
                {/* Interactive Stepper Rail */}
                <div
                  role="tablist"
                  aria-label="Pilih pos jalur"
                  className="mb-5 grid grid-cols-1 gap-2.5 sm:grid-cols-3"
                >
                  {posts.map((post, index) => {
                    const selected = post.code === activePostCode;
                    return (
                      <button
                        key={post.code}
                        type="button"
                        role="tab"
                        aria-selected={selected}
                        onClick={() => setSelectedPostCode(post.code)}
                        className={cn(
                          "group relative flex flex-col items-start gap-1 rounded-lg border p-3.5 text-left transition-colors",
                          selected
                            ? "border-primary bg-surface-muted/80 text-ink"
                            : "border-line bg-surface text-ink hover:border-line-strong hover:bg-surface-muted/40",
                        )}
                      >
                        <div className="flex w-full items-center justify-between gap-2">
                          <span
                            className={cn(
                              "text-xs font-semibold tabular-nums",
                              selected ? "text-primary" : "text-muted",
                            )}
                          >
                            {post.code}
                          </span>
                          <span className="text-xs tabular-nums text-muted">
                            {post.distance_km} km · {post.elevation_m} mdpl
                          </span>
                        </div>
                        <span className="line-clamp-1 text-sm font-semibold text-ink">
                          {post.name}
                        </span>
                        <span className="text-xs text-muted">
                          Titik {index + 1} dari {posts.length}
                        </span>
                      </button>
                    );
                  })}
                </div>

                {activePost ? (
                  <div className="rounded-lg border border-line bg-surface-muted/30 p-4 sm:p-5">
                    <PostDetailCard
                      post={activePost}
                      onTriggerSos={() => handleOpenSosForPost(activePost.code)}
                    />
                  </div>
                ) : null}
              </div>
            )}
          </section>
        </div>

        {/* 2C. Sticky Emergency Contacts & VHF Radio Directory */}
        <aside className="ui-panel overflow-hidden xl:sticky xl:top-20">
          <div className="border-b border-line bg-surface-muted/45 px-5 py-4">
            <SectionHeader
              title="Kontak Darurat & Radio"
              description="Hubungi langsung atau salin nomor dan frekuensi VHF."
              className="mb-0"
            />
          </div>

          {safety.emergency_contacts.length === 0 ? (
            <div className="p-5">
              <p className="text-sm text-muted">
                Belum ada kontak darurat terdaftar untuk jalur ini.
              </p>
            </div>
          ) : (
            <ul className="divide-y divide-line">
              {safety.emergency_contacts.map((contact) => {
                const phoneKey = `phone-${contact.phone}`;
                const radioKey = `radio-${contact.radio_channel ?? ""}`;

                return (
                  <li
                    key={`${contact.name}-${contact.phone}`}
                    className="space-y-3 p-5"
                  >
                    <div className="space-y-1">
                      <div className="flex items-start justify-between gap-2">
                        <h3 className="text-sm font-semibold leading-snug text-ink">
                          {contact.name}
                        </h3>
                        <span className="shrink-0 text-xs font-medium text-primary">
                          {contact.available}
                        </span>
                      </div>
                      <p className="text-xs font-medium text-muted">{contact.role}</p>
                      <p className="text-xs text-ink">{contact.location}</p>
                    </div>

                    {contact.radio_channel ? (
                      <div className="flex items-center justify-between gap-2 rounded-md border border-line bg-surface-muted/50 px-3 py-2 text-xs">
                        <span className="inline-flex min-w-0 items-center gap-1.5 font-medium text-ink">
                          <Radio aria-hidden="true" className="size-3.5 shrink-0 text-primary" />
                          <span className="truncate tabular-nums">
                            {contact.radio_channel}
                          </span>
                        </span>
                        <button
                          type="button"
                          onClick={() =>
                            void handleCopy(
                              radioKey,
                              contact.radio_channel ?? "",
                              "Frekuensi radio",
                            )
                          }
                          aria-label={`Salin frekuensi ${contact.radio_channel}`}
                          className="inline-flex shrink-0 items-center gap-1 text-xs font-medium text-ink hover:text-primary"
                        >
                          {copiedKey === radioKey ? (
                            <Check aria-hidden="true" className="size-3.5 text-success" />
                          ) : (
                            <Copy aria-hidden="true" className="size-3.5" />
                          )}
                          <span>Salin</span>
                        </button>
                      </div>
                    ) : null}

                    {contact.notes ? (
                      <p className="text-xs leading-relaxed text-muted">
                        {contact.notes}
                      </p>
                    ) : null}

                    <div className="flex items-center gap-2 pt-0.5">
                      <button
                        type="button"
                        onClick={() => setActiveCall(contact)}
                        className="inline-flex h-9 flex-1 items-center justify-center gap-2 rounded-lg bg-[var(--cta-bg,var(--primary))] px-3.5 text-xs font-semibold text-[var(--cta-ink,#ffffff)] transition-opacity hover:opacity-90"
                      >
                        <PhoneCall aria-hidden="true" className="size-3.5" />
                        <span className="tabular-nums">Hubungi {contact.phone}</span>
                      </button>

                      <button
                        type="button"
                        onClick={() =>
                          void handleCopy(phoneKey, contact.phone, "Nomor telepon")
                        }
                        aria-label={`Salin nomor ${contact.phone}`}
                        title="Salin nomor"
                        className="inline-flex size-9 shrink-0 items-center justify-center rounded-lg border border-border bg-surface text-ink transition-colors hover:border-line-strong hover:bg-surface-muted"
                      >
                        {copiedKey === phoneKey ? (
                          <Check aria-hidden="true" className="size-4 text-success" />
                        ) : (
                          <Copy aria-hidden="true" className="size-4" />
                        )}
                      </button>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </aside>
      </div>

      <EmergencyCallModal
        key={activeCall ? `${activeCall.name}-${activeCall.phone}` : "closed"}
        contact={activeCall}
        onClose={() => setActiveCall(null)}
      />
    </div>
  );
}

function PostDetailCard({
  post,
  onTriggerSos,
}: {
  post: TYPE_TRAIL_POST;
  onTriggerSos: () => void;
}) {
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h3 className="text-base font-semibold text-ink">{post.name}</h3>
          <p className="mt-0.5 text-xs tabular-nums text-muted">
            {post.code} · Elevasi {post.elevation_m} mdpl · Jarak {post.distance_km} km dari gerbang
          </p>
        </div>

        <button
          type="button"
          onClick={onTriggerSos}
          className="inline-flex h-8 shrink-0 items-center gap-1.5 rounded-md border border-danger/50 bg-surface px-3 text-xs font-semibold text-danger transition-colors hover:bg-danger hover:text-white"
        >
          <Siren aria-hidden="true" className="size-3.5" />
          <span>SOS dari {post.code}</span>
        </button>
      </div>

      <dl className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <div className="rounded-lg border border-line bg-surface p-3.5">
          <dt className="flex items-center gap-1.5 text-xs font-medium text-muted">
            <Droplets aria-hidden="true" className="size-3.5 text-primary" />
            <span>Sumber Air</span>
          </dt>
          <dd className="mt-1.5 text-sm font-medium leading-snug text-ink">
            {post.water_source}
          </dd>
        </div>

        <div className="rounded-lg border border-line bg-surface p-3.5">
          <dt className="flex items-center gap-1.5 text-xs font-medium text-muted">
            <Wifi aria-hidden="true" className="size-3.5 text-primary" />
            <span>Sinyal &amp; Radio</span>
          </dt>
          <dd className="mt-1.5 text-sm font-medium leading-snug text-ink">
            {post.signal}
          </dd>
        </div>

        <div className="rounded-lg border border-line bg-surface p-3.5">
          <dt className="flex items-center gap-1.5 text-xs font-medium text-muted">
            <Users aria-hidden="true" className="size-3.5 text-primary" />
            <span>Kapasitas Shelter</span>
          </dt>
          <dd className="mt-1.5 text-sm font-medium leading-snug text-ink">
            {post.capacity}
          </dd>
        </div>
      </dl>

      {post.notes ? (
        <p className="text-sm leading-6 text-ink-soft">{post.notes}</p>
      ) : null}

      {post.facilities.length > 0 ? (
        <div className="flex flex-wrap items-center gap-2 border-t border-line pt-3">
          <span className="text-xs font-semibold text-ink">Fasilitas:</span>
          {post.facilities.map((facility) => (
            <span
              key={facility}
              className="rounded-md border border-line bg-surface px-2.5 py-1 text-xs font-medium text-ink"
            >
              {facility}
            </span>
          ))}
        </div>
      ) : null}
    </div>
  );
}
