"use client";

import Link from "next/link";
import { useState } from "react";
import {
  ArrowRight,
  ArrowUpRight,
  ChevronRight,
  ClipboardList,
  Leaf,
  Map,
  MapPin,
  PawPrint,
  Radio,
  ScanEye,
  ShieldAlert,
} from "lucide-react";
import { EmptyState } from "@/components/ui/empty-state";
import { ErrorState } from "@/components/ui/error-state";
import { Loading } from "@/components/ui/loading";
import { StatusBadge } from "@/components/status";
import type { BadgeVariant } from "@/components/status";
import { useDashboardSummary } from "@/hooks/use-dashboard";
import { getRoleLabel, type AppLocale } from "@/lib/i18n";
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
import { usePreferences, useUserRole } from "@/components/providers/preferences-provider";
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

const QUICK_MENU: Array<{
  href: string;
  title: Record<AppLocale, string>;
  icon: typeof Map;
}> = [
  { href: "/tracking/live-map", title: { id: "Peta Pelacakan", en: "Live Tracking Map" }, icon: Map },
  { href: "/animals", title: { id: "Data Satwa", en: "Animals" }, icon: PawPrint },
  { href: "/devices", title: { id: "Perangkat GPS", en: "GPS Devices" }, icon: Radio },
  { href: "/incidents", title: { id: "Laporan Insiden", en: "Incident Reports" }, icon: ClipboardList },
  { href: "/ai/vision", title: { id: "Analisis AI", en: "AI Analysis" }, icon: ScanEye },
  { href: "/emergency-contacts", title: { id: "Kontak Darurat", en: "Emergency Contacts" }, icon: ShieldAlert },
];

const DEVICE_CONDITION_EN: Record<string, string> = {
  good: "Good",
  damaged: "Damaged",
  lost: "Lost",
  maintenance: "Maintenance",
};

const deviceVariant = (condition: string): BadgeVariant => {
  if (condition === "damaged") return "danger";
  if (condition === "lost") return "neutral";
  return "success";
};

const deviceConditionLabel = (condition: string, locale: AppLocale): string =>
  locale === "en"
    ? DEVICE_CONDITION_EN[condition] ?? condition
    : DEVICE_CONDITION_LABELS[condition as DeviceCondition] ?? condition;

const syncVariant = (status: string): BadgeVariant => {
  if (status === "synced") return "success";
  if (status === "pending_sync") return "warning";
  return "danger";
};

const syncLabel = (status: string, locale: AppLocale): string => {
  if (locale === "en") {
    if (status === "synced") return "Synced";
    if (status === "pending_sync") return "Pending";
    return "Failed";
  }
  if (status === "synced") return "Tersinkron";
  if (status === "pending_sync") return "Menunggu";
  return "Gagal";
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
      className="inline-grid w-9 grid-cols-5 gap-0.5 align-middle"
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
  const { locale } = usePreferences();
  const isEn = locale === "en";
  const role: TYPE_USER_ROLE = useUserRole() ?? "konservasionis_lapangan";
  const { data, isLoading, error, refetch } = useDashboardSummary();
  const [activeTab, setActiveTab] = useState<FeedTab>("locations");

  if (isLoading) {
    return <Loading label={isEn ? "Loading dashboard..." : "Memuat dasbor..."} />;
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
  const tabAction =
    activeTab === "locations"
      ? { href: "/tracking/live-map", label: isEn ? "Open Map" : "Buka Peta" }
      : activeTab === "alerts"
        ? { href: "/devices", label: isEn ? "All Devices" : "Semua Perangkat" }
        : { href: "/incidents", label: isEn ? "All Incidents" : "Semua Insiden" };

  return (
    <div className="flex flex-col gap-5 pb-8">
      {/* Minimal Header */}
      <header className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-xl font-semibold tracking-tight text-ink sm:text-2xl">
          {getRoleLabel(locale, role)}
        </h2>

        <Link
          href="/tracking/live-map"
          className="inline-flex h-9 shrink-0 items-center gap-2 rounded-lg bg-[var(--cta-bg,var(--primary))] px-3.5 text-xs font-semibold text-[var(--cta-ink,#ffffff)] transition-opacity hover:opacity-90"
        >
          <span>{isEn ? "Live Map & 3D" : "Peta Langsung & 3D"}</span>
          <ArrowRight aria-hidden="true" className="size-3.5" />
        </Link>
      </header>

      {/* Compact 4-Metric Strip */}
      <section
        aria-label={isEn ? "Summary" : "Ringkasan"}
        className="ui-panel grid grid-cols-2 divide-x divide-y divide-line overflow-hidden xl:grid-cols-4 xl:divide-y-0"
      >
        <Link
          href="/animals"
          className="group flex flex-col gap-1.5 px-4 py-3.5 transition-colors hover:bg-surface-muted/45 sm:px-5 sm:py-4"
        >
          <span className="flex items-center justify-between text-xs text-muted">
            <span className="inline-flex items-center gap-1.5">
              <PawPrint aria-hidden="true" className="size-3.5 text-ink" />
              <span>{isEn ? "Animals" : "Satwa"}</span>
            </span>
            <ArrowUpRight aria-hidden="true" className="size-3.5 opacity-60 group-hover:opacity-100" />
          </span>
          <div className="flex items-baseline gap-2">
            <span className="text-2xl font-bold tracking-tight text-ink tabular-nums">
              {summary.totalAnimals.toLocaleString()}
            </span>
            <span className="text-xs font-medium text-success tabular-nums">
              {summary.activeAnimals} {isEn ? "active" : "aktif"}
            </span>
          </div>
        </Link>

        <Link
          href="/species"
          className="group flex flex-col gap-1.5 px-4 py-3.5 transition-colors hover:bg-surface-muted/45 sm:px-5 sm:py-4"
        >
          <span className="flex items-center justify-between text-xs text-muted">
            <span className="inline-flex items-center gap-1.5">
              <Leaf aria-hidden="true" className="size-3.5 text-ink" />
              <span>{isEn ? "Species" : "Spesies"}</span>
            </span>
            <ArrowUpRight aria-hidden="true" className="size-3.5 opacity-60 group-hover:opacity-100" />
          </span>
          <span className="text-2xl font-bold tracking-tight text-ink tabular-nums">
            {summary.totalSpecies.toLocaleString()}
          </span>
        </Link>

        <Link
          href="/devices"
          className="group flex flex-col gap-1.5 px-4 py-3.5 transition-colors hover:bg-surface-muted/45 sm:px-5 sm:py-4"
        >
          <span className="flex items-center justify-between text-xs text-muted">
            <span className="inline-flex items-center gap-1.5">
              <Radio aria-hidden="true" className="size-3.5 text-ink" />
              <span>{isEn ? "Devices" : "Perangkat"}</span>
            </span>
            <ArrowUpRight aria-hidden="true" className="size-3.5 opacity-60 group-hover:opacity-100" />
          </span>
          <div className="flex items-baseline gap-2">
            <span className="text-2xl font-bold tracking-tight text-ink tabular-nums">
              {summary.totalDevices.toLocaleString()}
            </span>
            {summary.lowBatteryDevices > 0 ? (
              <span className="text-xs font-medium text-warning tabular-nums">
                {summary.lowBatteryDevices} {isEn ? "low" : "rendah"}
              </span>
            ) : null}
          </div>
        </Link>

        <Link
          href="/tracking/live-map"
          className="group flex flex-col gap-1.5 px-4 py-3.5 transition-colors hover:bg-surface-muted/45 sm:px-5 sm:py-4"
        >
          <span className="flex items-center justify-between text-xs text-muted">
            <span className="inline-flex items-center gap-1.5">
              <MapPin aria-hidden="true" className="size-3.5 text-ink" />
              <span>{isEn ? "GPS Data" : "Data GPS"}</span>
            </span>
            <ArrowUpRight aria-hidden="true" className="size-3.5 opacity-60 group-hover:opacity-100" />
          </span>
          <span className="text-2xl font-bold tracking-tight text-ink tabular-nums">
            {summary.totalReadings.toLocaleString()}
          </span>
        </Link>
      </section>

      {/* Main Table + Concise Quick Menu */}
      <div className="grid grid-cols-1 gap-5 xl:grid-cols-[minmax(0,1fr)_270px] xl:items-start">
        <section className="ui-panel overflow-hidden">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line bg-surface-muted/45 px-4 py-2.5">
            <div
              role="tablist"
              aria-label={isEn ? "Summary data" : "Data ringkasan"}
              className="inline-flex items-center gap-1 rounded-lg border border-border bg-surface p-1"
            >
              <button
                type="button"
                role="tab"
                aria-selected={activeTab === "locations"}
                onClick={() => setActiveTab("locations")}
                className={cn(
                  "rounded-md px-3 py-1 text-xs font-medium transition-colors",
                  activeTab === "locations"
                    ? "bg-[var(--cta-bg,var(--primary))] text-[var(--cta-ink,#ffffff)]"
                    : "text-ink hover:bg-surface-muted",
                )}
              >
                {isEn ? "GPS Locations" : "Lokasi GPS"} ({summary.latestReadings.length})
              </button>

              <button
                type="button"
                role="tab"
                aria-selected={activeTab === "alerts"}
                onClick={() => setActiveTab("alerts")}
                className={cn(
                  "rounded-md px-3 py-1 text-xs font-medium transition-colors",
                  activeTab === "alerts"
                    ? "bg-[var(--cta-bg,var(--primary))] text-[var(--cta-ink,#ffffff)]"
                    : "text-ink hover:bg-surface-muted",
                )}
              >
                {isEn ? "Alerts" : "Peringatan"}{" "}
                <span
                  className={cn(
                    "tabular-nums",
                    activeTab !== "alerts" && summary.deviceAlerts.length > 0 && "text-danger font-semibold",
                  )}
                >
                  ({summary.deviceAlerts.length})
                </span>
              </button>

              <button
                type="button"
                role="tab"
                aria-selected={activeTab === "incidents"}
                onClick={() => setActiveTab("incidents")}
                className={cn(
                  "rounded-md px-3 py-1 text-xs font-medium transition-colors",
                  activeTab === "incidents"
                    ? "bg-[var(--cta-bg,var(--primary))] text-[var(--cta-ink,#ffffff)]"
                    : "text-ink hover:bg-surface-muted",
                )}
              >
                {isEn ? "Incidents" : "Insiden"} ({summary.latestIncidentReports.length})
              </button>
            </div>

            <Link
              href={tabAction.href}
              className="inline-flex items-center gap-1 rounded-md border border-border bg-surface px-2.5 py-1.5 text-xs font-medium text-ink transition-colors hover:border-line-strong hover:bg-surface-muted"
            >
              <span>{tabAction.label}</span>
              <ArrowUpRight aria-hidden="true" className="size-3.5" />
            </Link>
          </div>

          {activeTab === "locations" ? (
            summary.latestReadings.length === 0 ? (
              <EmptyState
                title={isEn ? "No GPS data yet" : "Belum ada data GPS"}
                description={isEn ? "No readings recorded." : "Belum ada pembacaan."}
                className="rounded-none border-0 shadow-none"
              />
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full border-collapse text-left text-sm">
                  <thead>
                    <tr className="border-b border-line bg-surface-muted/25 text-xs font-semibold text-muted">
                      <th className="px-4 py-2.5">{isEn ? "Animal" : "Satwa"}</th>
                      <th className="px-4 py-2.5">{isEn ? "Device" : "Perangkat"}</th>
                      <th className="px-4 py-2.5">{isEn ? "Coordinates" : "Koordinat"}</th>
                      <th className="px-4 py-2.5">{isEn ? "Time" : "Waktu"}</th>
                      <th className="px-4 py-2.5 text-right">{isEn ? "Status" : "Status"}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-line">
                    {summary.latestReadings.map((reading, index) => (
                      <tr
                        key={`${reading.reading_id}-${index}`}
                        className="transition-colors hover:bg-surface-muted/35"
                      >
                        <td className="whitespace-nowrap px-4 py-3 font-semibold text-ink">
                          {reading.device?.animal?.name_animal ??
                            reading.device?.animal?.name ??
                            `${isEn ? "Device" : "Perangkat"} ${reading.device_id}`}
                        </td>
                        <td className="whitespace-nowrap px-4 py-3 text-xs text-muted">
                          {reading.device?.model ?? "-"}
                        </td>
                        <td className="whitespace-nowrap px-4 py-3 text-xs tabular-nums text-ink">
                          {reading.latitude}, {reading.longitude}
                        </td>
                        <td className="whitespace-nowrap px-4 py-3 text-xs tabular-nums text-ink">
                          {new Date(reading.recorded_at).toLocaleTimeString(isEn ? "en-GB" : "id-ID", {
                            hour: "2-digit",
                            minute: "2-digit",
                          })}{" "}
                          WIB
                        </td>
                        <td className="whitespace-nowrap px-4 py-3 text-right">
                          <StatusBadge
                            label={isEn ? "Tracked" : "Terpantau"}
                            variant="success"
                          />
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )
          ) : null}

          {activeTab === "alerts" ? (
            summary.deviceAlerts.length === 0 ? (
              <EmptyState
                title={isEn ? "All devices normal" : "Semua perangkat normal"}
                description={isEn ? "No active alerts." : "Tidak ada peringatan."}
                className="rounded-none border-0 shadow-none"
              />
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full border-collapse text-left text-sm">
                  <thead>
                    <tr className="border-b border-line bg-surface-muted/25 text-xs font-semibold text-muted">
                      <th className="px-4 py-2.5">{isEn ? "Device" : "Perangkat"}</th>
                      <th className="px-4 py-2.5">{isEn ? "Animal" : "Satwa"}</th>
                      <th className="px-4 py-2.5">{isEn ? "Battery / Signal" : "Baterai / Sinyal"}</th>
                      <th className="px-4 py-2.5 text-right">{isEn ? "Condition" : "Kondisi"}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-line">
                    {summary.deviceAlerts.map((alert, index) => {
                      const isLowBattery =
                        alert.battery_level !== null && alert.battery_level < 20;
                      return (
                        <tr
                          key={`${alert.device_id}-${index}`}
                          className="transition-colors hover:bg-surface-muted/35"
                        >
                          <td className="whitespace-nowrap px-4 py-3 font-semibold text-ink">
                            {alert.model}
                          </td>
                          <td className="whitespace-nowrap px-4 py-3 text-xs tabular-nums text-muted">
                            #{alert.animal_id ?? "-"}
                          </td>
                          <td className="whitespace-nowrap px-4 py-3 text-xs tabular-nums text-ink">
                            {isLowBattery && alert.battery_level !== null ? (
                              <span className="inline-flex items-center gap-2">
                                <MiniBatteryMeter level={alert.battery_level} />
                                <span>{alert.battery_level}%</span>
                              </span>
                            ) : (
                              <span>
                                {isEn ? "Signal" : "Sinyal"} {alert.signal_strength ?? "-"}
                              </span>
                            )}
                          </td>
                          <td className="whitespace-nowrap px-4 py-3 text-right">
                            <StatusBadge
                              label={deviceConditionLabel(alert.device_condition, locale)}
                              variant={deviceVariant(alert.device_condition)}
                            />
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )
          ) : null}

          {activeTab === "incidents" ? (
            summary.latestIncidentReports.length === 0 ? (
              <EmptyState
                title={isEn ? "No incidents yet" : "Belum ada insiden"}
                description={isEn ? "No reports recorded." : "Tidak ada laporan."}
                className="rounded-none border-0 shadow-none"
              />
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full border-collapse text-left text-sm">
                  <thead>
                    <tr className="border-b border-line bg-surface-muted/25 text-xs font-semibold text-muted">
                      <th className="px-4 py-2.5">{isEn ? "Incident" : "Insiden"}</th>
                      <th className="px-4 py-2.5">{isEn ? "Location" : "Lokasi"}</th>
                      <th className="px-4 py-2.5">{isEn ? "Date" : "Tanggal"}</th>
                      <th className="px-4 py-2.5 text-right">{isEn ? "Status" : "Status"}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-line">
                    {summary.latestIncidentReports.map((report) => (
                      <tr
                        key={report.report_id}
                        className="transition-colors hover:bg-surface-muted/35"
                      >
                        <td className="px-4 py-3 font-semibold text-ink">
                          {formatIncidentTitle(report.incident_type)}
                          {report.animal_code ? (
                            <span className="ml-1.5 text-xs font-normal text-muted">
                              {report.animal_code}
                            </span>
                          ) : null}
                        </td>
                        <td className="px-4 py-3 text-xs text-muted">
                          {report.location}
                        </td>
                        <td className="whitespace-nowrap px-4 py-3 text-xs tabular-nums text-ink">
                          {formatDate(report.timestamp)}
                        </td>
                        <td className="whitespace-nowrap px-4 py-3 text-right">
                          <StatusBadge
                            label={syncLabel(report.sync_status, locale)}
                            variant={syncVariant(report.sync_status)}
                          />
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )
          ) : null}
        </section>

        {/* Concise Quick Menu */}
        <aside className="ui-panel overflow-hidden xl:sticky xl:top-20">
          <div className="border-b border-line bg-surface-muted/45 px-4 py-3">
            <h3 className="text-xs font-semibold text-ink">
              {isEn ? "Quick Menu" : "Menu Cepat"}
            </h3>
          </div>
          <ul className="divide-y divide-line">
            {QUICK_MENU.map((item) => {
              const Icon = item.icon;
              return (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    className="group flex items-center gap-3 px-4 py-3 text-sm font-medium text-ink transition-colors hover:bg-surface-muted/50"
                  >
                    <Icon
                      aria-hidden="true"
                      className="size-4 shrink-0 text-ink transition-colors group-hover:text-primary"
                    />
                    <span className="min-w-0 flex-1 truncate">{item.title[locale]}</span>
                    <ChevronRight
                      aria-hidden="true"
                      className="size-4 shrink-0 text-muted transition-transform group-hover:translate-x-0.5 group-hover:text-ink"
                    />
                  </Link>
                </li>
              );
            })}
          </ul>
        </aside>
      </div>
    </div>
  );
}
