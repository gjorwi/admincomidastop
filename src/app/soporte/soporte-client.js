"use client";

import { useMemo, useState } from "react";
import useSWR, { useSWRConfig } from "swr";
import {
  Building2,
  Check,
  CheckCircle2,
  Clock3,
  LifeBuoy,
  Mail,
  Send,
  UserRound,
} from "lucide-react";
import { apiFetch } from "@/lib/api";
import { Button, ErrorNotice, Modal, Pill, SectionTitle } from "@/components/ui";

const statusTabs = [
  { id: "pending", label: "Pendientes" },
  { id: "attended", label: "Atendidos" },
  { id: "todos", label: "Todos" },
];

function formatDateTime(value) {
  if (!value) return "—";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "—";
  return new Intl.DateTimeFormat("es-VE", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(date);
}

function sourceLabel(source) {
  if (source === "business") return "Negocio";
  if (source === "client") return "Cliente";
  return "Visitante";
}

function sourceTone(source) {
  if (source === "business") return "amber";
  if (source === "client") return "accent";
  return "beige";
}

export default function SupportMessagesClient() {
  const { mutate } = useSWRConfig();
  const [status, setStatus] = useState("pending");
  const { data, error, isLoading } = useSWR(
    `/admin/support-messages?status=${status}`,
    apiFetch,
  );
  const messages = useMemo(() => data?.messages || [], [data]);
  const [selected, setSelected] = useState(null);
  const [adminNote, setAdminNote] = useState("");
  const [reply, setReply] = useState("");
  const [saving, setSaving] = useState(false);
  const [replying, setReplying] = useState(false);
  const [actionError, setActionError] = useState("");
  const [actionSuccess, setActionSuccess] = useState("");

  const refresh = async () => {
    await mutate(`/admin/support-messages?status=${status}`);
    await mutate("/admin/support-messages?status=pending");
  };

  const openMessage = (message) => {
    setSelected(message);
    setAdminNote(message.adminNote || "");
    setReply("");
    setActionError("");
    setActionSuccess("");
  };

  const updateMessage = async (changes, successText) => {
    if (!selected || saving) return;
    setSaving(true);
    setActionError("");
    setActionSuccess("");
    try {
      await apiFetch(`/admin/support-messages/${selected.id}`, {
        method: "PATCH",
        body: JSON.stringify(changes),
      });
      setSelected((current) =>
        current
          ? {
              ...current,
              ...(changes.adminNote !== undefined
                ? { adminNote: changes.adminNote }
                : {}),
              ...(changes.status !== undefined
                ? { status: changes.status }
                : {}),
            }
          : current,
      );
      setActionSuccess(successText);
      await refresh();
    } catch (updateError) {
      setActionError(
        updateError.message || "No se pudo actualizar el mensaje.",
      );
    } finally {
      setSaving(false);
    }
  };

  const sendReply = async (event) => {
    event.preventDefault();
    if (!selected || replying) return;
    setActionError("");
    setActionSuccess("");
    if (!reply.trim()) {
      setActionError("Escribe la respuesta que deseas enviar.");
      return;
    }
    setReplying(true);
    try {
      const payload = await apiFetch(
        `/admin/support-messages/${selected.id}/reply`,
        {
          method: "POST",
          body: JSON.stringify({ message: reply.trim() }),
        },
      );
      setSelected((current) =>
        current
          ? {
              ...current,
              status: "attended",
              adminReply: reply.trim(),
              repliedAt: new Date().toISOString(),
            }
          : current,
      );
      setReply("");
      setActionSuccess(
        payload.message || "Respuesta enviada por correo.",
      );
      await refresh();
    } catch (replyError) {
      setActionError(
        replyError.message || "No se pudo enviar la respuesta.",
      );
    } finally {
      setReplying(false);
    }
  };

  return (
    <div>
      <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-accent">
        Atención al usuario
      </p>
      <h1 className="mt-2 font-display text-[38px] leading-none tracking-[-0.045em] text-ink">
        Soporte
      </h1>
      <p className="mt-2 max-w-2xl text-sm leading-6 text-muted">
        Mensajes enviados desde los formularios de soporte de las webs de
        clientes y negocios.
      </p>

      <ErrorNotice error={error} className="mt-5" />

      <div className="no-scrollbar mt-5 flex gap-2 overflow-x-auto pb-1">
        {statusTabs.map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setStatus(tab.id)}
            className={`inline-flex min-h-10 shrink-0 items-center rounded-full px-4 text-sm font-semibold transition ${
              status === tab.id
                ? "bg-ink text-white"
                : "bg-beige text-ink hover:bg-[#ebe0d4]"
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      <SectionTitle
        title="Mensajes"
        description={`${messages.length} mensajes en esta vista`}
      />

      {isLoading && !data ? (
        <div className="rounded-[24px] bg-soft p-6 text-center text-sm text-muted">
          Cargando mensajes…
        </div>
      ) : messages.length ? (
        <div className="grid gap-3">
          {messages.map((message) => (
            <article
              key={message.id}
              className="rounded-[24px] border border-line/70 bg-white/80 p-4 shadow-sm"
            >
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <Pill tone={sourceTone(message.source)}>
                      {sourceLabel(message.source)}
                    </Pill>
                    <Pill
                      tone={message.status === "pending" ? "amber" : "open"}
                    >
                      {message.status === "pending"
                        ? "Pendiente"
                        : "Atendido"}
                    </Pill>
                    <span className="text-[11px] text-muted">
                      {formatDateTime(message.createdAt)}
                    </span>
                  </div>
                  <h2 className="mt-2 font-display text-xl tracking-[-0.03em] text-ink">
                    {message.subject}
                  </h2>
                  <p className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted">
                    <span className="inline-flex items-center gap-1">
                      <UserRound className="h-3.5 w-3.5 text-accent" />
                      {message.name}
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <Mail className="h-3.5 w-3.5 text-accent" />
                      {message.email}
                    </span>
                    {message.business ? (
                      <span className="inline-flex items-center gap-1">
                        <Building2 className="h-3.5 w-3.5 text-accent" />
                        {message.business.name}
                      </span>
                    ) : null}
                  </p>
                </div>
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => openMessage(message)}
                >
                  <LifeBuoy className="h-4 w-4" aria-hidden="true" />
                  Atender
                </Button>
              </div>
              <p className="mt-3 whitespace-pre-wrap rounded-2xl bg-soft p-3 text-sm leading-6 text-ink">
                {message.message}
              </p>
              {message.adminNote ? (
                <p className="mt-2 text-xs leading-5 text-muted">
                  <strong className="text-ink">Nota interna:</strong>{" "}
                  {message.adminNote}
                </p>
              ) : null}
              {message.adminReply ? (
                <p className="mt-2 text-xs leading-5 text-muted">
                  <strong className="text-ink">Respuesta enviada:</strong>{" "}
                  {message.adminReply}
                </p>
              ) : null}
            </article>
          ))}
        </div>
      ) : (
        <div className="rounded-[24px] bg-soft p-6 text-center text-sm text-muted">
          {status === "pending"
            ? "No hay mensajes pendientes."
            : "No hay mensajes en esta vista."}
        </div>
      )}

      {selected ? (
        <Modal
          title={selected.subject}
          description={`${sourceLabel(selected.source)} · ${formatDateTime(selected.createdAt)}`}
          onClose={() => setSelected(null)}
          size="wide"
        >
          <div className="space-y-4">
            <div className="flex flex-wrap gap-2">
              <Pill tone={sourceTone(selected.source)}>
                {sourceLabel(selected.source)}
              </Pill>
              <Pill tone={selected.status === "pending" ? "amber" : "open"}>
                {selected.status === "pending" ? "Pendiente" : "Atendido"}
              </Pill>
            </div>
            <div className="rounded-2xl bg-soft p-4 text-sm text-muted">
              <p className="flex items-center gap-2">
                <UserRound className="h-4 w-4 shrink-0 text-accent" />
                <span className="text-ink">{selected.name}</span>
              </p>
              <p className="mt-1 flex items-center gap-2">
                <Mail className="h-4 w-4 shrink-0 text-accent" />
                <a
                  href={`mailto:${selected.email}`}
                  className="break-all text-ink hover:text-accent"
                >
                  {selected.email}
                </a>
              </p>
              {selected.business ? (
                <p className="mt-1 flex items-center gap-2">
                  <Building2 className="h-4 w-4 shrink-0 text-accent" />
                  <span className="text-ink">{selected.business.name}</span>
                </p>
              ) : null}
            </div>

            <div>
              <p className="text-[10px] font-semibold uppercase tracking-[0.12em] text-muted">
                Mensaje
              </p>
              <p className="mt-1 whitespace-pre-wrap rounded-2xl bg-soft p-4 text-sm leading-6 text-ink">
                {selected.message}
              </p>
            </div>

            <label className="block text-sm font-semibold text-ink">
              Nota interna
              <textarea
                value={adminNote}
                onChange={(event) => setAdminNote(event.target.value)}
                rows={3}
                maxLength={2000}
                placeholder="Observaciones para el equipo de administración"
                className="mt-1.5 w-full resize-y rounded-2xl border border-line bg-soft px-4 py-3 text-sm font-normal leading-6 text-ink outline-none transition focus:border-accent/60 focus:bg-white"
              />
            </label>

            <div className="flex flex-wrap gap-2">
              <Button
                type="button"
                variant="secondary"
                disabled={saving}
                onClick={() =>
                  updateMessage(
                    { adminNote },
                    "Nota interna guardada.",
                  )
                }
              >
                {saving ? "Guardando…" : "Guardar nota"}
              </Button>
              {selected.status === "pending" ? (
                <Button
                  type="button"
                  disabled={saving}
                  onClick={() =>
                    updateMessage(
                      { status: "attended", adminNote },
                      "Mensaje marcado como atendido.",
                    )
                  }
                >
                  <Check className="h-4 w-4" aria-hidden="true" />
                  Marcar como atendido
                </Button>
              ) : (
                <Button
                  type="button"
                  variant="outline"
                  disabled={saving}
                  onClick={() =>
                    updateMessage(
                      { status: "pending", adminNote },
                      "Mensaje reabierto.",
                    )
                  }
                >
                  <Clock3 className="h-4 w-4" aria-hidden="true" />
                  Reabrir
                </Button>
              )}
            </div>

            <form
              onSubmit={sendReply}
              className="space-y-3 rounded-2xl border border-line p-4"
            >
              <div>
                <p className="text-sm font-semibold text-ink">
                  Responder por correo
                </p>
                <p className="mt-0.5 text-[11px] leading-5 text-muted">
                  La respuesta se enviará a {selected.email} y el mensaje quedará
                  como atendido.
                </p>
              </div>
              <textarea
                value={reply}
                onChange={(event) => setReply(event.target.value)}
                rows={5}
                maxLength={4000}
                placeholder="Escribe la respuesta para el usuario…"
                className="w-full resize-y rounded-2xl border border-line bg-soft px-4 py-3 text-sm font-normal leading-6 text-ink outline-none transition focus:border-accent/60 focus:bg-white"
              />
              <Button type="submit" disabled={replying || !reply.trim()}>
                <Send className="h-4 w-4" aria-hidden="true" />
                {replying ? "Enviando…" : "Enviar respuesta por correo"}
              </Button>
            </form>

            {selected.adminReply ? (
              <div className="rounded-2xl bg-green-tint p-3 text-xs leading-5 text-open">
                <p className="font-semibold">
                  Última respuesta enviada
                  {selected.repliedAt
                    ? ` · ${formatDateTime(selected.repliedAt)}`
                    : ""}
                </p>
                <p className="mt-1 whitespace-pre-wrap">{selected.adminReply}</p>
              </div>
            ) : null}

            {actionError ? (
              <p className="rounded-2xl bg-accent-tint p-3 text-sm font-semibold text-accent">
                {actionError}
              </p>
            ) : null}
            {actionSuccess ? (
              <p className="flex items-start gap-2 rounded-2xl bg-green-tint p-3 text-sm font-semibold leading-6 text-open">
                <CheckCircle2
                  className="mt-0.5 h-4 w-4 shrink-0"
                  aria-hidden="true"
                />
                {actionSuccess}
              </p>
            ) : null}

            <div className="flex justify-end">
              <Button
                type="button"
                variant="outline"
                onClick={() => setSelected(null)}
              >
                Cerrar
              </Button>
            </div>
          </div>
        </Modal>
      ) : null}
    </div>
  );
}
