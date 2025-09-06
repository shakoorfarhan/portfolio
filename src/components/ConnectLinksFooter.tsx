import React from 'react';
import { FaLinkedin, FaGithub, FaEnvelope } from 'react-icons/fa';
import styles from '../styles/Portfolio.module.css';

const ConnectLinksFooter = ({ 
  linkedinUrl, 
  githubUrl, 
  portfolioUrl 
}: { 
  linkedinUrl?: string | null, 
  githubUrl?: string | null, 
  portfolioUrl?: string | null 
}) => (
  <footer className={styles.footerConnectLinks}>
    {linkedinUrl && (
      <a className={styles.iconLink} href={linkedinUrl} target="_blank" rel="noopener noreferrer" title="LinkedIn">
        <FaLinkedin />
      </a>
    )}
    {githubUrl && (
      <a className={styles.iconLink} href={githubUrl} target="_blank" rel="noopener noreferrer" title="GitHub">
        <FaGithub />
      </a>
    )}
    {portfolioUrl && (
      <a className={styles.iconLink} href={portfolioUrl} target="_blank" rel="noopener noreferrer" title="Portfolio">
        <FaEnvelope />
      </a>
    )}
    {/* Fallback to default links if no user links provided */}
    {!linkedinUrl && !githubUrl && !portfolioUrl && (
      <>
        <a className={styles.iconLink} href="https://linkedin.com/in/farhanshakoor" target="_blank" rel="noopener noreferrer" title="LinkedIn">
          <FaLinkedin />
        </a>
        <a className={styles.iconLink} href="https://github.com/shakoorfarhan" target="_blank" rel="noopener noreferrer" title="GitHub">
          <FaGithub />
        </a>
        <a className={styles.iconLink} href="mailto:shakoorfarhan4@gmail.com" title="Email">
          <FaEnvelope />
        </a>
      </>
    )}
  </footer>
);

export default ConnectLinksFooter; 