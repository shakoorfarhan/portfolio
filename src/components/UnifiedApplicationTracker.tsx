"use client";

import React, { useState, useEffect } from 'react';
import { FaSearch, FaClock, FaMapMarkerAlt, FaBuilding, FaCalendarAlt, FaEnvelope, FaCheckCircle, FaTimesCircle, FaHourglassHalf, FaEye, FaEdit, FaTrash, FaExternalLinkAlt, FaRobot, FaLinkedin, FaBriefcase } from 'react-icons/fa';
import styles from '../styles/Portfolio.module.css';

interface JobPosting {
  id: string;
  title: string;
  company: string;
  location: string;
  type: string;
  description: string;
  requirements: string[];
  createdAt: string;
  salary?: string;
  url?: string;
  source?: string;
  employer?: {
    name: string;
    website?: string;
  };
  hasApplied: boolean;
  applicationStatus?: string;
  applicationId?: string;
}

interface Application {
  id: string;
  status: string;
  appliedDate: string;
  responseDate?: string;
  notes?: string;
  jobPosting: {
    id: string;
    title: string;
    company: string;
    location: string;
    type: string;
  };
}

const UnifiedApplicationTracker = () => {
  // Search states
  const [searchQuery, setSearchQuery] = useState('');
  const [timeFilter, setTimeFilter] = useState('all');
  const [location, setLocation] = useState('');
  const [jobType, setJobType] = useState('');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');

  // Data states
  const [jobs, setJobs] = useState<JobPosting[]>([]);
  const [applications, setApplications] = useState<Application[]>([]);
  const [loading, setLoading] = useState(false);

  // UI states
  const [activeTab, setActiveTab] = useState<'search' | 'applications'>('search');
  const [applying, setApplying] = useState<string | null>(null);
  const [selectedJob, setSelectedJob] = useState<JobPosting | null>(null);
  const [coverLetter, setCoverLetter] = useState('');
  const [notes, setNotes] = useState('');
  const [showApplicationModal, setShowApplicationModal] = useState(false);
  const [editingApplication, setEditingApplication] = useState<Application | null>(null);
  const [showEditModal, setShowEditModal] = useState(false);

  // Load applications on component mount
  useEffect(() => {
    loadApplications();
  }, []);

  // Auto-refresh applications every 30 seconds
  useEffect(() => {
    const interval = setInterval(loadApplications, 30000);
    return () => clearInterval(interval);
  }, []);

  const loadApplications = async () => {
    try {
      const response = await fetch('/api/dashboard');
      if (response.ok) {
        const data = await response.json();
        setApplications(data.user.applications || []);
      }
    } catch (error) {
      console.error('Failed to load applications:', error);
    }
  };

  const searchJobs = async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({
        q: searchQuery,
        time: timeFilter,
        location: location,
        type: jobType
      });

      if (timeFilter === 'custom') {
        if (startDate) params.append('startDate', startDate);
        if (endDate) params.append('endDate', endDate);
      }

      const response = await fetch(`/api/search?${params}`);
      if (response.ok) {
        const data = await response.json();
        const filteredJobs = data.jobs.filter((job: JobPosting) =>
          job.title.toLowerCase().includes(searchQuery.toLowerCase())
          || job.company.toLowerCase().includes(searchQuery.toLowerCase())
        );
        setJobs(filteredJobs || []);
        setActiveTab('search'); // Switch to search tab when results come in
      }
    } catch (error) {
      console.error('Failed to search jobs:', error);
    } finally {
      setLoading(false);
    }
  };

  const applyToJob = async (job: JobPosting) => {
    setApplying(job.id);
    try {
      const response = await fetch('/api/jobs/apply', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          jobPostingId: job.id,
          coverLetter: coverLetter,
          notes: notes
        })
      });

      if (response.ok) {
        const data = await response.json();
        alert(data.message);
        setShowApplicationModal(false);
        setCoverLetter('');
        setNotes('');
        setSelectedJob(null);
        // Refresh applications and jobs
        loadApplications();
        searchJobs();
      } else {
        const error = await response.json();
        alert(error.error || 'Failed to apply to job');
      }
    } catch (error) {
      console.error('Failed to apply to job:', error);
      alert('Failed to apply to job');
    } finally {
      setApplying(null);
    }
  };

  const updateApplicationStatus = async (applicationId: string, status: string, notes?: string) => {
    try {
      const response = await fetch('/api/applications/update', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          applicationId,
          status,
          notes,
          responseDate: new Date().toISOString()
        })
      });

      if (response.ok) {
        loadApplications();
        setShowEditModal(false);
        setEditingApplication(null);
      } else {
        const error = await response.json();
        alert(error.error || 'Failed to update application');
      }
    } catch (error) {
      console.error('Failed to update application:', error);
      alert('Failed to update application');
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'applied': return <FaHourglassHalf className={styles.statusIcon} />;
      case 'interviewing': return <FaEye className={styles.statusIcon} />;
      case 'accepted': return <FaCheckCircle className={styles.statusIcon} />;
      case 'rejected': return <FaTimesCircle className={styles.statusIcon} />;
      default: return <FaHourglassHalf className={styles.statusIcon} />;
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'applied': return '#3b82f6';
      case 'interviewing': return '#f59e0b';
      case 'accepted': return '#10b981';
      case 'rejected': return '#ef4444';
      default: return '#6b7280';
    }
  };

  const getSourceIcon = (source?: string) => {
    switch (source) {
      case 'linkedin': return <FaLinkedin style={{ color: '#0077b5' }} />;
      case 'glassdoor': return <FaBriefcase style={{ color: '#0caa41' }} />;
      case 'indeed': return <FaBriefcase style={{ color: '#2557a7' }} />;
      default: return <FaBriefcase style={{ color: '#6b7280' }} />;
    }
  };

  return (
    <section id="application-tracker" className={styles.section}>
      <div className={styles.container}>
        <h2 className={styles.sectionTitle}>🚀 Job Application Center</h2>
        <p className={styles.sectionDescription}>
          Search for jobs from LinkedIn, Glassdoor, Indeed, and other job sites. Apply instantly and track your applications in real-time with email notifications.
        </p>

        {/* Tab Navigation */}
        <div className={styles.tabNavigation}>
          <button
            className={`${styles.tabButton} ${activeTab === 'search' ? styles.activeTab : ''}`}
            onClick={() => setActiveTab('search')}
          >
            {/* <FaSearch /> Search Jobs */}
          </button>
          <button
            className={`${styles.tabButton} ${activeTab === 'applications' ? styles.activeTab : ''}`}
            onClick={() => setActiveTab('applications')}
          >
            <FaEye /> My Applications ({applications.length})
          </button>
        </div>

        {/* Search Jobs Tab */}
        {activeTab === 'search' && (
          <div className={styles.jobSearchSection}>
            <div className={styles.searchHeader}>
              <h3>🔍 Search Jobs</h3>
              <div className={styles.searchFilters}>
                <div className={styles.filterGroup}>
                  <input
                    type="text"
                    placeholder="Job title, company, or keywords..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className={styles.searchInput}
                  />
                  <input
                    type="text"
                    placeholder="Location"
                    value={location}
                    onChange={(e) => setLocation(e.target.value)}
                    className={styles.searchInput}
                  />
                  {/* <select
                    value={jobType}
                    onChange={(e) => setJobType(e.target.value)}
                    className={styles.searchSelect}
                  >
                    <option value="">All Types</option>
                    <option value="Full-time">Full-time</option>
                    <option value="Part-time">Part-time</option>
                    <option value="Contract">Contract</option>
                    <option value="Remote">Remote</option>
                  </select> */}
                </div>

                <div className={styles.timeFilterGroup}>
                  <label>Time Filter:</label>
                  <select
                    value={timeFilter}
                    onChange={(e) => setTimeFilter(e.target.value)}
                    className={styles.searchSelect}
                  >
                    <option value="all">All Time</option>
                    <option value="last_hour">Last Hour</option>
                    <option value="last_24h">Last 24 Hours</option>
                    <option value="last_week">Last Week</option>
                    <option value="custom">Custom Range</option>
                  </select>

                  {timeFilter === 'custom' && (
                    <div className={styles.dateRange}>
                      <input
                        type="date"
                        value={startDate}
                        onChange={(e) => setStartDate(e.target.value)}
                        className={styles.dateInput}
                      />
                      <span>to</span>
                      <input
                        type="date"
                        value={endDate}
                        onChange={(e) => setEndDate(e.target.value)}
                        className={styles.dateInput}
                      />
                    </div>
                  )}
                </div>

                <button
                  onClick={searchJobs}
                  disabled={loading}
                  className={styles.searchButton}
                >
                  {loading ? 'Searching...' : 'Search Jobs'}
                </button>
              </div>
            </div>

            {/* Search Results */}
            {jobs.length > 0 && (
              <div className={styles.searchResults}>
                <h4>Found {jobs.length} jobs</h4>
                <div className={styles.jobsGrid}>
                  {jobs.map((job) => (
                    <div key={job.id} className={styles.jobCard}>
                      <div className={styles.jobHeader}>
                        <h5>{job.title}</h5>
                        <div className={styles.jobMeta}>
                          <span><FaBuilding /> {job.company}</span>
                          <span><FaMapMarkerAlt /> {job.location}</span>
                          <span><FaClock /> {job.type}</span>
                          <span><FaCalendarAlt /> {new Date(job.createdAt).toLocaleDateString()}</span>
                          {job.source && (
                            <span className={styles.jobSource}>
                              {getSourceIcon(job.source)} {job.source.charAt(0).toUpperCase() + job.source.slice(1)}
                            </span>
                          )}
                          {job.salary && (
                            <span className={styles.jobSalary}>💰 {job.salary}</span>
                          )}
                        </div>
                      </div>
                      <div className={styles.jobDescription}>
                        {job.description
                          ? job.description.substring(0, 200) + "..."
                          : "No description available."}
                      </div>

                      <div className={styles.jobRequirements}>
                        {(job.requirements || []).slice(0, 3).map((req, idx) => (
                          <span key={idx} className={styles.requirementTag}>{req}</span>
                        ))}
                      </div>
                      <div className={styles.jobActions}>
                        {job.hasApplied ? (
                          <div className={styles.appliedStatus}>
                            <FaCheckCircle /> Applied
                            <span className={styles.statusText} style={{ color: getStatusColor(job.applicationStatus || 'applied') }}>
                              ({job.applicationStatus})
                            </span>
                          </div>
                        ) : (
                          <button
                            onClick={() => {
                              setSelectedJob(job);
                              setShowApplicationModal(true);
                            }}
                            className={styles.applyButton}
                          >
                            Apply Now
                          </button>
                        )}
                        {job.url && (
                          <a href={job.url} target="_blank" rel="noopener noreferrer" className={styles.externalLink}>
                            <FaExternalLinkAlt /> View Original
                          </a>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        {/* Applications Tab */}
        {activeTab === 'applications' && (
          <div className={styles.applicationsSection}>
            <div className={styles.applicationsHeader}>
              <h3>📊 Your Applications ({applications.length})</h3>
              <button onClick={loadApplications} className={styles.refreshButton}>
                Refresh
              </button>
            </div>

            {applications.length > 0 ? (
              <div className={styles.applicationsGrid}>
                {applications.map((app) => (
                  <div key={app.id} className={styles.applicationCard}>
                    <div className={styles.applicationHeader}>
                      <h5>{app.jobPosting.title}</h5>
                      <div className={styles.applicationStatus}>
                        {getStatusIcon(app.status)}
                        <span style={{ color: getStatusColor(app.status) }}>
                          {app.status.charAt(0).toUpperCase() + app.status.slice(1)}
                        </span>
                      </div>
                    </div>
                    <div className={styles.applicationDetails}>
                      <p><FaBuilding /> {app.jobPosting.company}</p>
                      <p><FaMapMarkerAlt /> {app.jobPosting.location}</p>
                      <p><FaCalendarAlt /> Applied: {new Date(app.appliedDate).toLocaleDateString()}</p>
                      {app.responseDate && (
                        <p><FaClock /> Response: {new Date(app.responseDate).toLocaleDateString()}</p>
                      )}
                      {app.notes && <p className={styles.applicationNotes}>{app.notes}</p>}
                    </div>
                    <div className={styles.applicationActions}>
                      <button
                        onClick={() => {
                          setEditingApplication(app);
                          setShowEditModal(true);
                        }}
                        className={styles.editButton}
                      >
                        <FaEdit /> Update Status
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className={styles.noApplications}>
                <p>No applications yet. Start by searching and applying to jobs!</p>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Application Modal */}
      {showApplicationModal && selectedJob && (
        <div className={styles.modalOverlay}>
          <div className={styles.modal}>
            <div className={styles.modalHeader}>
              <h3>Apply to {selectedJob.title}</h3>
              <button onClick={() => setShowApplicationModal(false)} className={styles.closeButton}>
                ×
              </button>
            </div>
            <div className={styles.modalBody}>
              <div className={styles.jobInfo}>
                <p><strong>Company:</strong> {selectedJob.company}</p>
                <p><strong>Location:</strong> {selectedJob.location}</p>
                <p><strong>Type:</strong> {selectedJob.type}</p>
                {selectedJob.source && (
                  <p><strong>Source:</strong> {selectedJob.source.charAt(0).toUpperCase() + selectedJob.source.slice(1)}</p>
                )}
              </div>
              <div className={styles.formGroup}>
                <label>Cover Letter (Optional)</label>
                <textarea
                  value={coverLetter}
                  onChange={(e) => setCoverLetter(e.target.value)}
                  placeholder="Write a cover letter..."
                  className={styles.textarea}
                  rows={4}
                />
              </div>
              <div className={styles.formGroup}>
                <label>Notes (Optional)</label>
                <textarea
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Add any notes..."
                  className={styles.textarea}
                  rows={2}
                />
              </div>
            </div>
            <div className={styles.modalFooter}>
              <button onClick={() => setShowApplicationModal(false)} className={styles.cancelButton}>
                Cancel
              </button>
              <button
                onClick={() => applyToJob(selectedJob)}
                disabled={applying === selectedJob.id}
                className={styles.submitButton}
              >
                {applying === selectedJob.id ? 'Applying...' : 'Apply Now'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Edit Application Modal */}
      {showEditModal && editingApplication && (
        <div className={styles.modalOverlay}>
          <div className={styles.modal}>
            <div className={styles.modalHeader}>
              <h3>Update Application Status</h3>
              <button onClick={() => setShowEditModal(false)} className={styles.closeButton}>
                ×
              </button>
            </div>
            <div className={styles.modalBody}>
              <div className={styles.jobInfo}>
                <p><strong>Job:</strong> {editingApplication.jobPosting.title}</p>
                <p><strong>Company:</strong> {editingApplication.jobPosting.company}</p>
              </div>
              <div className={styles.formGroup}>
                <label>Status</label>
                <select
                  value={editingApplication.status}
                  onChange={(e) => setEditingApplication({
                    ...editingApplication,
                    status: e.target.value
                  })}
                  className={styles.searchSelect}
                >
                  <option value="applied">Applied</option>
                  <option value="interviewing">Interviewing</option>
                  <option value="accepted">Accepted</option>
                  <option value="rejected">Rejected</option>
                </select>
              </div>
              <div className={styles.formGroup}>
                <label>Notes</label>
                <textarea
                  value={editingApplication.notes || ''}
                  onChange={(e) => setEditingApplication({
                    ...editingApplication,
                    notes: e.target.value
                  })}
                  placeholder="Add any notes about this application..."
                  className={styles.textarea}
                  rows={3}
                />
              </div>
            </div>
            <div className={styles.modalFooter}>
              <button onClick={() => setShowEditModal(false)} className={styles.cancelButton}>
                Cancel
              </button>
              <button
                onClick={() => updateApplicationStatus(
                  editingApplication.id,
                  editingApplication.status,
                  editingApplication.notes
                )}
                className={styles.submitButton}
              >
                Update Status
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
};

export default UnifiedApplicationTracker;
