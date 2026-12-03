"use client";

import { useMemo, useState } from "react";
import useSWR from "swr";
import {
  CalendarDays,
  MessageSquare,
  Search,
  Star,
  Store,
  UserRound,
} from "lucide-react";
import { apiFetch } from "@/lib/api";
import { ErrorNotice, Pill, StatCard } from "@/components/ui";

function formatDate(value) {
  if (!value) return "Sin fecha";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "Sin fecha";
  return new Intl.DateTimeFormat("es-VE", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(date);
}

export default function ComentariosClient() {
  const { data, error, isLoading } = useSWR("/admin/comments", apiFetch);
  const [query, setQuery] = useState("");

  const comments = useMemo(() => data?.comments || [], [data]);
  const filtered = useMemo(() => {
    const normalized = query.trim().toLowerCase();
    if (!normalized) return comments;
    return comments.filter((comment) =>
      `${comment.comment} ${comment.productName} ${comment.businessName} ${comment.userName} ${comment.userEmail}`
        .toLowerCase()
        .includes(normalized),
    );
  }, [comments, query]);

  const businesses = useMemo(
    () => new Set(comments.map((comment) => comment.businessName)).size,
    [comments],
  );

  return (
    <div className="max-w-4xl">
      <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-accent">
        Opiniones de clientes
      </p>
      <h1 className="mt-2 font-display text-[38px] leading-none tracking-[-0.045em] text-ink">
        Comentarios
      </h1>
      <p className="mt-2 max-w-2xl text-sm leading-6 text-muted">
        Comentarios y sugerencias que los clientes dejaron al puntuar un plato.
        Son privados: solo se muestran en administración.
      </p>

      <ErrorNotice error={error} className="mt-5" />

      <div className="mt-5 grid gap-3 sm:grid-cols-3">
        <StatCard
          label="Comentarios"
          value={comments.length}
          icon={MessageSquare}
          tone="accent"
        />
        <StatCard
          label="Negocios con comentarios"
          value={businesses}
          icon={Store}
          tone="beige"
        />
        <StatCard
          label="Resultados filtrados"
          value={filtered.length}
          icon={Search}
          tone="green"
        />
      </div>

      <label className="relative mt-5 block">
        <Search
          className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-muted"
          aria-hidden="true"
        />
        <input
          type="search"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="Buscar por comentario, plato, negocio o cliente"
          className="min-h-11 w-full rounded-full border border-line bg-white pl-11 pr-4 text-sm text-ink outline-none transition placeholder:text-muted focus:border-accent/60"
        />
      </label>

      {isLoading ? (
        <div className="mt-4 rounded-[24px] bg-soft p-6 text-center text-sm text-muted">
          Cargando comentarios…
        </div>
      ) : filtered.length ? (
        <div className="mt-4 grid gap-3">
          {filtered.map((comment) => (
            <article
              key={comment.id}
              className="rounded-[24px] border border-line/70 bg-white/70 p-4 shadow-sm"
            >
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-ink">
                    {comment.productEmoji} {comment.productName}
                  </p>
                  <p className="mt-0.5 inline-flex items-center gap-1.5 text-xs text-muted">
                    <Store className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                    {comment.businessName}
                  </p>
                </div>
                <Pill tone="amber">
                  <Star
                    className="mr-1 h-3 w-3 fill-[#8a5a00] text-[#8a5a00]"
                    aria-hidden="true"
                  />
                  {comment.score}/5
                </Pill>
              </div>

              <p className="mt-3 text-sm leading-6 text-ink">
                “{comment.comment}”
              </p>

              <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 border-t border-line/60 pt-3 text-[11px] text-muted">
                <span className="inline-flex items-center gap-1.5">
                  <UserRound className="h-3.5 w-3.5" aria-hidden="true" />
                  {comment.userName}
                  {comment.userEmail ? ` · ${comment.userEmail}` : ""}
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <CalendarDays className="h-3.5 w-3.5" aria-hidden="true" />
                  {formatDate(comment.createdAt)}
                </span>
              </div>
            </article>
          ))}
        </div>
      ) : (
        <div className="mt-4 rounded-[24px] bg-soft p-6 text-center text-sm text-muted">
          {comments.length
            ? "No hay comentarios que coincidan con la búsqueda."
            : "Todavía no hay comentarios de clientes."}
        </div>
      )}
    </div>
  );
}
