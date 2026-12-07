"use client";

import Link from "next/link";
import { ArrowUpRight, Film } from "lucide-react";

import { AiPredictionImage } from "../ai-prediction-image";
import {
  AiConfidence,
  AiProcessingBadge,
  AiThreatBadge,
  AiVerificationBadge,
} from "../ai-status";
import { AiPredictionVerification } from "../ai-prediction-verification";
import { EmptyState } from "@/components/ui/empty-state";
import { ErrorState } from "@/components/ui/error-state";
import { Loading } from "@/components/ui/loading";
import { PageHeader } from "@/components/ui/panel";
import { useAiPendingPredictions } from "@/hooks/use-ai";
import { cn } from "@/lib/utils";
import { toApiErrorState } from "@/services/api";
import { formatDate } from "@/utils/format";

const WAVEFORM_BARS = [28, 56, 82, 46, 94, 68, 40, 76, 52, 32];

function MediaGlyph({ type }: { type: "audio" | "video" }) {
  if (type === "video") {
    return (
      <div className="flex size-24 shrink-0 flex-col items-center justify-center gap-1.5 rounded-lg border border-border bg-surface-muted/70 text-ink">
        <Film aria-hidden="true" strokeWidth={1.6} className="size-6" />
        <span className="text-[11px] font-medium">Video</span>
      </div>
    );
  }
  return (
    <div className="flex size-24 shrink-0 flex-col items-center justify-center gap-2 rounded-lg border border-border bg-surface-muted/70 px-3 text-ink">
      <div className="flex h-8 w-full items-center justify-center gap-[3px]" aria-hidden="true">
        {WAVEFORM_BARS.map((height, i) => (
          <span
            key={i}
            className="w-[3px] rounded-full bg-primary/80"
            style={{ height: `${height}%` }}
          />
        ))}
      </div>
      <span className="text-[11px] font-medium">Audio</span>
    </div>
  );
}

const capitalizeFirst = (value: string) =>
  value.length > 0 ? value.charAt(0).toUpperCase() + value.slice(1) : value;

export default function AiPendingVerificationView() {
  const pendingQuery = useAiPendingPredictions();
  const predictions = pendingQuery.data?.data ?? [];

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        eyebrow="Analisis AI"
        title="Antrean Verifikasi AI"
        description="Tinjau hasil prediksi AI yang menunggu konfirmasi atau koreksi petugas."
      />

      {pendingQuery.isPending ? (
        <Loading label="Memuat antrean verifikasi..." />
      ) : pendingQuery.isError ? (
        <ErrorState
          kind={toApiErrorState(pendingQuery.error).kind}
          message={toApiErrorState(pendingQuery.error).message}
          status={toApiErrorState(pendingQuery.error).status}
          errors={toApiErrorState(pendingQuery.error).errors}
          onRetry={() => void pendingQuery.refetch()}
        />
      ) : predictions.length === 0 ? (
        <EmptyState
          title="Tidak ada prediksi menunggu verifikasi"
          description="Seluruh prediksi AI sudah diverifikasi petugas."
        />
      ) : (
        <div className="grid gap-5 xl:grid-cols-2">
          {predictions.map((prediction) => {
            const mediaType = prediction.media?.media_type ?? (prediction.analysis_type === "audio" ? "audio" : "image");
            const mediaLabel = mediaType === "video" ? "Video" : mediaType === "audio" ? "Audio" : "Foto";
            const rawSubject =
              (prediction.analysis_type === "audio" ? prediction.sound_label : null) ??
              prediction.predictedSpecies?.common_name ??
              (prediction.predicted_species_id !== null
                ? `Spesies #${prediction.predicted_species_id}`
                : "Spesies tidak terdeteksi");
            const isHighThreat =
              prediction.threat_level === "high" || prediction.threat_level === "critical";

            return (
              <article
                key={prediction.prediction_id}
                className={cn(
                  "ui-panel flex flex-col overflow-hidden transition-colors hover:border-line-strong",
                  isHighThreat && "border-l-2 border-l-danger",
                )}
              >
                {/* Top Telemetry Rail */}
                <div className="flex items-center justify-between gap-3 border-b border-line bg-surface-muted/40 px-5 py-2.5 text-xs text-ink">
                  <div className="flex items-center gap-2 tabular-nums">
                    <span className="font-semibold">#{prediction.prediction_id}</span>
                    <span>·</span>
                    <span>{formatDate(prediction.processed_at)}</span>
                    <span>·</span>
                    <span>{mediaLabel}</span>
                  </div>
                  <Link
                    href={`/ai/vision/${prediction.prediction_id}/detail`}
                    className="inline-flex shrink-0 items-center gap-1 font-medium text-ink underline-offset-4 hover:underline"
                  >
                    Detail
                    <ArrowUpRight aria-hidden="true" className="size-3.5" />
                  </Link>
                </div>

                {/* Main Content Body */}
                <div className="flex flex-col gap-5 p-5">
                  <div className="flex items-start gap-4">
                    {mediaType === "image" ? (
                      <AiPredictionImage
                        mediaId={prediction.media_id}
                        alt={`Gambar prediksi #${prediction.prediction_id}`}
                        className="size-24 shrink-0 rounded-lg"
                        sizes="96px"
                      />
                    ) : (
                      <MediaGlyph type={mediaType === "video" ? "video" : "audio"} />
                    )}

                    <div className="min-w-0 flex-1">
                      <h3 className="truncate text-lg font-semibold tracking-tight text-ink">
                        {capitalizeFirst(rawSubject)}
                      </h3>
                      <div className="mt-2.5 flex flex-wrap items-center gap-x-4 gap-y-1.5">
                        <AiProcessingBadge status={prediction.processing_status} />
                        <AiVerificationBadge status={prediction.verification_status} />
                        {prediction.threat_level && prediction.threat_level !== "none" ? (
                          <AiThreatBadge level={prediction.threat_level} />
                        ) : null}
                      </div>
                    </div>
                  </div>

                  <AiConfidence value={prediction.confidence} />
                </div>

                {/* Docked Verification Action Bar */}
                <div className="mt-auto border-t border-line bg-surface-muted/30 px-5 py-3.5">
                  <AiPredictionVerification
                    predictionId={prediction.prediction_id}
                    defaultSpeciesId={prediction.predicted_species_id}
                    defaultAnimalId={prediction.predicted_animal_id ?? null}
                    requireSpecies={prediction.analysis_type !== "audio"}
                    onVerified={() => void pendingQuery.refetch()}
                  />
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
