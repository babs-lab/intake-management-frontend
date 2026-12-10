"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import type { AuthUser } from "../lib/api";
import { clearSession, readSession } from "../lib/session";

type NavItem = { href: string; label: string; icon: "doc" };

const NAV_ITEMS: NavItem[] = [
  { href: "/requests", label: "My requests", icon: "doc" },
];

function Icon({ name }: { name: "doc" | "logout" | "menu" | "close" }) {
  const common = {
    width: 20,
    height: 20,
    fill: "none",
    stroke: "currentColor",
    strokeWidth: 1.8,
    strokeLinecap: "round" as const,
    strokeLinejoin: "round" as const,
    "aria-hidden": true,
  };
  if (name === "doc") return (<svg {...common} viewBox="0 0 24 24"><path d="M14 2H7a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V7z" /><path d="M14 2v5h5" /><path d="M9 13h6M9 17h6" /></svg>);
  if (name === "logout") return (<svg {...common} viewBox="0 0 24 24"><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" /><path d="M16 17l5-5-5-5" /><path d="M21 12H9" /></svg>);
  if (name === "close") return (<svg {...common} viewBox="0 0 24 24"><path d="M6 6l12 12M18 6 6 18" /></svg>);
  return (<svg {...common} viewBox="0 0 24 24"><path d="M4 7h16M4 12h16M4 17h16" /></svg>);
}

export function AppShell({
  title,
  subtitle,
  children,
}: {
  title: string;
  subtitle?: string;
  children: React.ReactNode;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const [user, setUser] = useState<AuthUser | null>(null);
  const [ready, setReady] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    const session = readSession();
    if (!session) {
      router.replace("/");
      return;
    }
    setUser(session.user);
    setReady(true);
  }, [router]);

  function signOut() {
    clearSession();
    router.replace("/");
  }

  if (!ready) {
    return (
      <div className="app-loading" aria-live="polite">
        <div className="app-loading-card">
          <div className="app-loading-mark" aria-hidden="true"><span>IM</span></div>
          <p className="app-loading-title">Loading workspace</p>
          <p className="app-loading-text">Checking your session…</p>
        </div>
      </div>
    );
  }

  const displayName = user?.name || "User";
  const roleLabel = (user?.roles?.[0]?.name || "member").replace(/[-_]/g, " ");

  return (
    <div className="app-shell">
      <aside className={"app-sidebar " + (mobileOpen ? "is-open" : "")}>
        <div className="app-sidebar-inner">
          <div className="app-sidebar-top">
            <Link href="/requests" className="app-brand" aria-label="Intake Management home">
              <div className="app-brand-mark" aria-hidden="true"><span>IM</span></div>
              <div className="app-brand-text">
                <span className="app-brand-name">Intake</span>
                <span className="app-brand-sub">Management</span>
              </div>
            </Link>
            <button type="button" className="app-sidebar-close" aria-label="Close menu" onClick={() => setMobileOpen(false)}>
              <Icon name="close" />
            </button>
          </div>

          <div className="app-nav-group">
            <p className="app-nav-label">Menu</p>
            <nav className="app-nav" aria-label="Main navigation">
              {NAV_ITEMS.map((item) => {
                const active = pathname === item.href || pathname.startsWith(item.href + "/");
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    className={"app-nav-item " + (active ? "is-active" : "")}
                    onClick={() => setMobileOpen(false)}
                    aria-current={active ? "page" : undefined}
                  >
                    <span className="app-nav-icon"><Icon name={item.icon} /></span>
                    <span>{item.label}</span>
                  </Link>
                );
              })}
            </nav>
          </div>

          <div className="app-sidebar-foot">
            <div className="app-sidebar-user">
              <div className="app-avatar" aria-hidden="true">{displayName.slice(0, 1).toUpperCase()}</div>
              <div className="app-sidebar-user-meta">
                <p className="app-sidebar-user-name">{displayName}</p>
                <p className="app-sidebar-user-role">{roleLabel}</p>
              </div>
            </div>
          </div>
        </div>
      </aside>

      {mobileOpen ? <button className="app-overlay" aria-label="Close menu" onClick={() => setMobileOpen(false)} /> : null}

      <div className="app-main">
        <header className="app-header">
          <div className="app-header-left">
            <button className="app-menu-btn" type="button" aria-label="Open menu" onClick={() => setMobileOpen(true)}>
              <Icon name="menu" />
            </button>
            <div>
              <p className="app-header-title">{title}</p>
              {subtitle ? <p className="app-header-sub">{subtitle}</p> : null}
            </div>
          </div>
          <div className="app-header-right">
            <div className="app-header-user">
              <div className="app-avatar app-avatar-sm" aria-hidden="true">{displayName.slice(0, 1).toUpperCase()}</div>
              <div className="app-header-user-meta">
                <span className="app-header-user-name">{displayName}</span>
                <span className="app-header-user-role">{roleLabel}</span>
              </div>
            </div>
            <button type="button" className="app-signout-btn" onClick={signOut}>
              <Icon name="logout" />
              <span>Sign out</span>
            </button>
          </div>
        </header>

        <main className="app-content">{children}</main>
      </div>
    </div>
  );
}
