"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { FaRocket, FaUser, FaSignOutAlt, FaBars, FaTimes, FaEye } from "react-icons/fa";
import styles from "../styles/Portfolio.module.css";

const Navbar = () => {
  const router = useRouter();
  const [isMenuOpen, setIsMenuOpen] = useState(false);

  const handleLogout = async () => {
    try {
      await fetch("/api/auth/logout", { method: "POST" });
      router.push("/");
    } catch (error) {
      console.error("Logout failed:", error);
    }
  };

  const anchorLinks = [
    { label: "Newsfeed", href: "#newsfeed", isDefault: true },
    { label: "Skills", href: "#skills" },
    { label: "Projects", href: "#projects" },
    { label: "Jobs", href: "#application-tracker" },
    { label: "Analytics", href: "#analytics" },
    { label: "API Token", href: "#api-token" },
    { label: "Recommendations", href: "#recommendations" },
    { label: "Blog & Articles", href: "#blog" },
    { label: "Contact", href: "#contact" },
  ];

  return (
    <nav className={styles.navbar} style={{ position: 'fixed', top: 0, left: 0, right: 0, zIndex: 1000 }}>
      <div className={styles.navContainer}>
        <div
          className={styles.logo}
          onClick={() => router.push("/dashboard")}
          style={{ cursor: 'pointer' }}
        >
          <FaRocket className={styles.logoIcon} />
          JobPilot
        </div>
        <div className={styles.navLinks}>
          {anchorLinks.map(({ href, label, isDefault }) => (
            <a 
              key={href} 
              href={href} 
              className={`${styles.navLink} ${isDefault ? styles.navLinkActive : ''}`}
              onClick={(e) => {
                if (href === "#newsfeed") {
                  e.preventDefault();
                  const element = document.getElementById("newsfeed");
                  if (element) {
                    element.scrollIntoView({ behavior: "smooth" });
                  }
                }
              }}
            >
              {label}
            </a>
          ))}
        </div>
        <div className={`${styles.navButtonsDesktop} ${styles.navButtons}`}>
          <button
            onClick={() => router.push("/portfolio/preview")}
            className={styles.previewBtn}
          >
            <FaEye style={{ marginRight: "0.5rem" }} />
            Portfolio
          </button>
          <button
            onClick={() => router.push("/profile")}
            className={styles.loginBtn}
          >
            <FaUser style={{ marginRight: "0.5rem" }} />
            Profile
          </button>
          <button onClick={handleLogout} className={styles.signupBtn}>
            <FaSignOutAlt style={{ marginRight: "0.5rem" }} />
            Logout
          </button>
        </div>
        <div className={`${styles.navMenu} ${isMenuOpen ? styles.navMenuOpen : ''}`}>
          <a
            href="#dashboard"
            className={styles.navLink}
            onClick={() => {
              window.scrollTo({ top: 0, behavior: "smooth" });
              setIsMenuOpen(false);
            }}
          >
            Dashboard
          </a>
          <a
            href="/portfolio/preview"
            className={styles.navLink}
            onClick={() => setIsMenuOpen(false)}
          >
            Preview Portfolio
          </a>
          {anchorLinks.map(({ href, label, isDefault }) => (
            <a
              key={href}
              href={href}
              className={`${styles.navLink} ${isDefault ? styles.navLinkActive : ''}`}
              onClick={(e) => {
                if (href === "#newsfeed") {
                  e.preventDefault();
                  const element = document.getElementById("newsfeed");
                  if (element) {
                    element.scrollIntoView({ behavior: "smooth" });
                  }
                }
                setIsMenuOpen(false);
              }}
            >
              {label}
            </a>
          ))}

          <div className={styles.navButtons}>
            <button
              onClick={() => {
                router.push("/portfolio/preview");
                setIsMenuOpen(false);
              }}
              className={styles.previewBtn}
            >
              <FaEye style={{ marginRight: "0.5rem" }} />
              Preview Portfolio
            </button>
            <button
              onClick={() => router.push("/profile")}
              className={styles.loginBtn}
            >
              <FaUser style={{ marginRight: '0.5rem' }} />
              Profile
            </button>
            <button
              onClick={handleLogout}
              className={styles.signupBtn}
            >
              <FaSignOutAlt style={{ marginRight: '0.5rem' }} />
              Logout
            </button>
          </div>
        </div>
        
        <button 
          className={styles.mobileMenuBtn}
          onClick={() => setIsMenuOpen(!isMenuOpen)}
        >
          {isMenuOpen ? <FaTimes /> : <FaBars />}
        </button>
      </div>
    </nav>
  );
};

export default Navbar;
