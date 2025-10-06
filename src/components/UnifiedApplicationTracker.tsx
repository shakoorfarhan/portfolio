"use client";

import React, { useState, useEffect } from 'react';
import { FaCheckCircle, FaTimesCircle, FaHourglassHalf, FaEye, FaLinkedin, FaBriefcase } from 'react-icons/fa';
import styles from '../styles/Portfolio.module.css';
import JobCard from './JobCard';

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

interface TrackedJob {
  id: string;
  jobTitle: string;
  company: string;
  jobUrl: string;
  status: string;       // e.g. "applied", "apply_clicked", "interviewing"
  createdAt: string;    // Date as string from API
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

  const [trackedJobs, setTrackedJobs] = useState<TrackedJob[]>([]);
  const [pendingExternalJobs, setPendingExternalJobs] = useState<TrackedJob[]>([]);
  const [showExternalModal, setShowExternalModal] = useState(false);
  const [activeExternalJob, setActiveExternalJob] = useState<TrackedJob | null>(null);
  // Load applications on component mount
  useEffect(() => {
    loadApplications();
    loadExternalApplications();
  }, []);

  useEffect(() => {
    const handleExtensionResponse = (event: MessageEvent) => {
      if (event.data.type === "JOB_STATUS_UPDATED") {
        console.log("Job updated via extension:", event.data.result);
        loadApplications();
        setShowExternalModal(false);
      } else if (event.data.type === "JOB_STATUS_ERROR") {
        alert("" + event.data.message);
      }
    };
    window.addEventListener("message", handleExtensionResponse);
    return () => window.removeEventListener("message", handleExtensionResponse);
  }, []);

  useEffect(() => {
    if (trackedJobs && trackedJobs.length >= 0) {
      const external = trackedJobs.filter((job) => job.status === "apply_clicked");
      setPendingExternalJobs(external);
    }
  }, [trackedJobs]);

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
        const allJobs = data.user.trackedJobs || [];
        setTrackedJobs(allJobs);
      }
    } catch (error) {
      console.error('Failed to load tracked jobs:', error);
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
  useEffect(() => {
    if (searchQuery || location) {
      searchJobs();
    }
  }, [timeFilter]);

  const loadExternalApplications = async () => {
    try {
      const response = await fetch('/api/dashboard');
      if (response.ok) {
        const data = await response.json();
        const allJobs = data.user.trackedJobs || [];
        setTrackedJobs(allJobs);

        // filter external jobs
        const external = allJobs.filter((job: TrackedJob) => job.status === 'apply_clicked');
        setPendingExternalJobs(external);
      }
    } catch (error) {
      console.error('Failed to load tracked jobs:', error);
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

  const updateExternalJobStatus = async (jobId: string, newStatus: string) => {
    try {
      const res = await fetch("/api/job-status/update", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ jobId, status: newStatus }),
      });

      if (!res.ok) {
        const error = await res.json();
        console.error("Failed to update:", error);
        return;
      }

      const data = await res.json();
      console.log("✅ Status updated:", data.updatedJob);

      // Close modal immediately
      setShowExternalModal(false);

      // Reload tracked jobs first (for "My Applications" count)
      await loadApplications();

      // Optionally: small visual confirmation
      console.log("🔄 External banner refreshed immediately.");
    } catch (err) {
      console.error("Error updating job status:", err);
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
            <FaEye /> My Applications ({trackedJobs.length})
          </button>
        </div>

        {/* Search Jobs Tab */}
        {activeTab === 'search' && (
          <div className={styles.jobSearchSection}>
            <div className={styles.searchHeader}>
              <h3>Search Jobs</h3>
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
                </div>

                <div className={styles.timeFilterGroup}>
                  <label>Time Filter:</label>
                  <select
                    value={timeFilter}
                    onChange={(e) => setTimeFilter(e.target.value)}
                    className={styles.searchSelect}
                  >
                    <option value="all">All Time</option>
                    <option value="last_24h">Last 24 Hours</option>
                    <option value="last_week">Last 7 Days</option>
                    <option value="last_month">Last 30 Days</option>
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
              <div className={styles.jobsGrid}>
                {jobs.map((job) => (
                  <JobCard
                    key={job.id}
                    title={job.title}
                    company={job.company}
                    location={job.location}
                    type={job.type}
                    createdAt={job.createdAt}
                    source={job.source}
                    salary={job.salary}
                    description={job.description}
                    requirements={job.requirements}
                    url={job.url}
                    status={job.applicationStatus} // optional if already applied
                  />
                ))}
              </div>
            )}
          </div>
        )}

        {/* Applications Tab */}
        {activeTab === 'applications' && (
          <div className={styles.applicationsSection}>
            {/* 🔹 External jobs alert bar */}
            {pendingExternalJobs.length > 0 && (
              <div className={`${styles.externalAlert} ${pendingExternalJobs.length === 0 ? styles.hidden : ''}`}>
                You have {pendingExternalJobs.length} external job applications that need status updates.
              </div>
            )}

            {/* 🔹 Header row */}
            <div className={styles.applicationsHeader}>
              <h3>Your Applications ({trackedJobs.length})</h3>
              <button onClick={loadApplications} className={styles.refreshButton}>
                Refresh
              </button>
            </div>

            {/* 🔹 Job list */}
            <div className={styles.jobList}>
              {[...trackedJobs]
                .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
                .map((job) => (
                  <div
                    key={job.id}
                    className={styles.jobCardWrapper}
                    onClick={() => {
                      if (job.status === 'apply_clicked') {
                        setActiveExternalJob(job);
                        setShowExternalModal(true);
                      }
                    }}
                  >
                    <JobCard
                      title={job.jobTitle}
                      description={
                        job.status === 'applied'
                          ? 'Easy Apply'
                          : job.status === 'apply_clicked'
                            ? 'External Job'
                            : job.status === 'interviewing'
                              ? 'In Interview Process'
                              : ''
                      }
                      company={job.company}
                      createdAt={job.createdAt}
                      url={job.jobUrl}
                      status={job.status}
                    />
                  </div>
                ))}
            </div>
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
      {showExternalModal && activeExternalJob && (
        <div className={styles.modalOverlay}>
          <div className={styles.modal}>
            <div className={styles.modalHeader}>
              <h3>Update External Job Status</h3>
              <button onClick={() => setShowExternalModal(false)} className={styles.closeButton}>
                ×
              </button>
            </div>

            <div className={styles.modalBody}>
              <div className={styles.jobInfo}>
                <p><strong>Job Title:</strong> {activeExternalJob.jobTitle}</p>
                <p><strong>Company:</strong> {activeExternalJob.company}</p>
                <p><strong>Job ID:</strong> {activeExternalJob.id}</p>
              </div>

              <div className={`${styles.modalBody} ${styles.selectOverride}`}>
                <label htmlFor="statusSelect">Update Status</label>
                <select
                  id="statusSelect"
                  value={activeExternalJob.status || 'applied'}
                  onChange={(e) =>
                    setActiveExternalJob({
                      ...activeExternalJob,
                      status: e.target.value,
                    })
                  }
                  className={styles.searchSelect}
                >
                  <option value="applied">Applied</option>
                  <option value="interviewing">Interviewing</option>
                  <option value="accepted">Accepted</option>
                  <option value="rejected">Rejected</option>
                </select>
              </div>
            </div>

            <div className={styles.modalFooter}>
              <button
                onClick={() => setShowExternalModal(false)}
                className={styles.cancelButton}
              >
                Cancel
              </button>
              <button
                onClick={() => updateExternalJobStatus(
                  activeExternalJob.id,
                  activeExternalJob.status || 'applied'
                )}
                className={styles.submitButton}
              >
                Save Status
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
