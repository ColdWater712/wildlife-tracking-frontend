"use client";

import Link from "next/link";
import { Eye } from "lucide-react";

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
import { toApiErrorState } from "@/services/api";
import { formatDate } from "@/utils/format";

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
        <div className="grid gap-4 xl:grid-cols-2">
          {predictions.map((prediction) => (
            <article key={prediction.prediction_id} className="ui-panel flex flex-col gap-4 p-5">
              <div className="flex items-start gap-4">
                {prediction.media?.media_type === "image" || !prediction.media ? (
                  <AiPredictionImage
                    mediaId={prediction.media_id}
                    alt={`Gambar prediksi #${prediction.prediction_id}`}
                    className="size-20 shrink-0 rounded-lg"
                    sizes="80px"
                  />
                ) : (
                  <span className="flex size-20 shrink-0 items-center justify-center rounded-lg border border-line bg-surface-muted font-mono text-xs text-muted">
                    {prediction.media.media_type === "video" ? "Video" : "Audio"}
                  </span>
                )}
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <AiProcessingBadge status={prediction.processing_status} />
                      <AiVerificationBadge status={prediction.verification_status} />
                      {prediction.threat_level && prediction.threat_level !== "none" ? (
                        <AiThreatBadge level={prediction.threat_level} />
                      ) : null}
                    </div>
                    <Link
                      href={`/ai/vision/${prediction.prediction_id}/detail`}
                      className="inline-flex shrink-0 items-center gap-1 text-xs font-medium text-primary underline-offset-2 hover:underline"
                    >
                      <Eye aria-hidden="true" className="size-4" />
                      Detail
                    </Link>
                  </div>
                  <p className="mt-2 text-sm font-medium text-ink">
                    {(prediction.analysis_type === "audio" ? prediction.sound_label : null) ??
                      prediction.predictedSpecies?.common_name ??
                      (prediction.predicted_species_id !== null
                        ? `Spesies #${prediction.predicted_species_id}`
                        : "Spesies tidak terdeteksi")}
                  </p>
                  <p className="mt-1 font-mono text-xs tabular-nums text-muted">
                    #{prediction.prediction_id} · {formatDate(prediction.processed_at)}
                  </p>
                </div>
              </div>

              <AiConfidence value={prediction.confidence} />

              <div className="border-t border-line pt-4">
                <AiPredictionVerification
                  predictionId={prediction.prediction_id}
                  defaultSpeciesId={prediction.predicted_species_id}
                  defaultAnimalId={prediction.predicted_animal_id ?? null}
                  requireSpecies={prediction.analysis_type !== "audio"}
                  onVerified={() => void pendingQuery.refetch()}
                />
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
