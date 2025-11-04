"use client";

import Link from "next/link";
import { FaChrome, FaRocket } from "react-icons/fa";
import { useEffect, useState } from "react";
import CookieConsentBanner from "./CookieConsentBanner";
import styles from "@/styles/Landing.module.css";
import { trackPageView } from "@/lib/analytics-client";


export default function LandingAiNavbar() {
    const [hasScrolled, setHasScrolled] = useState(false);
    const handleAddToChromeClick = () => {
        trackPageView("/ai", { pageType: "add_to_chrome_click" });
    };
    const handleTryWebAppClick = () => {
        trackPageView("/ai", { pageType: "try_web_app_click" });
    };
    useEffect(() => {
        const onScroll = () => setHasScrolled(window.scrollY > 20);
        window.addEventListener("scroll", onScroll);
        return () => window.removeEventListener("scroll", onScroll);
    }, []);

    useEffect(() => {
        trackPageView(window.location.pathname || "/ai", {
            pageType: "ai-landing",
        });
    }, []);

    return (
        // <div className={styles.landingPage}>
        <nav className={`${styles.navbar} ${hasScrolled ? styles.navbarScrolled : ""}`}>
            <div className={styles.navContainer}>
                <Link href="/" className={styles.logo}>
                    <FaRocket className={styles.logoIcon} />
                    <span>JobPilot <small style={{ opacity: 0.7 }}>AI</small></span>
                </Link>

                <div className={styles.navButtons}>
                    <a
                        href="https://chrome.google.com/webstore/detail/jobpilot/YOUR_EXTENSION_ID"
                        target="_blank"
                        rel="noopener noreferrer"
                        className={styles.signupBtn}
                        onClick={handleAddToChromeClick}
                    >
                        <FaChrome style={{ marginRight: "0.4rem" }} />
                        Add to Chrome
                    </a>
                    <Link href="/register" className={styles.loginBtn} onClick={handleTryWebAppClick}>
                        Try Web App
                    </Link>
                </div>
            </div>
            <CookieConsentBanner />
        </nav>
        // </div>
    );
}