import React from "react";
import {
  FaReact,
  FaNodeJs,
  FaAws,
  FaDocker,
  FaDatabase,
  FaGitAlt,
  FaHtml5,
  FaCss3Alt,
} from "react-icons/fa";
import {
  SiNextdotjs,
  SiTypescript,
  SiTailwindcss,
  SiGraphql,
  SiKubernetes,
  SiTensorflow,
  SiFigma,
  SiJest,
} from "react-icons/si";
import styles from "../styles/Portfolio.module.css";

type IconSkill = { name: string; icon: React.ReactNode };

const showcaseIcons: IconSkill[] = [
  { name: "React", icon: <FaReact /> },
  { name: "Next.js", icon: <SiNextdotjs /> },
  { name: "TypeScript", icon: <SiTypescript /> },
  { name: "Node.js", icon: <FaNodeJs /> },
  { name: "AWS", icon: <FaAws /> },
  { name: "Docker", icon: <FaDocker /> },
  { name: "GraphQL", icon: <SiGraphql /> },
  { name: "Tailwind", icon: <SiTailwindcss /> },
];

const curatedDefaults: string[] = [
  "TypeScript",
  "React",
  "Next.js",
  "Node.js",
  "GraphQL",
  "PostgreSQL",
  "Docker",
  "AWS",
  "Kubernetes",
  "CI/CD",
  "Jest",
  "Playwright",
  "Figma",
  "Tailwind CSS",
  "HTML5",
  "CSS3",
];

const haloHighlights: IconSkill[] = [
  { name: "Databases", icon: <FaDatabase /> },
  { name: "Infrastructure", icon: <SiKubernetes /> },
  { name: "Automation", icon: <FaGitAlt /> },
  { name: "Testing", icon: <SiJest /> },
  { name: "Design Systems", icon: <SiFigma /> },
  { name: "AI/ML", icon: <SiTensorflow /> },
  { name: "Interfaces", icon: <FaHtml5 /> },
  { name: "Styling", icon: <FaCss3Alt /> },
];

const SkillsSection = ({ userSkills = [] }: { userSkills?: string[] }) => {
  const hasUserSkills = userSkills.length > 0;
  const skillsToDisplay = Array.from(
    new Set(hasUserSkills ? userSkills : curatedDefaults)
  );

  return (
    <div id="skills" className={styles.skillShowcase}>
      <div className={styles.skillHero}>
        <div>
          <h2 className={styles.sectionTitle}>Skills &amp; Tech Stack</h2>
          <p className={styles.skillSubtitle}>
            A carefully balanced toolkit for building resilient, data-driven
            experiences across the full product lifecycle.
          </p>
        </div>

        <div className={styles.skillIconHalo}>
          {showcaseIcons.map((skill) => (
            <span key={skill.name} className={styles.skillIconChip} title={skill.name}>
              {skill.icon}
            </span>
          ))}
        </div>
      </div>

      <div className={styles.skillPillCloud}>
        {skillsToDisplay.map((skill) => (
          <span key={skill} className={styles.skillPill}>
            {skill}
          </span>
        ))}
      </div>

      <div className={styles.skillHighlights}>
        {haloHighlights.map((item) => (
          <div key={item.name} className={styles.skillHighlightCard}>
            <span className={styles.skillHighlightIcon}>{item.icon}</span>
            <span className={styles.skillHighlightLabel}>{item.name}</span>
          </div>
        ))}
      </div>
    </div>
  );
};

export default SkillsSection;
