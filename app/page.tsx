import Link from "next/link";
import { AuthPanel } from "./components/auth-panel";
import { IntakeOverview } from "./components/intake-overview";

export default function Home() {
  return (
    <div className="page-shell">
      <div className="page-inner">
        <header className="site-header">
          <Link className="brand" href="/" aria-label="Intake Management Portal home">
            <div className="brand-mark" aria-hidden="true">
              <span>IM</span>
            </div>
            <div>
              <span className="brand-name">Intake Management</span>
              <span className="brand-tag">Request intake and review</span>
            </div>
          </Link>
          <p className="header-note">For requesters, PMO, and approvers</p>
        </header>

        <main id="main-content" className="content-grid">
          <AuthPanel />
          <IntakeOverview />
        </main>

        <footer className="page-footer">
          <p>
            Use this portal to submit intake requests and follow review decisions.
            If you need access, create an account and confirm your email address.
          </p>
        </footer>
      </div>
    </div>
  );
}
