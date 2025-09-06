import React from 'react';
import { useState } from 'react';
import { FaPhp, FaDocker, FaAws, FaGitlab, FaHtml5, FaJs, FaDatabase, FaReact } from 'react-icons/fa';
import { SiSymfony, SiSonarcloud, SiMysql, SiMarkdown, SiTypescript,SiLaravel, SiGraphql, SiApollographql, SiStyledcomponents, SiWordpress, SiLighthouse } from 'react-icons/si';
import styles from '../styles/Portfolio.module.css';
import Modal from './Modal';

type Tech = { name: string; icon: React.ReactNode };
type Project = {
  id?: string;       // stable key
  name: string;
  period: string;
  tech: Tech[];
  highlights: string[];
};

type UserProject = {
  id: string;
  title: string;
  description: string | null;
  link: string | null;
  thumbnail: string | null;
};
const projects = [
  {
    name: 'Backoffice (remind.me gmbh)',
    period: 'Jun 2023 - July 2025',
    tech: [
      { name: 'PHP', icon: <FaPhp /> },
      { name: 'Symfony', icon: <SiSymfony /> },
      { name: 'Sonata Admin', icon: <SiSonarcloud /> },
      { name: 'Doctrine ORM', icon: <FaDatabase /> },
      { name: 'MySQL', icon: <SiMysql /> },
      { name: 'Twig', icon: <span className={styles.techBadge}>Twig</span> },
      { name: 'HTML', icon: <FaHtml5 /> },
      { name: 'JavaScript', icon: <FaJs /> },
      { name: 'Docker', icon: <FaDocker /> },
      { name: 'AWS', icon: <FaAws /> },
      { name: 'GitLab CI/CD', icon: <FaGitlab /> },
      { name: 'CloudWatch', icon: <span className={styles.techBadge}>CloudWatch</span> },
      { name: 'Markdown', icon: <SiMarkdown /> },
    ],
    highlights: [
      'Led development of complex backoffice interfaces using Symfony and Sonata Admin, enabling customer support teams to efficiently manage user data, contracts, and energy tariff renewals.',
      'Designed and optimized advanced Doctrine filters and list views in Sonata Admin for large datasets, significantly improving data accessibility and reducing query response times by up to 35%.',
      'Implemented Markdown-rendered fields in backoffice editors for email templates and user-facing content, streamlining content creation for non-technical staff.',
      'Developed secure modules for managing and exporting personal user data, ensuring full compliance with GDPR and data protection policies.',
      'Maintained Docker-based development environments and contributed to GitLab CI/CD pipelines, improving deployment reliability and cutting staging setup time by 50%.',
      'Worked closely with product owners and QA from the German core team to translate business requirements into scalable, production-ready features under Agile sprints.'
    ]
  },
  {
    name: 'Remind.me GmbH – Frontend Application',
    period: 'Nov 2023 - Aug 2024',
    tech: [
      { name: 'TypeScript', icon: <SiTypescript /> },
      { name: 'React', icon: <FaReact /> },
      { name: 'GraphQL', icon: <SiGraphql /> },
      { name: 'Apollo Client', icon: <SiApollographql /> },
      { name: 'Styled Components', icon: <SiStyledcomponents /> },
      { name: 'WordPress', icon: <SiWordpress /> },
      { name: 'Docker', icon: <FaDocker /> },
      { name: 'GitLab CI/CD', icon: <FaGitlab /> },
      { name: 'AWS S3', icon: <FaAws /> },
      { name: 'CloudFront', icon: <span className={styles.techBadge}>CloudFront</span> },
      { name: 'Lighthouse', icon: <SiLighthouse /> },
    ],
    highlights: [
      'Migrated an existing WordPress-based application to a modern architecture using TypeScript, React, and GraphQL, enhancing maintainability and aligning with the latest development practices.',
      'Built reusable React components integrated with GraphQL via Apollo Client, resulting in faster data fetching and improved frontend/backend separation.',
      'Conducted in-depth performance audits using Lighthouse and implemented key optimizations such as lazy loading, code splitting, and image compression—improving page load times by up to 40%.',
      'Introduced a component-based design system using Styled Components, significantly reducing CSS code duplication and ensuring UI consistency across the platform.',
      'Refactored key user-facing pages to follow semantic HTML and accessibility guidelines (WCAG), contributing to improved SEO scores and user experience.',
      'Utilized Docker and GitLab CI/CD for streamlined development workflows and continuous delivery. Deployed static frontend assets to AWS S3 + CloudFront for high availability and scalability.',
      'Participated in sprint planning and feature grooming with cross-functional teams, delivering user-facing features with continuous feedback loops from stakeholders and QA.'
    ]
  },
  {
    name: 'SubscriptionFlow',
    period: 'Nov 2022 - Mar 2023',
    tech: [
      { name: 'React', icon: <FaReact /> },
      { name: 'GraphQL', icon: <SiGraphql /> },
      { name: 'Apollo Client', icon: <SiApollographql /> },
      { name: 'Styled Components', icon: <SiStyledcomponents /> },
      {name: 'Laravel', icon: <SiLaravel />},
      { name: 'Docker', icon: <FaDocker /> },
      { name: 'GitLab CI/CD', icon: <FaGitlab /> },
      { name: 'AWS S3', icon: <FaAws /> },
      { name: 'CloudFront', icon: <span className={styles.techBadge}>CloudFront</span> },
      { name: 'Lighthouse', icon: <SiLighthouse /> },
    ],
    highlights: [
'Third-Party Integrations: Led the integration of external platforms such as Zinio and Shopify, enabling automated syncing of subscription and product data, which enhanced operational efficiency and reduced manual processing',
'Payment Gateway Implementation: Integrated multiple secure payment gateways (Walletdoc, Mollie, MultiSafepay) into the system, improving transaction success rates and supporting broader geographic coverage.',
'Custom Feature Development: Built and extended Laravel and Livewire-based modules to support dynamic subscription logic and user interactions, resulting in improved user flow and back-office manageability.',
'Frontend Enhancements: Collaborated on UI improvements using Vue.js and JavaScript, enhancing usability and delivering a 25% increase in user engagement during beta testing.',
'SFTP Automation: Implemented automated file exchange between internal systems and external platforms using SFTP, reducing manual effort and potential data mismatches.',
'Code Quality & Reviews: Established coding best practices, conducted thorough code reviews, and optimized system performance, contributing to faster delivery cycles and reduced technical debt.',
'Transactional Optimization: Improved payment-related transaction handling logic, resulting in a 15% boost in successful transactions and a more stable checkout flow.'
    ]
  },
  {
    name: 'EKomi Connect',
    period: 'Jan 2020 - Nov 2022',
    tech: [
      {name: 'Symfony', icon: <SiSymfony />},
      { name: 'Docker', icon: <FaDocker /> },
      { name: 'GitLab CI/CD', icon: <FaGitlab /> },
      { name: 'AWS S3', icon: <FaAws /> },
      {name: 'AWS SQS', icon: <FaAws />},
      { name: 'CloudFront', icon: <span className={styles.techBadge}>CloudFront</span> },
      { name: 'Lighthouse', icon: <SiLighthouse /> },
    ],
    highlights: [
      'Centralized Authorization: Developed a unified authorization layer across all microservices using OAuth 2.0, reducing manual role management and permission conflicts by 30%.',
      'Third-Party Integrations: Integrated services including Mailjet, Bugsnag, Swagger, and Webshrinker to enhance email delivery, real-time monitoring, API documentation, and application security.',
      'Docker & Environment Automation: Customized Dockerfiles and container workflows to align with evolving app requirements, accelerating local environment setup by 40%.',
      'Admin Panel Customization: Enhanced EasyAdmin and SonataAdmin interfaces by building tailored features, improving internal usability and streamlining admin operations.',
      'REST API Development: Designed and deployed RESTful APIs with complete Swagger UI documentation, ensuring seamless integration for frontend and third-party consumers.',
      'Microservices Communication: Engineered reliable inter-service communication through optimized REST API protocols, improving data consistency and reducing latency.',
      'Reusable Symfony Bundles: Created a plug-and-play Symfony bundle for internal use across microservices, reducing future dev time by 20%.',
      'Performance Optimization: Applied advanced coding practices and query tuning to reduce page load times by 25% and improve overall Code Climate maintainability scores.',
      'Custom Feature Adaptation: Extended existing Symfony bundles to meet evolving business needs, accelerating deployment cycles and achieving a 15% reduction in development time'
    ]
  },
  {
    name: 'EKomi Mail2DB',
    period: 'Jan 2021 - Nov 2022',
    tech: [
      {name: 'Symfony', icon: <SiSymfony />},
      { name: 'Docker', icon: <FaDocker /> },
      { name: 'GitLab CI/CD', icon: <FaGitlab /> },
      { name: 'AWS S3', icon: <FaAws /> },
      {name: 'AWS SQS', icon: <FaAws />},
      { name: 'CloudFront', icon: <span className={styles.techBadge}>CloudFront</span> },
      { name: 'Lighthouse', icon: <SiLighthouse /> },
    ],
    highlights: [
    'Microservices & Ecosystem Management: Oversaw a complex ecosystem of Symfony-based microservices, implementing RESTful APIs and webhooks to streamline inter-service communication—resulting in a 20% reduction in data latency and improved overall system efficiency.',
    'Gmail Service Integration: Refactored architecture for interacting with Gmail using php-imap and Google API, reducing API errors by 30% and improving the reliability of email workflows.',
    'UI/UX Customization: Led UI enhancements and customizations using JavaScript, jQuery, and Symfony Admin Bundle, resulting in a 15% boost in user engagement and more intuitive workflows.',
    'AWS & DevOps Automation: Managed AWS resources and automated configuration management using AWS CLI and Chamber, reducing deployment time by 25% and increasing team agility.',
    'Monitoring & API Integrations: Integrated third-party services like Mailjet, Mandrill, and Swagger, and implemented monitoring tools including Bugsnag, Kibana, and Grafana—reducing time-to-detect errors by 40% and increasing system observability.',
    'Database Optimization: Re-engineered MySQL queries to reduce latency, achieving a 20% improvement in database response times and increasing application throughput.',
    'System-Wide Impact: Led continuous performance and code quality improvements, achieving 99.9% uptime and boosting code maintainability by 10% across the platform.'
    ]
  },
  {
    name: 'EKomi Product2.0',
    period: 'Jan 2021 - Nov 2022',
    tech: [
      {name: 'Symfony', icon: <SiSymfony />},
      { name: 'Docker', icon: <FaDocker /> },
      { name: 'GitLab CI/CD', icon: <FaGitlab /> },
      { name: 'AWS S3', icon: <FaAws /> },
      {name: 'AWS SQS', icon: <FaAws />},
      { name: 'CloudFront', icon: <span className={styles.techBadge}>CloudFront</span> },
      { name: 'Lighthouse', icon: <SiLighthouse /> },
    ],
    highlights: [
      'SQS Task Management: Developed a robust task queuing system using Symfony and AWS SQS, reducing server load during peak hours and increasing task processing speed by 30%.',
      'Cloud-Based Scheduling: Engineered automated task scheduling with Symfony Scheduler Bundle and AWS CloudWatch, cutting manual intervention by 70% and boosting system reliability',
      'Asynchronous Queue Integration: Seamlessly integrated Amazon SQS for background job processing, optimizing job priorities and queue algorithms to improve throughput by 25%.',
      'AWS S3 File Handling: Built a secure, scalable file interaction layer with AWS S3, implementing encryption and fine-grained access policies to enhance data security and compliance.',
      'Performance & Code Quality: Led front-end and backend optimization efforts—refactored database queries, tuned JavaScript and jQuery performance—achieving a 40% improvement in response time and a 20% boost in code maintainability.'
    ]
  }
];

export default function ProjectsSection({ userProjects = [] }: { userProjects?: UserProject[] }) {
  const [openProject, setOpenProject] = useState<Project | null>(null);

  // Use user projects if available, otherwise use default projects
  const projectsToShow: Project[] = userProjects.length > 0 ? userProjects.map((proj) => ({
    id: proj.id,
    name: proj.title,
    period: "Personal Project",
    tech: [], // User projects don't have tech stack defined
    highlights: [proj.description || "No description available"]
  })) : projects;

  return (
    <section id="projects" className={styles.section}>
      <h2 className={styles.sectionTitle}>Projects</h2>

      <div className={styles.cardList}>
        {projectsToShow.map((project, idx) => {
          const uid =
            project.id ??
            `${(project.name || "project")
              .toLowerCase()
              .replace(/[^a-z0-9]+/g, "-")}-${idx}`;

          return (
            <div className={styles.card} key={uid}>
              <div className={styles.cardName} style={{ fontSize: "1.08rem", marginBottom: "0.2rem" }}>
                {project.name}
              </div>

              <div style={{ color: "#888", fontSize: "0.98rem", marginBottom: "0.7rem" }}>
                {project.period}
              </div>

              <div className={styles.skillsGrid} style={{ margin: "0 0 0.5rem 0", gap: "0.32rem 0.7rem" }}>
                {project.tech.map((tech) => (
                  <span className={styles.skillIcon} key={tech.name} title={tech.name}>
                    {tech.icon}
                  </span>
                ))}
              </div>

              <hr className={styles.projectDivider} />

              {/* Show only first line in the card */}
              <ul className={styles.projectHighlights}>
                {project.highlights.slice(0, 1).map((hl, i) => (
                  <li key={i}>{hl}</li>
                ))}
              </ul>

              <button
                className={styles.showMoreBtn}
                onClick={() => setOpenProject(project)}
                aria-haspopup="dialog"
                aria-controls={`project-modal`}
              >
                Details
              </button>
            </div>
          );
        })}
      </div>

      {/* Modal */}
      <Modal
  open={!!openProject}
  onClose={() => setOpenProject(null)}
  title={openProject?.name}
>
  {openProject && (
    <div style={{ display: "flex", flexDirection: "column", gap: "1rem" }}>
      {/* Period */}
      <div style={{ fontSize: "0.95rem", color: "#555" }}>
        <strong style={{ fontWeight: 600 }}>Duration:</strong> {openProject.period}
      </div>

      {/* Tech stack */}
      <div>
        <h4 style={{ margin: "0 0 0.5rem 0", fontSize: "1rem", fontWeight: 600 }}>
          Tech Stack
        </h4>
        <div
          className={styles.skillsGrid}
          style={{ gap: "0.5rem 0.75rem", flexWrap: "wrap" }}
        >
          {openProject.tech.map((tech) => (
            <span
              key={tech.name}
              title={tech.name}
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: "0.35rem",
                padding: "0.3rem 0.6rem",
                border: "1px solid #e0e0e0",
                borderRadius: "8px",
                fontSize: "0.9rem",
              }}
            >
              {tech.icon} <span>{tech.name}</span>
            </span>
          ))}
        </div>
      </div>

      {/* Highlights */}
      <div>
        <h4 style={{ margin: "0 0 0.5rem 0", fontSize: "1rem", fontWeight: 600 }}>
          Highlights
        </h4>
        <ul
          style={{
            margin: 0,
            paddingLeft: "1.25rem",
            lineHeight: "1.6",
            color: "#333",
          }}
        >
          {openProject.highlights.map((hl, i) => (
            <li key={i} style={{ marginBottom: "0.4rem" }}>
              {hl}
            </li>
          ))}
        </ul>
      </div>
    </div>
  )}
</Modal>
    </section>
  );
}