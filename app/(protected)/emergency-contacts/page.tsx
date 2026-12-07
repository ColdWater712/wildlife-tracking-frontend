"use client";

import { useState } from "react";

import { usePreferences } from "@/components/providers/preferences-provider";
import { TrailSafetyPanel } from "@/components/tourism/trail-safety-panel";
import { ErrorState, Loading, PageHeader } from "@/components/ui";
import { useTourRoutes } from "@/hooks/use-tourism";
import { cn } from "@/lib/utils";
import { toApiErrorState } from "@/services/api";

export default function EmergencyContactsPage() {
  const { locale } = usePreferences();
  const isEn = locale === "en";
  const routesQuery = useTourRoutes();
  const [selectedSlug, setSelectedSlug] = useState<string>("");

  if (routesQuery.isLoading) {
    return (
      <Loading
        label={
          isEn
            ? "Loading trail corridors & emergency contacts..."
            : "Memuat daftar jalur & kontak darurat..."
        }
      />
    );
  }

  if (routesQuery.error) {
    const err = toApiErrorState(routesQuery.error);
    return (
      <ErrorState
        kind={err.kind}
        message={err.message}
        status={err.status}
        errors={err.errors}
        onRetry={() => void routesQuery.refetch()}
      />
    );
  }

  const routes = routesQuery.data ?? [];
  const activeSlug = selectedSlug || routes[0]?.slug || "";

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title={
          isEn
            ? "Emergency Contacts, Checkpoints & AI Alerts"
            : "Kontak Darurat, Detail Pos & Peringatan AI"
        }
        description={
          isEn
            ? "Park command post numbers, VHF radio frequencies, trail checkpoints, AI threat monitoring, and instant SOS alerts."
            : "Nomor posko BBTNGL, frekuensi radio VHF, detail pos jalur, pantauan ancaman AI, dan tombol sinyal SOS instan."
        }
        className="mb-0"
      />

      {routes.length > 0 ? (
        <nav
          aria-label={isEn ? "Select trail corridor" : "Pilih koridor jalur"}
          className="max-w-full overflow-x-auto pb-1"
        >
          <div className="inline-flex items-center gap-1 rounded-lg border border-border bg-surface/90 p-1 backdrop-blur-sm">
            {routes.map((route) => {
              const selected = route.slug === activeSlug;
              return (
                <button
                  key={route.route_id}
                  type="button"
                  onClick={() => setSelectedSlug(route.slug)}
                  aria-pressed={selected}
                  className={cn(
                    "shrink-0 rounded-md px-3 py-1.5 text-xs font-medium transition-colors",
                    selected
                      ? "bg-[var(--cta-bg,var(--primary))] text-[var(--cta-ink,#ffffff)]"
                      : "text-ink hover:bg-surface-muted",
                  )}
                >
                  {route.name}
                </button>
              );
            })}
          </div>
        </nav>
      ) : null}

      {activeSlug ? (
        <TrailSafetyPanel slug={activeSlug} />
      ) : (
        <p className="py-8 text-sm text-muted">
          {isEn
            ? "No active tour routes available to display emergency contacts."
            : "Belum ada rute wisata aktif untuk menampilkan kontak darurat."}
        </p>
      )}
    </div>
  );
}
