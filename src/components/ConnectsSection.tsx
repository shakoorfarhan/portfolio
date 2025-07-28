import React from 'react';
import { FaLinkedin, FaGithub, FaEnvelope } from 'react-icons/fa';
import styles from '../styles/Portfolio.module.css';

const ConnectsSection = () => (
  <section id="connects" className={styles.section}>
    <h2 className={styles.sectionTitle}>Connects</h2>
    <p>Let's connect! Find me on these platforms:</p>
    <div className={styles.connectIcons}>
      <a className={styles.iconLink} href="https://linkedin.com/in/farhanshakoor" target="_blank" rel="noopener noreferrer" title="LinkedIn">
        <FaLinkedin />
      </a>
      <a className={styles.iconLink} href="https://github.com/shakoorfarhan" target="_blank" rel="noopener noreferrer" title="GitHub">
        <FaGithub />
      </a>
      <a className={styles.iconLink} href="mailto:shakoorfarhan4@gmail.com" title="Email">
        <FaEnvelope />
      </a>
    </div>
  </section>
);

export default ConnectsSection; 