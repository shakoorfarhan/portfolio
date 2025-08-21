"use client";

import React, { useState, useRef, useEffect } from 'react';
import { FaDownload, FaEye } from 'react-icons/fa';
import styles from '../styles/Portfolio.module.css';

const ResumeSection = () => {
  const [showModal, setShowModal] = useState(false);
  const modalRef = useRef<HTMLDivElement>(null);

  // Close modal when clicking outside the PDF
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (modalRef.current && !modalRef.current.contains(event.target as Node)) {
        setShowModal(false);
      }
    }
    if (showModal) {
      document.addEventListener('mousedown', handleClickOutside);
    } else {
      document.removeEventListener('mousedown', handleClickOutside);
    }
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [showModal]);

  return (
    <section id="resume" className={styles.section}>
      <h2 className={styles.sectionTitle}>Resume</h2>
      <p>My professional resume with ATS-optimized formatting and modern design.</p>
      <div style={{ display: 'flex', alignItems: 'center', gap: '2rem', marginTop: '1.5rem' }}>
        {/* PDF Thumbnail (image) */}
        <img
          src="/resume.jpg"
          alt="Resume thumbnail"
          className={styles.resumeThumbnail}
          onClick={() => setShowModal(true)}
          title="Preview Resume"
          style={{ cursor: 'pointer', width: 100, height: 140, objectFit: 'cover', border: '1px solid #eee', borderRadius: 8, boxShadow: '0 2px 8px rgba(0,0,0,0.07)' }}
        />
        
        {/* Download Button */}
        <a href="/resume.pdf" download className={styles.iconLink} style={{ display: 'inline-flex', alignItems: 'center', fontSize: '1.1rem' }}>
          <FaDownload style={{ marginRight: '0.5rem' }} /> Download Resume
        </a>
        
        {/* Preview Button */}
        <button
          onClick={() => setShowModal(true)}
          className={styles.iconLink}
          style={{ 
            display: 'inline-flex', 
            alignItems: 'center', 
            fontSize: '1.1rem',
            background: 'none',
            border: 'none',
            cursor: 'pointer',
            color: 'inherit',
            textDecoration: 'underline'
          }}
        >
          <FaEye style={{ marginRight: '0.5rem' }} /> Preview Resume
        </button>
      </div>
      
      {/* Modal Overlay for PDF Preview */}
      {showModal && (
        <div className={styles.modalOverlay}>
          <div className={styles.modalContent} ref={modalRef}>
            <embed
              src="/resume.pdf#toolbar=0&navpanes=0&scrollbar=1"
              type="application/pdf"
              width="100%"
              height="600px"
              style={{ borderRadius: 8, background: '#fff' }}
            />
          </div>
        </div>
      )}
    </section>
  );
};

export default ResumeSection; 