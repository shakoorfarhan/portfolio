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

export default function ProjectsSection({ userProjects = [] }: { userProjects?: UserProject[] }) {
  const [openProject, setOpenProject] = useState<Project | null>(null);

  // Use user projects if available, otherwise use default projects
  const projectsToShow: Project[] = userProjects.length > 0 ? userProjects.map((proj) => ({
    id: proj.id,
    name: proj.title,
    period: "Personal Project",
    tech: [], // User projects don't have tech stack defined
    highlights: [proj.description || "No description available"]
  })) : [];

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
{projectsToShow.length === 0 && (
        <div style={{ marginTop: '1.5rem', color: '#888', fontSize: '1rem' }}>
          Add pjects to show here!
        </div>
      )}
    </section>
  );
}