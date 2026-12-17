"use client";

import { useMemo, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import useSWR from "swr";
import {
  CalendarDays,
  Eye,
  MapPin,
  Search,
  Star,
  UserRound,
} from "lucide-react";
import { apiFetch } from "@/lib/api";
import { Pill, SectionTitle } from "@/components/ui";

const statusFilters = [
  { id: "todos", label: "Todos" },
  { id: "approved", label: "Aprobados" },
  { id: "pending", label: "Pendientes" },
  { id: "suspended", label: "Suspendidos" },
  { id: "rejected", label: "Rechazados" },
];

function statusTone(status) {
  if (status === "approved") return "open";
  if (status === "suspended" || status === "rejected") return "red";
  return "amber";
}

function statusLabel(status) {
  if (status === "approved") return "Aprobado";
  if (status === "suspended") return "Suspendido";
  if (status === "rejected") return "Rechazado";
  return "Pendiente";
}

function normalize(value) {
  return String(value || "")
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");
}

function formatDate(value) {
  if (!value) return "Sin registro";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "Sin registro";
  return new Intl.DateTimeFormat("es-VE", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(date);
}

export default function BusinessesClient() {
  const { data, error } = useSWR("/admin/businesses", apiFetch);
  const businesses = useMemo(() => data?.businesses || [], [data]);
  const [status, setStatus] = useState("todos");
  const [query, setQuery] = useState("");

  const filteredBusinesses = useMemo(() => {
    const term = normalize(query.trim());
    return businesses.filter((business) => {
      if (status !== "todos" && business.status !== status) return false;
      if (!term) return true;
      const haystack = normalize(
        [
          business.name,
          business.category,
          business.zone,
          business.municipality,
          business.parish,
          business.sector,
          business.owner?.name,
          business.owner?.email,
        ].join(" "),
      );
      return haystack.includes(term);
    });
  }, [businesses, query, status]);

  return (
    <div>
      <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-accent">
        Control de la plataforma
      </p>
      <h1 className="mt-2 font-display text-[38px] leading-none tracking-[-0.045em] text-ink">
        Negocios
      </h1>
      <p className="mt-2 max-w-2xl text-sm leading-6 text-muted">
        Revisa cada establecimiento, su menú, actividad y métricas desde su
        página de detalle.
      </p>

      <SectionTitle
        title="Establecimientos"
        description={`${filteredBusinesses.length} de ${businesses.length} registrados`}
      />

      {error ? (
        <div className="rounded-[24px] bg-accent-tint p-4 text-sm text-accent">
          {error.message || "No se pudieron cargar los negocios."}
        </div>
      ) : null}

      <div className="mb-4 space-y-3">
        <label className="flex min-h-12 items-center gap-2 rounded-2xl border border-line bg-white px-4 shadow-sm">
          <Search className="h-4 w-4 shrink-0 text-accent" aria-hidden="true" />
          <input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Buscar por negocio, propietario, correo o zona"
            aria-label="Buscar negocios"
            className="min-w-0 flex-1 bg-transparent text-sm text-ink outline-none placeholder:text-muted"
          />
          {query ? (
            <button
              type="button"
              onClick={() => setQuery("")}
              className="rounded-full px-2 py-1 text-xs font-semibold text-muted hover:text-ink"
            >
              Limpiar
            </button>
          ) : null}
        </label>
        <div className="no-scrollbar flex gap-2 overflow-x-auto pb-1">
          {statusFilters.map((filter) => (
            <button
              key={filter.id}
              type="button"
              onClick={() => setStatus(filter.id)}
              className={`inline-flex min-h-10 shrink-0 items-center rounded-full px-4 text-sm font-semibold transition ${
                status === filter.id
                  ? "bg-ink text-white"
                  : "bg-beige text-ink hover:bg-[#ebe0d4]"
              }`}
            >
              {filter.label}
            </button>
          ))}
        </div>
      </div>

      {filteredBusinesses.length ? (
        <div className="grid min-w-0 grid-cols-1 gap-3">
          {filteredBusinesses.map((business) => {
            const logo = business.logoImageUrl || business.logoImage;
            return (
              <article
                key={business._id}
                className="flex min-w-0 flex-col gap-4 rounded-[24px] border border-line/70 bg-white/80 p-4 shadow-sm sm:flex-row sm:items-center"
              >
                <div className="flex min-w-0 flex-1 items-center gap-3">
                  <span className="relative flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden rounded-2xl bg-accent-tint text-2xl">
                    {logo ? (
                      <Image
                        src={logo}
                        alt={`Logo de ${business.name}`}
                        fill
                        unoptimized
                        sizes="64px"
                        className="object-cover"
                      />
                    ) : (
                      business.emoji || "🍽️"
                    )}
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="flex min-w-0 flex-wrap items-center gap-2">
                      <h2 className="min-w-0 max-w-full break-words font-display text-xl leading-tight tracking-[-0.03em] text-ink">
                        {business.name}
                      </h2>
                      <Pill tone={statusTone(business.status)}>
                        {statusLabel(business.status)}
                      </Pill>
                      {business.featuredAd?.isActive ? (
                        <Pill tone="amber">Publicidad</Pill>
                      ) : null}
                    </div>
                    <p className="mt-1 flex min-w-0 items-center gap-1 text-xs text-muted">
                      <MapPin className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                      <span className="min-w-0 truncate">
                        {business.category} ·{" "}
                        {[business.municipality, business.parish, business.sector]
                          .filter(Boolean)
                          .join(" · ") ||
                          business.zone ||
                          "Sin zona"}
                      </span>
                    </p>
                    <div className="mt-1 flex min-w-0 max-w-full flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-muted">
                      <span className="inline-flex min-w-0 max-w-full items-center gap-1">
                        <UserRound className="h-3.5 w-3.5 shrink-0 text-accent" />
                        <span className="min-w-0 truncate">
                          {business.owner?.name || "Sin propietario"}
                        </span>
                      </span>
                      <span className="inline-flex shrink-0 items-center gap-1">
                        <Star className="h-3.5 w-3.5 fill-mustard text-mustard" />
                        {business.score ?? "—"} · {business.ratingsCount || 0} votos
                      </span>
                      <span className="inline-flex max-w-full items-center gap-1">
                        <CalendarDays className="h-3.5 w-3.5 shrink-0" />
                        <span className="min-w-0 break-words">
                          {business.owner?.lastLoginAt
                            ? `Ingresó ${formatDate(business.owner.lastLoginAt)}`
                            : "Aún no ingresa"}
                        </span>
                      </span>
                      <span className="max-w-full break-words">
                        {business.lastOwnerChangeAt
                          ? `Cambios ${formatDate(business.lastOwnerChangeAt)}`
                          : "Sin cambios aún"}
                      </span>
                    </div>
                  </div>
                </div>

                <Link
                  href={`/negocios/${business._id}`}
                  className="inline-flex min-h-10 w-full shrink-0 items-center justify-center gap-2 rounded-full bg-accent px-5 text-sm font-semibold text-white transition hover:bg-[#b33a0d] sm:w-auto"
                >
                  <Eye className="h-4 w-4" aria-hidden="true" />
                  Ver
                </Link>
              </article>
            );
          })}
        </div>
      ) : (
        <div className="rounded-[24px] bg-soft p-6 text-center text-sm text-muted">
          {businesses.length
            ? "No hay negocios que coincidan con la búsqueda o los filtros."
            : "No hay negocios registrados."}
        </div>
      )}
    </div>
  );
}
