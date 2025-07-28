import React from 'react';
import { FaLinkedin, FaGithub, FaEnvelope } from 'react-icons/fa';
import styles from '../styles/Portfolio.module.css';

const ConnectLinksFooter = () => (
  <footer className={styles.footerConnectLinks}>
    <a className={styles.iconLink} href="https://linkedin.com/in/farhanshakoor" target="_blank" rel="noopener noreferrer" title="LinkedIn">
      <FaLinkedin />
    </a>
    <a className={styles.iconLink} href="https://github.com/shakoorfarhan" target="_blank" rel="noopener noreferrer" title="GitHub">
      <FaGithub />
    </a>
    <a className={styles.iconLink} href="mailto:shakoorfarhan4@gmail.com" title="Email">
      <FaEnvelope />
    </a>
  </footer>
);

export default ConnectLinksFooter; 