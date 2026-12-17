"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import useSWR from "swr";
import {
  Gift,
  Inbox,
  LayoutDashboard,
  LifeBuoy,
  LogOut,
  MessageSquare,
  Settings2,
  Store,
  Trophy,
  Users,
} from "lucide-react";
import { useAuth } from "@/components/auth-provider";
import { apiFetch } from "@/lib/api";

const navigation = [
  { href: "/", label: "Resumen", icon: LayoutDashboard },
  { href: "/solicitudes", label: "Solicitudes", icon: Inbox },
  { href: "/negocios", label: "Negocios", icon: Store },
  { href: "/comentarios", label: "Comentarios", icon: MessageSquare },
  { href: "/soporte", label: "Soporte", icon: LifeBuoy },
  { href: "/usuarios", label: "Usuarios", icon: Users },
  { href: "/recompensas", label: "Recompensas", icon: Gift },
  { href: "/rankings", label: "Rankings", icon: Trophy },
];

function isActive(pathname, href) {
  if (href === "/") return pathname === "/";
  return pathname.startsWith(href);
}

export function AppShell({ children }) {
  const pathname = usePathname();
  const { user, ready, logout, readOnly } = useAuth();
  const { data: resetRequestsData } = useSWR(
    user?.role === "admin"
      ? "/admin/password-reset-requests?status=pending"
      : null,
    apiFetch,
    { revalidateOnFocus: true },
  );
  const pendingPasswordRequests = resetRequestsData?.requests?.length || 0;
  const { data: supportMessagesData } = useSWR(
    user?.role === "admin" ? "/admin/support-messages?status=pending" : null,
    apiFetch,
    { revalidateOnFocus: true },
  );
  const pendingSupportMessages = supportMessagesData?.messages?.length || 0;
  const badgeFor = (href) => {
    if (href === "/usuarios") return pendingPasswordRequests;
    if (href === "/soporte") return pendingSupportMessages;
    return 0;
  };

  if (pathname === "/login") {
    return <main className="min-h-dvh">{children}</main>;
  }

  if (!ready) {
    return (
      <div className="flex min-h-dvh items-center justify-center bg-soft text-sm text-muted">
        Cargando administración…
      </div>
    );
  }

  if (!user || user.role !== "admin") {
    return (
      <div className="flex min-h-dvh items-center justify-center bg-soft px-4">
        <div className="w-full max-w-md rounded-[28px] border border-line bg-white p-7 text-center shadow-sm">
          <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-accent">
            Administración general
          </p>
          <h1 className="mt-2 font-display text-3xl tracking-[-0.04em] text-ink">
            Acceso restringido
          </h1>
          <p className="mt-2 text-sm leading-6 text-muted">
            Inicia sesión con una cuenta administradora para continuar.
          </p>
          <Link
            href="/login"
            className="mt-5 inline-flex min-h-11 items-center justify-center rounded-full bg-accent px-5 text-sm font-semibold text-white"
          >
            Ir a iniciar sesión
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-dvh">
      <header className="sticky top-0 z-40 border-b border-line bg-white/90 backdrop-blur-md">
        <div className="mx-auto flex min-h-16 w-full max-w-7xl items-center justify-between gap-4 px-4 py-2.5 sm:px-6 min-[1800px]:max-w-[1800px]">
          <Link
            href="/"
            aria-label="comidasTop Admin, ir al inicio"
            className="flex shrink-0 items-center gap-1.5 font-display text-[24px] leading-none tracking-[-0.055em] sm:gap-2 sm:text-[26px]"
          >
            <Image
              src="/logoreal.png"
              alt=""
              width={40}
              height={40}
              priority
              className="h-11 w-11 shrink-0 rounded-full object-contain sm:h-[52px] sm:w-[52px]"
            />
            <span>
              <span className="text-ink">comidas</span>
              <span className="text-accent">Top</span>
            </span>
            <span className="hidden text-[10px] font-semibold uppercase tracking-[0.16em] text-muted sm:inline">
              Admin
            </span>
          </Link>

          <nav
            aria-label="Navegación de administración"
            className="hidden min-w-0 items-center gap-1 lg:flex"
          >
            {navigation.map(({ href, label, icon: Icon }) => {
              const active = isActive(pathname, href);
              const badgeCount = badgeFor(href);
              return (
                <Link
                  key={href}
                  href={href}
                  aria-label={label}
                  title={label}
                  className={`flex min-h-10 items-center gap-2 rounded-full px-4 text-sm font-semibold transition ${
                    active
                      ? "bg-accent text-white"
                      : "text-muted hover:bg-beige hover:text-ink"
                  }`}
                >
                  <span className="relative inline-flex shrink-0">
                    <Icon className="h-[18px] w-[18px]" aria-hidden="true" />
                    {badgeCount ? (
                      <span className="absolute -right-2 -top-2 flex h-4 min-w-4 items-center justify-center rounded-full bg-mustard px-1 text-[9px] font-bold leading-none text-ink ring-2 ring-white">
                        {badgeCount > 9 ? "9+" : badgeCount}
                      </span>
                    ) : null}
                  </span>
                  <span className="hidden min-[1800px]:inline">{label}</span>
                </Link>
              );
            })}
            <Link
              href="/configuracion"
              aria-label="Configuración"
              title="Configuración"
              className={`flex min-h-10 items-center gap-2 rounded-full px-4 text-sm font-semibold transition ${
                isActive(pathname, "/configuracion")
                  ? "bg-accent text-white"
                  : "text-muted hover:bg-beige hover:text-ink"
              }`}
            >
              <Settings2 className="h-[18px] w-[18px]" aria-hidden="true" />
              <span className="hidden min-[1800px]:inline">Configuración</span>
            </Link>
          </nav>

          <div className="flex shrink-0 items-center gap-2">
            {readOnly ? (
              <span className="hidden rounded-full bg-amber-tint px-2.5 py-1 text-[10px] font-semibold text-[#6a4700] sm:inline">
                Supervisor · solo lectura
              </span>
            ) : null}
            <span className="hidden max-w-[160px] truncate text-xs font-medium text-muted sm:block">
              {user.name}
            </span>
            <Link
              href="/configuracion"
              aria-label="Abrir configuración"
              className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full transition lg:hidden ${
                isActive(pathname, "/configuracion")
                  ? "bg-accent text-white"
                  : "text-muted hover:bg-beige hover:text-ink"
              }`}
            >
              <Settings2 className="h-4 w-4" aria-hidden="true" />
            </Link>
            <button
              type="button"
              onClick={logout}
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-muted transition hover:bg-beige hover:text-ink"
              aria-label="Cerrar sesión"
            >
              <LogOut className="h-4 w-4" />
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto w-full max-w-7xl px-4 pb-28 pt-5 sm:px-6 lg:pb-14 min-[1800px]:max-w-[1800px]">
        {children}
      </main>

      <nav
        aria-label="Navegación inferior de administración"
        className="fixed inset-x-0 bottom-0 z-50 border-t border-line bg-white px-1 pb-[calc(env(safe-area-inset-bottom)+0.75rem)] pt-3 lg:hidden"
      >
        <div className="mx-auto flex max-w-xl items-stretch justify-between gap-0.5">
          {navigation.map(({ href, label, icon: Icon }) => {
            const active = isActive(pathname, href);
            const badgeCount = badgeFor(href);
            return (
              <Link
                key={href}
                href={href}
                className={`flex min-h-[58px] min-w-0 flex-1 flex-col items-center justify-center gap-1 rounded-2xl px-0.5 text-[10px] font-semibold transition ${
                  active
                    ? "bg-accent text-white"
                    : "text-muted hover:bg-soft hover:text-ink"
                }`}
              >
                <span className="relative inline-flex shrink-0">
                  <Icon className="h-5 w-5 shrink-0" aria-hidden="true" />
                  {badgeCount ? (
                    <span className="absolute -right-2 -top-2 flex h-4 min-w-4 items-center justify-center rounded-full bg-mustard px-1 text-[9px] font-bold leading-none text-ink ring-2 ring-white">
                      {badgeCount > 9 ? "9+" : badgeCount}
                    </span>
                  ) : null}
                </span>
                <span className="w-full truncate text-center">{label}</span>
              </Link>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
