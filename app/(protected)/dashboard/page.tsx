"use client";

import Link from "next/link";
import {
  ArrowRight,
  ArrowUpRight,
  BatteryLow,
  ClipboardList,
  Leaf,
  Map,
  MapPin,
  PawPrint,
  Radio,
  SignalLow,
} from "lucide-react";
import { EmptyState } from "@/components/ui/empty-state";
import { ErrorState } from "@/components/ui/error-state";
import { Loading } from "@/components/ui/loading";
import { Panel, SectionHeader } from "@/components/ui/panel";
import { StatCard } from "@/components/ui/stat-card";
import { StatusBadge } from "@/components/status";
import type { BadgeVariant } from "@/components/status";
import { useDashboardSummary } from "@/hooks/use-dashboard";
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

const QUICK_LINKS = [
  {
    code: "01",
    href: "/tracking/live-map",
    title: "Peta Pelacakan",
    description: "Pantau posisi dan pergerakan satwa secara langsung.",
    icon: <Map aria-hidden="true" className="size-[18px]" />,
  },
  {
    code: "02",
    href: "/animals",
    title: "Data Satwa",
    description: "Kelola profil dan riwayat satwa yang terdaftar.",
    icon: <PawPrint aria-hidden="true" className="size-[18px]" />,
  },
  {
    code: "03",
    href: "/devices",
    title: "Perangkat GPS",
    description: "Periksa kondisi, baterai, dan sinyal perangkat.",
    icon: <Radio aria-hidden="true" className="size-[18px]" />,
  },
  {
    code: "04",
    href: "/incidents",
    title: "Laporan Insiden",
    description: "Tinjau catatan kejadian dari tim lapangan.",
    icon: <ClipboardList aria-hidden="true" className="size-[18px]" />,
  },
];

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

export default function DashboardPage() {
  const role: TYPE_USER_ROLE = useUserRole() ?? "konservasionis_lapangan";
  const { data, isLoading, error, refetch } = useDashboardSummary();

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

  return (
    <div className="flex flex-col gap-8 pb-8">
      <header className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div className="max-w-2xl">
          <h2 className="text-2xl font-extrabold tracking-tight text-ink sm:text-[1.9rem] sm:leading-tight">
            {ROLE_LABELS[role]} Dashboard
          </h2>
          <p className="mt-1 max-w-xl text-sm leading-6 text-muted">
            Ringkasan pergerakan satwa liar, status perangkat pelacak GPS, serta laporan aktivitas lapangan terkini.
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

      <section>
        <SectionHeader
          title="Ringkasan Pemantauan"
          description="Gambaran umum aktivitas pemantauan satwa."
        />
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <StatCard
            label="Total Satwa"
            value={summary.totalAnimals.toLocaleString()}
            hint={`${summary.activeAnimals} aktif`}
            tone="positive"
            icon={<PawPrint aria-hidden="true" className="size-4" />}
          />
          <StatCard
            label="Spesies"
            value={summary.totalSpecies.toLocaleString()}
            hint="Spesies terpantau"
            icon={<Leaf aria-hidden="true" className="size-4" />}
          />
          <StatCard
            label="Perangkat Aktif"
            value={summary.totalDevices.toLocaleString()}
            hint={
              summary.lowBatteryDevices > 0
                ? `${summary.lowBatteryDevices} baterai rendah`
                : "Semua normal"
            }
            tone={summary.lowBatteryDevices > 0 ? "warning" : "info"}
            icon={<Radio aria-hidden="true" className="size-4" />}
          />
          <StatCard
            label="Pembacaan GPS"
            value={summary.totalReadings.toLocaleString()}
            hint="Data pemantauan"
            tone="info"
            icon={<MapPin aria-hidden="true" className="size-4" />}
          />
        </div>
      </section>

      <section>
        <SectionHeader
          title="Akses Cepat"
          description="Pintasan langsung ke modul pemantauan utama."
        />
        <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 xl:grid-cols-4">
          {QUICK_LINKS.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              className="ui-panel group relative flex flex-col justify-between gap-4 overflow-hidden p-4 transition-colors hover:border-line-strong focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary after:pointer-events-none after:absolute after:inset-x-0 after:bottom-0 after:h-[2px] after:bg-primary after:opacity-0 after:transition-opacity group-hover:after:opacity-100 hover:after:opacity-100"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="flex size-9 shrink-0 items-center justify-center rounded-lg border border-line bg-surface-muted/75 text-ink transition-colors group-hover:border-primary/40 group-hover:text-primary">
                  {link.icon}
                </span>
                <span className="inline-flex items-center gap-1.5 text-xs font-medium tabular-nums text-muted">
                  <span>{link.code}</span>
                  <ArrowUpRight
                    aria-hidden="true"
                    className="size-4 text-ink transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-primary"
                  />
                </span>
              </div>

              <div className="min-w-0">
                <span className="block truncate text-[15px] font-semibold tracking-[-0.01em] text-ink">
                  {link.title}
                </span>
                <span className="mt-1 block text-xs leading-relaxed text-muted">
                  {link.description}
                </span>
              </div>
            </Link>
          ))}
        </div>
      </section>

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-2">
        <Panel padded={false} className="overflow-hidden">
          <div className="border-b border-line bg-surface-muted/45 px-5 py-4 sm:px-6">
            <SectionHeader
              title="Peringatan Perangkat"
              description="Perangkat yang perlu diperiksa."
              action={
                <Link
                  href="/devices"
                  className="inline-flex items-center gap-1.5 rounded-md border border-border bg-surface px-2.5 py-1.5 text-xs font-medium text-ink transition-colors hover:border-line-strong hover:bg-surface-muted"
                >
                  <span>Lihat semua</span>
                  <ArrowUpRight aria-hidden="true" className="size-3.5" />
                </Link>
              }
              className="mb-0"
            />
          </div>
          {summary.deviceAlerts.length === 0 ? (
            <EmptyState
              title="Tidak ada peringatan"
              description="Semua perangkat berfungsi normal."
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
                    className={`flex flex-wrap items-center justify-between gap-3 border-l-2 px-5 py-4 transition-colors hover:bg-surface-muted/35 sm:px-6 ${
                      isCritical ? "border-l-danger" : "border-l-warning"
                    }`}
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
          )}
        </Panel>

        <Panel padded={false} className="overflow-hidden">
          <div className="border-b border-line bg-surface-muted/45 px-5 py-4 sm:px-6">
            <SectionHeader
              title="Lokasi Terbaru"
              description="Aktivitas pembacaan GPS terbaru."
              action={
                <Link
                  href="/tracking/live-map"
                  className="inline-flex items-center gap-1.5 rounded-md border border-border bg-surface px-2.5 py-1.5 text-xs font-medium text-ink transition-colors hover:border-line-strong hover:bg-surface-muted"
                >
                  <span>Buka peta</span>
                  <ArrowUpRight aria-hidden="true" className="size-3.5" />
                </Link>
              }
              className="mb-0"
            />
          </div>
          {summary.latestReadings.length === 0 ? (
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
          )}
        </Panel>
      </div>

      <Panel padded={false} className="overflow-hidden">
        <div className="border-b border-line bg-surface-muted/45 px-5 py-4 sm:px-6">
          <SectionHeader
            title="Laporan Insiden Terbaru"
            description="Laporan yang membutuhkan perhatian."
            action={
              <Link
                href="/incidents"
                className="inline-flex items-center gap-1.5 rounded-md border border-border bg-surface px-2.5 py-1.5 text-xs font-medium text-ink transition-colors hover:border-line-strong hover:bg-surface-muted"
              >
                <span>Lihat semua</span>
                <ArrowUpRight aria-hidden="true" className="size-3.5" />
              </Link>
            }
            className="mb-0"
          />
        </div>
        {summary.latestIncidentReports.length === 0 ? (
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
                  <p className="mt-1 text-sm text-ink-soft">{report.description}</p>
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
        )}
      </Panel>

      {isEmpty ? (
        <p className="text-center text-xs text-muted">
          Belum ada data pemantauan. Data akan muncul setelah perangkat dan satwa
          terdaftar.
        </p>
      ) : null}
    </div>
  );
}
