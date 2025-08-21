"use client";

import React from "react";
import styles from "../styles/Portfolio.module.css";
import { useRouter } from "next/navigation";

const Navbar = () => {
  const router = useRouter();

  const handleLogout = async () => {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/login");
  };

  return (
    <nav className={styles.navbar}>
      <ul className={styles.navList}>
        <li><a className={styles.navLink} href="#skills">Skills</a></li>
        <li><a className={styles.navLink} href="#resume">Resume</a></li>
        <li><a className={styles.navLink} href="#projects">Projects</a></li>
        <li><a className={styles.navLink} href="#job-agent">Job Agent</a></li>
        <li><a className={styles.navLink} href="#application-tracker">Application Tracker</a></li>
        <li><a className={styles.navLink} href="#recommendations">Recommendations</a></li>
        <li><a className={styles.navLink} href="#blog">Blog</a></li>
        <li><a className={styles.navLink} href="#contact">Contact</a></li>
        <li>
          <button className={styles.logoutButton} onClick={handleLogout}>
            Logout
          </button>
        </li>
      </ul>
    </nav>
  );
};

export default Navbar;