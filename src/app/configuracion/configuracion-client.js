"use client";

import { useState } from "react";
import useSWR, { useSWRConfig } from "swr";
import {
  AlertTriangle,
  Check,
  Cloud,
  Globe,
  RotateCcw,
  Ruler,
  Settings2,
} from "lucide-react";
import { apiFetch } from "@/lib/api";
import { useAuth } from "@/components/auth-provider";
import {
  Button,
  ErrorNotice,
  Field,
  Modal,
  Pill,
  SectionTitle,
} from "@/components/ui";

const DEFAULT_RADIUS = 15;
const MIN_RADIUS = 1;
const MAX_RADIUS = 500;

function formatDate(value) {
  if (!value) return "Sin actualizaciones";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "Sin actualizaciones";
  return new Intl.DateTimeFormat("es-VE", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(date);
}

export default function ConfiguracionClient() {
  const { mutate } = useSWRConfig();
  const { readOnly } = useAuth();
  const { data, error, isLoading } = useSWR("/admin/settings", apiFetch);
  const {
    data: storageData,
    error: storageError,
    isLoading: storageLoading,
  } = useSWR("/admin/storage/status", apiFetch);
  const {
    data: resetData,
    mutate: mutateResetPreview,
    isLoading: resetPreviewLoading,
  } = useSWR("/admin/maintenance/reset-preview", apiFetch);
  const settings = data?.settings;
  const storage = storageData?.storage;
  const resetCounts = resetData?.counts || null;
  const [checkingStorage, setCheckingStorage] = useState(false);
  const [storageCheck, setStorageCheck] = useState(null);
  const [storageCheckError, setStorageCheckError] = useState("");
  const [radiusDraft, setRadiusDraft] = useState(null);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [formError, setFormError] = useState("");
  const [comingSoonDraft, setComingSoonDraft] = useState(null);
  const [savingVisibility, setSavingVisibility] = useState(false);
  const [visibilitySaved, setVisibilitySaved] = useState(false);
  const [visibilityError, setVisibilityError] = useState("");
  const [resetOpen, setResetOpen] = useState(false);
  const [resetConfirm, setResetConfirm] = useState("");
  const [resetting, setResetting] = useState(false);
  const [resetError, setResetError] = useState("");
  const [resetSummary, setResetSummary] = useState(null);

  const radius =
    radiusDraft ??
    (settings?.scanRadiusMeters !== undefined
      ? String(settings.scanRadiusMeters)
      : "");

  const comingSoon =
    comingSoonDraft ?? settings?.comingSoonEnabled ?? true;

  const saveSettings = async (event) => {
    event.preventDefault();
    setSaved(false);
    setFormError("");

    const value = Number(radius);
    if (
      !Number.isInteger(value) ||
      value < MIN_RADIUS ||
      value > MAX_RADIUS
    ) {
      setFormError(
        `El radio debe ser un número entero entre ${MIN_RADIUS} y ${MAX_RADIUS} metros.`,
      );
      return;
    }

    setSaving(true);
    try {
      const payload = await apiFetch("/admin/settings", {
        method: "PATCH",
        body: JSON.stringify({ scanRadiusMeters: value }),
      });
      await mutate("/admin/settings");
      setRadiusDraft(String(payload.settings.scanRadiusMeters));
      setSaved(true);
    } catch (saveError) {
      setFormError(
        saveError.message || "No se pudo guardar la configuración.",
      );
    } finally {
      setSaving(false);
    }
  };

  const testStorage = async () => {
    setCheckingStorage(true);
    setStorageCheck(null);
    setStorageCheckError("");
    try {
      const result = await apiFetch("/admin/storage/check");
      setStorageCheck(result);
    } catch (error) {
      setStorageCheckError(
        error.message || "No se pudo comprobar la conexión con R2.",
      );
    } finally {
      setCheckingStorage(false);
    }
  };

  const saveVisibility = async (event) => {
    event.preventDefault();
    setVisibilitySaved(false);
    setVisibilityError("");

    setSavingVisibility(true);
    try {
      const payload = await apiFetch("/admin/settings", {
        method: "PATCH",
        body: JSON.stringify({ comingSoonEnabled: comingSoon }),
      });
      await mutate("/admin/settings");
      setComingSoonDraft(payload.settings.comingSoonEnabled);
      setVisibilitySaved(true);
    } catch (saveError) {
      setVisibilityError(
        saveError.message || "No se pudo guardar la visibilidad del sitio.",
      );
    } finally {
      setSavingVisibility(false);
    }
  };

  const openReset = () => {
    setResetOpen(true);
    setResetConfirm("");
    setResetError("");
    setResetSummary(null);
  };

  const closeReset = () => {
    if (resetting) return;
    setResetOpen(false);
  };

  const performReset = async (event) => {
    event.preventDefault();
    setResetError("");
    if (resetConfirm.trim().toUpperCase() !== "REINICIAR") {
      setResetError("Escribe REINICIAR para confirmar.");
      return;
    }

    setResetting(true);
    try {
      const payload = await apiFetch("/admin/maintenance/reset", {
        method: "POST",
        body: JSON.stringify({ confirm: resetConfirm.trim() }),
      });
      setResetSummary(payload.result);
      await mutateResetPreview();
      await mutate("/admin/stats");
      await mutate("/admin/users");
      await mutate("/admin/businesses");
    } catch (resetFailure) {
      setResetError(
        resetFailure.message || "No se pudo completar el reset.",
      );
    } finally {
      setResetting(false);
    }
  };

  return (
    <div className="max-w-3xl">
      <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-accent">
        Configuración de la plataforma
      </p>
      <h1 className="mt-2 font-display text-[38px] leading-none tracking-[-0.045em] text-ink">
        Configuración
      </h1>
      <p className="mt-2 max-w-2xl text-sm leading-6 text-muted">
        Ajusta los parámetros generales que utilizan las aplicaciones de
        comidasTop.
      </p>

      <ErrorNotice error={error} className="mt-5" />
      {readOnly ? (
        <p className="mt-4 rounded-2xl bg-amber-tint p-4 text-xs font-semibold leading-5 text-[#6a4700]">
          Tu rol de supervisor es de solo lectura. Puedes consultar la
          configuración, pero no guardar cambios ni ejecutar acciones
          destructivas.
        </p>
      ) : null}

      <SectionTitle
        title="Validación de votaciones"
        description="Parámetros usados al escanear el QR de un local."
      />

      <form
        onSubmit={saveSettings}
        className="rounded-[24px] border border-line/70 bg-white/70 p-4 shadow-sm sm:p-5"
      >
        <div className="flex items-start gap-3">
          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-accent-tint text-accent">
            <Ruler className="h-5 w-5" aria-hidden="true" />
          </span>
          <div>
            <h2 className="text-sm font-semibold text-ink">
              Radio de validación del escaneo
            </h2>
            <p className="mt-1 text-xs leading-5 text-muted">
              Distancia máxima entre el cliente y el negocio para habilitar los
              votos. Valor recomendado: {DEFAULT_RADIUS} m.
            </p>
          </div>
        </div>

        <label className="mt-5 block text-sm font-semibold text-ink">
          Radio permitido (metros)
          <input
            type="number"
            min={MIN_RADIUS}
            max={MAX_RADIUS}
            step="1"
            value={radius}
            onChange={(event) => {
              setSaved(false);
              setRadiusDraft(event.target.value);
            }}
            placeholder={String(DEFAULT_RADIUS)}
            disabled={isLoading || readOnly}
            className="mt-1.5 w-full rounded-2xl border border-line bg-soft px-4 py-3 text-sm text-ink outline-none transition placeholder:text-muted focus:border-accent/60 focus:bg-white disabled:opacity-60"
          />
          <span className="mt-1 block text-[11px] font-normal leading-4 text-muted">
            Entre {MIN_RADIUS} y {MAX_RADIUS} metros. El GPS del móvil suele
            tener un margen de error de 5 a 20 metros.
          </span>
        </label>

        <div className="mt-4 flex flex-wrap items-center gap-3 rounded-2xl bg-soft px-4 py-3 text-xs text-muted">
          <Settings2 className="h-4 w-4 shrink-0 text-accent" aria-hidden="true" />
          <span>
            Valor actual:{" "}
            <strong className="text-ink">
              {settings?.scanRadiusMeters ?? DEFAULT_RADIUS} m
            </strong>
          </span>
          <span className="text-line" aria-hidden="true">
            ·
          </span>
          <span>Última actualización: {formatDate(settings?.updatedAt)}</span>
        </div>

        {formError ? (
          <p className="mt-4 text-sm font-semibold text-accent">{formError}</p>
        ) : null}

        <div className="mt-5 flex flex-wrap items-center gap-3">
          <Button type="submit" disabled={readOnly || saving || isLoading}>
            {saving ? "Guardando…" : "Guardar cambios"}
          </Button>
          <Button
            type="button"
            variant="secondary"
            disabled={readOnly || saving || isLoading}
            onClick={() => {
              setSaved(false);
              setRadiusDraft(String(DEFAULT_RADIUS));
            }}
          >
            Usar {DEFAULT_RADIUS} m
          </Button>
          {saved ? (
            <span className="inline-flex items-center gap-1 text-sm font-semibold text-open">
              <Check className="h-4 w-4" aria-hidden="true" />
              Guardado
            </span>
          ) : null}
        </div>
      </form>

      <div className="mt-4 rounded-[24px] bg-amber-tint p-4 text-xs leading-5 text-[#6a4700]">
        <p className="font-semibold">Importante</p>
        <p className="mt-1">
          El cambio aplica a los nuevos escaneos. Las visitas que ya están
          activas conservan su vigencia hasta que se usen sus votos o venzan las
          24 horas.
        </p>
      </div>

      <SectionTitle
        title="Acceso al sitio público"
        description="Controla si los visitantes ven la aplicación o la pantalla de lanzamiento."
      />

      <form
        onSubmit={saveVisibility}
        className="rounded-[24px] border border-line/70 bg-white/70 p-4 shadow-sm sm:p-5"
      >
        <div className="flex items-start gap-3">
          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-accent-tint text-accent">
            <Globe className="h-5 w-5" aria-hidden="true" />
          </span>
          <div>
            <h2 className="text-sm font-semibold text-ink">
              Pantalla &quot;Muy pronto&quot;
            </h2>
            <p className="mt-1 text-xs leading-5 text-muted">
              Mientras esté activa, el sitio de clientes muestra el aviso de
              lanzamiento y oculta la aplicación. Desactívala para publicar
              comidasTop.
            </p>
          </div>
        </div>

        <label className="mt-5 flex cursor-pointer items-start gap-3 rounded-2xl bg-soft px-4 py-3">
          <input
            type="checkbox"
            checked={comingSoon}
            disabled={readOnly || isLoading || savingVisibility}
            onChange={(event) => {
              setVisibilitySaved(false);
              setComingSoonDraft(event.target.checked);
            }}
            className="mt-0.5 h-5 w-5 shrink-0 accent-[#c9410f]"
          />
          <span>
            <span className="block text-sm font-semibold text-ink">
              Mostrar pantalla &quot;Muy pronto&quot;
            </span>
            <span className="mt-0.5 block text-xs leading-5 text-muted">
              {comingSoon
                ? "Los visitantes no pueden acceder a la aplicación."
                : "La aplicación está visible para todos los visitantes."}
            </span>
          </span>
        </label>

        {visibilityError ? (
          <p className="mt-4 text-sm font-semibold text-accent">
            {visibilityError}
          </p>
        ) : null}

        <div className="mt-5 flex flex-wrap items-center gap-3">
          <Button
            type="submit"
            disabled={readOnly || savingVisibility || isLoading}
            variant={comingSoon ? "primary" : "secondary"}
          >
            {savingVisibility ? "Guardando…" : "Guardar visibilidad"}
          </Button>
          {visibilitySaved ? (
            <span className="inline-flex items-center gap-1 text-sm font-semibold text-open">
              <Check className="h-4 w-4" aria-hidden="true" />
              Guardado
            </span>
          ) : null}
        </div>
      </form>

      <SectionTitle
        title="Almacenamiento de imágenes"
        description="Cloudflare R2 guarda las dos versiones WebP de portadas, logos y platos."
      />

      <div className="rounded-[24px] border border-line/70 bg-white/70 p-4 shadow-sm sm:p-5">
        <div className="flex items-start gap-3">
          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-accent-tint text-accent">
            <Cloud className="h-5 w-5" aria-hidden="true" />
          </span>
          <div>
            <h2 className="text-sm font-semibold text-ink">Cloudflare R2</h2>
            <p className="mt-1 text-xs leading-5 text-muted">
              Las imágenes se sirven desde el CDN de Cloudflare. El tráfico de
              salida de R2 no genera costo.
            </p>
          </div>
        </div>

        {storageError ? (
          <p className="mt-4 text-sm font-semibold text-accent">
            {storageError.message ||
              "No se pudo consultar el estado del almacenamiento."}
          </p>
        ) : null}

        {storageLoading ? (
          <p className="mt-4 text-sm text-muted">Consultando estado…</p>
        ) : null}

        {!storageLoading && storage ? (
          <div
            className={`mt-4 rounded-2xl px-4 py-3 text-xs leading-5 ${
              storage.configured
                ? "bg-green-tint text-open"
                : "bg-soft text-muted"
            }`}
          >
            <p className="font-semibold">
              {storage.configured
                ? "Almacenamiento configurado"
                : "Almacenamiento no configurado"}
            </p>
            <p className="mt-1">
              {storage.configured
                ? `Bucket: ${storage.bucket} · ${storage.publicBaseUrl}`
                : "Mientras tanto, las imágenes se guardan como base64 en MongoDB."}
            </p>
            {storage.error ? (
              <p className="mt-1 font-semibold">{storage.error}</p>
            ) : null}
          </div>
        ) : null}

        <div className="mt-4 flex flex-wrap items-center gap-3">
          <Button
            type="button"
            variant="secondary"
            onClick={testStorage}
            disabled={checkingStorage}
          >
            {checkingStorage ? "Probando…" : "Probar conexión"}
          </Button>
          {storageCheck?.ok ? (
            <span className="text-sm font-semibold text-open">
              R2 responde correctamente
            </span>
          ) : null}
          {storageCheck && !storageCheck.ok ? (
            <span className="text-sm font-semibold text-accent">
              {storageCheck.error || "No se pudo conectar con R2."}
            </span>
          ) : null}
          {storageCheckError ? (
            <span className="text-sm font-semibold text-accent">
              {storageCheckError}
            </span>
          ) : null}
        </div>
      </div>

      <SectionTitle
        title="Mantenimiento y datos"
        description="Acciones destructivas para reiniciar la actividad de la plataforma."
      />

      <div className="rounded-[24px] border border-accent/30 bg-accent-tint/50 p-4 shadow-sm sm:p-5">
        <div className="flex items-start gap-3">
          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-white text-accent shadow-sm">
            <AlertTriangle className="h-5 w-5" aria-hidden="true" />
          </span>
          <div className="min-w-0">
            <h2 className="text-sm font-semibold text-ink">
              Reset de actividad y clientes
            </h2>
            <p className="mt-1 text-xs leading-5 text-muted">
              Elimina cuentas de clientes, puntos, puntuaciones, visitas,
              logros, compras de cupones, rankings publicados y métricas de
              vistas/compartidos. No elimina negocios, productos, menús, cupones
              ni cuentas de administración o negocios.
            </p>
          </div>
        </div>

        {resetPreviewLoading ? (
          <p className="mt-4 text-xs font-semibold text-muted">
            Calculando datos a eliminar…
          </p>
        ) : resetCounts ? (
          <div className="mt-4 grid grid-cols-2 gap-2 text-[11px] text-muted sm:grid-cols-3">
            <span>Clientes: <strong className="text-ink">{resetCounts.clients}</strong></span>
            <span>Puntuaciones: <strong className="text-ink">{resetCounts.ratings}</strong></span>
            <span>Visitas: <strong className="text-ink">{resetCounts.visits}</strong></span>
            <span>Puntos: <strong className="text-ink">{resetCounts.pointTransactions}</strong></span>
            <span>Logros: <strong className="text-ink">{resetCounts.userAchievements}</strong></span>
            <span>Cupones: <strong className="text-ink">{resetCounts.couponPurchases}</strong></span>
            <span>Rankings: <strong className="text-ink">{resetCounts.rankingSnapshots}</strong></span>
            <span>Eventos: <strong className="text-ink">{resetCounts.events}</strong></span>
            <span>Negocios: <strong className="text-ink">{resetCounts.businesses}</strong></span>
          </div>
        ) : null}

        <Button
          type="button"
          variant="danger"
          className="mt-4"
          onClick={openReset}
          disabled={readOnly}
        >
          <RotateCcw className="h-4 w-4" aria-hidden="true" />
          Resetear actividad y clientes
        </Button>
      </div>

      {resetOpen ? (
        <Modal
          title="Resetear actividad y clientes"
          description="Esta acción no se puede deshacer. Revisa bien antes de confirmar."
          onClose={closeReset}
        >
          {resetSummary ? (
            <div className="space-y-4">
              <div className="rounded-2xl bg-green-tint p-4">
                <p className="text-sm font-semibold text-ink">
                  Reset completado
                </p>
                <div className="mt-2 grid grid-cols-2 gap-1 text-xs leading-5 text-muted">
                  <p>Clientes: <strong className="text-ink">{resetSummary.deleted.clients}</strong></p>
                  <p>Puntuaciones: <strong className="text-ink">{resetSummary.deleted.ratings}</strong></p>
                  <p>Visitas: <strong className="text-ink">{resetSummary.deleted.visits}</strong></p>
                  <p>Puntos: <strong className="text-ink">{resetSummary.deleted.pointTransactions}</strong></p>
                  <p>Logros: <strong className="text-ink">{resetSummary.deleted.userAchievements}</strong></p>
                  <p>Cupones: <strong className="text-ink">{resetSummary.deleted.couponPurchases}</strong></p>
                  <p>Rankings: <strong className="text-ink">{resetSummary.deleted.rankingSnapshots}</strong></p>
                  <p>Eventos: <strong className="text-ink">{resetSummary.deleted.events}</strong></p>
                </div>
              </div>
              <Button type="button" className="w-full" onClick={closeReset}>
                Entendido
              </Button>
            </div>
          ) : (
            <form onSubmit={performReset} className="space-y-4">
              <div className="rounded-2xl bg-soft p-4 text-xs leading-5 text-muted">
                <p className="font-semibold text-ink">Se eliminarán:</p>
                <ul className="mt-1 list-disc space-y-0.5 pl-4">
                  <li>Todas las cuentas de clientes.</li>
                  <li>Puntuaciones, visitas, códigos de entrega y sugerencias.</li>
                  <li>Movimientos de puntos y logros conseguidos.</li>
                  <li>Compras de cupones, restaurando su stock.</li>
                  <li>Rankings publicados, reconocimientos y métricas.</li>
                </ul>
                <p className="mt-2 font-semibold text-ink">
                  No se eliminan negocios, productos, menús ni cupones.
                </p>
              </div>

              <Field
                label='Escribe "REINICIAR" para confirmar'
                value={resetConfirm}
                onChange={setResetConfirm}
                placeholder="REINICIAR"
              />

              {resetError ? (
                <p className="text-sm font-semibold text-accent">
                  {resetError}
                </p>
              ) : null}

              <div className="flex gap-2">
                <Button
                  type="button"
                  variant="secondary"
                  onClick={closeReset}
                  disabled={resetting}
                >
                  Cancelar
                </Button>
                <Button
                  type="submit"
                  variant="danger"
                  className="flex-1"
                  disabled={
                    resetting ||
                    resetConfirm.trim().toUpperCase() !== "REINICIAR"
                  }
                >
                  {resetting ? "Reiniciando…" : "Confirmar reset"}
                </Button>
              </div>
            </form>
          )}
        </Modal>
      ) : null}
    </div>
  );
}
