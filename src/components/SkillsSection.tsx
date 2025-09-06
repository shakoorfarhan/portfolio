import React from 'react';
import { FaPhp, FaReact, FaNodeJs, FaAws, FaDocker, FaLaravel, FaSymfony, FaJs, FaGithub, FaShopify, FaGitlab } from 'react-icons/fa';
import { SiNextdotjs, SiTypescript, SiRedis, SiTailwindcss, SiMongodb } from 'react-icons/si';
import styles from '../styles/Portfolio.module.css';

const skills = [
  { name: 'PHP', icon: <FaPhp /> },
  { name: 'Symfony', icon: <FaSymfony /> },
  { name: 'Laravel', icon: <FaLaravel /> },
  { name: 'JavaScript', icon: <FaJs /> },
  { name: 'TypeScript', icon: <SiTypescript /> },
  { name: 'React', icon: <FaReact /> },
  { name: 'Next.js', icon: <SiNextdotjs /> },
  { name: 'Node.js', icon: <FaNodeJs /> },
  { name: 'AWS', icon: <FaAws /> },
  { name: 'Docker', icon: <FaDocker /> },
  { name: 'Redis', icon: <SiRedis /> },
  { name: 'Tailwind CSS', icon: <SiTailwindcss /> },
  { name: 'MongoDB', icon: <SiMongodb /> },
  { name: 'GitHub', icon: <FaGithub /> },
  { name: 'Shopify', icon: <FaShopify /> },
  { name: 'GitLab CI/CD', icon: <FaGitlab /> },
];

const SkillsSection = ({ userSkills = [] }: { userSkills?: string[] }) => {
  // If user has skills, use them; otherwise use default skills
  const skillsToShow = userSkills.length > 0 ? userSkills : skills.map(s => s.name);
  
  return (
    <section id="skills" className={styles.section}>
      <h2 className={styles.sectionTitle}>Skills & Tech Stack</h2>
      <div className={styles.skillsGrid}>
        {userSkills.length > 0 ? (
          // Show user's skills as simple text cards
          userSkills.map((skill, idx) => (
            <div className={styles.skillCard} key={idx} title={skill}>
              <span className={styles.skillName}>{skill}</span>
            </div>
          ))
        ) : (
          // Show default skills with icons
          skills.map((skill, idx) => (
            <div className={styles.skillCard} key={idx} title={skill.name}>
              <span className={styles.skillIcon}>{skill.icon}</span>
              <span className={styles.skillName}>{skill.name}</span>
            </div>
          ))
        )}
      </div>
    </section>
  );
};

export default SkillsSection; 