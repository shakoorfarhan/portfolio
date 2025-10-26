import React, { useState } from "react";
import { FaExternalLinkAlt, FaGithub } from "react-icons/fa";
import styles from "../styles/Portfolio.module.css";
import Modal from "./Modal";

type UserProject = {
  id: string;
  title: string;
  description: string | null;
  link: string | null;
  thumbnail: string | null;
};

type ShowcaseProject = {
  id: string;
  name: string;
  summary: string;
  link?: string | null;
  stack: string[];
  outcomes: string[];
};

const fallbackProjects: ShowcaseProject[] = [
  {
    id: "atlas",
    name: "Atlas Hiring Assistant",
    summary:
      "End-to-end workflow that turns inbound job feeds into prioritized outreach with adaptive cadences.",
    link: "https://example.com/atlas",
    stack: ["Next.js", "TypeScript", "PostgreSQL", "OpenAI"],
    outcomes: [
      "Reduced recruiter response time by 32% through automated follow-ups.",
      "Implemented semantic search to surface high-fit roles instantly.",
      "Delivered a reusable component library for multi-brand launches.",
    ],
  },
  {
    id: "compass",
    name: "Compass Analytics Hub",
    summary:
      "Self-serve analytics layer that unified product, growth, and revenue dashboards for leadership teams.",
    link: "https://example.com/compass",
    stack: ["React", "GraphQL", "Snowflake", "Tailwind"],
    outcomes: [
      "Designed modular data panels with real-time alerting.",
      "Built row-level security controls for enterprise clients.",
      "Cut custom-report requests by 45% in the first quarter.",
    ],
  },
  {
    id: "pulse",
    name: "Pulse Candidate CRM",
    summary:
      "Collaborative hiring CRM with pipeline automation, scorecards, and collaborative commenting.",
    link: "https://example.com/pulse",
    stack: ["Remix", "Prisma", "Redis", "AWS"],
    outcomes: [
      "Synchronized ATS, calendar, and chat events into a single timeline.",
      "Shipped interview kits that improved cycle time by 27%.",
      "Implemented background jobs for sourcing and rankings.",
    ],
  },
];

const mapUserProject = (proj: UserProject): ShowcaseProject => ({
  id: proj.id,
  name: proj.title,
  summary: proj.description || "No summary provided yet.",
  link: proj.link,
  stack: ["Custom Project"],
  outcomes: [
    proj.description || "Document this project to highlight measurable impact.",
  ],
});

const ProjectsSection = ({ userProjects = [] }: { userProjects?: UserProject[] }) => {
  const [openProject, setOpenProject] = useState<ShowcaseProject | null>(null);

  const projectsToRender =
    userProjects.length > 0
      ? userProjects.map(mapUserProject)
      : fallbackProjects;

  return (
    <section id="projects" className={styles.section}>
      <div className={styles.sectionHeaderRow}>
        <div>
          <h2 className={styles.sectionTitle}>Projects</h2>
          <p className={styles.sectionSubtitle}>
            Selected builds that blend product thinking with technical execution,
            optimized for measurable results.
          </p>
        </div>
      </div>

      <div className={styles.projectGrid}>
        {projectsToRender.map((project) => (
          <article key={project.id} className={styles.projectTile}>
            <header className={styles.projectTileHeader}>
              <h3>{project.name}</h3>
              {project.link && (
                <a
                  href={project.link}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={styles.projectLink}
                >
                  <FaExternalLinkAlt /> View
                </a>
              )}
            </header>

            <p className={styles.projectSummary}>{project.summary}</p>

            <div className={styles.projectStack}>
              {project.stack.map((item) => (
                <span key={item} className={styles.projectStackPill}>
                  {item}
                </span>
              ))}
            </div>

            <footer className={styles.projectFooter}>
              <button
                type="button"
                className={styles.projectDetailsButton}
                onClick={() => setOpenProject(project)}
              >
                Deep dive
              </button>
            </footer>
          </article>
        ))}
      </div>

      {openProject && (
        <Modal
          title={openProject.name}
          onClose={() => setOpenProject(null)}
          hideActions
          variant="wide"
        >
          <div className={styles.projectDetailBody}>
            <div className={styles.projectDetailMeta}>
              <h4>Stack</h4>
              <div className={styles.projectStackDetail}>
                {openProject.stack.map((item) => (
                  <span key={item}>{item}</span>
                ))}
              </div>
            </div>

            <div className={styles.projectDetailSection}>
              <h4>Outcomes</h4>
              <ul>
                {openProject.outcomes.map((outcome, idx) => (
                  <li key={idx}>{outcome}</li>
                ))}
              </ul>
            </div>

            {openProject.link && (
              <a
                href={openProject.link}
                target="_blank"
                rel="noopener noreferrer"
                className={styles.projectDetailLink}
              >
                <FaGithub /> Explore repository
              </a>
            )}
          </div>
        </Modal>
      )}
    </section>
  );
};

export default ProjectsSection;
