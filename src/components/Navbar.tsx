import React from 'react';
import styles from '../styles/Portfolio.module.css';

const Navbar = () => (
  <nav className={styles.navbar}>
    <ul className={styles.navList}>
      <li><a className={styles.navLink} href="#skills">Skills</a></li>
      <li><a className={styles.navLink} href="#resume">Resume</a></li>
      <li><a className={styles.navLink} href="#recommendations">Recommendations</a></li>
      <li><a className={styles.navLink} href="#blog">Blog</a></li>
      <li><a className={styles.navLink} href="#contact">Contact</a></li>
      <li><a className={styles.navLink} href="#projects">Projects</a></li>
    </ul>
  </nav>
);

export default Navbar; 