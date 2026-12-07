"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { ArrowLeft, ArrowRight, ArrowUpRight, Film } from "lucide-react";

import { AiPredictionImage } from "../ai-prediction-image";
import {
  AiConfidence,
  AiProcessingBadge,
  AiThreatBadge,
  AiVerificationBadge,
} from "../ai-status";
import {
  getHistoryFilterFields,
  INITIAL_FILTERS,
  type AiHistoryFilters,
} from "../filter";
import { Button } from "@/components/button";
import {
  DataFilters,
  type FilterField,
  type FilterValues,
} from "@/components/filter";
import { EmptyState } from "@/components/ui/empty-state";
import { ErrorState } from "@/components/ui/error-state";
import { FormAlert } from "@/components/form";
import { Loading } from "@/components/ui/loading";
import { PageHeader } from "@/components/ui/panel";
import { useAiPredictions } from "@/hooks/use-ai";
import { useSpecies } from "@/hooks/use-species";
import { cn } from "@/lib/utils";
import { formatApiError, toApiErrorState } from "@/services/api";
import type { AiPrediction, AiPredictionListParams } from "@/types/ai.type";
import { formatDate } from "@/utils/format";

const PER_PAGE = 12;

export default function AiPredictionHistoryPage() {
  const [filters, setFilters] = useState<AiHistoryFilters>(INITIAL_FILTERS);
  const [page, setPage] = useState(1);
  const speciesQuery = useSpecies();

  const predictionsQuery = useAiPredictions(
    useMemo<AiPredictionListParams>(
      () => ({
        processing_status:
          filters.processing_status === "all"
            ? undefined
            : (filters.processing_status as AiPredictionListParams["processing_status"]),
        verification_status:
          filters.verification_status === "all"
            ? undefined
            : (filters.verification_status as AiPredictionListParams["verification_status"]),
        predicted_species_id:
          filters.species_id === "all" ? undefined : Number(filters.species_id),
        threat_level:
          filters.threat_level === "all"
            ? undefined
            : (filters.threat_level as AiPredictionListParams["threat_level"]),
        analysis_type:
          filters.analysis_type === "all"
            ? undefined
            : (filters.analysis_type as AiPredictionListParams["analysis_type"]),
        min_confidence:
          filters.min_confidence === ""
            ? undefined
            : Number(filters.min_confidence),
        start_date: filters.start_date || undefined,
        end_date: filters.end_date || undefined,
        page,
        per_page: PER_PAGE,
      }),
      [filters, page],
    ),
  );

  const predictions = predictionsQuery.data?.data ?? [];
  const speciesList = useMemo(
    () => speciesQuery.data?.data?.items ?? [],
    [speciesQuery.data],
  );

  const filterFields = useMemo<FilterField[]>(
    () => getHistoryFilterFields(speciesList),
    [speciesList],
  );

  const handleFilterChange = (values: FilterValues) => {
    setFilters(values as AiHistoryFilters);
    setPage(1);
  };

  const handleReset = () => {
    setFilters(INITIAL_FILTERS);
    setPage(1);
  };

  const pagination = predictionsQuery.data?.meta;
  const hasNextPage = pagination
    ? page < pagination.total_pages
    : predictions.length === PER_PAGE;

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        eyebrow="Analisis AI"
        title="Riwayat Prediksi AI"
        description="Telusuri seluruh hasil identifikasi satwa, ancaman, dan status verifikasi petugas."
      />

      <DataFilters
        fields={filterFields}
        values={filters}
        onFilterChange={handleFilterChange}
        onReset={handleReset}
      />

      {speciesQuery.isError ? (
        <FormAlert
          message={formatApiError(speciesQuery.error, "Gagal memuat daftar spesies.")}
        />
      ) : null}

      {predictionsQuery.isPending ? (
        <Loading label="Memuat riwayat prediksi AI..." />
      ) : predictionsQuery.isError ? (
        <ErrorState
          kind={toApiErrorState(predictionsQuery.error).kind}
          message={toApiErrorState(predictionsQuery.error).message}
          status={toApiErrorState(predictionsQuery.error).status}
          errors={toApiErrorState(predictionsQuery.error).errors}
          onRetry={() => void predictionsQuery.refetch()}
        />
      ) : predictions.length === 0 ? (
        <EmptyState
          title="Belum ada prediksi"
          description="Ubah filter atau unggah gambar baru pada halaman AI Vision."
        />
      ) : (
        <>
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {predictions.map((prediction) => (
              <PredictionCard key={prediction.prediction_id} prediction={prediction} />
            ))}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 rounded-md border border-border bg-surface px-5 py-3 text-xs text-muted">
            <span className="tabular-nums">
              Halaman {page} · {predictions.length} prediksi
            </span>
            <div className="flex gap-2">
              <Button
                variant="outline"
                size="sm"
                icon={<ArrowLeft className="size-3.5" />}
                disabled={page === 1 || predictionsQuery.isFetching}
                onClick={() => setPage((current) => Math.max(1, current - 1))}
              >
                Sebelumnya
              </Button>
              <Button
                variant="outline"
                size="sm"
                icon={<ArrowRight className="size-3.5" />}
                iconPosition="right"
                disabled={!hasNextPage || predictionsQuery.isFetching}
                onClick={() => setPage((current) => current + 1)}
              >
                Berikutnya
              </Button>
            </div>
          </div>
        </>
      )}
    </div>
  );
}

const HISTORY_WAVEFORM = [28, 56, 82, 46, 94, 68, 40, 76, 52, 32];

const capitalizeFirst = (value: string) =>
  value.length > 0 ? value.charAt(0).toUpperCase() + value.slice(1) : value;

const PredictionCard = ({ prediction }: { prediction: AiPrediction }) => {
  const speciesName =
    prediction.predictedSpecies?.common_name ??
    (prediction.predicted_species_id !== null
      ? `Spesies #${prediction.predicted_species_id}`
      : "Spesies tidak terdeteksi");

  const mediaType =
    prediction.media?.media_type ??
    (prediction.analysis_type === "audio" ? "audio" : "image");
  const mediaLabel =
    mediaType === "video" ? "Video" : mediaType === "audio" ? "Audio" : "Foto";
  const subject =
    prediction.analysis_type === "audio"
      ? (prediction.sound_label ?? "Suara tidak dikenali")
      : speciesName;
  const isHighThreat =
    prediction.threat_level === "high" || prediction.threat_level === "critical";

  return (
    <article
      className={cn(
        "ui-panel flex min-w-0 flex-col overflow-hidden transition-colors hover:border-line-strong",
        isHighThreat && "border-l-2 border-l-danger",
      )}
    >
      {/* Top Telemetry Rail */}
      <div className="flex items-center justify-between gap-2 border-b border-line bg-surface-muted/40 px-4 py-2.5 text-xs text-ink">
        <div className="flex items-center gap-1.5 tabular-nums">
          <span className="font-semibold">#{prediction.prediction_id}</span>
          <span>·</span>
          <span>{formatDate(prediction.processed_at)}</span>
        </div>
        <span>{mediaLabel}</span>
      </div>

      {/* Main Content Body */}
      <div className="flex flex-1 flex-col gap-4 p-4">
        <div className="flex items-start gap-3.5">
          {mediaType === "image" ? (
            <AiPredictionImage
              mediaId={prediction.media_id}
              alt={`Gambar prediksi #${prediction.prediction_id}`}
              className="size-20 shrink-0 rounded-lg"
              sizes="80px"
            />
          ) : mediaType === "video" ? (
            <div className="flex size-20 shrink-0 flex-col items-center justify-center gap-1 rounded-lg border border-border bg-surface-muted/70 text-ink">
              <Film aria-label="Video" strokeWidth={1.6} className="size-5" />
              <span className="text-[11px] font-medium">Video</span>
            </div>
          ) : (
            <div className="flex size-20 shrink-0 flex-col items-center justify-center gap-1.5 rounded-lg border border-border bg-surface-muted/70 px-2.5 text-ink">
              <div className="flex h-6 w-full items-center justify-center gap-[2.5px]" aria-hidden="true">
                {HISTORY_WAVEFORM.map((height, i) => (
                  <span
                    key={i}
                    className="w-[2.5px] rounded-full bg-primary/80"
                    style={{ height: `${height}%` }}
                  />
                ))}
              </div>
              <span className="text-[11px] font-medium">Audio</span>
            </div>
          )}

          <div className="min-w-0 flex-1">
            <h3 className="truncate text-base font-semibold tracking-tight text-ink">
              {capitalizeFirst(subject)}
            </h3>
            <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1">
              <AiProcessingBadge status={prediction.processing_status} />
              <AiVerificationBadge status={prediction.verification_status} />
              {prediction.threat_level && prediction.threat_level !== "none" ? (
                <AiThreatBadge level={prediction.threat_level} />
              ) : null}
            </div>
            {(prediction.staff_face_count ?? 0) + (prediction.unknown_face_count ?? 0) > 0 ? (
              <p className="mt-1.5 truncate text-xs text-ink">
                {[
                  prediction.staff_face_count ? `${prediction.staff_face_count} staf` : null,
                  prediction.unknown_face_count
                    ? `${prediction.unknown_face_count} tidak dikenal`
                    : null,
                ]
                  .filter(Boolean)
                  .join(", ")}
              </p>
            ) : null}
          </div>
        </div>

        <AiConfidence value={prediction.confidence} className="mt-auto" />
      </div>

      {/* Footer Strip */}
      <div className="flex items-center justify-end border-t border-line bg-surface-muted/30 px-4 py-2.5">
        <Link
          href={`/ai/vision/${prediction.prediction_id}/detail`}
          className="inline-flex items-center gap-1 text-xs font-medium text-ink underline-offset-4 hover:underline"
        >
          Buka detail
          <ArrowUpRight aria-hidden="true" className="size-3.5" />
        </Link>
      </div>
    </article>
  );
};
