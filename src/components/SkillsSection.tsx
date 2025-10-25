import React from 'react';
import { FaPhp, FaReact, FaNodeJs, FaAws, FaDocker, FaLaravel, FaSymfony, FaJs, FaGithub, FaShopify, FaGitlab } from 'react-icons/fa';
import { SiNextdotjs, SiTypescript, SiRedis, SiTailwindcss, SiMongodb } from 'react-icons/si';
import styles from '../styles/Portfolio.module.css';

import {

  FaPython, FaJava, FaAngular, FaVuejs, FaHtml5, FaCss3Alt,
  FaSass, FaBootstrap, FaLinux, FaWindows, FaApple, FaRust, FaGitAlt, FaFigma, FaWordpress, FaCloud, FaDatabase, FaSwift, FaAndroid,
  FaJenkins, FaBitbucket
} from "react-icons/fa";

import {
  SiPostgresql,
  SiMysql, SiKubernetes, SiTerraform, SiAnsible, SiGooglecloud, SiReduxsaga,
  SiFirebase, SiGraphql, SiDjango, SiFlask, SiSpringboot, SiCplusplus,
  SiGo, SiRuby, SiRubyonrails, SiJest, SiMocha, SiCypress, SiReactquery, SiNodedotjs, SiPrisma, SiNginx, SiVercel, SiNetlify, SiElasticsearch, SiSupabase,
  SiSvelte, SiPytorch, SiTensorflow, SiJira, SiSlack, SiPostman, SiNotion, SiSharp
} from "react-icons/si";

export const skills = [
  // --- Languages ---
  { name: "PHP", icon: <FaPhp /> },
  { name: "JavaScript", icon: <FaJs /> },
  { name: "TypeScript", icon: <SiTypescript /> },
  { name: "Python", icon: <FaPython /> },
  { name: "Java", icon: <FaJava /> },
  { name: "C#", icon: <SiSharp /> },
  { name: "C++", icon: <SiCplusplus /> },
  { name: "Go", icon: <SiGo /> },
  { name: "Rust", icon: <FaRust /> },
  { name: "Ruby", icon: <SiRuby /> },
  { name: "Swift", icon: <FaSwift /> },

  // --- Frontend ---
  { name: "React", icon: <FaReact /> },
  { name: "Next.js", icon: <SiNextdotjs /> },
  { name: "Angular", icon: <FaAngular /> },
  { name: "Vue.js", icon: <FaVuejs /> },
  { name: "Svelte", icon: <SiSvelte /> },
  { name: "Redux", icon: <SiReduxsaga /> },
  { name: "React Query", icon: <SiReactquery /> },
  { name: "Tailwind CSS", icon: <SiTailwindcss /> },
  { name: "Bootstrap", icon: <FaBootstrap /> },
  { name: "Sass / SCSS", icon: <FaSass /> },
  { name: "HTML5", icon: <FaHtml5 /> },
  { name: "CSS3", icon: <FaCss3Alt /> },

  // --- Backend / Frameworks ---
  { name: "Laravel", icon: <FaLaravel /> },
  { name: "Symfony", icon: <FaSymfony /> },
  { name: "Node.js", icon: <FaNodeJs /> },
  { name: "Express.js", icon: <SiNodedotjs /> },
  { name: "Django", icon: <SiDjango /> },
  { name: "Flask", icon: <SiFlask /> },
  { name: "Spring Boot", icon: <SiSpringboot /> },
  { name: "Ruby on Rails", icon: <SiRubyonrails /> },
  { name: "GraphQL", icon: <SiGraphql /> },
  { name: "Prisma ORM", icon: <SiPrisma /> },
  { name: "Nginx", icon: <SiNginx /> },

  // --- Databases ---
  { name: "PostgreSQL", icon: <SiPostgresql /> },
  { name: "MySQL", icon: <SiMysql /> },
  { name: "MongoDB", icon: <SiMongodb /> },
  { name: "Redis", icon: <SiRedis /> },
  { name: "Elasticsearch", icon: <SiElasticsearch /> },
  { name: "Supabase", icon: <SiSupabase /> },
  { name: "Firebase", icon: <SiFirebase /> },

  // --- DevOps / Infrastructure ---
  { name: "Docker", icon: <FaDocker /> },
  { name: "Kubernetes", icon: <SiKubernetes /> },
  { name: "Terraform", icon: <SiTerraform /> },
  { name: "Ansible", icon: <SiAnsible /> },
  { name: "AWS", icon: <FaAws /> },
  { name: "Google Cloud Platform", icon: <SiGooglecloud /> },
  // { name: "Microsoft Azure", icon: <SiAzuredevops /> },
  { name: "CI/CD", icon: <FaGitlab /> },
  { name: "GitHub Actions", icon: <FaGithub /> },
  { name: "Vercel", icon: <SiVercel /> },
  { name: "Netlify", icon: <SiNetlify /> },

  // --- Mobile ---
  { name: "React Native", icon: <FaReact /> },
  // { name: "Flutter", icon: <SiFlutter /> },
  { name: "Android", icon: <FaAndroid /> },
  { name: "iOS", icon: <FaApple /> },

  // --- Testing ---
  { name: "Jest", icon: <SiJest /> },
  { name: "Mocha", icon: <SiMocha /> },
  { name: "Cypress", icon: <SiCypress /> },

  // --- Machine Learning / Data ---
  { name: "TensorFlow", icon: <SiTensorflow /> },
  { name: "PyTorch", icon: <SiPytorch /> },
  { name: "Pandas", icon: <FaPython /> },
  { name: "Data Analysis", icon: <FaDatabase /> },

  // --- Tools / Productivity ---
  { name: "Git", icon: <FaGitAlt /> },
  { name: "GitHub", icon: <FaGithub /> },
  { name: "Bitbucket", icon: <FaBitbucket /> },
  { name: "Jira", icon: <SiJira /> },
  { name: "Slack", icon: <SiSlack /> },
  { name: "Postman", icon: <SiPostman /> },
  { name: "Notion", icon: <SiNotion /> },
  { name: "Figma", icon: <FaFigma /> },
  { name: "WordPress", icon: <FaWordpress /> },
  { name: "Shopify", icon: <FaShopify /> },
  { name: "Linux", icon: <FaLinux /> },
  { name: "Windows", icon: <FaWindows /> },
  { name: "Cloud Computing", icon: <FaCloud /> },
];

const SkillsSection = ({ userSkills = [] }: { userSkills?: string[] }) => {
  // If user has skills, use them; otherwise use default skills
  const skillsToShow = userSkills.length > 0 ? userSkills : skills.map(s => s.name);

  return (
    <section id="skills" className={styles.section}>
      <h2 className={styles.sectionTitle}>Skills & Tech Stack</h2>
      <div className={styles.skillsGrid}>
        {skills.map((skill, idx) => {
          const hasSkill = userSkills.length === 0 || userSkills.includes(skill.name);
          if (!hasSkill) return null;

          return (
            <div className={styles.skillCard} key={idx} title={skill.name}>
              <span className={styles.skillIcon}>{skill.icon}</span>
              <span className={styles.skillName}>{skill.name}</span>
            </div>
          );
        })}
        {/* {userSkills.length > 0 ? (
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
        )} */}
      </div>
    </section>
  );
};

export default SkillsSection; 