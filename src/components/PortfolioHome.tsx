// src/components/PortfolioHome.tsx
"use client";

import Navbar from "@/components/Navbar";
import SkillsSection from "./SkillsSection";
import ResumeSection from "./ResumeSection";
import ProjectsSection from "./ProjectsSection";
import JobAgentSection from "./JobAgentSection";
import ApplicationTracker from "@/components/ApplicationTracker";
import RecommendationsSection from "./RecommendationsSection";
import BlogSection from "./BlogSection";
import ContactSection from "./ContactSection";
import ConnectsSection from "./ConnectsSection";
import ConnectLinksFooter from "./ConnectLinksFooter";
import styles from '../styles/Portfolio.module.css';

const IntroSection = () => (
    <section className={styles.introSection}>
      <img
        src="/profile.png"
        alt="Farhan Shakoor profile"
        className={styles.profilePhoto}
      />
      <h1 className={styles.introTitle}>Hi, I&apos;m Farhan</h1>
      <p className={styles.introText}>
        Full-Stack Developer experienced in PHP, Symfony, Laravel, React, and Next.js. I love solving complex problems, building scalable software, and embracing new technologies. I thrive on intellectual challenges, value product ownership, and am always eager to collaborate on impactful projects. Let’s build something amazing together!
      </p>
    </section>
  );

export default function PortfolioHome() {
  return (
      <main style={{ fontFamily: 'sans-serif', scrollBehavior: 'smooth' }}>
      <Navbar />
      <div style={{ paddingTop: '5rem' }}>       
      {/* <IntroSection />

         <SkillsSection />
        <ResumeSection />
        <ProjectsSection />
        <JobAgentSection/>
        <ApplicationTracker/>
        <RecommendationsSection />
        <BlogSection />
        <ContactSection/> */}
        </div>
      <ConnectLinksFooter />
      <style jsx global>{`
        html {
          scroll-behavior: smooth;
        }
      `}</style>
    </main>
  );
}