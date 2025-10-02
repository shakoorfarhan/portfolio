"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import AsyncCreatableSelect from "react-select/async-creatable";
import styles from "../../styles/Auth.module.css";
import Modal from "./Modal";

// ---- Skills Input ----
export function SkillsInput({ value, onChange }: { value: string[]; onChange: (skills: string[]) => void }) {
  const loadOptions = async (input: string) => {
    if (!input) return [];
    const res = await fetch(`/api/skills?query=${encodeURIComponent(input)}`);
    const data = await res.json();
    return data.map((s: string) => ({ label: s, value: s }));
  };

  return (
    <AsyncCreatableSelect
      instanceId="skills-select"
      isMulti
      cacheOptions
      defaultOptions
      loadOptions={loadOptions}
      value={value.map((s) => ({ label: s, value: s }))}
      onChange={(opts) => {
        if (opts.length <= 10) {
          onChange(opts.map((o: any) => o.value));
        }
      }}
      placeholder="Type to search skills..."
    />
  );
}

// ---- Profile Page ----
export default function ProfileFormPage() {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [dataLoading, setDataLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [form, setForm] = useState({
    avatarUrl: "",
    headline: "",
    summary: "",
    location: "",
    skills: "",
    linkedinUrl: "",
    githubUrl: "",
    portfolioUrl: "",
    email: "",
  });

  const [projects, setProjects] = useState<any[]>([]);
  const [blogs, setBlogs] = useState<any[]>([]);
  const [recommendations, setRecommendations] = useState<any[]>([]);

  // modal state
  const [showProjectModal, setShowProjectModal] = useState(false);
  const [showBlogModal, setShowBlogModal] = useState(false);
  const [showRecModal, setShowRecModal] = useState(false);

  const [editingProjectIndex, setEditingProjectIndex] = useState<number | null>(null);
  const [editingBlogIndex, setEditingBlogIndex] = useState<number | null>(null);
  const [editingRecIndex, setEditingRecIndex] = useState<number | null>(null);

  const [currentProject, setCurrentProject] = useState({ title: "", description: "", link: "", thumbnail: "" });
  const [currentBlog, setCurrentBlog] = useState("");
  const [currentRec, setCurrentRec] = useState({ authorName: "", authorTitle: "", authorImage: "", content: "" });

  const [resumeFile, setResumeFile] = useState<File | null>(null);
  const [resumeKey, setResumeKey] = useState<string | null>(null);
  const [resumeUrl, setResumeUrl] = useState<string | null>(null);
  const [showResumeModal, setShowResumeModal] = useState(false);
  const [localResumeUrl, setLocalResumeUrl] = useState<string | null>(null);

  // Load existing profile data
  useEffect(() => {
    fetchProfileData();
  }, []);

  const fetchProfileData = async () => {
    try {
      const response = await fetch("/api/profile/me");
      if (!response.ok) {
        throw new Error("Failed to fetch profile data");
      }
      const result = await response.json();

      if (result.user.profile) {
        const profile = result.user.profile;
        setForm({
          avatarUrl: profile.avatarUrl || "",
          headline: profile.headline || "",
          summary: profile.summary || "",
          location: profile.location || "",
          skills: profile.skills.join(", ") || "",
          linkedinUrl: profile.linkedinUrl || "",
          githubUrl: profile.githubUrl || "",
          portfolioUrl: profile.portfolioUrl || "",
          email: result.user.email || "",
        });
        setProjects(profile.projects || []);
        setBlogs(profile.blogs || []);
        setRecommendations(profile.recommendations || []);

        if (profile.defaultResume) {
          setResumeKey(profile.defaultResume.s3Key);
        }
      } else {
        // Set email from user data even if no profile exists
        setForm(prev => ({ ...prev, email: result.user.email || "" }));
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load profile data");
    } finally {
      setDataLoading(false);
    }
  };

  // ---- Handlers ----
  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    setForm({ ...form, [e.target.name]: e.target.value });
  };

  // Projects
  const saveProject = () => {
    if (!currentProject.title) return alert("Project title is required");
    const updated = [...projects];
    if (editingProjectIndex !== null) updated[editingProjectIndex] = currentProject;
    else updated.push(currentProject);
    setProjects(updated.slice(0, 5));
    setShowProjectModal(false);
    setEditingProjectIndex(null);
    setCurrentProject({ title: "", description: "", link: "", thumbnail: "" });
  };

  const deleteProject = (idx: number) => {
    const updated = [...projects];
    updated.splice(idx, 1);
    setProjects(updated);
  };

  // Blogs
  const saveBlog = () => {
    if (!currentBlog) return alert("Blog link is required");
    const updated = [...blogs];
    if (editingBlogIndex !== null) updated[editingBlogIndex] = { url: currentBlog };
    else updated.push({ url: currentBlog });
    setBlogs(updated.slice(0, 5));
    setShowBlogModal(false);
    setEditingBlogIndex(null);
    setCurrentBlog("");
  };

  const deleteBlog = (idx: number) => {
    const updated = [...blogs];
    updated.splice(idx, 1);
    setBlogs(updated);
  };

  // Recommendations
  const saveRec = () => {
    if (!currentRec.authorName || !currentRec.content) return alert("Name and content required");
    const updated = [...recommendations];
    if (editingRecIndex !== null) updated[editingRecIndex] = currentRec;
    else updated.push(currentRec);
    setRecommendations(updated.slice(0, 5));
    setShowRecModal(false);
    setEditingRecIndex(null);
    setCurrentRec({ authorName: "", authorTitle: "", authorImage: "", content: "" });
  };

  const deleteRec = (idx: number) => {
    const updated = [...recommendations];
    updated.splice(idx, 1);
    setRecommendations(updated);
  };

  // ---- Submit ----
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    let resumeKey = null;

    // Step 1: If a file is selected, upload it to S3
    if (resumeFile) {
      const presignRes = await fetch("/api/upload/resume", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: resumeFile.name, type: resumeFile.type }),
      });

      if (presignRes.ok) {
        const { uploadUrl, key } = await presignRes.json();
        await fetch(uploadUrl, { method: "PUT", body: resumeFile });
        resumeKey = key;
        setResumeKey(key);


        // fetch a presigned VIEW URL for immediate preview
        const viewRes = await fetch("/api/resume/view", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ key }),
        });

        if (viewRes.ok) {
          const { url } = await viewRes.json();
          setResumeUrl(url);       // updates modal button target
          setShowResumeModal(true); // auto-open preview if you want
        }
      } else {
        alert("Failed to get upload URL");
        setLoading(false);
        return;
      }
    }

    const payload = {
      ...form, skills: form.skills.split(",").map((s) => s.trim()), projects, blogs, recommendations,
      resumeKey, // include key if uploaded
    };

    const res = await fetch("/api/profile", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });

    const data = await res.json();
    if (res.ok) {
      router.push(data.redirect || "/dashboard");
    } else {
      alert("Failed to save profile");
    }
    setLoading(false);
  };

  const handleCancel = () => {
    router.push("/dashboard");
  };

  if (dataLoading) {
    return (
      <div className={styles.dashboardContainer}>
        <div className={styles.loading}>Loading your profile...</div>
      </div>
    );
  }

  if (error) {
    return (
      <div className={styles.dashboardContainer}>
        <div className={styles.error}>Error: {error}</div>
        <button onClick={fetchProfileData} className={styles.primaryButton}>
          Try Again
        </button>
      </div>
    );
  }

  return (
    <div className={styles.authPage}>
      <div className={styles.profileContainer}>
        <div className={styles.authHeader}>
          <h1 className={styles.authTitle}>Complete Your Profile</h1>
          <p className={styles.authSubtitle}>Update your portfolio information to get started</p>
        </div>

        <form onSubmit={handleSubmit} className={styles.profileForm}>
          {/* Basic Info */}
          <div className={styles.formSection}>
            <h3>Basic Information</h3>
            <div className={styles.formGrid}>
              <input
                name="avatarUrl"
                placeholder="Profile Photo URL"
                value={form.avatarUrl}
                onChange={handleChange}
                className={styles.formInput}
              />
              <input
                name="headline"
                placeholder="Professional Headline"
                value={form.headline}
                onChange={handleChange}
                className={styles.formInput}
              />
              <textarea
                name="summary"
                placeholder="Professional Summary"
                value={form.summary}
                onChange={handleChange}
                className={styles.formTextarea}
                rows={4}
              />
              <input
                name="location"
                placeholder="Location"
                value={form.location}
                onChange={handleChange}
                className={styles.formInput}
              />
            </div>
          </div>

          {/* Skills */}
          <div className={styles.formSection}>
            <h3>Skills</h3>
            <SkillsInput
              value={form.skills.split(",").map((s) => s.trim()).filter(Boolean)}
              onChange={(newSkills) => setForm({ ...form, skills: newSkills.join(", ") })}
            />
          </div>

          {/* Contact Info */}
          <div className={styles.formSection}>
            <h3>Contact Information</h3>
            <div className={styles.formGrid}>
              <input
                name="email"
                placeholder="Email"
                value={form.email}
                onChange={handleChange}
                className={styles.formInput}
                type="email"
              />
              <input
                name="linkedinUrl"
                placeholder="LinkedIn URL"
                value={form.linkedinUrl}
                onChange={handleChange}
                className={styles.formInput}
              />
              <input
                name="githubUrl"
                placeholder="GitHub URL"
                value={form.githubUrl}
                onChange={handleChange}
                className={styles.formInput}
              />
              <input
                name="portfolioUrl"
                placeholder="Portfolio URL"
                value={form.portfolioUrl}
                onChange={handleChange}
                className={styles.formInput}
              />
            </div>
          </div>
          <div className={styles.formSection}>
            <h3>Resume</h3>
            <input
              type="file"
              accept="application/pdf"
              onChange={(e) => {
                if (e.target.files?.[0]) {
                  const file = e.target.files[0];
                  setResumeFile(file);

                  // Create temporary local URL for preview
                  const blobUrl = URL.createObjectURL(file);
                  setLocalResumeUrl(blobUrl);
                  setResumeUrl(null); // clear old S3 preview to avoid confusion
                }
              }}
            />
            {resumeFile && <p>Selected: {resumeFile.name}</p>}

            {resumeKey && (
              <div style={{ marginTop: "10px" }}>
                <button
                  type="button"
                  className={styles.secondaryButton}
                  onClick={async () => {
                    const res = await fetch("/api/resume/view", {
                      method: "POST",
                      headers: { "Content-Type": "application/json" },
                      body: JSON.stringify({ key: resumeKey }),
                    });
                    const data = await res.json();
                    if (data.url) {
                      setResumeUrl(data.url);
                      setShowResumeModal(true);
                    }
                  }}
                >
                  View Resume
                </button>
              </div>
            )}
          </div>
          {/* Projects */}
          <div className={styles.formSection}>
            <h3>Projects (max 5)</h3>
            <div className={styles.cardList}>
              {projects.map((proj, idx) => (
                <div key={idx} className={styles.indicatorItem} onClick={() => { setEditingProjectIndex(idx); setCurrentProject(proj); setShowProjectModal(true); }}>
                  <span>{proj.title || "Untitled Project"}</span>
                  <button type="button" className={styles.deleteButton} onClick={(e) => { e.stopPropagation(); deleteProject(idx); }}>✕</button>
                </div>
              ))}
              {projects.length < 5 && <button type="button" className={styles.secondaryButton} onClick={() => setShowProjectModal(true)}>+ Add Project</button>}
            </div>
          </div>

          {/* Blogs */}
          <div className={styles.formSection}>
            <h3>Blog Posts (max 5)</h3>
            <div className={styles.cardList}>
              {blogs.map((blog, idx) => (
                <div key={idx} className={styles.blogCard}>
                  <span onClick={() => { setEditingBlogIndex(idx); setCurrentBlog(blog.url); setShowBlogModal(true); }}>
                    {blog.url}
                  </span>
                  <button type="button" className={styles.deleteButton} onClick={() => deleteBlog(idx)}>✕</button>
                </div>
              ))}
              {blogs.length < 5 && <button type="button" className={styles.secondaryButton} onClick={() => setShowBlogModal(true)}>+ Add Blog</button>}
            </div>
          </div>

          {/* Recommendations */}
          <div className={styles.formSection}>
            <h3>Recommendations (max 5)</h3>
            <div className={styles.cardList}>
              {recommendations.map((rec, idx) => (
                <div key={idx} className={styles.projectCard} onClick={() => { setEditingRecIndex(idx); setCurrentRec(rec); setShowRecModal(true); }}>
                  <span>{rec.authorName || "Unnamed"}</span>
                  <button type="button" className={styles.deleteButton} onClick={(e) => { e.stopPropagation(); deleteRec(idx); }}>✕</button>
                </div>
              ))}
              {recommendations.length < 5 && <button type="button" className={styles.secondaryButton} onClick={() => setShowRecModal(true)}>+ Add Recommendation</button>}
            </div>
          </div>

          <div className={styles.formActions}>
            <button type="button" onClick={handleCancel} className={styles.secondaryButton}>
              Cancel
            </button>
            <button type="submit" className={styles.primaryButton} disabled={loading}>
              {loading ? "Saving..." : "Save Profile"}
            </button>
          </div>
        </form>
      </div>

      {/* Project Modal */}
      {showProjectModal && (
        <Modal title={editingProjectIndex !== null ? "Edit Project" : "Add Project"} onClose={() => setShowProjectModal(false)} onSubmit={saveProject} submitText="Save Project">
          <input placeholder="Project Title" value={currentProject.title} onChange={(e) => setCurrentProject({ ...currentProject, title: e.target.value })} />
          <textarea placeholder="Description" value={currentProject.description} onChange={(e) => setCurrentProject({ ...currentProject, description: e.target.value })} />
          <input placeholder="Project Link" value={currentProject.link} onChange={(e) => setCurrentProject({ ...currentProject, link: e.target.value })} />
          <input placeholder="Thumbnail URL" value={currentProject.thumbnail} onChange={(e) => setCurrentProject({ ...currentProject, thumbnail: e.target.value })} />
        </Modal>
      )}

      {/* Blog Modal */}
      {showBlogModal && (
        <Modal title={editingBlogIndex !== null ? "Edit Blog" : "Add Blog"} onClose={() => setShowBlogModal(false)} onSubmit={saveBlog} submitText="Save Blog">
          <input placeholder="https://medium.com/..." value={currentBlog} onChange={(e) => setCurrentBlog(e.target.value)} />
        </Modal>
      )}

      {/* Recommendation Modal */}
      {showRecModal && (
        <Modal title={editingRecIndex !== null ? "Edit Recommendation" : "Add Recommendation"} onClose={() => setShowRecModal(false)} onSubmit={saveRec} submitText="Save Recommendation">
          <input placeholder="Author Name" value={currentRec.authorName} onChange={(e) => setCurrentRec({ ...currentRec, authorName: e.target.value })} />
          <input placeholder="Author Title (optional)" value={currentRec.authorTitle} onChange={(e) => setCurrentRec({ ...currentRec, authorTitle: e.target.value })} />
          <input placeholder="Author Image URL (optional)" value={currentRec.authorImage} onChange={(e) => setCurrentRec({ ...currentRec, authorImage: e.target.value })} />
          <textarea placeholder="Recommendation text..." value={currentRec.content} onChange={(e) => setCurrentRec({ ...currentRec, content: e.target.value })} />
        </Modal>
      )}
      {showResumeModal && (localResumeUrl || resumeUrl) && (
        <Modal
          title="Resume Preview"
          onClose={() => setShowResumeModal(false)}
          hideActions={true}
        >
          <iframe
            src={localResumeUrl ?? resumeUrl ?? undefined}
            style={{ width: "100%", height: "500px", border: "none" }}
          />
        </Modal>
      )}
    </div>
  );
}