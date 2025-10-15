"use client";

import React, { useState, useEffect } from 'react';
import { FaEye, FaDownload, FaTrash, FaEnvelope, FaCalendar, FaCheckCircle, FaClock, FaTimesCircle, FaTimes } from 'react-icons/fa';
import styles from '../styles/Portfolio.module.css';

interface JobApplication {
  id: string;
  jobTitle: string;
  company: string;
  status: 'draft' | 'reviewing' | 'submitted' | 'confirmation_sent' | 'follow_up_sent';
  currentStep: number;
  steps: any[];
  personalInfo: any;
  resume: any;
  coverLetter: any;
  additionalQuestions: any[];
  submittedAt?: Date;
  confirmationEmail?: string;
  followUpDate?: Date;
  atsScore?: number;
  resumePreview?: string;
  coverLetterPreview?: string;
  trustScore?: number;
  originalAtsScore?: number;
  atsImprovements?: string[];
}

const ApplicationTracker = () => {
  const [applications, setApplications] = useState<JobApplication[]>([]);
  const [selectedApplication, setSelectedApplication] = useState<JobApplication | null>(null);
  const [showDetails, setShowDetails] = useState(false);

  useEffect(() => {
    loadApplications();
  }, []);

  const loadApplications = () => {
    const allApplications: JobApplication[] = [];
    
    // Load all applications from localStorage
    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i);
      if (key && key.startsWith('application_')) {
        try {
          const app = JSON.parse(localStorage.getItem(key)!);
          if (app.status === 'submitted' || app.status === 'confirmation_sent' || app.status === 'follow_up_sent') {
            allApplications.push(app);
          }
        } catch (e) {
          console.error('Error loading application:', e);
        }
      }
    }
    
    // Sort by submission date (newest first)
    allApplications.sort((a, b) => {
      const dateA = a.submittedAt ? new Date(a.submittedAt).getTime() : 0;
      const dateB = b.submittedAt ? new Date(b.submittedAt).getTime() : 0;
      return dateB - dateA;
    });
    
    setApplications(allApplications);
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'submitted':
        return <FaClock className={styles.statusIcon} style={{ color: '#3b82f6' }} />;
      case 'confirmation_sent':
        return <FaEnvelope className={styles.statusIcon} style={{ color: '#10b981' }} />;
      case 'follow_up_sent':
        return <FaCheckCircle className={styles.statusIcon} style={{ color: '#059669' }} />;
      default:
        return <FaClock className={styles.statusIcon} style={{ color: '#6b7280' }} />;
    }
  };

  const getStatusText = (status: string) => {
    switch (status) {
      case 'submitted':
        return 'Submitted';
      case 'confirmation_sent':
        return 'Confirmation Sent';
      case 'follow_up_sent':
        return 'Follow-up Sent';
      default:
        return 'Unknown';
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'submitted':
        return '#3b82f6';
      case 'confirmation_sent':
        return '#10b981';
      case 'follow_up_sent':
        return '#059669';
      default:
        return '#6b7280';
    }
  };

  const deleteApplication = (appId: string) => {
    if (confirm('Are you sure you want to delete this application? This action cannot be undone.')) {
      // Remove from localStorage
      for (let i = 0; i < localStorage.length; i++) {
        const key = localStorage.key(i);
        if (key && key.startsWith('application_')) {
          try {
            const app = JSON.parse(localStorage.getItem(key)!);
            if (app.id === appId) {
              localStorage.removeItem(key);
              break;
            }
          } catch (e) {
            console.error('Error checking application:', e);
          }
        }
      }
      
      // Remove from state
      setApplications(prev => prev.filter(app => app.id !== appId));
      
      if (selectedApplication?.id === appId) {
        setSelectedApplication(null);
        setShowDetails(false);
      }
    }
  };

  const markFollowUpSent = (appId: string) => {
    const updatedApps = applications.map(app => {
      if (app.id === appId) {
        const updated = { ...app, status: 'follow_up_sent' as const };
        // Update localStorage
        for (let i = 0; i < localStorage.length; i++) {
          const key = localStorage.key(i);
          if (key && key.startsWith('application_')) {
            try {
              const storedApp = JSON.parse(localStorage.getItem(key)!);
              if (storedApp.id === appId) {
                localStorage.setItem(key, JSON.stringify(updated));
                break;
              }
            } catch (e) {
              console.error('Error updating application:', e);
            }
          }
        }
        return updated;
      }
      return app;
    });
    
    setApplications(updatedApps);
    if (selectedApplication?.id === appId) {
      setSelectedApplication(updatedApps.find(app => app.id === appId) || null);
    }
  };

  const downloadApplication = (app: JobApplication) => {
    const dataStr = JSON.stringify(app, null, 2);
    const dataBlob = new Blob([dataStr], { type: 'application/json' });
    const url = URL.createObjectURL(dataBlob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `application_${app.id}.json`;
    link.click();
    URL.revokeObjectURL(url);
  };

  const renderApplicationDetails = (app: JobApplication) => {
    if (!showDetails) return null;

    return (
      <div className={styles.applicationDetails}>
        <div className={styles.detailsHeader}>
          <h3>Application Details - {app.jobTitle} at {app.company}</h3>
          <button 
            onClick={() => setShowDetails(false)}
            className={styles.closeDetailsBtn}
          >
            <FaTimes /> Close
          </button>
        </div>
        
        <div className={styles.detailsContent}>
          {/* Personal Information */}
          <div className={styles.detailSection}>
            <h4>👤 Personal Information</h4>
            <div className={styles.detailGrid}>
              <div><strong>Name:</strong> {app.personalInfo.firstName} {app.personalInfo.lastName}</div>
              <div><strong>Email:</strong> {app.personalInfo.email}</div>
              <div><strong>Phone:</strong> {app.personalInfo.phone}</div>
              <div><strong>Location:</strong> {app.personalInfo.location}</div>
              <div><strong>LinkedIn:</strong> {app.personalInfo.linkedinUrl}</div>
              <div><strong>Portfolio:</strong> {app.personalInfo.portfolioUrl}</div>
              <div><strong>GitHub:</strong> {app.personalInfo.githubUrl}</div>
            </div>
          </div>
          
          {/* Resume Information */}
          <div className={styles.detailSection}>
            <h4>📄 Resume Details</h4>
            <div className={styles.detailGrid}>
              <div><strong>Selected Resume:</strong> {app.resume.selectedResume === 'portfolio' ? 'Portfolio Resume (ATS Optimized)' : 'Custom Resume'}</div>
              {app.resume.selectedResume === 'custom' && (
                <div><strong>Custom Resume:</strong> {app.resume.customResumeName}</div>
              )}
              <div><strong>ATS Score:</strong> {app.atsScore}/100</div>
              <div><strong>Trust Score:</strong> {app.trustScore}/100</div>
              {app.resume.keywords.length > 0 && (
                <div><strong>Keywords:</strong> {app.resume.keywords.join(', ')}</div>
              )}
            </div>
          </div>
          
          {/* Cover Letter */}
          <div className={styles.detailSection}>
            <h4>✉️ Cover Letter</h4>
            <div className={styles.coverLetterDetail}>
              <div className={styles.coverLetterText}>
                {app.coverLetter.content}
              </div>
            </div>
          </div>
          
          {/* Additional Questions */}
          {app.additionalQuestions.length > 0 && (
            <div className={styles.detailSection}>
              <h4>❓ Additional Questions</h4>
              {app.additionalQuestions.map((q, index) => (
                <div key={index} className={styles.questionDetail}>
                  <div className={styles.questionText}><strong>Q: {q.question}</strong></div>
                  <div className={styles.answerText}>A: {q.answer}</div>
                </div>
              ))}
            </div>
          )}
          
          {/* Application Metadata */}
          <div className={styles.detailSection}>
            <h4>📊 Application Metadata</h4>
            <div className={styles.detailGrid}>
              <div><strong>Application ID:</strong> {app.id}</div>
              <div><strong>Submitted:</strong> {app.submittedAt?.toLocaleString()}</div>
              <div><strong>Status:</strong> {getStatusText(app.status)}</div>
              <div><strong>Job Title:</strong> {app.jobTitle}</div>
              <div><strong>Company:</strong> {app.company}</div>
            </div>
          </div>
        </div>
        
        <div className={styles.detailActions}>
          <button 
            onClick={() => downloadApplication(app)}
            className={styles.downloadDetailBtn}
          >
            <FaDownload /> Download Application Data
          </button>
          
          <button 
            onClick={() => {
              const text = `Application ID: ${app.id}\nJob: ${app.jobTitle} at ${app.company}\nSubmitted: ${app.submittedAt?.toLocaleString()}\nATS Score: ${app.atsScore}/100\nTrust Score: ${app.trustScore}/100`;
              navigator.clipboard.writeText(text);
              alert('Application summary copied to clipboard!');
            }}
            className={styles.copyDetailBtn}
          >
            <FaDownload /> Copy Summary
          </button>
        </div>
      </div>
    );
  };

  if (applications.length === 0) {
    return (
      <div className={styles.emptyTracker}>
        <h3>📋 Application Tracker</h3>
        <p>No applications submitted yet.</p>
        <p>Start applying to jobs to see them tracked here!</p>
      </div>
    );
  }

  return (
    <section className={styles.section} id="application-tracker">

    <div className={styles.applicationTracker}>
      <div className={styles.trackerHeader}>
        <h3>📋 Application Tracker</h3>
        <p>Track all your submitted job applications</p>
      </div>
      
      <div className={styles.applicationsList}>
        {applications.map((app) => (
          <div key={app.id} className={styles.applicationCard}>
            <div className={styles.applicationHeader}>
              <div className={styles.applicationInfo}>
                <h4>{app.jobTitle}</h4>
                <p className={styles.companyName}>{app.company}</p>
                <div className={styles.applicationMeta}>
                  <span className={styles.applicationId}>ID: {app.id}</span>
                  <span className={styles.submissionDate}>
                    {app.submittedAt ? new Date(app.submittedAt).toLocaleDateString() : 'Unknown'}
                  </span>
                </div>
              </div>
              
              <div className={styles.applicationStatus}>
                {getStatusIcon(app.status)}
                <span style={{ color: getStatusColor(app.status) }}>
                  {getStatusText(app.status)}
                </span>
              </div>
            </div>
            
            <div className={styles.applicationScores}>
              <div className={styles.scoreItem}>
                <span className={styles.scoreLabel}>ATS Score:</span>
                <span className={styles.scoreValue}>{app.atsScore}/100</span>
              </div>
              <div className={styles.scoreItem}>
                <span className={styles.scoreLabel}>Trust Score:</span>
                <span className={styles.scoreValue}>{app.trustScore}/100</span>
              </div>
            </div>
            
            <div className={styles.applicationActions}>
              <button 
                onClick={() => {
                  setSelectedApplication(app);
                  setShowDetails(!showDetails);
                }}
                className={styles.viewDetailsBtn}
              >
                <FaEye /> {showDetails && selectedApplication?.id === app.id ? 'Hide Details' : 'View Details'}
              </button>
              
              <button 
                onClick={() => downloadApplication(app)}
                className={styles.downloadBtn}
              >
                <FaDownload /> Download
              </button>
              
              {app.status !== 'follow_up_sent' && (
                <button 
                  onClick={() => markFollowUpSent(app.id)}
                  className={styles.followUpBtn}
                >
                  <FaEnvelope /> Mark Follow-up Sent
                </button>
              )}
              
              <button 
                onClick={() => deleteApplication(app.id)}
                className={styles.deleteBtn}
              >
                <FaTrash /> Delete
              </button>
            </div>
            
            {/* Application Details */}
            {selectedApplication?.id === app.id && renderApplicationDetails(app)}
          </div>
        ))}
      </div>
      
      <div className={styles.trackerSummary}>
        <h4>📊 Summary</h4>
        <div className={styles.summaryStats}>
          <div className={styles.statItem}>
            <span className={styles.statNumber}>{applications.length}</span>
            <span className={styles.statLabel}>Total Applications</span>
          </div>
          <div className={styles.statItem}>
            <span className={styles.statNumber}>
              {applications.filter(app => app.status === 'submitted').length}
            </span>
            <span className={styles.statLabel}>Submitted</span>
          </div>
          <div className={styles.statItem}>
            <span className={styles.statNumber}>
              {applications.filter(app => app.status === 'confirmation_sent').length}
            </span>
            <span className={styles.statLabel}>Confirmation Sent</span>
          </div>
          <div className={styles.statItem}>
            <span className={styles.statNumber}>
              {applications.filter(app => app.status === 'follow_up_sent').length}
            </span>
            <span className={styles.statLabel}>Follow-up Sent</span>
          </div>
        </div>
      </div>
    </div>
    </section>
  );
};

export default ApplicationTracker;
