"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import useSWR, { useSWRConfig } from "swr";
import {
  ArrowLeft,
  BadgeCheck,
  CalendarDays,
  ClipboardList,
  Crown,
  Gift,
  Heart,
  ImageIcon,
  KeyRound,
  Loader2,
  Mail,
  MapPin,
  Maximize2,
  Megaphone,
  MessageCircle,
  MessageSquare,
  Phone,
  RefreshCw,
  Star,
  Store,
  Trash2,
  UserRound,
  UtensilsCrossed,
} from "lucide-react";
import { apiFetch } from "@/lib/api";
import { paymentMethodLabel } from "@/lib/payment-methods";
import { Button, ErrorNotice, Modal, Pill, SectionTitle } from "@/components/ui";

const statusLabels = {
  approved: "Aprobado",
  pending: "Pendiente",
  suspended: "Suspendido",
  rejected: "Rechazado",
};

function statusTone(status) {
  if (status === "approved") return "open";
  if (status === "suspended" || status === "rejected") return "red";
  return "amber";
}

function formatDateTime(value) {
  if (!value) return "Sin registro";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "Sin registro";
  return new Intl.DateTimeFormat("es-VE", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(date);
}

function defaultEmailSubject(business) {
  return `Datos pendientes para verificar ${business.name} en comidasTop`;
}

function defaultEmailMessage(business) {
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

function DetailItem({ label, value, className = "" }) {
  return (
    <div className={className}>
      <p className="text-[10px] font-semibold uppercase tracking-[0.12em] text-muted">
        {label}
      </p>
      <p className="mt-0.5 break-words text-sm text-ink">{value || "—"}</p>
    </div>
  );
}

export default function BusinessDetailClient({ businessId }) {
  const { mutate } = useSWRConfig();
  const {
    data: detailData,
    error: detailError,
    isLoading: detailLoading,
    mutate: mutateDetail,
  } = useSWR(`/admin/businesses/${businessId}`, apiFetch);
  const [range, setRange] = useState(30);
  const {
    data: metricsData,
    error: metricsError,
    isLoading: metricsLoading,
  } = useSWR(
    `/admin/businesses/${businessId}/metrics?range=${range}`,
    apiFetch,
  );

  const business = detailData?.business || null;
  const products = detailData?.products || [];
  const images = detailData?.images || [];
  const categories = detailData?.categories || [];
  const activity = detailData?.activity || {};
  const categoryMap = new Map(
    categories.map((category) => [category.key || category.id, category.label || category.name]),
  );

  const [actionLoading, setActionLoading] = useState("");
  const [actionError, setActionError] = useState("");
  const [passwordMessage, setPasswordMessage] = useState("");
  const [passwordError, setPasswordError] = useState("");
  const [welcomeMessage, setWelcomeMessage] = useState("");
  const [welcomeError, setWelcomeError] = useState("");
  const [emailOpen, setEmailOpen] = useState(false);
  const [emailSubject, setEmailSubject] = useState("");
  const [emailMessage, setEmailMessage] = useState("");
  const [emailSending, setEmailSending] = useState(false);
  const [emailError, setEmailError] = useState("");
  const [emailSuccess, setEmailSuccess] = useState("");
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [deletePreview, setDeletePreview] = useState(null);
  const [deletePreviewLoading, setDeletePreviewLoading] = useState(false);
  const [deletePreviewError, setDeletePreviewError] = useState("");
  const [deleteConfirm, setDeleteConfirm] = useState("");
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState("");
  const [deleteSummary, setDeleteSummary] = useState(null);
  const [imagePreview, setImagePreview] = useState(null);

  if (detailLoading && !business) {
    return (
      <div className="rounded-[24px] bg-soft p-8 text-center text-sm text-muted">
        Cargando negocio…
      </div>
    );
  }

  if (!business) {
    return (
      <div>
        <Link
          href="/negocios"
          className="mb-4 inline-flex min-h-10 items-center gap-2 rounded-full px-3 text-sm font-semibold text-ink hover:text-accent"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          Volver a negocios
        </Link>
        <ErrorNotice
          error={detailError || new Error("No se encontró el negocio.")}
        />
      </div>
    );
  }

  const refreshAll = async () => {
    await mutateDetail();
    await mutate("/admin/businesses");
    await mutate("/admin/stats");
  };

  const runUpdate = async (changes, key = "update") => {
    if (actionLoading) return;
    setActionLoading(key);
    setActionError("");
    try {
      await apiFetch(`/admin/businesses/${business._id}`, {
        method: "PATCH",
        body: JSON.stringify(changes),
      });
      await refreshAll();
    } catch (error) {
      setActionError(error.message || "No se pudo actualizar el negocio.");
    } finally {
      setActionLoading("");
    }
  };

  const updateOptions = (changes) => {
    const hasPhysicalLocation =
      changes.hasPhysicalLocation ?? business.hasPhysicalLocation !== false;
    const hasDelivery = hasPhysicalLocation
      ? (changes.hasDelivery ?? Boolean(business.hasDelivery))
      : true;
    runUpdate({ hasPhysicalLocation, hasDelivery }, "options");
  };

  const sendPasswordEmail = async () => {
    if (!business.owner?.id || actionLoading) return;
    setActionLoading("password");
    setPasswordMessage("");
    setPasswordError("");
    try {
      const payload = await apiFetch(
        `/admin/users/${business.owner.id}/send-password`,
        { method: "POST" },
      );
      setPasswordMessage(payload.message || "Contraseña enviada por correo.");
    } catch (error) {
      setPasswordError(
        error.message || "No se pudo enviar la contraseña por correo.",
      );
    } finally {
      setActionLoading("");
    }
  };

  const sendWelcomeEmail = async () => {
    if (actionLoading) return;
    setActionLoading("welcome");
    setWelcomeMessage("");
    setWelcomeError("");
    try {
      const payload = await apiFetch(
        `/admin/businesses/${business._id}/send-welcome`,
        { method: "POST" },
      );
      setWelcomeMessage(
        payload.message || "Correo de bienvenida enviado.",
      );
    } catch (error) {
      setWelcomeError(
        error.message || "No se pudo enviar el correo de bienvenida.",
      );
    } finally {
      setActionLoading("");
    }
  };

  const openEmail = () => {
    setEmailOpen(true);
    setEmailSubject(defaultEmailSubject(business));
    setEmailMessage(defaultEmailMessage(business));
    setEmailError("");
    setEmailSuccess("");
  };

  const closeEmail = () => {
    if (emailSending) return;
    setEmailOpen(false);
    setEmailError("");
    setEmailSuccess("");
  };

  const sendBusinessEmail = async (event) => {
    event.preventDefault();
    setEmailError("");
    setEmailSuccess("");
    if (!emailMessage.trim()) {
      setEmailError("Escribe el mensaje que deseas enviar al negocio.");
      return;
    }
    setEmailSending(true);
    try {
      const payload = await apiFetch(
        `/admin/businesses/${business._id}/send-email`,
        {
          method: "POST",
          body: JSON.stringify({
            subject: emailSubject.trim(),
            message: emailMessage.trim(),
          }),
        },
      );
      setEmailSuccess(payload.message || "Correo enviado al negocio.");
    } catch (error) {
      setEmailError(
        error.message || "No se pudo enviar el correo al negocio.",
      );
    } finally {
      setEmailSending(false);
    }
  };

  const openDelete = async () => {
    setDeleteOpen(true);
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
    } catch (error) {
      setDeletePreviewError(
        error.message || "No se pudo calcular el borrado.",
      );
    } finally {
      setDeletePreviewLoading(false);
    }
  };

  const closeDelete = () => {
    if (deleting) return;
    setDeleteOpen(false);
  };

  const confirmDelete = async (event) => {
    event.preventDefault();
    setDeleteError("");
    if (
      deleteConfirm.trim().toLowerCase() !==
      business.name.trim().toLowerCase()
    ) {
      setDeleteError("Escribe el nombre exacto del negocio.");
      return;
    }
    setDeleting(true);
    try {
      const payload = await apiFetch(`/admin/businesses/${business._id}`, {
        method: "DELETE",
        body: JSON.stringify({ confirm: deleteConfirm.trim() }),
      });
      setDeleteSummary(payload);
      await mutate("/admin/businesses");
      await mutate("/admin/stats");
      await mutate("/admin/users");
    } catch (error) {
      setDeleteError(error.message || "No se pudo borrar el negocio.");
    } finally {
      setDeleting(false);
    }
  };

  const logo = business.logoImageUrl || business.logoImage;
  const cover = business.coverImageUrl || business.coverImage;
  const metrics = metricsData || null;

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          href="/negocios"
          className="inline-flex min-h-10 items-center gap-2 rounded-full px-3 text-sm font-semibold text-ink hover:text-accent"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          Volver a negocios
        </Link>
        <Button
          type="button"
          variant="secondary"
          onClick={() => mutateDetail()}
        >
          <RefreshCw className="h-4 w-4" aria-hidden="true" />
          Actualizar
        </Button>
      </div>

      <section className="relative mt-4 overflow-hidden rounded-[28px] border border-line/70 bg-white shadow-sm">
        <div className="relative h-44 bg-accent-tint sm:h-56">
          {cover ? (
            <Image
              src={cover}
              alt={`Portada de ${business.name}`}
              fill
              unoptimized
              sizes="(max-width: 1024px) 100vw, 1100px"
              className="object-cover"
            />
          ) : (
            <div className="flex h-full items-center justify-center text-6xl">
              {business.emoji || "🍽️"}
            </div>
          )}
        </div>
        <div className="relative -mt-12 px-4 pb-5 sm:px-6">
          <span className="relative flex h-24 w-24 items-center justify-center overflow-hidden rounded-full border-4 border-white bg-white text-3xl shadow-md">
            {logo ? (
              <Image
                src={logo}
                alt={`Logo de ${business.name}`}
                fill
                unoptimized
                sizes="96px"
                className="object-cover"
              />
            ) : (
              business.emoji || "🍽️"
            )}
          </span>
          <div className="mt-3 flex flex-wrap items-start justify-between gap-3">
            <div>
              <h1 className="font-display text-[34px] leading-none tracking-[-0.045em] text-ink">
                {business.name}
              </h1>
              <p className="mt-2 text-sm text-muted">
                {business.category} ·{" "}
                {[
                  business.municipality,
                  business.parish,
                  business.sector,
                ]
                  .filter(Boolean)
                  .join(" · ") ||
                  business.zone ||
                  "Sin zona"}
              </p>
              <div className="mt-2 flex flex-wrap gap-2">
                <Pill tone={statusTone(business.status)}>
                  {statusLabels[business.status] || business.status}
                </Pill>
                {business.isVerified ? (
                  <Pill tone="open">
                    <BadgeCheck className="mr-1 h-3.5 w-3.5" />
                    Verificado
                  </Pill>
                ) : (
                  <Pill tone="beige">Sin verificar</Pill>
                )}
                <Pill tone={business.isOpen ? "open" : "dark"}>
                  {business.isOpen ? "Abierto" : "Cerrado"}
                </Pill>
                {business.premiumPlan === "premium" ? (
                  <Pill tone="amber">
                    <Crown className="mr-1 h-3 w-3" />
                    Premium
                  </Pill>
                ) : null}
              </div>
            </div>
            <div className="rounded-2xl bg-soft px-4 py-3 text-sm">
              <span className="inline-flex items-center gap-1 font-semibold text-ink">
                <Star className="h-4 w-4 fill-mustard text-mustard" />
                {business.score ?? "—"}
              </span>
              <p className="mt-1 text-[11px] text-muted">
                {business.ratingsCount || 0} calificaciones ·{" "}
                {business.activeProducts || 0} platos activos
              </p>
            </div>
          </div>
        </div>
      </section>

      <div className="mt-4 flex flex-wrap gap-2">
        {business.status === "approved" ? (
          <Button
            type="button"
            variant="danger"
            disabled={Boolean(actionLoading)}
            onClick={() => runUpdate({ status: "suspended" }, "status")}
          >
            {actionLoading === "status" ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : null}
            Suspender
          </Button>
        ) : (
          <Button
            type="button"
            disabled={Boolean(actionLoading)}
            onClick={() => runUpdate({ status: "approved" }, "status")}
          >
            {actionLoading === "status" ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : null}
            Aprobar
          </Button>
        )}
        <Button
          type="button"
          variant="secondary"
          disabled={Boolean(actionLoading)}
          onClick={() =>
            runUpdate({ isVerified: !business.isVerified }, "verify")
          }
        >
          {business.isVerified ? "Quitar verificación" : "Verificar"}
        </Button>
        <Button
          type="button"
          variant="outline"
          disabled={Boolean(actionLoading)}
          onClick={() =>
            runUpdate(
              {
                premiumPlan:
                  business.premiumPlan === "premium" ? "none" : "premium",
                premiumUntil:
                  business.premiumPlan === "premium"
                    ? null
                    : new Date(
                        new Date().setMonth(new Date().getMonth() + 6),
                      ).toISOString(),
              },
              "premium",
            )
          }
        >
          {business.premiumPlan === "premium"
            ? "Quitar premium"
            : "Dar premium"}
        </Button>
        <Button
          type="button"
          variant="outline"
          disabled={Boolean(actionLoading)}
          onClick={() =>
            runUpdate(
              {
                featuredAd: {
                  isActive: !business.featuredAd?.isActive,
                  position: business.featuredAd?.position || 1,
                },
              },
              "featured",
            )
          }
        >
          <Megaphone className="h-4 w-4" aria-hidden="true" />
          {actionLoading === "featured"
            ? "Guardando…"
            : business.featuredAd?.isActive
              ? "Quitar de publicidad"
              : "Mostrar en publicidad"}
        </Button>
        {business.owner?.id ? (
          <Button
            type="button"
            variant="outline"
            disabled={Boolean(actionLoading)}
            onClick={sendPasswordEmail}
          >
            <KeyRound className="h-4 w-4" aria-hidden="true" />
            {actionLoading === "password"
              ? "Enviando…"
              : "Enviar contraseña por correo"}
          </Button>
        ) : null}
        <Button
          type="button"
          variant="outline"
          disabled={Boolean(actionLoading)}
          onClick={sendWelcomeEmail}
        >
          <Gift className="h-4 w-4" aria-hidden="true" />
          {actionLoading === "welcome"
            ? "Enviando…"
            : "Enviar correo de bienvenida"}
        </Button>
        {business.owner?.email ? (
          <Button type="button" variant="outline" onClick={openEmail}>
            <Mail className="h-4 w-4" aria-hidden="true" />
            Enviar correo al negocio
          </Button>
        ) : null}
        <Button type="button" variant="danger" onClick={openDelete}>
          <Trash2 className="h-4 w-4" aria-hidden="true" />
          Borrar negocio
        </Button>
      </div>
      <p className="mt-2 text-[11px] leading-5 text-muted">
        Usa “Mostrar en publicidad” para que el negocio aparezca en el apartado
        de promociones destacadas de la web de clientes.
        {business.featuredAd?.isActive
          ? " Actualmente está visible en publicidad."
          : ""}
      </p>

      {actionError ? (
        <p className="mt-3 rounded-2xl bg-accent-tint p-3 text-sm font-semibold text-accent">
          {actionError}
        </p>
      ) : null}
      {passwordMessage ? (
        <p className="mt-3 rounded-2xl bg-green-tint p-3 text-sm font-semibold text-open">
          {passwordMessage}
        </p>
      ) : null}
      {passwordError ? (
        <p className="mt-3 rounded-2xl bg-accent-tint p-3 text-sm font-semibold text-accent">
          {passwordError}
        </p>
      ) : null}
      {welcomeMessage ? (
        <p className="mt-3 rounded-2xl bg-green-tint p-3 text-sm font-semibold text-open">
          {welcomeMessage}
        </p>
      ) : null}
      {welcomeError ? (
        <p className="mt-3 rounded-2xl bg-accent-tint p-3 text-sm font-semibold text-accent">
          {welcomeError}
        </p>
      ) : null}

      <div className="mt-5 grid gap-4 lg:grid-cols-2">
        <section className="rounded-[24px] border border-line/70 bg-white p-4 shadow-sm">
          <div className="flex items-center gap-2">
            <UserRound className="h-4 w-4 text-accent" />
            <h2 className="text-sm font-semibold text-ink">
              Propietario / cuenta
            </h2>
          </div>
          {business.owner ? (
            <div className="mt-3 grid gap-3 sm:grid-cols-2">
              <DetailItem label="Nombre" value={business.owner.name} />
              <DetailItem label="Correo" value={business.owner.email} />
              <DetailItem label="Cédula" value={business.owner.cedula} />
              <DetailItem
                label="Estado de la cuenta"
                value={
                  business.owner.status === "active"
                    ? "Activa"
                    : business.owner.status === "pending"
                      ? "Pendiente"
                      : "Suspendida"
                }
              />
              <DetailItem
                label="Último ingreso"
                value={
                  business.owner.lastLoginAt
                    ? formatDateTime(business.owner.lastLoginAt)
                    : "Aún no ha ingresado"
                }
              />
              <DetailItem
                label="Cuenta creada"
                value={formatDateTime(business.owner.createdAt)}
              />
            </div>
          ) : (
            <p className="mt-2 text-xs text-muted">
              Este negocio no tiene un usuario propietario asignado.
            </p>
          )}
        </section>

        <section className="rounded-[24px] border border-line/70 bg-white p-4 shadow-sm">
          <div className="flex items-center gap-2">
            <Store className="h-4 w-4 text-accent" />
            <h2 className="text-sm font-semibold text-ink">
              Datos del negocio
            </h2>
          </div>
          <div className="mt-3 grid gap-3 sm:grid-cols-2">
            <DetailItem label="Categoría principal" value={business.category} />
            <DetailItem
              label="Categorías declaradas"
              value={(business.offeredCategories || [])
                .map((category) => category.label)
                .join(" · ")}
            />
            <DetailItem label="Teléfono" value={business.phone} />
            <DetailItem label="WhatsApp" value={business.whatsapp} />
            <DetailItem
              label="Delivery"
              value={business.hasDelivery ? "Sí" : "No"}
            />
            <DetailItem
              label="Local físico"
              value={business.hasPhysicalLocation !== false ? "Sí" : "No"}
            />
            <DetailItem
              label="Tipos de pago"
              value={
                (business.paymentMethods || [])
                  .map(paymentMethodLabel)
                  .join(" · ") || "No indicados"
              }
            />
            <DetailItem
              label="Horario"
              value={business.hours || "No indicado"}
            />
            <DetailItem
              label="Identificador público"
              value={business.id}
            />
            <DetailItem
              className="sm:col-span-2"
              label="Dirección"
              value={business.address}
            />
            <DetailItem
              className="sm:col-span-2"
              label="Zona"
              value={
                [
                  business.municipality,
                  business.parish,
                  business.sector,
                ]
                  .filter(Boolean)
                  .join(" · ") || business.zone
              }
            />
            <DetailItem
              className="sm:col-span-2"
              label="Coordenadas"
              value={
                business.location?.lat != null &&
                business.location?.lng != null
                  ? `${business.location.lat}, ${business.location.lng}`
                  : "Sin ubicación registrada"
              }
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
                  checked={business.hasPhysicalLocation !== false}
                  disabled={Boolean(actionLoading)}
                  onChange={(event) =>
                    updateOptions({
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
                    business.hasPhysicalLocation === false ||
                    Boolean(business.hasDelivery)
                  }
                  disabled={
                    business.hasPhysicalLocation === false ||
                    Boolean(actionLoading)
                  }
                  onChange={(event) =>
                    updateOptions({ hasDelivery: event.target.checked })
                  }
                  className="mt-0.5 h-4 w-4 accent-[#c9410f]"
                />
                <span>
                  <span className="block font-semibold">
                    Delivery (códigos de entrega)
                  </span>
                  <span className="block text-[11px] leading-5 text-muted">
                    El negocio puede generar un código por pedido para validar
                    la visita sin GPS.
                  </span>
                </span>
              </label>
            </div>
          </div>

          {business.description ? (
            <div className="mt-3 rounded-2xl bg-soft p-3">
              <p className="text-[10px] font-semibold uppercase tracking-[0.12em] text-muted">
                Descripción
              </p>
              <p className="mt-1 text-sm leading-6 text-ink">
                {business.description}
              </p>
            </div>
          ) : null}
        </section>
      </div>

      <SectionTitle
        title="Actividad del propietario"
        description="Ingreso al panel y cambios realizados por el negocio."
      />
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-3">
        <div className="rounded-[24px] border border-line/70 bg-white p-4 shadow-sm">
          <div className="flex items-center gap-2 text-xs font-semibold text-muted">
            <UserRound className="h-4 w-4 text-accent" />
            Ingreso al panel
          </div>
          <p className="mt-2 text-lg font-semibold text-ink">
            {activity.hasOwnerLogin ? "Sí ha ingresado" : "Aún no ingresa"}
          </p>
          <p className="mt-1 text-[11px] text-muted">
            {activity.ownerLastLoginAt
              ? formatDateTime(activity.ownerLastLoginAt)
              : "Sin último ingreso registrado"}
          </p>
        </div>
        <div className="rounded-[24px] border border-line/70 bg-white p-4 shadow-sm">
          <div className="flex items-center gap-2 text-xs font-semibold text-muted">
            <ClipboardList className="h-4 w-4 text-accent" />
            Cambios realizados
          </div>
          <p className="mt-2 text-lg font-semibold text-ink">
            {activity.hasOwnerChanges
              ? "Sí ha realizado cambios"
              : "Sin cambios aún"}
          </p>
          <p className="mt-1 text-[11px] text-muted">
            {activity.lastOwnerChangeAt
              ? formatDateTime(activity.lastOwnerChangeAt)
              : "No se registran cambios del propietario"}
          </p>
        </div>
        <div className="rounded-[24px] border border-line/70 bg-white p-4 shadow-sm">
          <div className="flex items-center gap-2 text-xs font-semibold text-muted">
            <CalendarDays className="h-4 w-4 text-accent" />
            Registro
          </div>
          <p className="mt-2 text-sm font-semibold text-ink">
            {formatDateTime(activity.createdAt)}
          </p>
          <p className="mt-1 text-[11px] text-muted">
            Última actualización: {formatDateTime(activity.updatedAt)}
          </p>
        </div>
        <div className="rounded-[24px] border border-line/70 bg-white p-4 shadow-sm">
          <div className="flex items-center gap-2 text-xs font-semibold text-muted">
            <UtensilsCrossed className="h-4 w-4 text-accent" />
            Menú
          </div>
          <p className="mt-2 text-lg font-semibold text-ink">
            {products.length} platos cargados
          </p>
          <p className="mt-1 text-[11px] text-muted">
            {business.activeProducts || 0} activos ·{" "}
            {business.ratingsCount || 0} calificaciones
          </p>
        </div>
      </div>

      <SectionTitle
        title="Imágenes del negocio"
        description="Portada, logo e imágenes subidas por el negocio."
      />
      {images.length ? (
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-3">
          {images.map((image, index) => (
            <button
              key={`${image.kind}-${image.productId || index}`}
              type="button"
              onClick={() => setImagePreview(image)}
              className="group overflow-hidden rounded-[20px] border border-line/70 bg-white text-left shadow-sm transition hover:border-accent/40 hover:shadow-md"
              aria-label={`Ampliar ${image.label}`}
            >
              <span className="relative block h-24 bg-soft sm:h-28">
                <Image
                  src={image.url}
                  alt={image.label}
                  fill
                  unoptimized
                  sizes="(max-width: 640px) 50vw, 360px"
                  className="object-cover transition group-hover:scale-[1.02]"
                />
                <span className="absolute right-2 top-2 flex h-7 w-7 items-center justify-center rounded-full bg-white/90 text-ink shadow-sm">
                  <Maximize2 className="h-3.5 w-3.5" aria-hidden="true" />
                </span>
              </span>
              <span className="flex items-center gap-2 px-2.5 py-1.5 text-[11px] font-semibold text-ink">
                <ImageIcon className="h-3.5 w-3.5 shrink-0 text-accent" />
                <span className="truncate">{image.label}</span>
              </span>
            </button>
          ))}
        </div>
      ) : (
        <div className="rounded-[24px] bg-soft p-5 text-sm text-muted">
          El negocio todavía no ha subido imágenes.
        </div>
      )}

      <SectionTitle
        title="Menú cargado"
        description={`${products.length} platos registrados por el negocio.`}
      />
      {products.length ? (
        <div className="grid grid-cols-2 gap-3">
          {products.map((product) => {
            const productImage =
              product.cardImageUrl || product.imageUrl || product.image;
            return (
              <article
                key={product.id}
                className="flex flex-col overflow-hidden rounded-[22px] border border-line/70 bg-white shadow-sm"
              >
                <div className="relative flex h-32 items-center justify-center bg-amber-tint text-4xl">
                  {productImage ? (
                    <Image
                      src={productImage}
                      alt={product.name}
                      fill
                      unoptimized
                      sizes="300px"
                      className="object-cover"
                    />
                  ) : (
                    product.emoji || "🍽️"
                  )}
                </div>
                <div className="flex flex-1 flex-col p-3">
                  <div className="flex flex-wrap gap-1.5">
                    <Pill tone="beige">
                      {categoryMap.get(product.categoryId) ||
                        product.categoryLabel ||
                        product.categoryId}
                    </Pill>
                    {product.isActive === false ? (
                      <Pill tone="red">Oculto</Pill>
                    ) : null}
                    {product.isAvailable === false ? (
                      <Pill tone="amber">No disponible hoy</Pill>
                    ) : null}
                  </div>
                  <h3 className="mt-2 line-clamp-2 text-sm font-semibold text-ink">
                    {product.name}
                  </h3>
                  {product.description ? (
                    <p className="mt-1 line-clamp-2 text-xs leading-5 text-muted">
                      {product.description}
                    </p>
                  ) : null}
                  <div className="mt-auto pt-3">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-sm font-semibold text-ink">
                        ${Number(product.price || 0).toFixed(2)}
                      </span>
                      <span className="inline-flex items-center gap-1 text-xs text-muted">
                        <Star className="h-3.5 w-3.5 fill-mustard text-mustard" />
                        {product.score ?? "—"} · {product.ratingsCount || 0}
                      </span>
                    </div>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      ) : (
        <div className="rounded-[24px] bg-soft p-5 text-sm text-muted">
          El negocio todavía no ha cargado platos en su menú.
        </div>
      )}

      <SectionTitle
        title="Métricas del negocio"
        description="Actividad registrada desde la web de clientes."
      />
      <div className="mb-3 flex items-center justify-end">
        <select
          value={range}
          onChange={(event) => setRange(Number(event.target.value))}
          aria-label="Periodo de las métricas"
          className="min-h-10 rounded-full border border-line bg-white px-4 text-sm font-semibold text-ink outline-none focus:border-accent/60"
        >
          <option value={7}>Últimos 7 días</option>
          <option value={30}>Últimos 30 días</option>
          <option value={90}>Últimos 90 días</option>
        </select>
      </div>
      <ErrorNotice error={metricsError} />
      {metricsLoading && !metrics ? (
        <div className="rounded-[24px] bg-soft p-6 text-sm text-muted">
          Cargando métricas…
        </div>
      ) : metrics ? (
        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-3">
            <div className="rounded-2xl bg-white p-4 shadow-sm">
              <p className="text-[11px] text-muted">Eventos totales</p>
              <p className="mt-1 font-display text-2xl text-ink">
                {metrics.totalEvents ?? 0}
              </p>
            </div>
            <div className="rounded-2xl bg-white p-4 shadow-sm">
              <p className="text-[11px] text-muted">Usuarios únicos</p>
              <p className="mt-1 font-display text-2xl text-ink">
                {metrics.uniqueUsers ?? 0}
              </p>
            </div>
            <div className="rounded-2xl bg-white p-4 shadow-sm">
              <p className="text-[11px] text-muted">Dispositivos únicos</p>
              <p className="mt-1 font-display text-2xl text-ink">
                {metrics.uniqueDevices ?? 0}
              </p>
            </div>
            <div className="rounded-2xl bg-white p-4 shadow-sm">
              <p className="text-[11px] text-muted">Comentarios</p>
              <p className="mt-1 font-display text-2xl text-ink">
                {metrics.comments?.length || 0}
              </p>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
            {[
              ["Visitas al perfil", metrics.totals?.business_view, Heart],
              ["Vistas de menú", metrics.totals?.menu_view, UtensilsCrossed],
              ["WhatsApp", metrics.totals?.whatsapp, MessageCircle],
              ["Llamadas", metrics.totals?.call, Phone],
              ["Cómo llegar", metrics.totals?.directions, MapPin],
            ].map(([label, value, Icon]) => (
              <div
                key={label}
                className="flex items-center gap-3 rounded-2xl bg-white p-3 shadow-sm"
              >
                <Icon className="h-4 w-4 text-accent" aria-hidden="true" />
                <div>
                  <p className="font-display text-xl text-ink">{value ?? 0}</p>
                  <p className="text-[10px] text-muted">{label}</p>
                </div>
              </div>
            ))}
          </div>

          {metrics.premium ? (
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
              {[
                ["Visitas", metrics.premium.visits],
                ["Votos", metrics.premium.votes],
                ["Favoritos", metrics.premium.favorites],
                ["Cupones adquiridos", metrics.premium.couponsAcquired],
                ["Cupones canjeados", metrics.premium.couponsRedeemed],
              ].map(([label, value]) => (
                <div key={label} className="rounded-2xl bg-soft p-3">
                  <p className="font-display text-xl text-ink">{value ?? 0}</p>
                  <p className="text-[10px] text-muted">{label}</p>
                </div>
              ))}
            </div>
          ) : null}

          {metrics.topSharedDishes?.length ? (
            <div className="rounded-[24px] bg-white p-4 shadow-sm">
              <p className="text-sm font-semibold text-ink">
                Platos más compartidos
              </p>
              <div className="mt-2 flex flex-wrap gap-2">
                {metrics.topSharedDishes.map((dish) => (
                  <span
                    key={dish.productId}
                    className="rounded-full bg-beige px-3 py-1 text-xs font-semibold text-ink"
                  >
                    {dish.emoji} {dish.name} · {dish.shares}
                  </span>
                ))}
              </div>
            </div>
          ) : null}

          <div className="rounded-[24px] bg-white p-4 shadow-sm">
            <div className="flex items-center gap-2">
              <MessageSquare className="h-4 w-4 text-accent" />
              <p className="text-sm font-semibold text-ink">
                Comentarios y sugerencias
              </p>
            </div>
            <p className="mt-1 text-[11px] leading-5 text-muted">
              Solo visibles para administración. El negocio los verá al
              activar premium.
            </p>
            {metrics.comments?.length ? (
              <div className="mt-2 grid gap-2 md:grid-cols-2">
                {metrics.comments.map((comment) => (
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
                      {comment.userName} · {formatDateTime(comment.createdAt)}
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
        </div>
      ) : (
        <div className="rounded-[24px] bg-soft p-5 text-sm text-muted">
          No hay métricas disponibles.
        </div>
      )}

      {imagePreview ? (
        <Modal
          title={imagePreview.label}
          description="Vista ampliada de la imagen del negocio."
          onClose={() => setImagePreview(null)}
          size="wide"
        >
          <div className="flex flex-col items-center gap-3">
            <Image
              src={imagePreview.url}
              alt={imagePreview.label}
              width={1400}
              height={1400}
              unoptimized
              className="max-h-[70vh] w-auto max-w-full rounded-2xl object-contain"
            />
            <a
              href={imagePreview.url}
              target="_blank"
              rel="noreferrer"
              className="text-xs font-semibold text-accent hover:underline"
            >
              Abrir imagen en una pestaña nueva
            </a>
          </div>
        </Modal>
      ) : null}

      {emailOpen ? (
        <Modal
          title={`Enviar correo a ${business.name}`}
          description={`Destinatario: ${business.owner?.email || "Sin correo registrado"}`}
          onClose={closeEmail}
          size="wide"
        >
          {emailSuccess ? (
            <div className="space-y-4">
              <div className="rounded-2xl bg-green-tint p-4 text-sm font-semibold leading-6 text-open">
                {emailSuccess}
              </div>
              <Button type="button" className="w-full" onClick={closeEmail}>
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
                  className="mt-1.5 w-full rounded-2xl border border-line bg-soft px-4 py-3 text-sm font-normal text-ink outline-none transition focus:border-accent/60 focus:bg-white"
                />
              </label>
              <label className="block text-sm font-semibold text-ink">
                Mensaje
                <textarea
                  value={emailMessage}
                  onChange={(event) => setEmailMessage(event.target.value)}
                  rows={14}
                  className="mt-1.5 w-full resize-y rounded-2xl border border-line bg-soft px-4 py-3 text-sm font-normal leading-6 text-ink outline-none transition focus:border-accent/60 focus:bg-white"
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
                  onClick={closeEmail}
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

      {deleteOpen ? (
        <Modal
          title={`Borrar ${business.name}`}
          description="Borrado completo e irreversible del negocio."
          onClose={closeDelete}
          size="wide"
        >
          {deleteSummary ? (
            <div className="space-y-4">
              <div className="rounded-2xl bg-green-tint p-4">
                <p className="text-sm font-semibold text-ink">
                  {deleteSummary.message}
                </p>
                <div className="mt-2 grid grid-cols-2 gap-1 text-xs leading-5 text-muted">
                  <p>
                    Productos:{" "}
                    <strong className="text-ink">
                      {deleteSummary.summary.products}
                    </strong>
                  </p>
                  <p>
                    Puntuaciones:{" "}
                    <strong className="text-ink">
                      {deleteSummary.summary.ratings}
                    </strong>
                  </p>
                  <p>
                    Visitas:{" "}
                    <strong className="text-ink">
                      {deleteSummary.summary.visits}
                    </strong>
                  </p>
                  <p>
                    Cupones:{" "}
                    <strong className="text-ink">
                      {deleteSummary.summary.coupons}
                    </strong>
                  </p>
                  <p>
                    Compras de cupones:{" "}
                    <strong className="text-ink">
                      {deleteSummary.summary.couponPurchases}
                    </strong>
                  </p>
                  <p>
                    Eventos:{" "}
                    <strong className="text-ink">
                      {deleteSummary.summary.events}
                    </strong>
                  </p>
                  <p>
                    Promociones:{" "}
                    <strong className="text-ink">
                      {deleteSummary.summary.promotions}
                    </strong>
                  </p>
                  <p>
                    Cuenta del dueño:{" "}
                    <strong className="text-ink">
                      {deleteSummary.summary.ownerAccounts}
                    </strong>
                  </p>
                </div>
              </div>
              <Link
                href="/negocios"
                className="inline-flex min-h-10 w-full items-center justify-center rounded-full bg-accent px-4 text-sm font-semibold text-white"
              >
                Volver a negocios
              </Link>
            </div>
          ) : (
            <form onSubmit={confirmDelete} className="space-y-4">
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
                    <span>
                      Productos:{" "}
                      <strong className="text-ink">
                        {deletePreview.counts.products}
                      </strong>
                    </span>
                    <span>
                      Puntuaciones:{" "}
                      <strong className="text-ink">
                        {deletePreview.counts.ratings}
                      </strong>
                    </span>
                    <span>
                      Visitas:{" "}
                      <strong className="text-ink">
                        {deletePreview.counts.visits}
                      </strong>
                    </span>
                    <span>
                      Cupones:{" "}
                      <strong className="text-ink">
                        {deletePreview.counts.coupons}
                      </strong>
                    </span>
                    <span>
                      Compras:{" "}
                      <strong className="text-ink">
                        {deletePreview.counts.couponPurchases}
                      </strong>
                    </span>
                    <span>
                      Eventos:{" "}
                      <strong className="text-ink">
                        {deletePreview.counts.events}
                      </strong>
                    </span>
                    <span>
                      Imágenes:{" "}
                      <strong className="text-ink">
                        {deletePreview.counts.images}
                      </strong>
                    </span>
                    <span>
                      Cuenta del dueño:{" "}
                      <strong className="text-ink">
                        {deletePreview.counts.ownerAccounts}
                      </strong>
                    </span>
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
                  placeholder={business.name}
                  className="mt-1.5 w-full rounded-2xl border border-line bg-soft px-4 py-3 text-sm font-normal text-ink outline-none transition focus:border-accent/60 focus:bg-white"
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
                  onClick={closeDelete}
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
                      business.name.trim().toLowerCase()
                  }
                >
                  {deleting ? "Borrando…" : "Borrar definitivamente"}
                </Button>
              </div>
            </form>
          )}
        </Modal>
      ) : null}
    </div>
  );
}
