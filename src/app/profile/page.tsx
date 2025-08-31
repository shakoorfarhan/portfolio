"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import AsyncCreatableSelect from "react-select/async-creatable";
import styles from "../../styles/Portfolio.module.css";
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

    const payload = { ...form, skills: form.skills.split(",").map((s) => s.trim()), projects, blogs, recommendations };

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

  return (
    <div className={styles.authContainer}>
      <div className={styles.authCard}>
        <h1 className={styles.authTitle}>Complete Your Profile</h1>
        <p className={styles.authSubtitle}>Fill in your details to generate your portfolio dashboard</p>

        <form onSubmit={handleSubmit} className={styles.authForm}>
          {/* Basic Info */}
          <input name="avatarUrl" placeholder="Profile Photo URL" value={form.avatarUrl} onChange={handleChange} className={styles.input} />
          <input name="headline" placeholder="Headline" value={form.headline} onChange={handleChange} className={styles.input} />
          <textarea name="summary" placeholder="Summary" value={form.summary} onChange={handleChange} className={styles.textarea} />
          <input name="location" placeholder="Location" value={form.location} onChange={handleChange} className={styles.input} />

          {/* Skills */}
          <SkillsInput
            value={form.skills.split(",").map((s) => s.trim()).filter(Boolean)}
            onChange={(newSkills) => setForm({ ...form, skills: newSkills.join(", ") })}
          />

          {/* Contact Info */}
          <input name="email" placeholder="Email" value={form.email} onChange={handleChange} className={styles.input} />
          <input name="linkedinUrl" placeholder="LinkedIn" value={form.linkedinUrl} onChange={handleChange} className={styles.input} />
          <input name="githubUrl" placeholder="GitHub" value={form.githubUrl} onChange={handleChange} className={styles.input} />
          <input name="portfolioUrl" placeholder="Portfolio" value={form.portfolioUrl} onChange={handleChange} className={styles.input} />

          {/* Projects */}
          <div>
            <span className={styles.labelText}>Projects (max 5)</span>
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
          <div>
            <span className={styles.labelText}>Blogs (max 5)</span>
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
          <div>
            <span className={styles.labelText}>Recommendations (max 5)</span>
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

          <button type="submit" className={styles.primaryButton} disabled={loading}>
            {loading ? "Generating..." : "Generate Portfolio"}
          </button>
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
    </div>
  );
}