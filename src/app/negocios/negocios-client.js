"use client";

import { useMemo, useState } from "react";
import useSWR, { useSWRConfig } from "swr";
import {
  AlertTriangle,
  BadgeCheck,
  CalendarDays,
  ClipboardList,
  Crown,
  Eye,
  Gift,
  Heart,
  KeyRound,
  Loader2,
  Mail,
  MapPin,
  MessageCircle,
  MessageSquare,
  Navigation,
  Phone,
  Search,
  Share2,
  Star,
  Store,
  Ticket,
  Trash2,
  UserRound,
  UtensilsCrossed,
} from "lucide-react";
import { apiFetch } from "@/lib/api";
import { Button, Modal, Pill, SectionTitle } from "@/components/ui";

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

function accountStatusLabel(status) {
  if (status === "active") return "Activa";
  if (status === "pending") return "Pendiente";
  if (status === "suspended") return "Suspendida";
  return status || "—";
}

function normalize(value) {
  return String(value || "")
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");
}

function formatMetricDate(value) {
  if (!value) return "";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  return new Intl.DateTimeFormat("es-VE", { dateStyle: "medium" }).format(date);
}

function formatDateTime(value) {
  if (!value) return "—";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "—";
  return new Intl.DateTimeFormat("es-VE", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(date);
}

function defaultBusinessEmailSubject(business) {
  return `Datos pendientes para verificar ${business.name} en comidasTop`;
}

function defaultBusinessEmailMessage(business) {
  const ownerName = business.owner?.name || "equipo";
  return [
    `Hola ${ownerName}:`,
    "",
    `Te escribimos de comidasTop para completar la verificación de la ficha de ${business.name}. Revisamos tu registro y necesitamos que confirmes o corrijas algunos datos del negocio:`,
    "",
    "• Nombre del negocio y categorías que maneja.",
    "• Dirección exacta, municipio, parroquia y punto de referencia en el mapa.",
    "• Teléfono y número de contacto.",
    "• Horario de atención.",
    "• Descripción del negocio y platos principales.",
    "• Si tiene local físico, ofrece delivery o ambas opciones.",
    "",
    "Puedes responder a este correo con la información corregida o indicarnos qué datos deseas actualizar. Cuando la confirmemos, actualizaremos tu ficha y verificaremos el negocio.",
    "",
    "Gracias,",
    "Equipo comidasTop",
  ].join("\n");
}

function DetailRow({ label, value, className = "" }) {
  return (
    <div className={className}>
      <p className="text-[10px] font-semibold uppercase tracking-[0.12em] text-muted">
        {label}
      </p>
      <p className="mt-0.5 break-words text-sm text-ink">{value || "—"}</p>
    </div>
  );
}

function MetricCard({ icon: Icon, label, value }) {
  return (
    <div className="rounded-2xl bg-soft p-3">
      <Icon className="h-4 w-4 text-accent" aria-hidden="true" />
      <p className="mt-2 font-display text-2xl leading-none text-ink">
        {value ?? 0}
      </p>
      <p className="mt-1 text-[10px] leading-4 text-muted">{label}</p>
    </div>
  );
}

export default function BusinessesClient() {
  const { mutate } = useSWRConfig();
  const { data, error } = useSWR("/admin/businesses", apiFetch);
  const businesses = useMemo(() => data?.businesses || [], [data]);
  const [status, setStatus] = useState("todos");
  const [query, setQuery] = useState("");
  const [detailsBusiness, setDetailsBusiness] = useState(null);
  const [metricsBusiness, setMetricsBusiness] = useState(null);
  const [metricsRange, setMetricsRange] = useState(30);
  const [updatingId, setUpdatingId] = useState("");
  const [updateError, setUpdateError] = useState("");
  const [deleteBusiness, setDeleteBusiness] = useState(null);
  const [deletePreview, setDeletePreview] = useState(null);
  const [deletePreviewLoading, setDeletePreviewLoading] = useState(false);
  const [deletePreviewError, setDeletePreviewError] = useState("");
  const [deleteConfirm, setDeleteConfirm] = useState("");
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState("");
  const [deleteSummary, setDeleteSummary] = useState(null);
  const [sendingPasswordId, setSendingPasswordId] = useState("");
  const [passwordMailTargetId, setPasswordMailTargetId] = useState("");
  const [passwordMailMessage, setPasswordMailMessage] = useState("");
  const [passwordMailError, setPasswordMailError] = useState("");
  const [emailBusiness, setEmailBusiness] = useState(null);
  const [emailSubject, setEmailSubject] = useState("");
  const [emailMessage, setEmailMessage] = useState("");
  const [emailSending, setEmailSending] = useState(false);
  const [emailError, setEmailError] = useState("");
  const [emailSuccess, setEmailSuccess] = useState("");
  const {
    data: metricsData,
    error: metricsError,
    isLoading: metricsLoading,
  } = useSWR(
    metricsBusiness
      ? `/admin/businesses/${metricsBusiness._id}/metrics?range=${metricsRange}`
      : null,
    apiFetch,
  );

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
          business.address,
          business.phone,
          business.whatsapp,
          business.owner?.name,
          business.owner?.email,
          business.request?.ownerName,
          business.request?.email,
        ].join(" "),
      );
      return haystack.includes(term);
    });
  }, [businesses, query, status]);

  const updateBusiness = async (business, changes) => {
    await apiFetch(`/admin/businesses/${business._id}`, {
      method: "PATCH",
      body: JSON.stringify(changes),
    });
    await mutate("/admin/businesses");
    await mutate("/admin/stats");
  };

  const runBusinessUpdate = async (business, changes) => {
    if (updatingId) return;
    setUpdatingId(business._id);
    setUpdateError("");
    try {
      await updateBusiness(business, changes);
    } catch (error) {
      setUpdateError(
        error.message || "No se pudo actualizar el negocio.",
      );
    } finally {
      setUpdatingId("");
    }
  };

  const updateEstablishmentOptions = async (business, changes) => {
    const hasPhysicalLocation =
      changes.hasPhysicalLocation ?? business.hasPhysicalLocation !== false;
    const hasDelivery = hasPhysicalLocation
      ? (changes.hasDelivery ?? Boolean(business.hasDelivery))
      : true;
    await runBusinessUpdate(business, { hasPhysicalLocation, hasDelivery });
    setDetailsBusiness((current) =>
      current && current._id === business._id
        ? {
            ...current,
            hasPhysicalLocation,
            hasDelivery,
            validationMode: hasPhysicalLocation ? "gps" : "delivery_code",
          }
        : current,
    );
  };

  const openDeleteBusiness = async (business) => {
    setDetailsBusiness(null);
    setMetricsBusiness(null);
    setDeleteBusiness(business);
    setDeletePreview(null);
    setDeletePreviewError("");
    setDeleteConfirm("");
    setDeleteError("");
    setDeleteSummary(null);
    setDeletePreviewLoading(true);
    try {
      const payload = await apiFetch(
        `/admin/businesses/${business._id}/deletion-preview`,
      );
      setDeletePreview(payload);
    } catch (previewError) {
      setDeletePreviewError(
        previewError.message || "No se pudo calcular el borrado.",
      );
    } finally {
      setDeletePreviewLoading(false);
    }
  };

  const closeDeleteBusiness = () => {
    if (deleting) return;
    setDeleteBusiness(null);
    setDeletePreview(null);
    setDeleteConfirm("");
    setDeleteError("");
    setDeleteSummary(null);
  };

  const sendOwnerPassword = async (business) => {
    const ownerId = business.owner?.id;
    if (!ownerId || sendingPasswordId) return;
    setSendingPasswordId(ownerId);
    setPasswordMailTargetId(ownerId);
    setPasswordMailMessage("");
    setPasswordMailError("");
    try {
      const payload = await apiFetch(`/admin/users/${ownerId}/send-password`, {
        method: "POST",
      });
      setPasswordMailMessage(
        payload.message || "Contraseña enviada por correo.",
      );
    } catch (sendError) {
      setPasswordMailError(
        sendError.message || "No se pudo enviar la contraseña por correo.",
      );
    } finally {
      setSendingPasswordId("");
    }
  };

  const openBusinessEmail = (business) => {
    setDetailsBusiness(null);
    setMetricsBusiness(null);
    setEmailBusiness(business);
    setEmailSubject(defaultBusinessEmailSubject(business));
    setEmailMessage(defaultBusinessEmailMessage(business));
    setEmailError("");
    setEmailSuccess("");
  };

  const closeBusinessEmail = () => {
    if (emailSending) return;
    setEmailBusiness(null);
    setEmailError("");
    setEmailSuccess("");
  };

  const sendBusinessEmail = async (event) => {
    event.preventDefault();
    if (!emailBusiness) return;
    setEmailError("");
    setEmailSuccess("");
    if (!emailMessage.trim()) {
      setEmailError("Escribe el mensaje que deseas enviar al negocio.");
      return;
    }
    setEmailSending(true);
    try {
      const payload = await apiFetch(
        `/admin/businesses/${emailBusiness._id}/send-email`,
        {
          method: "POST",
          body: JSON.stringify({
            subject: emailSubject.trim(),
            message: emailMessage.trim(),
          }),
        },
      );
      setEmailSuccess(payload.message || "Correo enviado al negocio.");
    } catch (sendError) {
      setEmailError(
        sendError.message || "No se pudo enviar el correo al negocio.",
      );
    } finally {
      setEmailSending(false);
    }
  };

  const confirmDeleteBusiness = async (event) => {
    event.preventDefault();
    if (!deleteBusiness) return;
    setDeleteError("");
    if (
      deleteConfirm.trim().toLowerCase() !==
      deleteBusiness.name.trim().toLowerCase()
    ) {
      setDeleteError("Escribe el nombre exacto del negocio.");
      return;
    }

    setDeleting(true);
    try {
      const payload = await apiFetch(
        `/admin/businesses/${deleteBusiness._id}`,
        {
          method: "DELETE",
          body: JSON.stringify({ confirm: deleteConfirm.trim() }),
        },
      );
      setDeleteSummary(payload);
      await mutate("/admin/businesses");
      await mutate("/admin/stats");
      await mutate("/admin/users");
      await mutate("/admin/requests?status=pending");
      await mutate("/admin/requests?status=approved");
    } catch (deleteFailure) {
      setDeleteError(
        deleteFailure.message || "No se pudo borrar el negocio.",
      );
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div>
      <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-accent">
        Control de la plataforma
      </p>
      <h1 className="mt-2 font-display text-[38px] leading-none tracking-[-0.045em] text-ink">
        Negocios
      </h1>
      <p className="mt-2 max-w-2xl text-sm leading-6 text-muted">
        Administra el estado, la verificación, el acceso y las utilidades
        premium de cada establecimiento.
      </p>

      <SectionTitle
        title="Establecimientos"
        description={`${filteredBusinesses.length} de ${businesses.length} registrados`}
      />

      {error ? (
        <div className="rounded-[24px] bg-accent-tint p-4 text-sm text-accent">
          {error.message}
        </div>
      ) : null}
      {updateError ? (
        <div
          role="alert"
          className="mt-3 rounded-[24px] bg-accent-tint p-4 text-sm font-semibold text-accent"
        >
          {updateError}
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
              className="px-1 text-lg leading-none text-muted hover:text-ink"
              aria-label="Limpiar búsqueda"
            >
              ×
            </button>
          ) : null}
        </label>

        <div className="no-scrollbar flex gap-2 overflow-x-auto pb-1">
          {statusFilters.map((filter) => (
            <button
              key={filter.id}
              type="button"
              onClick={() => setStatus(filter.id)}
              aria-pressed={status === filter.id}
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

      <div className="grid gap-3 lg:grid-cols-2">
        {filteredBusinesses.map((business) => (
          <article
            key={business._id}
            className="rounded-[24px] border border-line/70 bg-white/70 p-4 shadow-sm"
          >
            <div className="flex items-start gap-3">
              <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-accent-tint text-[26px]">
                {business.emoji || "🍽️"}
              </span>
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-1.5">
                  <h2 className="text-sm font-semibold text-ink">
                    {business.name}
                  </h2>
                  {business.isVerified ? (
                    <BadgeCheck className="h-4 w-4 text-open" />
                  ) : null}
                  {business.premiumPlan === "premium" ? (
                    <Pill tone="amber">
                      <Crown className="mr-1 h-3 w-3" />
                      Premium
                    </Pill>
                  ) : null}
                </div>
                <p className="mt-1 flex items-center gap-1 text-xs text-muted">
                  <MapPin className="h-3.5 w-3.5" />
                  {business.category} · {[
                    business.municipality,
                    business.parish,
                    business.sector,
                  ].filter(Boolean).join(" · ") || business.zone}
                </p>
                <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-muted">
                  <span className="inline-flex min-w-0 items-center gap-1">
                    <UserRound className="h-3.5 w-3.5 shrink-0 text-accent" />
                    <span className="truncate">
                      {business.owner?.name || "Sin propietario asignado"}
                    </span>
                  </span>
                  {business.owner?.email ? (
                    <span className="inline-flex min-w-0 items-center gap-1">
                      <Mail className="h-3.5 w-3.5 shrink-0" />
                      <span className="truncate">{business.owner.email}</span>
                    </span>
                  ) : null}
                  <span className="inline-flex items-center gap-1">
                    <CalendarDays className="h-3.5 w-3.5 shrink-0" />
                    Registrado{" "}
                    {formatMetricDate(
                      business.registration?.createdAt || business.createdAt,
                    )}
                  </span>
                </div>
              </div>
              <div className="flex shrink-0 flex-col items-end gap-1">
                <Pill tone={statusTone(business.status)}>
                  {statusLabel(business.status)}
                </Pill>
                <Pill
                  tone={
                    business.hasPhysicalLocation === false ? "amber" : "beige"
                  }
                >
                  {business.hasPhysicalLocation === false
                    ? "Solo delivery"
                    : "Local físico"}
                </Pill>
              </div>
            </div>

            <div className="mt-3 flex items-center justify-between rounded-2xl bg-soft px-3 py-2.5">
              <span className="inline-flex items-center gap-1 text-sm font-semibold text-ink">
                <Star className="h-4 w-4 fill-mustard text-mustard" />
                {business.score ?? "—"}
              </span>
              <span className="text-[11px] text-muted">
                {business.ratingsCount || 0} calificaciones ·{" "}
                {business.activeProducts || 0} platos
              </span>
            </div>

            <div className="mt-3 flex flex-wrap gap-2">
              {business.status === "approved" ? (
                <Button
                  type="button"
                  variant="danger"
                  disabled={updatingId === business._id}
                  onClick={() =>
                    runBusinessUpdate(business, { status: "suspended" })
                  }
                >
                  {updatingId === business._id ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      Guardando…
                    </>
                  ) : (
                    "Suspender"
                  )}
                </Button>
              ) : (
                <Button
                  type="button"
                  disabled={updatingId === business._id}
                  onClick={() =>
                    runBusinessUpdate(business, { status: "approved" })
                  }
                >
                  {updatingId === business._id ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      Guardando…
                    </>
                  ) : (
                    "Aprobar"
                  )}
                </Button>
              )}
              <Button
                type="button"
                variant="secondary"
                disabled={updatingId === business._id}
                onClick={() =>
                  runBusinessUpdate(business, {
                    isVerified: !business.isVerified,
                  })
                }
              >
                {business.isVerified ? "Quitar verificación" : "Verificar"}
              </Button>
              <Button
                type="button"
                variant="outline"
                onClick={() => {
                  setMetricsRange(30);
                  setDetailsBusiness(null);
                  setMetricsBusiness(business);
                }}
              >
                <Eye className="h-4 w-4" aria-hidden="true" />
                Ver métricas
              </Button>
              <Button
                type="button"
                variant="outline"
                onClick={() => {
                  setMetricsBusiness(null);
                  setDetailsBusiness(business);
                  setPasswordMailMessage("");
                  setPasswordMailError("");
                }}
              >
                <ClipboardList className="h-4 w-4" aria-hidden="true" />
                Ver detalles
              </Button>
              {business.owner?.id ? (
                <Button
                  type="button"
                  variant="outline"
                  disabled={sendingPasswordId === business.owner.id}
                  onClick={() => sendOwnerPassword(business)}
                >
                  <KeyRound className="h-4 w-4" aria-hidden="true" />
                  {sendingPasswordId === business.owner.id
                    ? "Enviando…"
                    : "Enviar contraseña"}
                </Button>
              ) : null}
              {business.owner?.id &&
              passwordMailTargetId === business.owner.id &&
              passwordMailMessage ? (
                <p className="w-full rounded-2xl bg-green-tint p-3 text-xs font-semibold leading-5 text-open">
                  {passwordMailMessage}
                </p>
              ) : null}
              {business.owner?.id &&
              passwordMailTargetId === business.owner.id &&
              passwordMailError ? (
                <p className="w-full rounded-2xl bg-accent-tint p-3 text-xs font-semibold leading-5 text-accent">
                  {passwordMailError}
                </p>
              ) : null}
              <Button
                type="button"
                variant="outline"
                disabled={updatingId === business._id}
                onClick={() =>
                  runBusinessUpdate(business, {
                    premiumPlan:
                      business.premiumPlan === "premium" ? "none" : "premium",
                    premiumUntil:
                      business.premiumPlan === "premium"
                        ? null
                        : new Date(
                            new Date().setMonth(new Date().getMonth() + 6),
                          ).toISOString(),
                  })
                }
              >
                {business.premiumPlan === "premium"
                  ? "Quitar premium"
                  : "Dar premium"}
              </Button>
            </div>
            {updatingId === business._id ? (
              <p className="mt-2 inline-flex items-center gap-1.5 text-[11px] font-semibold text-accent">
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                Guardando cambios del negocio…
              </p>
            ) : null}

            {business.recognition?.status ? (
              <p className="mt-3 rounded-2xl bg-amber-tint p-3 text-[11px] leading-5 text-[#6a4700]">
                🏅 Top {business.recognition.position} en{" "}
                {business.recognition.category} ·{" "}
                {business.recognition.productName}
              </p>
            ) : null}

            <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-line bg-white px-3 py-2.5">
              <div className="min-w-0">
                <p className="text-xs font-semibold text-ink">
                  Publicidad en promociones
                </p>
                <p className="text-[10px] leading-4 text-muted">
                  Aparece en “Promociones destacadas”. El orden es aleatorio.
                </p>
              </div>
              <select
                value={business.featuredAd?.isActive ? "mostrar" : ""}
                disabled={updatingId === business._id}
                onChange={(event) => {
                  const value = event.target.value;
                  runBusinessUpdate(business, {
                    featuredAd: {
                      isActive: value === "mostrar",
                      position: business.featuredAd?.position || 1,
                    },
                  });
                }}
                aria-label={`Publicidad de ${business.name} en promociones destacadas`}
                className="min-h-9 shrink-0 rounded-full border border-line bg-white px-3 text-xs font-semibold text-ink outline-none focus:border-accent/60 disabled:opacity-60"
              >
                <option value="">No mostrar</option>
                <option value="mostrar">Mostrar</option>
              </select>
            </div>
          </article>
        ))}
      </div>

      {!filteredBusinesses.length && !error ? (
        <div className="rounded-[24px] bg-soft p-6 text-center text-sm text-muted">
          {businesses.length
            ? "No hay negocios que coincidan con el filtro."
            : "No hay negocios registrados."}
        </div>
      ) : null}

      <div className="mt-5 flex items-center gap-2 rounded-[24px] bg-white p-4 text-xs text-muted shadow-sm">
        <Store className="h-4 w-4 text-accent" />
        La verificación confirma los datos del local; no modifica su puntuación
        ni su posición en los rankings.
      </div>

      {detailsBusiness ? (
        <Modal
          title={`Detalles de ${detailsBusiness.name}`}
          description="Propietario, datos de registro y contacto del negocio."
          onClose={() => setDetailsBusiness(null)}
          size="wide"
        >
          <div className="space-y-4">
            <div className="flex flex-wrap gap-2">
              <Pill tone={statusTone(detailsBusiness.status)}>
                {statusLabel(detailsBusiness.status)}
              </Pill>
              {detailsBusiness.isVerified ? (
                <Pill tone="open">Verificado</Pill>
              ) : (
                <Pill tone="beige">Sin verificar</Pill>
              )}
              {detailsBusiness.premiumPlan === "premium" ? (
                <Pill tone="amber">
                  <Crown className="mr-1 h-3 w-3" />
                  Premium
                </Pill>
              ) : null}
            </div>

            <section className="rounded-2xl border border-line bg-white p-4">
              <div className="flex items-center gap-2">
                <UserRound className="h-4 w-4 text-accent" />
                <h3 className="text-sm font-semibold text-ink">
                  Propietario / cuenta
                </h3>
              </div>
              {detailsBusiness.owner ? (
                <div className="mt-3 grid gap-3 sm:grid-cols-2">
                  <DetailRow
                    label="Nombre"
                    value={detailsBusiness.owner.name}
                  />
                  <DetailRow
                    label="Correo"
                    value={detailsBusiness.owner.email}
                  />
                  <DetailRow
                    label="Cédula"
                    value={
                      detailsBusiness.owner.cedula ||
                      detailsBusiness.ownerCedula ||
                      "No registrada"
                    }
                  />
                  <DetailRow
                    label="Estado de la cuenta"
                    value={accountStatusLabel(detailsBusiness.owner.status)}
                  />
                  <DetailRow
                    label="Cuenta creada"
                    value={formatDateTime(detailsBusiness.owner.createdAt)}
                  />
                  <DetailRow
                    label="Último acceso"
                    value={formatDateTime(detailsBusiness.owner.lastLoginAt)}
                  />
                </div>
              ) : (
                <p className="mt-2 text-xs text-muted">
                  Este negocio no tiene un usuario propietario asignado.
                </p>
              )}
            </section>

            <section className="rounded-2xl border border-line bg-white p-4">
              <div className="flex items-center gap-2">
                <Store className="h-4 w-4 text-accent" />
                <h3 className="text-sm font-semibold text-ink">
                  Datos del negocio
                </h3>
              </div>
              <div className="mt-3 grid gap-3 sm:grid-cols-2">
                <DetailRow label="Categoría" value={detailsBusiness.category} />
                <DetailRow
                  label="Categorías declaradas"
                  value={(detailsBusiness.offeredCategories || [])
                    .map((category) => category.label)
                    .join(" · ")}
                />
                <DetailRow
                  label="Estado"
                  value={statusLabel(detailsBusiness.status)}
                />
                <DetailRow label="Teléfono" value={detailsBusiness.phone} />
                <DetailRow label="WhatsApp" value={detailsBusiness.whatsapp} />
                <DetailRow
                  label="Delivery"
                  value={detailsBusiness.hasDelivery ? "Sí" : "No"}
                />
                <DetailRow
                  label="Horario"
                  value={detailsBusiness.hours || "No indicado"}
                />
                <DetailRow
                  label="Registrado en la plataforma"
                  value={formatDateTime(
                    detailsBusiness.registration?.createdAt ||
                      detailsBusiness.createdAt,
                  )}
                />
                <DetailRow
                  label="Última actualización"
                  value={formatDateTime(detailsBusiness.registration?.updatedAt)}
                />
                <DetailRow
                  className="sm:col-span-2"
                  label="Dirección"
                  value={detailsBusiness.address}
                />
                <DetailRow
                  className="sm:col-span-2"
                  label="Zona"
                  value={
                    [
                      detailsBusiness.municipality,
                      detailsBusiness.parish,
                      detailsBusiness.sector,
                    ]
                      .filter(Boolean)
                      .join(" · ") || detailsBusiness.zone
                  }
                />
                <DetailRow
                  className="sm:col-span-2"
                  label="Coordenadas"
                  value={
                    detailsBusiness.location?.lat != null &&
                    detailsBusiness.location?.lng != null
                      ? `${detailsBusiness.location.lat}, ${detailsBusiness.location.lng}`
                      : "Sin ubicación registrada"
                  }
                />
                <DetailRow
                  className="sm:col-span-2"
                  label="Identificador público"
                  value={detailsBusiness.id}
                />
              </div>
              <div className="mt-3 rounded-2xl border border-line bg-soft p-3">
                <p className="text-[10px] font-semibold uppercase tracking-[0.12em] text-muted">
                  Opciones de validación
                </p>
                <div className="mt-2 space-y-2 text-xs text-ink">
                  <label className="flex items-start gap-2">
                    <input
                      type="checkbox"
                      checked={detailsBusiness.hasPhysicalLocation !== false}
                      onChange={(event) =>
                        updateEstablishmentOptions(detailsBusiness, {
                          hasPhysicalLocation: event.target.checked,
                        })
                      }
                      className="mt-0.5 h-4 w-4 accent-[#c9410f]"
                    />
                    <span>
                      <span className="block font-semibold">
                        Local físico (QR con GPS)
                      </span>
                      <span className="block text-[11px] leading-5 text-muted">
                        Los clientes validan escaneando el QR y compartiendo su
                        ubicación.
                      </span>
                    </span>
                  </label>
                  <label className="flex items-start gap-2">
                    <input
                      type="checkbox"
                      checked={
                        detailsBusiness.hasPhysicalLocation === false ||
                        Boolean(detailsBusiness.hasDelivery)
                      }
                      disabled={detailsBusiness.hasPhysicalLocation === false}
                      onChange={(event) =>
                        updateEstablishmentOptions(detailsBusiness, {
                          hasDelivery: event.target.checked,
                        })
                      }
                      className="mt-0.5 h-4 w-4 accent-[#c9410f]"
                    />
                    <span>
                      <span className="block font-semibold">
                        Delivery (códigos de entrega)
                      </span>
                      <span className="block text-[11px] leading-5 text-muted">
                        El negocio puede generar un código por pedido para
                        validar la visita sin GPS.
                      </span>
                    </span>
                  </label>
                </div>
                <p className="mt-2 text-[11px] leading-5 text-muted">
                  Puedes habilitar ambas opciones si el negocio tiene local
                  físico y también ofrece delivery.
                </p>
              </div>
              {detailsBusiness.description ? (
                <div className="mt-3 rounded-2xl bg-soft p-3">
                  <p className="text-[10px] font-semibold uppercase tracking-[0.12em] text-muted">
                    Descripción
                  </p>
                  <p className="mt-1 text-sm leading-6 text-ink">
                    {detailsBusiness.description}
                  </p>
                </div>
              ) : null}
            </section>

            <section className="rounded-2xl border border-line bg-white p-4">
              <div className="flex items-center gap-2">
                <ClipboardList className="h-4 w-4 text-accent" />
                <h3 className="text-sm font-semibold text-ink">
                  Datos de registro / solicitud
                </h3>
              </div>
              {detailsBusiness.request ? (
                <div className="mt-3 grid gap-3 sm:grid-cols-2">
                  <DetailRow
                    label="Solicitud creada"
                    value={formatDateTime(detailsBusiness.request.createdAt)}
                  />
                  <DetailRow
                    label="Nombre en la solicitud"
                    value={detailsBusiness.request.ownerName}
                  />
                  <DetailRow
                    label="Correo de la solicitud"
                    value={detailsBusiness.request.email}
                  />
                  <DetailRow
                    label="Teléfono de la solicitud"
                    value={detailsBusiness.request.phone}
                  />
                  <DetailRow
                    label="WhatsApp de la solicitud"
                    value={detailsBusiness.request.whatsapp}
                  />
                  <DetailRow
                    label="Términos aceptados"
                    value={formatDateTime(
                      detailsBusiness.request.termsAcceptedAt,
                    )}
                  />
                  <DetailRow
                    label="Revisada"
                    value={formatDateTime(detailsBusiness.request.reviewedAt)}
                  />
                  <DetailRow
                    label="Revisada por"
                    value={detailsBusiness.request.reviewedByName}
                  />
                  <DetailRow
                    className="sm:col-span-2"
                    label="Notas de la solicitud"
                    value={detailsBusiness.request.notes}
                  />
                </div>
              ) : (
                <p className="mt-2 text-xs text-muted">
                  No hay una solicitud aprobada asociada a este negocio.
                </p>
              )}
            </section>

            <div className="flex flex-wrap gap-2">
              {detailsBusiness.owner?.email ? (
                <a
                  href={`mailto:${detailsBusiness.owner.email}`}
                  className="inline-flex min-h-10 items-center gap-2 rounded-full bg-beige px-4 text-sm font-semibold text-ink transition hover:bg-[#ebe0d4]"
                >
                  <Mail className="h-4 w-4" aria-hidden="true" />
                  Enviar correo
                </a>
              ) : null}
              {detailsBusiness.whatsapp ? (
                <a
                  href={`https://wa.me/${String(
                    detailsBusiness.whatsapp,
                  ).replace(/\D/g, "")}`}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex min-h-10 items-center gap-2 rounded-full bg-beige px-4 text-sm font-semibold text-ink transition hover:bg-[#ebe0d4]"
                >
                  <MessageCircle className="h-4 w-4" aria-hidden="true" />
                  WhatsApp
                </a>
              ) : null}
              {detailsBusiness.phone ? (
                <a
                  href={`tel:${detailsBusiness.phone}`}
                  className="inline-flex min-h-10 items-center gap-2 rounded-full bg-beige px-4 text-sm font-semibold text-ink transition hover:bg-[#ebe0d4]"
                >
                  <Phone className="h-4 w-4" aria-hidden="true" />
                  Llamar
                </a>
              ) : null}
              {detailsBusiness.owner?.id ? (
                <Button
                  type="button"
                  variant="outline"
                  disabled={sendingPasswordId === detailsBusiness.owner.id}
                  onClick={() => sendOwnerPassword(detailsBusiness)}
                >
                  <KeyRound className="h-4 w-4" aria-hidden="true" />
                  {sendingPasswordId === detailsBusiness.owner.id
                    ? "Enviando…"
                    : "Enviar contraseña por correo"}
                </Button>
              ) : null}
              {detailsBusiness.owner?.email ? (
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => openBusinessEmail(detailsBusiness)}
                >
                  <Mail className="h-4 w-4" aria-hidden="true" />
                  Enviar correo al negocio
                </Button>
              ) : null}
            </div>
            {passwordMailTargetId === detailsBusiness.owner?.id &&
            passwordMailMessage ? (
              <p className="mt-3 rounded-2xl bg-green-tint p-3 text-xs font-semibold leading-5 text-open">
                {passwordMailMessage}
              </p>
            ) : null}
            {passwordMailTargetId === detailsBusiness.owner?.id &&
            passwordMailError ? (
              <p className="mt-3 rounded-2xl bg-accent-tint p-3 text-xs font-semibold leading-5 text-accent">
                {passwordMailError}
              </p>
            ) : null}

            <div className="rounded-2xl border border-accent/30 bg-accent-tint/40 p-4">
              <div className="flex items-start gap-3">
                <AlertTriangle
                  className="mt-0.5 h-5 w-5 shrink-0 text-accent"
                  aria-hidden="true"
                />
                <div>
                  <p className="text-sm font-semibold text-ink">
                    Zona de peligro
                  </p>
                  <p className="mt-1 text-xs leading-5 text-muted">
                    Elimina el negocio, sus productos, imágenes, votos, cupones
                    y la cuenta de su propietario. Esta acción no se puede
                    deshacer.
                  </p>
                  <Button
                    type="button"
                    variant="danger"
                    className="mt-3"
                    onClick={() => openDeleteBusiness(detailsBusiness)}
                  >
                    <Trash2 className="h-4 w-4" aria-hidden="true" />
                    Borrar negocio
                  </Button>
                </div>
              </div>
            </div>
          </div>
        </Modal>
      ) : null}

      {deleteBusiness ? (
        <Modal
          title={`Borrar ${deleteBusiness.name}`}
          description="Borrado completo e irreversible del negocio."
          onClose={closeDeleteBusiness}
          size="wide"
        >
          {deleteSummary ? (
            <div className="space-y-4">
              <div className="rounded-2xl bg-green-tint p-4">
                <p className="text-sm font-semibold text-ink">
                  {deleteSummary.message}
                </p>
                <div className="mt-2 grid grid-cols-2 gap-1 text-xs leading-5 text-muted">
                  <p>Productos: <strong className="text-ink">{deleteSummary.summary.products}</strong></p>
                  <p>Puntuaciones: <strong className="text-ink">{deleteSummary.summary.ratings}</strong></p>
                  <p>Visitas: <strong className="text-ink">{deleteSummary.summary.visits}</strong></p>
                  <p>Cupones: <strong className="text-ink">{deleteSummary.summary.coupons}</strong></p>
                  <p>Compras de cupones: <strong className="text-ink">{deleteSummary.summary.couponPurchases}</strong></p>
                  <p>Eventos: <strong className="text-ink">{deleteSummary.summary.events}</strong></p>
                  <p>Promociones: <strong className="text-ink">{deleteSummary.summary.promotions}</strong></p>
                  <p>Solicitudes: <strong className="text-ink">{deleteSummary.summary.requests}</strong></p>
                  <p>Cuenta del dueño: <strong className="text-ink">{deleteSummary.summary.ownerAccounts}</strong></p>
                  <p>Snapshots actualizados: <strong className="text-ink">{deleteSummary.summary.rankingSnapshotsUpdated}</strong></p>
                </div>
              </div>
              <Button
                type="button"
                className="w-full"
                onClick={closeDeleteBusiness}
              >
                Entendido
              </Button>
            </div>
          ) : (
            <form onSubmit={confirmDeleteBusiness} className="space-y-4">
              {deletePreviewLoading ? (
                <p className="rounded-2xl bg-soft p-4 text-sm text-muted">
                  Calculando datos a eliminar…
                </p>
              ) : null}
              {deletePreviewError ? (
                <p className="rounded-2xl bg-accent-tint p-4 text-sm font-semibold text-accent">
                  {deletePreviewError}
                </p>
              ) : null}
              {deletePreview ? (
                <div className="rounded-2xl bg-soft p-4 text-xs leading-5 text-muted">
                  <p className="font-semibold text-ink">
                    Se eliminarán definitivamente:
                  </p>
                  <div className="mt-1 grid grid-cols-2 gap-1">
                    <span>Productos: <strong className="text-ink">{deletePreview.counts.products}</strong></span>
                    <span>Puntuaciones: <strong className="text-ink">{deletePreview.counts.ratings}</strong></span>
                    <span>Visitas: <strong className="text-ink">{deletePreview.counts.visits}</strong></span>
                    <span>Cupones: <strong className="text-ink">{deletePreview.counts.coupons}</strong></span>
                    <span>Compras: <strong className="text-ink">{deletePreview.counts.couponPurchases}</strong></span>
                    <span>Eventos: <strong className="text-ink">{deletePreview.counts.events}</strong></span>
                    <span>Promociones: <strong className="text-ink">{deletePreview.counts.promotions}</strong></span>
                    <span>Imágenes: <strong className="text-ink">{deletePreview.counts.images}</strong></span>
                    <span>Cuenta del dueño: <strong className="text-ink">{deletePreview.counts.ownerAccounts}</strong></span>
                  </div>
                </div>
              ) : null}

              <label className="block text-sm font-semibold text-ink">
                Escribe el nombre exacto del negocio para confirmar
                <input
                  value={deleteConfirm}
                  onChange={(event) => {
                    setDeleteConfirm(event.target.value);
                    setDeleteError("");
                  }}
                  placeholder={deleteBusiness.name}
                  className="mt-1.5 w-full rounded-2xl border border-line bg-soft px-4 py-3 text-sm font-normal text-ink outline-none transition placeholder:text-muted focus:border-accent/60 focus:bg-white"
                />
              </label>

              {deleteError ? (
                <p className="rounded-2xl bg-accent-tint p-3 text-sm font-semibold text-accent">
                  {deleteError}
                </p>
              ) : null}

              <div className="flex gap-2">
                <Button
                  type="button"
                  variant="secondary"
                  onClick={closeDeleteBusiness}
                  disabled={deleting}
                >
                  Cancelar
                </Button>
                <Button
                  type="submit"
                  variant="danger"
                  className="flex-1"
                  disabled={
                    deleting ||
                    deleteConfirm.trim().toLowerCase() !==
                      deleteBusiness.name.trim().toLowerCase()
                  }
                >
                  {deleting ? "Borrando…" : "Borrar definitivamente"}
                </Button>
              </div>
            </form>
          )}
        </Modal>
      ) : null}

      {metricsBusiness ? (
        <Modal
          title={`Métricas de ${metricsBusiness.name}`}
          description="Actividad registrada desde la web de clientes."
          onClose={() => setMetricsBusiness(null)}
          size="wide"
        >
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap gap-2">
                <Pill
                  tone={
                    metricsBusiness.premiumPlan === "premium"
                      ? "amber"
                      : "beige"
                  }
                >
                  {metricsBusiness.premiumPlan === "premium" ? (
                    <Crown className="mr-1 h-3 w-3" />
                  ) : null}
                  {metricsBusiness.premiumPlan === "premium"
                    ? "Premium"
                    : "Sin premium"}
                </Pill>
                <Pill tone={statusTone(metricsBusiness.status)}>
                  {statusLabel(metricsBusiness.status)}
                </Pill>
              </div>

              <select
                value={metricsRange}
                onChange={(event) => setMetricsRange(Number(event.target.value))}
                aria-label="Periodo de las métricas"
                className="min-h-10 rounded-full border border-line bg-white px-3 text-xs font-semibold text-ink outline-none focus:border-accent/60"
              >
                <option value={7}>Últimos 7 días</option>
                <option value={30}>Últimos 30 días</option>
                <option value={90}>Últimos 90 días</option>
              </select>
            </div>

            {metricsLoading ? (
              <div className="rounded-2xl bg-soft p-6 text-center text-sm text-muted">
                Cargando métricas…
              </div>
            ) : metricsError ? (
              <div className="rounded-2xl bg-accent-tint p-4 text-sm text-accent">
                {metricsError.message}
              </div>
            ) : metricsData ? (
              <>
                <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                  <MetricCard
                    icon={Phone}
                    label="Llamadas"
                    value={metricsData.totals?.call}
                  />
                  <MetricCard
                    icon={MessageCircle}
                    label="Clics a WhatsApp"
                    value={metricsData.totals?.whatsapp}
                  />
                  <MetricCard
                    icon={Navigation}
                    label="Cómo llegar"
                    value={metricsData.totals?.directions}
                  />
                  <MetricCard
                    icon={UtensilsCrossed}
                    label="Vistas al menú"
                    value={metricsData.totals?.menu_view}
                  />
                  <MetricCard
                    icon={Share2}
                    label="Negocio compartido"
                    value={metricsData.totals?.business_share}
                  />
                  <MetricCard
                    icon={Share2}
                    label="Platos compartidos"
                    value={metricsData.totals?.dish_share}
                  />
                </div>

                <div className="rounded-2xl bg-soft p-4 text-xs leading-5 text-muted">
                  <p>
                    <span className="font-semibold text-ink">
                      {metricsData.uniqueUsers ?? 0}
                    </span>{" "}
                    usuarios registrados y{" "}
                    <span className="font-semibold text-ink">
                      {metricsData.uniqueDevices ?? 0}
                    </span>{" "}
                    dispositivos únicos realizaron estas acciones.
                  </p>
                </div>

                <div className="rounded-2xl border border-dashed border-accent/30 bg-accent-tint/40 p-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="text-sm font-semibold text-ink">
                      Base de métricas premium
                    </p>
                    <Pill tone="beige">Solo admin</Pill>
                  </div>
                  <p className="mt-1 text-[11px] leading-5 text-muted">
                    Se usarán cuando se activen los beneficios premium. Por
                    ahora solo se muestran en administración.
                  </p>
                  <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-3">
                    <MetricCard
                      icon={Eye}
                      label="Visitas registradas"
                      value={metricsData.premium?.visits}
                    />
                    <MetricCard
                      icon={Star}
                      label="Votos de platos"
                      value={metricsData.premium?.votes}
                    />
                    <MetricCard
                      icon={Heart}
                      label="Favoritos"
                      value={metricsData.premium?.favorites}
                    />
                    <MetricCard
                      icon={Gift}
                      label="Cupones adquiridos"
                      value={metricsData.premium?.couponsAcquired}
                    />
                    <MetricCard
                      icon={Ticket}
                      label="Canjes usados"
                      value={metricsData.premium?.couponsRedeemed}
                    />
                  </div>
                </div>

                <div>
                  <p className="text-sm font-semibold text-ink">
                    Platos más compartidos
                  </p>
                  {metricsData.topSharedDishes?.length ? (
                    <div className="mt-2 overflow-hidden rounded-2xl border border-line bg-white">
                      {metricsData.topSharedDishes.map((dish, index) => (
                        <div
                          key={dish.productId}
                          className={`flex items-center gap-3 px-3 py-2.5 ${
                            index > 0 ? "border-t border-line" : ""
                          }`}
                        >
                          <span className="text-xl">{dish.emoji}</span>
                          <span className="min-w-0 flex-1 truncate text-sm text-ink">
                            {dish.name}
                          </span>
                          <span className="text-xs font-semibold text-muted">
                            {dish.shares}
                          </span>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className="mt-2 text-xs text-muted">
                      Aún no hay platos compartidos en este periodo.
                    </p>
                  )}
                </div>

                <div>
                  <div className="flex items-center gap-2">
                    <MessageSquare
                      className="h-4 w-4 text-accent"
                      aria-hidden="true"
                    />
                    <p className="text-sm font-semibold text-ink">
                      Comentarios y sugerencias
                    </p>
                  </div>
                  <p className="mt-1 text-[11px] leading-5 text-muted">
                    Solo visibles para administración. El negocio los verá al
                    activar premium.
                  </p>
                  {metricsData.comments?.length ? (
                    <div className="mt-2 grid gap-2">
                      {metricsData.comments.map((comment) => (
                        <div
                          key={comment.id}
                          className="rounded-2xl border border-line bg-white p-3"
                        >
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <p className="text-xs font-semibold text-ink">
                              {comment.productEmoji} {comment.productName}
                            </p>
                            <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-muted">
                              <Star className="h-3 w-3 fill-mustard text-mustard" />
                              {comment.score}/5
                            </span>
                          </div>
                          <p className="mt-1 text-xs leading-5 text-ink">
                            “{comment.comment}”
                          </p>
                          <p className="mt-1 text-[10px] text-muted">
                            {comment.userName} ·{" "}
                            {formatMetricDate(comment.createdAt)}
                          </p>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className="mt-2 text-xs text-muted">
                      Aún no hay comentarios en este negocio.
                    </p>
                  )}
                </div>

                <p className="text-[11px] leading-5 text-muted">
                  Estas métricas son visibles solo desde el panel de
                  administración.
                </p>
              </>
            ) : null}
          </div>
        </Modal>
      ) : null}

      {emailBusiness ? (
        <Modal
          title={`Enviar correo a ${emailBusiness.name}`}
          description={`Destinatario: ${emailBusiness.owner?.email || "Sin correo registrado"}`}
          onClose={closeBusinessEmail}
          size="wide"
        >
          {emailSuccess ? (
            <div className="space-y-4">
              <div className="rounded-2xl bg-green-tint p-4 text-sm font-semibold leading-6 text-open">
                {emailSuccess}
              </div>
              <Button
                type="button"
                className="w-full"
                onClick={closeBusinessEmail}
              >
                Entendido
              </Button>
            </div>
          ) : (
            <form onSubmit={sendBusinessEmail} className="space-y-4">
              <label className="block text-sm font-semibold text-ink">
                Asunto
                <input
                  value={emailSubject}
                  onChange={(event) => setEmailSubject(event.target.value)}
                  className="mt-1.5 w-full rounded-2xl border border-line bg-soft px-4 py-3 text-sm font-normal text-ink outline-none transition placeholder:text-muted focus:border-accent/60 focus:bg-white"
                />
              </label>
              <label className="block text-sm font-semibold text-ink">
                Mensaje
                <textarea
                  value={emailMessage}
                  onChange={(event) => setEmailMessage(event.target.value)}
                  rows={14}
                  className="mt-1.5 w-full resize-y rounded-2xl border border-line bg-soft px-4 py-3 text-sm font-normal leading-6 text-ink outline-none transition placeholder:text-muted focus:border-accent/60 focus:bg-white"
                />
              </label>
              <p className="text-[11px] leading-5 text-muted">
                Esta es una plantilla editable. Puedes ajustar el asunto y el
                mensaje antes de enviarlo al correo del propietario.
              </p>

              {emailError ? (
                <p className="rounded-2xl bg-accent-tint p-3 text-sm font-semibold text-accent">
                  {emailError}
                </p>
              ) : null}

              <div className="flex gap-2">
                <Button
                  type="button"
                  variant="secondary"
                  onClick={closeBusinessEmail}
                  disabled={emailSending}
                >
                  Cancelar
                </Button>
                <Button
                  type="submit"
                  className="flex-1"
                  disabled={emailSending || !emailMessage.trim()}
                >
                  <Mail className="h-4 w-4" aria-hidden="true" />
                  {emailSending ? "Enviando…" : "Enviar correo"}
                </Button>
              </div>
            </form>
          )}
        </Modal>
      ) : null}
    </div>
  );
}
