"use client";

import { useState } from "react";
import Link from "next/link";
import { FaRocket, FaSearch, FaChartLine, FaEnvelope, FaLinkedin, FaGithub, FaBriefcase, FaUsers, FaLightbulb, FaShieldAlt, FaClock, FaCheckCircle, FaArrowRight, FaPlay, FaStar } from "react-icons/fa";
import styles from "../styles/Landing.module.css";

const LandingPage = () => {
  const [isMenuOpen, setIsMenuOpen] = useState(false);

  const features = [
    {
      icon: <FaRocket className={styles.featureIcon} />,
      title: "AI-Powered Job Matching",
      description: "Our AI analyzes job postings and matches them with your skills, increasing your chances of landing interviews by 300%.",
      color: "#FF6B6B"
    },
    {
      icon: <FaSearch className={styles.featureIcon} />,
      title: "Real-Time Job Search",
      description: "Search jobs from LinkedIn, Glassdoor, Indeed, and more. Get instant notifications for new opportunities.",
      color: "#4ECDC4"
    },
    {
      icon: <FaChartLine className={styles.featureIcon} />,
      title: "Smart Application Tracking",
      description: "Track all your applications with intelligent insights, ATS scores, and automated follow-ups.",
      color: "#45B7D1"
    },
    {
      icon: <FaEnvelope className={styles.featureIcon} />,
      title: "Automated Email System",
      description: "Never miss a follow-up. Our system sends personalized emails and tracks responses automatically.",
      color: "#96CEB4"
    },
    {
      icon: <FaBriefcase className={styles.featureIcon} />,
      title: "Portfolio Generator",
      description: "Create stunning portfolios that showcase your work and attract top employers in minutes.",
      color: "#FFEAA7"
    },
    {
      icon: <FaUsers className={styles.featureIcon} />,
      title: "Network Integration",
      description: "Connect with industry professionals and get referrals through our smart networking features.",
      color: "#DDA0DD"
    }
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
    }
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
    }
  ];

  return (
    <div className={styles.landingPage}>
      {/* Navigation */}
      <nav className={styles.navbar}>
        <div className={styles.navContainer}>
          <div className={styles.logo}>
            <FaRocket className={styles.logoIcon} />
            <span>JobFlow</span>
          </div>
          <div className={`${styles.navMenu} ${isMenuOpen ? styles.navMenuOpen : ''}`}>
            <a href="#features" className={styles.navLink}>Features</a>
            <a href="#comparison" className={styles.navLink}>Why Us</a>
            <a href="#testimonials" className={styles.navLink}>Reviews</a>
            <div className={styles.navButtons}>
              <Link href="/login" className={styles.loginBtn}>Login</Link>
              <Link href="/register" className={styles.signupBtn}>Get Started</Link>
            </div>
          </div>
          <button 
            className={styles.mobileMenuBtn}
            onClick={() => setIsMenuOpen(!isMenuOpen)}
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
              <button className={styles.secondaryBtn}>
                <FaPlay className={styles.btnIcon} />
                Watch Demo
              </button>
            </div>
            <div className={styles.heroStats}>
              <div className={styles.stat}>
                <span className={styles.statNumber}>10K+</span>
                <span className={styles.statLabel}>Jobs Found</span>
              </div>
              <div className={styles.stat}>
                <span className={styles.statNumber}>85%</span>
                <span className={styles.statLabel}>Success Rate</span>
              </div>
              <div className={styles.stat}>
                <span className={styles.statNumber}>2.5x</span>
                <span className={styles.statLabel}>Faster Hiring</span>
              </div>
            </div>
          </div>
          <div className={styles.heroVisual}>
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
            {features.map((feature, index) => (
              <div key={index} className={styles.featureCard}>
                <div className={styles.featureIconWrapper} style={{ backgroundColor: `${feature.color}20` }}>
                  {feature.icon}
                </div>
                <h3 className={styles.featureTitle}>{feature.title}</h3>
                <p className={styles.featureDescription}>{feature.description}</p>
              </div>
            ))}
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
