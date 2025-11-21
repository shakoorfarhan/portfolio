"use client";

import Link from "next/link";
import { FaArrowLeft, FaRocket } from "react-icons/fa";
import styles from "../styles/Portfolio.module.css";

export default function PortfolioPreviewNavbar() {
  return (
    <div className={styles.previewNavBar}>
      <div className={styles.previewNavInner}>
        <Link href="/dashboard" className={styles.previewNavBrand}>
          <FaRocket />
          <span>JobPilot</span>
        </Link>
        <div className={styles.previewNavActions}>
          <Link href="/profile" className={styles.previewNavLink}>
            Edit Profile
          </Link>
          <Link href="/dashboard" className={styles.previewNavLink}>
            Dashboard
          </Link>
          <Link href="/portfolio" className={styles.previewNavLink}>
            <FaArrowLeft /> Back
          </Link>
        </div>
      </div>
    </div>
  );
}
