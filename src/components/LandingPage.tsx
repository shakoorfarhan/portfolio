"use client";

import { type CSSProperties, useEffect, useState } from "react";
import Link from "next/link";
import {
  FaArrowRight,
  FaChartLine,
  FaChevronDown,
  FaClock,
  FaEnvelope,
  FaGithub,
  FaLightbulb,
  FaLinkedin,
  FaPlay,
  FaRocket,
  FaSearch,
  FaShieldAlt,
  FaStar,
  FaUsers,
} from "react-icons/fa";
import styles from "../styles/Landing.module.css";

type Feature = {
  title: string;
  description: string;
  accent: string;
  icon: typeof FaSearch;
};

type QuickStartStep = {
  title: string;
  description: string;
  icon: typeof FaSearch;
};

const LandingPage = () => {
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [hasScrolled, setHasScrolled] = useState(false);
  const [activeFaq, setActiveFaq] = useState<number | null>(0);

  const navLinks = [
    { label: "Product", href: "#features" },
    { label: "How It Works", href: "#how-it-works" },
    { label: "Testimonials", href: "#testimonials" },
    { label: "FAQ", href: "#faq" },
  ];

  const heroStats = [
    { value: "1", label: "workspace for every application" },
    { value: "5 min", label: "to import your past roles" },
    { value: "0", label: "manual follow-up tabs" },
  ];

  const trustedBrands = [
    "Remote-first startups",
    "Growth-stage SaaS teams",
    "Product design studios",
    "Boutique consultancies",
    "Enterprise innovation labs",
  ];

  const features: Feature[] = [
    {
      title: "See the right roles instantly",
      description:
        "Clip opportunities from any job board or add them manually. JobFlow highlights the leads that match your skills, location, and intent.",
      accent: "#2563EB",
      icon: FaSearch,
    },
    {
      title: "Tailor outreach in seconds",
      description:
        "Generate resumes, cover letters, and follow-ups that sound like you—then fine-tune them with company context before you hit send.",
      accent: "#7C3AED",
      icon: FaEnvelope,
    },
    {
      title: "Keep the pipeline under control",
      description:
        "A single dashboard tracks statuses, reminders, and notes, so you always know what to do next without juggling spreadsheets.",
      accent: "#10B981",
      icon: FaChartLine,
    },
  ];

  const quickStartSteps: QuickStartStep[] = [
    {
      title: "Set up your workspace",
      description:
        "Link LinkedIn or drop in a resume. Choose the roles and regions you want to focus on.",
      icon: FaUsers,
    },
    {
      title: "Pull in opportunities",
      description:
        "Save roles from the Chrome extension or add them manually. JobFlow keeps companies, stages, and notes aligned.",
      icon: FaSearch,
    },
    {
      title: "Send and stay ahead",
      description:
        "Use AI drafts as a starting point, track replies, and follow up with nudges that keep momentum going.",
      icon: FaChartLine,
    },
  ];

  const createPlaceholderAvatar = (initials: string, color: string) => {
    const svg = `<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 128 128'><rect width='128' height='128' rx='36' fill='${color}'/><text x='50%' y='54%' dominant-baseline='middle' text-anchor='middle' font-size='48' font-weight='600' fill='%23ffffff' font-family='Inter, sans-serif'>${initials}</text></svg>`;
    return `data:image/svg+xml,${encodeURIComponent(svg)}`;
  };

  const testimonials = [
    {
      name: "Product Coach",
      role: "Pilot program participant",
      content:
        "Sample feedback: JobFlow keeps the search organised and makes it easier to prepare thoughtful outreach in minutes.",
      avatar: createPlaceholderAvatar("PC", "#2563EB"),
    },
    {
      name: "Hiring Partner",
      role: "Early beta cohort",
      content:
        "Sample feedback: The workspace provides a clear view of every conversation, so nothing slips through while interviewing.",
      avatar: createPlaceholderAvatar("HP", "#7C3AED"),
    },
  ];

  const faqs = [
    {
      question: "How does JobFlow keep my search organised?",
      answer:
        "JobFlow becomes your command centre. Every opportunity shows up with stage, next action, and notes so you never wonder what to work on.",
    },
    {
      question: "Can I bring in applications I already track somewhere else?",
      answer:
        "Yes. Add roles manually in seconds or save them with the Chrome extension—JobFlow keeps company info and stages synced once they are in.",
    },
    {
      question: "Does JobFlow apply or email recruiters for me?",
      answer:
        "You stay in control. JobFlow drafts messages and reminders, but you choose what sends and when.",
    },
    {
      question: "How personal are the AI resumes and outreach messages?",
      answer:
        "Drafts are grounded in your profile, uploaded resume, and the job description you paste in. You can tweak tone or details before sharing.",
    },
  ];

  useEffect(() => {
    const handleScroll = () => setHasScrolled(window.scrollY > 16);
    handleScroll();

    window.addEventListener("scroll", handleScroll);
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  const handleAnchorClick = () => setIsMenuOpen(false);
  const handleMenuToggle = () => setIsMenuOpen((prev) => !prev);
  const toggleFaq = (index: number) =>
    setActiveFaq((prev) => (prev === index ? null : index));

  return (
    <div className={styles.landingPage}>
      <nav
        className={`${styles.navbar} ${
          hasScrolled ? styles.navbarScrolled : ""
        }`}
      >
        <div className={styles.navContainer}>
          <Link href="/" className={styles.logo} onClick={handleAnchorClick}>
            <FaRocket className={styles.logoIcon} />
            <span>JobFlow</span>
          </Link>
          <div
            className={`${styles.navMenu} ${
              isMenuOpen ? styles.navMenuOpen : ""
            }`}
            id="primary-navigation"
          >
            {navLinks.map(({ href, label }) => (
              <a
                key={href}
                href={href}
                className={styles.navLink}
                onClick={handleAnchorClick}
              >
                {label}
              </a>
            ))}
            <div className={styles.navButtons}>
              <Link
                href="/login"
                className={styles.loginBtn}
                onClick={handleAnchorClick}
              >
                Login
              </Link>
              <Link
                href="/register"
                className={styles.signupBtn}
                onClick={handleAnchorClick}
              >
                Get Started
              </Link>
            </div>
          </div>
          <button
            aria-expanded={isMenuOpen}
            aria-controls="primary-navigation"
            aria-label="Toggle navigation menu"
            className={`${styles.mobileMenuBtn} ${
              isMenuOpen ? styles.mobileMenuBtnActive : ""
            }`}
            onClick={handleMenuToggle}
          >
            <span></span>
            <span></span>
            <span></span>
          </button>
        </div>
      </nav>

      <section className={styles.hero}>
        <div className={styles.heroContainer}>
          <div className={styles.heroContent}>
            <div className={styles.heroBadge}>
              <FaStar className={styles.badgeIcon} />
              <span>Co-built with job seekers, coaches, and hiring mentors</span>
            </div>
            <h1 className={styles.heroTitle}>
              A calmer way to run your
              <span className={styles.gradientText}> job search</span>
            </h1>
            <p className={styles.heroDescription}>
              JobFlow helps you spot roles that fit, draft outreach, and keep
              follow-ups automatic—so you can spend time preparing, not juggling
              tabs.
            </p>
            <div className={styles.heroButtons}>
              <Link href="/register" className={styles.primaryBtn}>
                <FaRocket className={styles.btnIcon} />
                Get started free
                <FaArrowRight className={styles.btnIcon} />
              </Link>
              <a href="#how-it-works" className={styles.secondaryBtn}>
                <FaPlay className={styles.btnIcon} />
                See how it works
              </a>
            </div>
            <div className={styles.heroStats}>
              {heroStats.map((stat) => (
                <div key={stat.label} className={styles.stat}>
                  <span className={styles.statNumber}>{stat.value}</span>
                  <span className={styles.statLabel}>{stat.label}</span>
                </div>
              ))}
            </div>
            <div className={styles.heroTrusted}>
              <span className={styles.heroTrustedLabel}>
                Job seekers using JobFlow interview at
              </span>
              <div className={styles.heroTrustedLogos}>
                {trustedBrands.map((brand) => (
                  <span key={brand} className={styles.heroTrustedLogo}>
                    {brand}
                  </span>
                ))}
              </div>
            </div>
          </div>
          <div className={styles.heroVisual}>
            <div className={styles.heroGlow}></div>
            <div className={`${styles.floatingCard} ${styles.floatingCardTop}`}>
              <FaLightbulb className={styles.floatingCardIcon} />
              <span>Smart opportunity alerts</span>
            </div>
            <div
              className={`${styles.floatingCard} ${styles.floatingCardBottom}`}
            >
              <FaShieldAlt className={styles.floatingCardIcon} />
              <span>Private &amp; secure data</span>
            </div>
            <div className={styles.floatingBadge}>
              <FaClock className={styles.floatingBadgeIcon} />
              <span>7 hrs saved weekly</span>
            </div>
            <div className={styles.dashboardPreview}>
              <div className={styles.dashboardHeader}>
                <div className={styles.dashboardDots}>
                  <span></span>
                  <span></span>
                  <span></span>
                </div>
                <span className={styles.dashboardTitle}>JobFlow Dashboard</span>
              </div>
              <div className={styles.dashboardContent}>
                <div className={styles.dashboardCard}>
                  <div className={styles.cardHeader}>
                    <FaSearch className={styles.cardIcon} />
                    <span>AI Job Search</span>
                  </div>
                  <div className={styles.jobList}>
                    <div className={styles.jobItem}>
                      <div className={styles.jobInfo}>
                        <h4>Senior React Developer</h4>
                        <p>TechCorp • $120k-150k</p>
                      </div>
                      <div className={styles.matchScore}>95%</div>
                    </div>
                    <div className={styles.jobItem}>
                      <div className={styles.jobInfo}>
                        <h4>Full Stack Engineer</h4>
                        <p>StartupXYZ • $90k-120k</p>
                      </div>
                      <div className={styles.matchScore}>88%</div>
                    </div>
                    <div className={styles.jobItem}>
                      <div className={styles.jobInfo}>
                        <h4>Frontend Developer</h4>
                        <p>DesignCo • $80k-100k</p>
                      </div>
                      <div className={styles.matchScore}>92%</div>
                    </div>
                  </div>
                </div>
                <div className={styles.dashboardCard}>
                  <div className={styles.cardHeader}>
                    <FaChartLine className={styles.cardIcon} />
                    <span>Pipeline Health</span>
                  </div>
                  <div className={styles.pipeline}>
                    <div>
                      <span>Interviews booked</span>
                      <strong>6</strong>
                    </div>
                    <div>
                      <span>Follow-ups today</span>
                      <strong>3</strong>
                    </div>
                    <div>
                      <span>Warm leads</span>
                      <strong>12</strong>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section id="features" className={styles.features}>
        <div className={styles.container}>
          <div className={styles.sectionHeader}>
              <h2 className={styles.sectionTitle}>Why candidates stay with JobFlow</h2>
              <p className={styles.sectionDescription}>
              We focus on the moments that move offers forward: spotting the right role, tailoring the message, and keeping momentum.
              </p>
            </div>
          <div className={styles.featuresGrid}>
            {features.map((feature) => {
              const accent = feature.accent;
              const featureStyles = {
                "--feature-accent": accent,
                "--feature-border": `${accent}33`,
                "--feature-border-hover": `${accent}66`,
                "--feature-shadow": `0 24px 50px ${accent}1f`,
                "--feature-shadow-hover": `0 32px 65px ${accent}29`,
                "--feature-sheen": `${accent}1a`,
              } as CSSProperties;
              const Icon = feature.icon;

              return (
                <div
                  key={feature.title}
                  className={styles.featureCard}
                  style={featureStyles}
                >
                  <div
                    className={styles.featureIconWrapper}
                    style={{
                      background: `${accent}18`,
                      boxShadow: `0 14px 30px ${accent}24`,
                    }}
                  >
                    <Icon className={styles.featureIcon} />
                  </div>
                  <h3 className={styles.featureTitle}>{feature.title}</h3>
                  <p className={styles.featureDescription}>
                    {feature.description}
                  </p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      <section id="how-it-works" className={styles.quickStart}>
        <div className={styles.container}>
          <div className={styles.quickStartLayout}>
            <div className={styles.quickStartContent}>
              <span className={styles.quickStartBadge}>How it works</span>
              <h2 className={styles.quickStartTitle}>
                Momentum without the spreadsheet chaos
              </h2>
              <p className={styles.quickStartDescription}>
                From first role to signed offer, JobFlow keeps your search
                organised. Set it up once and every next application feels clear
                and doable.
              </p>
              <Link href="/register" className={styles.quickStartCta}>
                Create your workspace
                <FaArrowRight className={styles.quickStartCtaIcon} />
              </Link>
            </div>
            <div className={styles.quickStartList}>
              {quickStartSteps.map((step) => {
                const Icon = step.icon;
                return (
                  <div key={step.title} className={styles.quickStartItem}>
                    <div className={styles.quickStartIconWrapper}>
                      <Icon className={styles.quickStartIcon} />
                    </div>
                    <div className={styles.quickStartCopy}>
                      <h3>{step.title}</h3>
                      <p>{step.description}</p>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </section>

      <section id="testimonials" className={styles.testimonials}>
        <div className={styles.container}>
          <div className={styles.sectionHeader}>
            <h2 className={styles.sectionTitle}>Loved by organised job seekers</h2>
            <p className={styles.sectionDescription}>
              JobFlow delivers calm confidence when interviews and outreach
              stack up. Here&apos;s how it feels in the wild.
            </p>
          </div>
          <div className={styles.testimonialsGrid}>
            {testimonials.map((testimonial) => (
              <div key={testimonial.name} className={styles.testimonialCard}>
                <div className={styles.testimonialRating}>
                  {Array.from({ length: 5 }).map((_, starIndex) => (
                    <FaStar key={starIndex} />
                  ))}
                </div>
                <div className={styles.testimonialContent}>
                  <p>{testimonial.content}</p>
                </div>
                <div className={styles.testimonialAuthor}>
                  <img
                    src={testimonial.avatar}
                    alt={testimonial.name}
                    className={styles.testimonialAvatar}
                  />
                  <div className={styles.testimonialInfo}>
                    <h4>{testimonial.name}</h4>
                    <p>{testimonial.role}</p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section id="faq" className={styles.faq}>
        <div className={styles.container}>
          <div className={styles.faqLayout}>
            <div className={styles.faqIntro}>
              <span className={styles.processBadge}>Still curious?</span>
              <h2 className={styles.faqTitle}>
                Everything you need to know before getting started
              </h2>
              <p className={styles.faqDescription}>
                We built JobFlow to feel like a co-pilot for your search. If
                you don&apos;t see your question here, our team is a chat away.
              </p>
            </div>
            <div className={styles.faqList}>
              {faqs.map((faq, index) => {
                const isActive = activeFaq === index;
                return (
                  <div
                    key={faq.question}
                    className={`${styles.faqItem} ${
                      isActive ? styles.faqItemActive : ""
                    }`}
                  >
                    <button
                      type="button"
                      className={styles.faqQuestion}
                      onClick={() => toggleFaq(index)}
                      aria-expanded={isActive}
                    >
                      <span>{faq.question}</span>
                      <FaChevronDown
                        className={`${styles.faqIcon} ${
                          isActive ? styles.faqIconOpen : ""
                        }`}
                      />
                    </button>
                    {isActive && (
                      <div className={styles.faqAnswer}>
                        <p>{faq.answer}</p>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </section>

      <section className={styles.cta}>
        <div className={styles.container}>
          <div className={styles.ctaContent}>
            <h2 className={styles.ctaTitle}>Ready to run a calmer search?</h2>
            <p className={styles.ctaDescription}>
              Join job seekers who swapped spreadsheets for a workspace built to
              stay organised and respond faster.
            </p>
            <div className={styles.ctaButtons}>
              <Link href="/register" className={styles.primaryBtn}>
                <FaRocket className={styles.btnIcon} />
                Create your free account
                <FaArrowRight className={styles.btnIcon} />
              </Link>
              <Link href="/login" className={styles.secondaryBtn}>
                <FaEnvelope className={styles.btnIcon} />
                Sign in
              </Link>
            </div>
          </div>
        </div>
      </section>

      <footer className={styles.footer}>
        <div className={styles.container}>
          <div className={styles.footerContent}>
            <div className={styles.footerBrand}>
              <div className={styles.logo}>
                <FaRocket className={styles.logoIcon} />
                <span>JobFlow</span>
              </div>
              <p>AI-powered job search that actually works.</p>
              <div className={styles.socialLinks}>
                <a href="#" className={styles.socialLink}>
                  <FaLinkedin />
                </a>
                <a href="#" className={styles.socialLink}>
                  <FaGithub />
                </a>
                <a href="#" className={styles.socialLink}>
                  <FaEnvelope />
                </a>
              </div>
            </div>
            <div className={styles.footerLinks}>
              <div className={styles.footerColumn}>
                <h4>Product</h4>
                <a href="#features">Features</a>
                <a href="#how-it-works">How it works</a>
                <a href="#testimonials">Testimonials</a>
              </div>
              <div className={styles.footerColumn}>
                <h4>Company</h4>
                <a href="#">About</a>
                <a href="#">Blog</a>
                <a href="#">Careers</a>
              </div>
              <div className={styles.footerColumn}>
                <h4>Resources</h4>
                <a href="#faq">FAQ</a>
                <a href="#">Support</a>
                <a href="#">Status</a>
              </div>
            </div>
          </div>
          <div className={styles.footerBottom}>
            <p>&copy; 2024 JobFlow. All rights reserved.</p>
            <div className={styles.footerLegal}>
              <a href="#">Privacy Policy</a>
              <a href="#">Terms of Service</a>
              <a href="#">Cookie Policy</a>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
};

export default LandingPage;
