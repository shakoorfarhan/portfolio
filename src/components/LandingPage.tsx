"use client";

import { Fragment, cloneElement, useEffect, useState } from "react";
import type { CSSProperties } from "react";
import Link from "next/link";
import {
  FaRocket,
  FaSearch,
  FaChartLine,
  FaEnvelope,
  FaLinkedin,
  FaGithub,
  FaBriefcase,
  FaUsers,
  FaLightbulb,
  FaShieldAlt,
  FaClock,
  FaCheckCircle,
  FaArrowRight,
  FaPlay,
  FaStar,
  FaSlack,
  FaGoogle,
  FaTrello,
  FaChevronDown,
} from "react-icons/fa";
import styles from "../styles/Landing.module.css";

const LandingPage = () => {
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [hasScrolled, setHasScrolled] = useState(false);
  const [activeFaq, setActiveFaq] = useState<number | null>(0);

  const features = [
    {
      icon: <FaRocket className={styles.featureIcon} />,
      title: "AI-Powered Job Matching",
      description: "Our AI analyzes job postings and matches them with your skills, increasing your chances of landing interviews by 300%.",
      color: "#2563EB",
    },
    {
      icon: <FaSearch className={styles.featureIcon} />,
      title: "Real-Time Job Search",
      description: "Search jobs from LinkedIn, Glassdoor, Indeed, and more. Get instant notifications for new opportunities.",
      color: "#0EA5E9",
    },
    {
      icon: <FaChartLine className={styles.featureIcon} />,
      title: "Smart Application Tracking",
      description: "Track all your applications with intelligent insights, ATS scores, and automated follow-ups.",
      color: "#1D4ED8",
    },
    {
      icon: <FaEnvelope className={styles.featureIcon} />,
      title: "Automated Email System",
      description: "Never miss a follow-up. Our system sends personalized emails and tracks responses automatically.",
      color: "#10B981",
    },
    {
      icon: <FaBriefcase className={styles.featureIcon} />,
      title: "Portfolio Generator",
      description: "Create stunning portfolios that showcase your work and attract top employers in minutes.",
      color: "#1E40AF",
    },
    {
      icon: <FaUsers className={styles.featureIcon} />,
      title: "Network Integration",
      description: "Connect with industry professionals and get referrals through our smart networking features.",
      color: "#38BDF8",
    },
  ];

  const navLinks = [
    { label: "Process", href: "#process" },
    { label: "Features", href: "#features" },
    { label: "Why Us", href: "#comparison" },
    { label: "Reviews", href: "#testimonials" },
    { label: "FAQ", href: "#faq" },
  ];

  const comparisons = [
    {
      feature: "Job Search",
      us: "AI-powered matching + Real-time alerts",
      others: "Basic keyword search",
      better: true
    },
    {
      feature: "Application Tracking",
      us: "Smart insights + ATS scoring",
      others: "Simple status updates",
      better: true
    },
    {
      feature: "Email Automation",
      us: "Personalized follow-ups",
      others: "Manual email management",
      better: true
    },
    {
      feature: "Portfolio Creation",
      us: "AI-generated + Customizable",
      others: "Static templates",
      better: true
    },
    {
      feature: "Pricing",
      us: "Free forever",
      others: "$29-99/month",
      better: true
    },
  ];

  const testimonials = [
    {
      name: "Sarah Chen",
      role: "Software Engineer",
      company: "Google",
      content: "This platform helped me land my dream job at Google in just 2 weeks! The AI matching is incredible.",
      avatar: "https://images.unsplash.com/photo-1494790108755-2616b612b786?w=150&h=150&fit=crop&crop=face"
    },
    {
      name: "Marcus Johnson",
      role: "Product Manager",
      company: "Microsoft",
      content: "The automated follow-up system saved me hours every week. I got 5x more interview responses.",
      avatar: "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=150&h=150&fit=crop&crop=face"
    },
    {
      name: "Emily Rodriguez",
      role: "UX Designer",
      company: "Figma",
      content: "The portfolio generator created a stunning showcase of my work. Recruiters love it!",
      avatar: "https://images.unsplash.com/photo-1438761681033-6461ffad8d80?w=150&h=150&fit=crop&crop=face"
    },
  ];

  const heroStats = [
    { value: "10K+", label: "Jobs Found" },
    { value: "85%", label: "Success Rate" },
    { value: "2.5x", label: "Faster Hiring" },
  ];

  const trustedBrands = ["Notion", "Linear", "Stripe", "Canva", "Figma"];

  const integrations = [
    {
      name: "LinkedIn",
      category: "Sourcing",
      description: "Sync saved roles and discover hidden matches with live AI scoring.",
      icon: <FaLinkedin />,
      accent: "rgba(10, 102, 194, 1)",
      accentSoft: "rgba(10, 102, 194, 0.2)",
      shadow: "rgba(10, 102, 194, 0.22)",
    },
    {
      name: "Slack",
      category: "Collaboration",
      description: "Pipe status updates straight into hiring channels to keep teams aligned.",
      icon: <FaSlack />,
      accent: "rgba(74, 21, 75, 1)",
      accentSoft: "rgba(212, 114, 249, 0.24)",
      shadow: "rgba(212, 114, 249, 0.22)",
    },
    {
      name: "GitHub",
      category: "Portfolio",
      description: "Showcase your latest commits and projects alongside every application.",
      icon: <FaGithub />,
      accent: "rgba(36, 41, 46, 1)",
      accentSoft: "rgba(36, 41, 46, 0.18)",
      shadow: "rgba(36, 41, 46, 0.28)",
    },
    {
      name: "Google Workspace",
      category: "Docs",
      description: "Push tailored resumes and cover letters directly into Drive templates.",
      icon: <FaGoogle />,
      accent: "rgba(66, 133, 244, 1)",
      accentSoft: "rgba(66, 133, 244, 0.2)",
      shadow: "rgba(66, 133, 244, 0.24)",
    },
    {
      name: "Trello",
      category: "Productivity",
      description: "Mirror your JobFlow pipeline on Trello for teams that love boards.",
      icon: <FaTrello />,
      accent: "rgba(0, 121, 191, 1)",
      accentSoft: "rgba(0, 121, 191, 0.22)",
      shadow: "rgba(0, 121, 191, 0.24)",
    },
    {
      name: "Email Sync",
      category: "Outreach",
      description: "Track recruiter replies and auto-log follow-ups from any inbox provider.",
      icon: <FaEnvelope />,
      accent: "rgba(14, 165, 233, 1)",
      accentSoft: "rgba(14, 165, 233, 0.2)",
      shadow: "rgba(14, 165, 233, 0.22)",
    },
  ];

  const processSteps = [
    {
      icon: <FaSearch />,
      title: "Discover",
      subtext: "Intelligent sourcing engine",
      description:
        "Connect your existing profiles and let JobFlow surface the roles that align with your skills, experience, and goals.",
    },
    {
      icon: <FaLightbulb />,
      title: "Tailor",
      subtext: "AI personalization",
      description:
        "Generate tailored resumes, cover letters, and outreach messages in seconds with contextual insights for every application.",
    },
    {
      icon: <FaChartLine />,
      title: "Track",
      subtext: "Unified pipeline",
      description:
        "Monitor application progress, interview feedback, and match scores from a single, delightful dashboard built for momentum.",
    },
    {
      icon: <FaEnvelope />,
      title: "Follow Up",
      subtext: "Automated nudges",
      description:
        "Automate follow-ups and reminders so recruiters stay engaged while you focus on preparing for the conversation.",
    },
  ];

  const faqs = [
    {
      question: "How accurate are the AI job matches?",
      answer:
        "JobFlow analyzes over 45 signals from both your profile and each job description. On average, candidates see an 85% increase in relevant matches compared to manual searches.",
    },
    {
      question: "Can I import my existing applications?",
      answer:
        "Yes. Upload a CSV or connect your email and JobFlow will rebuild your pipeline, enrich each opportunity with company intel, and tag your status instantly.",
    },
    {
      question: "Do recruiters see my activity inside JobFlow?",
      answer:
        "Never without your consent. You control every integration, and we only share what you explicitly send. All data is encrypted in transit and at rest.",
    },
    {
      question: "Is there a team plan available?",
      answer:
        "We support both solo job seekers and bootcamps, with collaborative workspaces, shared templates, and interview feedback threads available on the growth plan.",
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
      {/* Navigation */}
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

      {/* Hero Section */}
      <section className={styles.hero}>
        <div className={styles.heroContainer}>
          <div className={styles.heroContent}>
            <div className={styles.heroBadge}>
              <FaStar className={styles.badgeIcon} />
              <span>Trusted by 10,000+ job seekers</span>
            </div>
            <h1 className={styles.heroTitle}>
              Land Your Dream Job with
              <span className={styles.gradientText}> AI-Powered</span>
              <br />Job Search
            </h1>
            <p className={styles.heroDescription}>
              Stop applying to hundreds of jobs blindly. Our AI finds the perfect matches, 
              tracks your applications, and automates follow-ups so you can focus on what matters.
            </p>
            <div className={styles.heroButtons}>
              <Link href="/register" className={styles.primaryBtn}>
                <FaRocket className={styles.btnIcon} />
                Start Free Trial
                <FaArrowRight className={styles.btnIcon} />
              </Link>
              <a href="#testimonials" className={styles.secondaryBtn}>
                <FaPlay className={styles.btnIcon} />
                Watch Demo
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
                Trusted by hiring teams at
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
                    <span>Application Tracker</span>
                  </div>
                  <div className={styles.trackerStats}>
                    <div className={styles.trackerItem}>
                      <span className={styles.trackerNumber}>12</span>
                      <span className={styles.trackerLabel}>Applied</span>
                    </div>
                    <div className={styles.trackerItem}>
                      <span className={styles.trackerNumber}>5</span>
                      <span className={styles.trackerLabel}>Interviews</span>
                    </div>
                    <div className={styles.trackerItem}>
                      <span className={styles.trackerNumber}>2</span>
                      <span className={styles.trackerLabel}>Offers</span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Process Section */}
      <section id="process" className={styles.process}>
        <div className={styles.processBackdrop}></div>
        <div className={styles.container}>
          <div className={styles.processLayout}>
            <div className={styles.processIntro}>
              <span className={styles.processBadge}>Flow in four steps</span>
              <h2 className={styles.processTitle}>
                Give Job Search Chaos a Calm, Guided Workflow
              </h2>
              <p className={styles.processDescription}>
                JobFlow eliminates tab overload. Import your applications, keep
                your documents aligned, and glide from discovery to offer with a
                crystal clear plan for every role.
              </p>
            </div>
            <div className={styles.processTimeline}>
              <div className={styles.processLine}></div>
              {processSteps.map((step, index) => (
                <div key={step.title} className={styles.processStep}>
                  <div className={styles.processStepIndex}>
                    <span>{index + 1}</span>
                    <div className={styles.processStepIcon}>{step.icon}</div>
                  </div>
                  <div className={styles.processStepContent}>
                    <div className={styles.processStepHeader}>
                      <h3 className={styles.processStepTitle}>{step.title}</h3>
                      <span className={styles.processStepSubtext}>
                        {step.subtext}
                      </span>
                    </div>
                    <p className={styles.processStepDescription}>
                      {step.description}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Features Section */}
      <section id="features" className={styles.features}>
        <div className={styles.container}>
          <div className={styles.sectionHeader}>
            <h2 className={styles.sectionTitle}>Why JobFlow is Different</h2>
            <p className={styles.sectionDescription}>
              We don't just help you find jobs – we revolutionize how you approach your career search.
            </p>
          </div>
          <div className={styles.featuresGrid}>
            {features.map((feature, index) => {
              const accent = feature.color;
              const featureStyles = {
                "--feature-accent": accent,
                "--feature-border": `${accent}3d`,
                "--feature-border-hover": `${accent}66`,
                "--feature-shadow": `0 24px 50px ${accent}22`,
                "--feature-shadow-hover": `0 32px 65px ${accent}2b`,
                "--feature-sheen": `${accent}1a`,
              } as CSSProperties;

              return (
                <div
                  key={index}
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
                    {cloneElement(feature.icon, {
                      style: { color: accent },
                    })}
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

      {/* Integrations Section */}
      <section className={styles.integrations}>
        <div className={styles.container}>
          <div
            className={`${styles.sectionHeader} ${styles.sectionHeaderAlt}`}
          >
            <h2 className={styles.sectionTitle}>
              Works With the Tools You Already Love
            </h2>
            <p className={styles.sectionDescription}>
              JobFlow keeps your workflow centralised. Connect your sourcing
              channels, productivity stack, and outreach tools so every action
              stays in sync without extra tabs.
            </p>
          </div>
          <div className={styles.integrationsGrid}>
            {integrations.map((integration) => {
              const integrationStyles = {
                "--integration-accent": integration.accent,
                "--integration-accent-soft": integration.accentSoft,
                "--integration-shadow": integration.shadow,
              } as CSSProperties;

              return (
                <div
                  key={integration.name}
                  className={styles.integrationCard}
                  style={integrationStyles}
                >
                  <div className={styles.integrationIcon}>
                    {cloneElement(integration.icon, {
                      style: { color: integration.accent },
                    })}
                  </div>
                  <span className={styles.integrationCategory}>
                    {integration.category}
                  </span>
                  <h3 className={styles.integrationName}>
                    {integration.name}
                  </h3>
                  <p className={styles.integrationDescription}>
                    {integration.description}
                  </p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Comparison Section */}
      <section id="comparison" className={styles.comparison}>
        <div className={styles.container}>
          <div className={styles.sectionHeader}>
            <h2 className={styles.sectionTitle}>JobFlow vs. Others</h2>
            <p className={styles.sectionDescription}>
              See why thousands of job seekers choose JobFlow over traditional job boards.
            </p>
          </div>
          <div className={styles.comparisonTable}>
            <div className={styles.comparisonHeader}>
              <div className={styles.comparisonFeature}>Feature</div>
              <div className={styles.comparisonUs}>JobFlow</div>
              <div className={styles.comparisonOthers}>Other Platforms</div>
            </div>
            {comparisons.map((item, index) => (
              <div key={index} className={styles.comparisonRow}>
                <div className={styles.comparisonFeature}>{item.feature}</div>
                <div className={`${styles.comparisonUs} ${item.better ? styles.better : ''}`}>
                  <FaCheckCircle className={styles.checkIcon} />
                  {item.us}
                </div>
                <div className={styles.comparisonOthers}>{item.others}</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Testimonials Section */}
      <section id="testimonials" className={styles.testimonials}>
        <div className={styles.container}>
          <div className={styles.sectionHeader}>
            <h2 className={styles.sectionTitle}>What Our Users Say</h2>
            <p className={styles.sectionDescription}>
              Join thousands of successful job seekers who found their dream jobs with JobFlow.
            </p>
          </div>
          <div className={styles.testimonialsGrid}>
            {testimonials.map((testimonial, index) => (
              <div key={index} className={styles.testimonialCard}>
                <div className={styles.testimonialRating}>
                  {Array.from({ length: 5 }).map((_, starIndex) => (
                    <Fragment key={starIndex}>
                      <FaStar />
                    </Fragment>
                  ))}
                </div>
                <div className={styles.testimonialContent}>
                  <p>"{testimonial.content}"</p>
                </div>
                <div className={styles.testimonialAuthor}>
                  <img src={testimonial.avatar} alt={testimonial.name} className={styles.testimonialAvatar} />
                  <div className={styles.testimonialInfo}>
                    <h4>{testimonial.name}</h4>
                    <p>{testimonial.role} at {testimonial.company}</p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* FAQ Section */}
      <section id="faq" className={styles.faq}>
        <div className={styles.container}>
          <div className={styles.faqLayout}>
            <div className={styles.faqIntro}>
              <span className={styles.processBadge}>Still curious?</span>
              <h2 className={styles.faqTitle}>
                Answers for candidates who expect more from their tools
              </h2>
              <p className={styles.faqDescription}>
                We built JobFlow to feel like a product team on your side. If
                you don&apos;t see your question here, our live team is a chat
                bubble away.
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

      {/* CTA Section */}
      <section className={styles.cta}>
        <div className={styles.container}>
          <div className={styles.ctaContent}>
            <h2 className={styles.ctaTitle}>Ready to Land Your Dream Job?</h2>
            <p className={styles.ctaDescription}>
              Join 10,000+ job seekers who are already using JobFlow to accelerate their career.
            </p>
            <div className={styles.ctaButtons}>
              <Link href="/register" className={styles.primaryBtn}>
                <FaRocket className={styles.btnIcon} />
                Get Started Free
                <FaArrowRight className={styles.btnIcon} />
              </Link>
              <Link href="/login" className={styles.secondaryBtn}>
                <FaEnvelope className={styles.btnIcon} />
                Sign In
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Footer */}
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
                <a href="#comparison">Pricing</a>
                <a href="#">API</a>
                <a href="#">Integrations</a>
              </div>
              <div className={styles.footerColumn}>
                <h4>Company</h4>
                <a href="#">About</a>
                <a href="#">Blog</a>
                <a href="#">Careers</a>
                <a href="#">Contact</a>
              </div>
              <div className={styles.footerColumn}>
                <h4>Support</h4>
                <a href="#">Help Center</a>
                <a href="#">Documentation</a>
                <a href="#">Community</a>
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
