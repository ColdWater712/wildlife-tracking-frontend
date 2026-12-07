"use client";

import Link from "next/link";
import { useState } from "react";
import {
  AlertTriangle,
  ArrowRight,
  ArrowUpRight,
  BatteryLow,
  ChevronRight,
  ClipboardList,
  Leaf,
  Map,
  MapPin,
  PawPrint,
  Radio,
  ScanEye,
  ShieldAlert,
  SignalLow,
} from "lucide-react";
import { EmptyState } from "@/components/ui/empty-state";
import { ErrorState } from "@/components/ui/error-state";
import { Loading } from "@/components/ui/loading";
import { StatusBadge } from "@/components/status";
import type { BadgeVariant } from "@/components/status";
import { useDashboardSummary } from "@/hooks/use-dashboard";
import { cn } from "@/lib/utils";
import type { ApiErrorState } from "@/types/api.type";
import type { TYPE_USER_ROLE } from "@/types/auth.type";
import {
  DEVICE_CONDITION_LABELS,
  type DeviceAlert,
  type DeviceCondition,
} from "@/types/device.type";
import type { IncidentReport } from "@/types/incident.type";
import type { GpsReading } from "@/types/tracking.type";
import { useUserRole } from "@/components/providers/preferences-provider";
import { formatDate } from "@/utils/format";

type FeedTab = "locations" | "alerts" | "incidents";

const EMPTY_DASHBOARD_SUMMARY = {
  totalAnimals: 0,
  activeAnimals: 0,
  totalSpecies: 0,
  totalDevices: 0,
  lowBatteryDevices: 0,
  deviceAlerts: [] as DeviceAlert[],
  totalReadings: 0,
  latestReadings: [] as GpsReading[],
  latestNotifications: [],
  latestIncidentReports: [] as IncidentReport[],
  degradedSources: [],
};

const ROLE_LABELS: Record<TYPE_USER_ROLE, string> = {
  konservasionis_lapangan: "Konservasionis Lapangan",
  peneliti_ekologi: "Peneliti Ekologi",
  administrator_sistem: "Administrator Sistem",
  pengambil_kebijakan: "Pengambil Kebijakan",
  petugas_loket: "Petugas Loket",
  pengunjung: "Pengunjung",
};

const QUICK_MENU_GROUPS = [
  {
    label: "Pemantauan & Lapangan",
    items: [
      {
        href: "/tracking/live-map",
        title: "Peta Pelacakan Live",
        description: "Koordinat satwa & rute patroli real-time",
        icon: Map,
      },
      {
        href: "/animals",
        title: "Data Satwa",
        description: "Profil individu & riwayat pemantauan",
        icon: PawPrint,
      },
      {
        href: "/devices",
        title: "Perangkat GPS",
        description: "Status baterai, sinyal & kalibrasi collar",
        icon: Radio,
      },
      {
        href: "/incidents",
        title: "Laporan Insiden",
        description: "Catatan kejadian & tindak lanjut lapangan",
        icon: ClipboardList,
      },
    ],
  },
  {
    label: "Analisis & Darurat",
    items: [
      {
        href: "/ai/vision",
        title: "Analisis AI Vision",
        description: "Verifikasi deteksi satwa & suara ancaman",
        icon: ScanEye,
      },
      {
        href: "/emergency-contacts",
        title: "Kontak Darurat & SOS",
        description: "Posko BBTNGL, radio VHF & alert jalur",
        icon: ShieldAlert,
      },
    ],
  },
];

const deviceVariant = (condition: string): BadgeVariant => {
  if (condition === "damaged") return "danger";
  if (condition === "lost") return "neutral";
  return "success";
};

const deviceConditionLabel = (condition: string): string =>
  DEVICE_CONDITION_LABELS[condition as DeviceCondition] ?? condition;

const syncVariant = (status: string): BadgeVariant => {
  if (status === "synced") return "success";
  if (status === "pending_sync") return "warning";
  return "danger";
};

const syncLabel = (status: string): string => {
  if (status === "synced") return "Tersinkron";
  if (status === "pending_sync") return "Menunggu Sinkron";
  return "Gagal Sinkron";
};

const formatIncidentTitle = (value: string): string => {
  const cleaned = value.replaceAll("_", " ").trim();
  return cleaned.length > 0
    ? cleaned.charAt(0).toUpperCase() + cleaned.slice(1)
    : cleaned;
};

function MiniBatteryMeter({ level }: { level: number }) {
  const clamped = Math.max(0, Math.min(100, level));
  const filled = Math.round((clamped / 100) * 5);
  const barTone =
    clamped < 20 ? "bg-danger" : clamped < 50 ? "bg-warning" : "bg-success";

  return (
    <span
      aria-hidden="true"
      className="inline-grid w-10 grid-cols-5 gap-0.5 align-middle"
    >
      {Array.from({ length: 5 }, (_, index) => (
        <span
          key={index}
          className={`h-1.5 rounded-[1px] ${
            index < filled ? barTone : "bg-surface-muted"
          }`}
        />
      ))}
    </span>
  );
}

export default function DashboardPage() {
  const role: TYPE_USER_ROLE = useUserRole() ?? "konservasionis_lapangan";
  const { data, isLoading, error, refetch } = useDashboardSummary();
  const [activeTab, setActiveTab] = useState<FeedTab>("locations");

  if (isLoading) {
    return <Loading label="Memuat dashboard..." />;
  }

  if (error) {
    const apiError = error as unknown as ApiErrorState;

    return (
      <ErrorState
        kind={apiError.kind}
        message={apiError.message}
        status={apiError.status}
        errors={apiError.errors}
        onRetry={refetch}
      />
    );
  }

  const summary = data?.data ?? EMPTY_DASHBOARD_SUMMARY;
  const isEmpty =
    summary.totalAnimals === 0 &&
    summary.totalSpecies === 0 &&
    summary.totalDevices === 0;

  const activeAnimalPct =
    summary.totalAnimals > 0
      ? Math.round((summary.activeAnimals / summary.totalAnimals) * 100)
      : 0;

  const tabAction =
    activeTab === "locations"
      ? { href: "/tracking/live-map", label: "Buka peta" }
      : activeTab === "alerts"
        ? { href: "/devices", label: "Kelola perangkat" }
        : { href: "/incidents", label: "Semua insiden" };

  return (
    <div className="flex flex-col gap-6 pb-8">
      {/* 1. Compact Header */}
      <header className="flex flex-col gap-3 border-b border-line pb-5 sm:flex-row sm:items-end sm:justify-between">
        <div className="min-w-0">
          <h2 className="text-2xl font-semibold tracking-tight text-ink sm:text-[1.75rem] sm:leading-tight">
            {ROLE_LABELS[role]} Dashboard
          </h2>
          <p className="mt-1 max-w-2xl text-sm leading-6 text-muted">
            Ringkasan pemantauan satwa liar, status perangkat pelacak GPS, dan pintasan modul operasional.
          </p>
        </div>

        <Link
          href="/tracking/live-map"
          className="inline-flex h-10 shrink-0 items-center gap-2 rounded-lg bg-[var(--cta-bg,var(--primary))] px-4 text-sm font-semibold text-[var(--cta-ink,#ffffff)] transition-opacity hover:opacity-90"
        >
          <span>Buka Live Map &amp; 3D</span>
          <ArrowRight aria-hidden="true" className="size-4" />
        </Link>
      </header>

      {/* 2. Unified Interactive Telemetry Strip (1 cohesive surface instead of 4 generic boxes) */}
      <section
        aria-label="Ringkasan Pemantauan"
        className="ui-panel grid grid-cols-1 divide-y divide-line overflow-hidden sm:grid-cols-2 sm:divide-y-0 xl:grid-cols-4 xl:divide-x"
      >
        <Link
          href="/animals"
          className="group flex flex-col justify-between gap-3 p-5 transition-colors hover:bg-surface-muted/45 sm:border-b sm:border-r sm:border-line xl:border-b-0 xl:border-r-0"
        >
          <div className="flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-2 text-xs font-medium text-muted">
              <PawPrint aria-hidden="true" className="size-3.5 text-ink" />
              <span>Total Satwa</span>
            </span>
            <ArrowUpRight
              aria-hidden="true"
              className="size-3.5 text-muted transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-ink"
            />
          </div>
          <div className="flex items-baseline justify-between gap-2">
            <span className="text-3xl font-bold tracking-tight text-ink tabular-nums">
              {summary.totalAnimals.toLocaleString()}
            </span>
            <span className="text-xs font-medium text-success tabular-nums">
              {summary.activeAnimals} aktif ({activeAnimalPct}%)
            </span>
          </div>
        </Link>

        <Link
          href="/species"
          className="group flex flex-col justify-between gap-3 p-5 transition-colors hover:bg-surface-muted/45 sm:border-b sm:border-line xl:border-b-0"
        >
          <div className="flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-2 text-xs font-medium text-muted">
              <Leaf aria-hidden="true" className="size-3.5 text-ink" />
              <span>Spesies Terpantau</span>
            </span>
            <ArrowUpRight
              aria-hidden="true"
              className="size-3.5 text-muted transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-ink"
            />
          </div>
          <div className="flex items-baseline justify-between gap-2">
            <span className="text-3xl font-bold tracking-tight text-ink tabular-nums">
              {summary.totalSpecies.toLocaleString()}
            </span>
            <span className="text-xs text-muted">Endemik TNGL</span>
          </div>
        </Link>

        <Link
          href="/devices"
          className="group flex flex-col justify-between gap-3 p-5 transition-colors hover:bg-surface-muted/45 sm:border-r sm:border-line xl:border-r-0"
        >
          <div className="flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-2 text-xs font-medium text-muted">
              <Radio aria-hidden="true" className="size-3.5 text-ink" />
              <span>Perangkat GPS</span>
            </span>
            <ArrowUpRight
              aria-hidden="true"
              className="size-3.5 text-muted transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-ink"
            />
          </div>
          <div className="flex items-baseline justify-between gap-2">
            <span className="text-3xl font-bold tracking-tight text-ink tabular-nums">
              {summary.totalDevices.toLocaleString()}
            </span>
            <span
              className={cn(
                "text-xs font-medium tabular-nums",
                summary.lowBatteryDevices > 0 ? "text-warning" : "text-success",
              )}
            >
              {summary.lowBatteryDevices > 0
                ? `${summary.lowBatteryDevices} baterai rendah`
                : "Semua normal"}
            </span>
          </div>
        </Link>

        <Link
          href="/tracking/live-map"
          className="group flex flex-col justify-between gap-3 p-5 transition-colors hover:bg-surface-muted/45"
        >
          <div className="flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-2 text-xs font-medium text-muted">
              <MapPin aria-hidden="true" className="size-3.5 text-ink" />
              <span>Pembacaan GPS</span>
            </span>
            <ArrowUpRight
              aria-hidden="true"
              className="size-3.5 text-muted transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-ink"
            />
          </div>
          <div className="flex items-baseline justify-between gap-2">
            <span className="text-3xl font-bold tracking-tight text-ink tabular-nums">
              {summary.totalReadings.toLocaleString()}
            </span>
            <span className="text-xs text-muted">Titik terekam</span>
          </div>
        </Link>
      </section>

      {/* 3. Asymmetric 2-Column Workspace: Left = Priority Alert + Interactive Live Feed, Right = Sticky Quick Menu */}
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-[minmax(0,1fr)_340px] xl:items-start">
        <div className="flex min-w-0 flex-col gap-5">
          {/* Compact Urgent Device Alert Banner (always visible above feed when alerts exist) */}
          {summary.deviceAlerts.length > 0 && activeTab !== "alerts" ? (
            <div className="ui-panel flex flex-col gap-3 border-l-2 border-l-danger px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex min-w-0 items-start gap-3">
                <AlertTriangle
                  aria-hidden="true"
                  className="mt-0.5 size-4 shrink-0 text-danger"
                />
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-ink">
                    {summary.deviceAlerts.length} perangkat GPS memerlukan pemeriksaan
                  </p>
                  <p className="mt-0.5 truncate text-xs text-muted">
                    {summary.deviceAlerts
                      .slice(0, 2)
                      .map(
                        (a) =>
                          `${a.model} (Satwa #${a.animal_id ?? "-"} · ${
                            a.battery_level !== null && a.battery_level < 20
                              ? `Baterai ${a.battery_level}%`
                              : deviceConditionLabel(a.device_condition)
                          })`,
                      )
                      .join("  ·  ")}
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setActiveTab("alerts")}
                className="inline-flex h-8 shrink-0 items-center gap-1.5 rounded-md border border-border bg-surface px-3 text-xs font-semibold text-ink transition-colors hover:border-line-strong hover:bg-surface-muted"
              >
                <span>Periksa sekarang</span>
                <ArrowRight aria-hidden="true" className="size-3.5" />
              </button>
            </div>
          ) : null}

          {/* Unified Interactive Live Activity Console */}
          <section className="ui-panel overflow-hidden">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line bg-surface-muted/45 px-4 py-3 sm:px-5">
              <div
                role="tablist"
                aria-label="Aktivitas pemantauan"
                className="inline-flex flex-wrap items-center gap-1 rounded-lg border border-border bg-surface p-1"
              >
                <button
                  type="button"
                  role="tab"
                  aria-selected={activeTab === "locations"}
                  onClick={() => setActiveTab("locations")}
                  className={cn(
                    "rounded-md px-3 py-1.5 text-xs font-medium transition-colors",
                    activeTab === "locations"
                      ? "bg-[var(--cta-bg,var(--primary))] text-[var(--cta-ink,#ffffff)]"
                      : "text-ink hover:bg-surface-muted",
                  )}
                >
                  Lokasi GPS
                  <span className="ml-1.5 tabular-nums opacity-80">
                    {summary.latestReadings.length}
                  </span>
                </button>

                <button
                  type="button"
                  role="tab"
                  aria-selected={activeTab === "alerts"}
                  onClick={() => setActiveTab("alerts")}
                  className={cn(
                    "rounded-md px-3 py-1.5 text-xs font-medium transition-colors",
                    activeTab === "alerts"
                      ? "bg-[var(--cta-bg,var(--primary))] text-[var(--cta-ink,#ffffff)]"
                      : "text-ink hover:bg-surface-muted",
                  )}
                >
                  Peringatan Perangkat
                  <span
                    className={cn(
                      "ml-1.5 tabular-nums",
                      activeTab === "alerts"
                        ? "opacity-90"
                        : summary.deviceAlerts.length > 0
                          ? "font-semibold text-danger"
                          : "opacity-80",
                    )}
                  >
                    {summary.deviceAlerts.length}
                  </span>
                </button>

                <button
                  type="button"
                  role="tab"
                  aria-selected={activeTab === "incidents"}
                  onClick={() => setActiveTab("incidents")}
                  className={cn(
                    "rounded-md px-3 py-1.5 text-xs font-medium transition-colors",
                    activeTab === "incidents"
                      ? "bg-[var(--cta-bg,var(--primary))] text-[var(--cta-ink,#ffffff)]"
                      : "text-ink hover:bg-surface-muted",
                  )}
                >
                  Laporan Insiden
                  <span className="ml-1.5 tabular-nums opacity-80">
                    {summary.latestIncidentReports.length}
                  </span>
                </button>
              </div>

              <Link
                href={tabAction.href}
                className="inline-flex items-center gap-1.5 rounded-md border border-border bg-surface px-2.5 py-1.5 text-xs font-medium text-ink transition-colors hover:border-line-strong hover:bg-surface-muted"
              >
                <span>{tabAction.label}</span>
                <ArrowUpRight aria-hidden="true" className="size-3.5" />
              </Link>
            </div>

            {activeTab === "locations" ? (
              summary.latestReadings.length === 0 ? (
                <EmptyState
                  title="Belum ada data GPS"
                  description="Tidak ada pembacaan GPS yang tersedia saat ini."
                  className="rounded-none border-0 shadow-none"
                />
              ) : (
                <ul className="divide-y divide-line">
                  {summary.latestReadings.map((reading, index) => (
                    <li
                      key={`${reading.reading_id}-${index}`}
                      className="flex flex-wrap items-center justify-between gap-3 px-5 py-4 transition-colors hover:bg-surface-muted/35 sm:px-6"
                    >
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-x-2.5 gap-y-0.5">
                          <p className="truncate text-sm font-semibold text-ink">
                            {reading.device?.animal?.name_animal ??
                              reading.device?.animal?.name ??
                              `Device ${reading.device_id}`}
                          </p>
                          <span className="text-xs text-muted">
                            · {reading.device?.model ?? "Perangkat tidak diketahui"}
                          </span>
                        </div>
                        <p className="mt-1.5 flex items-center gap-1.5 text-xs tabular-nums text-muted">
                          <MapPin
                            aria-hidden="true"
                            className="size-3.5 shrink-0 text-primary"
                          />
                          <span>
                            {reading.latitude}, {reading.longitude}
                          </span>
                        </p>
                      </div>

                      <div className="flex shrink-0 flex-col items-end gap-1">
                        <span className="text-xs font-medium tabular-nums text-ink">
                          {new Date(reading.recorded_at).toLocaleTimeString("id-ID", {
                            hour: "2-digit",
                            minute: "2-digit",
                          })}{" "}
                          WIB
                        </span>
                        <StatusBadge label="Terpantau" variant="success" />
                      </div>
                    </li>
                  ))}
                </ul>
              )
            ) : null}

            {activeTab === "alerts" ? (
              summary.deviceAlerts.length === 0 ? (
                <EmptyState
                  title="Tidak ada peringatan perangkat"
                  description="Semua perangkat GPS berfungsi normal."
                  className="rounded-none border-0 shadow-none"
                />
              ) : (
                <ul className="divide-y divide-line">
                  {summary.deviceAlerts.map((alert, index) => {
                    const isLowBattery =
                      alert.battery_level !== null && alert.battery_level < 20;
                    const isCritical =
                      alert.device_condition === "damaged" || isLowBattery;

                    return (
                      <li
                        key={`${alert.device_id}-${index}`}
                        className={cn(
                          "flex flex-wrap items-center justify-between gap-3 border-l-2 px-5 py-4 transition-colors hover:bg-surface-muted/35 sm:px-6",
                          isCritical ? "border-l-danger" : "border-l-warning",
                        )}
                      >
                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center gap-x-2.5 gap-y-0.5">
                            <p className="truncate text-sm font-semibold text-ink">
                              {alert.model}
                            </p>
                            <span className="text-xs tabular-nums text-muted">
                              · Satwa #{alert.animal_id ?? "-"}
                            </span>
                          </div>

                          <div className="mt-2 flex flex-wrap items-center gap-2.5 text-xs text-ink">
                            {isLowBattery && alert.battery_level !== null ? (
                              <>
                                <BatteryLow
                                  aria-hidden="true"
                                  className="size-3.5 shrink-0 text-danger"
                                />
                                <MiniBatteryMeter level={alert.battery_level} />
                                <span className="font-medium tabular-nums">
                                  Baterai {alert.battery_level}%
                                </span>
                              </>
                            ) : (
                              <>
                                <SignalLow
                                  aria-hidden="true"
                                  className="size-3.5 shrink-0 text-warning"
                                />
                                <span className="font-medium">
                                  Sinyal lemah: {alert.signal_strength ?? "-"}
                                </span>
                              </>
                            )}
                          </div>
                        </div>

                        <StatusBadge
                          label={deviceConditionLabel(alert.device_condition)}
                          variant={deviceVariant(alert.device_condition)}
                        />
                      </li>
                    );
                  })}
                </ul>
              )
            ) : null}

            {activeTab === "incidents" ? (
              summary.latestIncidentReports.length === 0 ? (
                <EmptyState
                  title="Tidak ada laporan terbaru"
                  description="Belum ada laporan insiden yang masuk."
                  className="rounded-none border-0 shadow-none"
                />
              ) : (
                <ul className="divide-y divide-line">
                  {summary.latestIncidentReports.map((report) => (
                    <li
                      key={report.report_id}
                      className="flex flex-col gap-3 px-5 py-4 transition-colors hover:bg-surface-muted/35 sm:flex-row sm:items-center sm:justify-between sm:px-6"
                    >
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
                          <p className="truncate text-sm font-semibold text-ink">
                            {formatIncidentTitle(report.incident_type)}
                          </p>
                          {report.animal_code ? (
                            <span className="text-xs tabular-nums text-muted">
                              · {report.animal_code}
                            </span>
                          ) : null}
                        </div>
                        <p className="mt-1 text-sm text-ink-soft">
                          {report.description}
                        </p>
                        <p className="mt-1.5 flex items-center gap-1.5 text-xs text-muted">
                          <MapPin
                            aria-hidden="true"
                            className="size-3.5 shrink-0 text-primary"
                          />
                          <span>{report.location}</span>
                        </p>
                      </div>
                      <div className="flex shrink-0 flex-wrap items-center gap-3 sm:flex-col sm:items-end sm:gap-1">
                        <span className="text-xs tabular-nums text-muted">
                          {formatDate(report.timestamp)}
                        </span>
                        <StatusBadge
                          label={syncLabel(report.sync_status)}
                          variant={syncVariant(report.sync_status)}
                        />
                      </div>
                    </li>
                  ))}
                </ul>
              )
            ) : null}
          </section>
        </div>

        {/* Right Column: Sticky Quick Menu Command Dock */}
        <aside className="ui-panel overflow-hidden xl:sticky xl:top-20">
          <div className="border-b border-line bg-surface-muted/45 px-5 py-3.5">
            <h3 className="text-sm font-semibold tracking-[-0.01em] text-ink">
              Akses Cepat
            </h3>
          </div>

          <div className="divide-y divide-line">
            {QUICK_MENU_GROUPS.map((group) => (
              <div key={group.label} className="py-2">
                <p className="px-5 pb-1.5 pt-2 text-[11px] font-semibold tracking-wide text-muted">
                  {group.label}
                </p>
                <ul>
                  {group.items.map((item) => {
                    const Icon = item.icon;
                    return (
                      <li key={item.href}>
                        <Link
                          href={item.href}
                          className="group flex items-center gap-3 px-5 py-2.5 transition-colors hover:bg-surface-muted/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-primary"
                        >
                          <span className="flex size-8 shrink-0 items-center justify-center rounded-md border border-line bg-surface text-ink transition-colors group-hover:border-line-strong group-hover:text-primary">
                            <Icon aria-hidden="true" className="size-4" />
                          </span>
                          <span className="min-w-0 flex-1">
                            <span className="block truncate text-[13.5px] font-semibold text-ink">
                              {item.title}
                            </span>
                            <span className="block truncate text-xs text-muted">
                              {item.description}
                            </span>
                          </span>
                          <ChevronRight
                            aria-hidden="true"
                            className="size-4 shrink-0 text-muted transition-transform group-hover:translate-x-0.5 group-hover:text-ink"
                          />
                        </Link>
                      </li>
                    );
                  })}
                </ul>
              </div>
            ))}
          </div>
        </aside>
      </div>

      {isEmpty ? (
        <p className="text-center text-xs text-muted">
          Belum ada data pemantauan. Data akan muncul setelah perangkat dan satwa
          terdaftar.
        </p>
      ) : null}
    </div>
  );
}
