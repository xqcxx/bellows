import Link from "next/link";
import { Logo } from "./Logo";
import { ConnectButton } from "./ConnectButton";

const tabs = [
  { href: "/vaults", label: "Vaults" },
  { href: "/position", label: "Your position" },
  { href: "/curate", label: "Curate" },
];

export function AppBar({ active }: { active?: string }) {
  return (
    <div className="bar">
      <div className="nav">
        <Link href="/" className="brand">
          <Logo />
          <span>Bellows</span>
        </Link>
        <div className="nav-links">
          {tabs.map((t) => (
            <Link key={t.href} href={t.href} className={active === t.href ? "active" : ""}>
              {t.label}
            </Link>
          ))}
        </div>
        <div className="row" style={{ gap: 10 }}>
          <span className="pill pill-pink">Unichain Sepolia</span>
          <ConnectButton />
        </div>
      </div>
    </div>
  );
}
