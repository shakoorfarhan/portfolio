"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { FaRocket, FaUser, FaSignOutAlt, FaBars, FaTimes } from "react-icons/fa";
import styles from "../styles/Auth.module.css";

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
        
        <div className={`${styles.navMenu} ${isMenuOpen ? styles.navMenuOpen : ''}`}>
          <a 
            href="#dashboard" 
            className={styles.navLink}
            onClick={() => setIsMenuOpen(false)}
          >
            Dashboard
          </a>
          <a 
            href="#jobs" 
            className={styles.navLink}
            onClick={() => setIsMenuOpen(false)}
          >
            Jobs
          </a>
          <a 
            href="#profile" 
            className={styles.navLink}
            onClick={() => setIsMenuOpen(false)}
          >
            Profile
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