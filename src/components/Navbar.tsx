"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { FaRocket, FaUser, FaSignOutAlt, FaBars, FaTimes } from "react-icons/fa";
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

  return (
    <nav className={styles.navbar} style={{ position: 'fixed', top: 0, left: 0, right: 0, zIndex: 1000 }}>
      <div className={styles.navContainer}>
        <div
          className={styles.logo}
          onClick={() => router.push("/dashboard")}
          style={{ cursor: 'pointer' }}
        >
          <FaRocket className={styles.logoIcon} />
          JobFlow
        </div>
        <div className={styles.navLinks}>
          <a href="#skills" className={styles.navLink}>Skills</a>
          <a href="#projects" className={styles.navLink}>Projects</a>
          <a href="#application-tracker" className={styles.navLink}>Jobs</a>
          <a href="#analytics" className={styles.navLink}>Analytics</a>
          <a href="#recommendations" className={styles.navLink}>Recommendations</a>
          <a href="#blog" className={styles.navLink}>Blog & Articles</a>
          <a href="#contact" className={styles.navLink}>Contact</a>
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
            href="#analytics"
            className={styles.navLink}
            onClick={() => setIsMenuOpen(false)}
          >
            Analytics
          </a>
          
          <div className={styles.navButtons}>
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
