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
    id: "placeholder-portfolio",
    name: "Sample Portfolio Case Study",
    summary:
      "Describe a recent build here. Focus on the user problem, the approach you took, and the measurable outcome once it shipped.",
    stack: ["Project Stack"],
    outcomes: [
      "Explain the challenge in one sentence.",
      "List the solution or feature you delivered.",
      "Share the impact with a data point or qualitative quote.",
    ],
  },
  {
    id: "placeholder-automation",
    name: "Automation Playbook Example",
    summary:
      "Use this spot to highlight a workflow you automated or simplified. Mention the tools involved and the time saved for the team.",
    stack: ["Automation", "Ops"],
    outcomes: [
      "Outline the manual process that existed before.",
      "Detail the automation you introduced.",
      "Call out the improvement (cycle time, throughput, etc.).",
    ],
  },
  {
    id: "placeholder-collaboration",
    name: "Collaboration Highlight",
    summary:
      "Summarise a cross-functional project. Emphasise how you coordinated with partners and kept momentum towards launch.",
    stack: ["Collaboration"],
    outcomes: [
      "State who you partnered with (design, PM, stakeholders).",
      "Share how you managed communication or decision-making.",
      "Note the final result or feedback received.",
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
          </div>
        </Modal>
      )}
    </section>
  );
};

export default ProjectsSection;
