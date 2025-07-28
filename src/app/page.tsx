"use client";

import Navbar from '../components/Navbar';
import ResumeSection from '../components/ResumeSection';
import ConnectsSection from '../components/ContactSection';
import RecommendationsSection from '../components/RecommendationsSection';
import SkillsSection from '../components/SkillsSection';
import BlogSection from '../components/BlogSection';
import ProjectsSection from '../components/ProjectsSection';
import ConnectLinksFooter from '../components/ConnectLinksFooter';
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

export default function Home() {
  return (
    <main style={{ fontFamily: 'sans-serif', scrollBehavior: 'smooth' }}>
      <Navbar />
      <div style={{ paddingTop: '5rem' }}>
        <IntroSection />
        <SkillsSection />
        <ResumeSection />
        <ProjectsSection />
        <RecommendationsSection />
        <BlogSection />
        <ConnectsSection />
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
