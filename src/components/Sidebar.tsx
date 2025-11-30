"use client";

import { useState, useEffect } from "react";
import { useRouter, usePathname } from "next/navigation";
import {
  FaRocket,
  FaHome,
  FaUser,
  FaBriefcase,
  FaChartLine,
  FaFileAlt,
  FaCog,
  FaSignOutAlt,
  FaNewspaper,
  FaProjectDiagram,
  FaAddressCard,
  FaBars,
  FaTimes,
} from "react-icons/fa";
import styles from "../styles/Dashboard.module.css";

interface NavItem {
  id: string;
  label: string;
  icon: React.ComponentType;
  href?: string;
  onClick?: () => void;
  badge?: number;
}

export default function Sidebar() {
  const router = useRouter();
  const pathname = usePathname();
  const [isMobileOpen, setIsMobileOpen] = useState(false);

  const handleLogout = async () => {
    try {
      await fetch("/api/auth/logout", { method: "POST" });
      router.push("/");
    } catch (error) {
      console.error("Logout failed:", error);
    }
  };

  const navItems: NavItem[] = [
    { id: "newsfeed", label: "Newsfeed", icon: FaNewspaper, href: "/dashboard#newsfeed" },
    { id: "dashboard", label: "Dashboard", icon: FaHome, href: "/dashboard" },
    { id: "profile", label: "Profile", icon: FaUser, href: "/profile" },
    { id: "applications", label: "Applications", icon: FaBriefcase, href: "/dashboard#applications" },
    { id: "analytics", label: "Analytics", icon: FaChartLine, href: "/dashboard#analytics" },
    { id: "documents", label: "Documents", icon: FaFileAlt, href: "/dashboard#documents" },
    { id: "projects", label: "Projects", icon: FaProjectDiagram, href: "/dashboard#projects" },
    { id: "portfolio", label: "Portfolio", icon: FaAddressCard, href: "/portfolio/preview" },
  ];

  const handleNavClick = (item: NavItem) => {
    if (item.href) {
      if (item.href.includes("#")) {
        const [path, hash] = item.href.split("#");
        if (path && path !== window.location.pathname) {
          router.push(item.href);
          setTimeout(() => {
            const element = document.getElementById(hash);
            if (element) {
              element.scrollIntoView({ behavior: "smooth" });
            }
          }, 100);
        } else {
          const element = document.getElementById(hash);
          if (element) {
            element.scrollIntoView({ behavior: "smooth" });
          }
        }
      } else {
        router.push(item.href);
      }
    }
    if (item.onClick) {
      item.onClick();
    }
    setIsMobileOpen(false);
  };

  const isActive = (item: NavItem) => {
    if (item.href?.startsWith("#")) {
      return false; // Handle hash links separately
    }
    return pathname === item.href || (item.id === "dashboard" && pathname === "/dashboard");
  };

  return (
    <>
      {/* Mobile Menu Button */}
      <button
        className={styles.mobileMenuToggle}
        onClick={() => setIsMobileOpen(!isMobileOpen)}
        aria-label="Toggle menu"
      >
        {isMobileOpen ? <FaTimes /> : <FaBars />}
      </button>

      {/* Mobile Overlay */}
      {isMobileOpen && (
        <div
          className={styles.sidebarOverlay}
          onClick={() => setIsMobileOpen(false)}
        />
      )}

      {/* Sidebar */}
      <aside
        className={`${styles.sidebar} ${isMobileOpen ? styles.sidebarOpen : ""}`}
      >
        <div className={styles.sidebarHeader}>
          <div className={styles.sidebarLogo} onClick={() => router.push("/dashboard")}>
            <FaRocket className={styles.logoIcon} />
            <span className={styles.logoText}>JobPilot</span>
          </div>
        </div>

        <nav className={styles.sidebarNav}>
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = isActive(item);
            return (
              <button
                key={item.id}
                className={`${styles.navItem} ${active ? styles.navItemActive : ""}`}
                onClick={() => handleNavClick(item)}
              >
                <Icon className={styles.navIcon} />
                <span className={styles.navLabel}>{item.label}</span>
                {item.badge && item.badge > 0 && (
                  <span className={styles.navBadge}>{item.badge}</span>
                )}
              </button>
            );
          })}
        </nav>

        <div className={styles.sidebarFooter}>
          <button
            className={styles.navItem}
            onClick={handleLogout}
          >
            <FaSignOutAlt className={styles.navIcon} />
            <span className={styles.navLabel}>Logout</span>
          </button>
        </div>
      </aside>
    </>
  );
}

