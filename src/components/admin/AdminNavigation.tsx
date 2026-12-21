
"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import "./admin-navigation.css";
type Props = {
  user: {
    name: string;
    email: string;
    role: string;
  };
};

const menus = [
  { label: "Dashboard", href: "/admin", icon: "⌂" },
  { label: "Proyek", href: "/admin/projects", icon: "▣" },
  { label: "Artikel", href: "/admin/posts", icon: "▤" },
  { label: "Pengalaman", href: "/admin/experiences", icon: "◷" },
  { label: "Keahlian", href: "/admin/skills", icon: "◇" },
  { label: "Profil", href: "/admin/profile", icon: "◎" },
  { label: "Pengaturan", href: "/admin/settings", icon: "⚙" },
];

export default function AdminNavigation({ user }: Props) {
  const pathname = usePathname();
  const router = useRouter();

  async function handleLogout() {
    const confirmed = window.confirm("Apakah Anda yakin ingin logout?");
    if (!confirmed) return;

    const response = await fetch("/api/admin/logout", {
      method: "POST",
    });

    if (response.ok) {
      router.replace("/admin/login");
      router.refresh();
    }
  }

  return (
    <aside className="adminSidebar">
      <Link href="/admin" className="adminBrand">
        <span className="adminBrandIcon">JV</span>
        <span>
          <strong>Jumpa Virtual</strong>
          <small>CONTENT MANAGEMENT</small>
        </span>
      </Link>

      <div className="adminMenuLabel">MENU UTAMA</div>

      <nav className="adminMenu">
        {menus.map((menu) => {
          const active =
            menu.href === "/admin"
              ? pathname === "/admin"
              : pathname.startsWith(menu.href);

          return (
            <Link
              href={menu.href}
              key={menu.href}
              className={`adminMenuItem ${active ? "active" : ""}`}
            >
              <span>{menu.icon}</span>
              {menu.label}
            </Link>
          );
        })}
      </nav>

      <div className="adminSidebarBottom">
        <div className="adminSidebarUser">
          <div className="adminUserAvatar">
            {user.name.charAt(0).toUpperCase()}
          </div>
          <div>
            <strong>{user.name}</strong>
            <small>{user.role}</small>
          </div>
        </div>

        <button onClick={handleLogout} className="adminLogout">
          ↪ Keluar dari Admin
        </button>

        <Link href="/" className="adminBack">
          ← Kembali ke Website
        </Link>
      </div>
    </aside>
  );
}
