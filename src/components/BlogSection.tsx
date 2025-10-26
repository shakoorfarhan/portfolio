import React from "react";
import { FaExternalLinkAlt } from "react-icons/fa";
import styles from "../styles/Portfolio.module.css";

interface BlogEntry {
  id?: string;
  url: string;
}

const fallbackArticles: { title: string; summary: string; link: string; date: string }[] = [
  {
    title: "Designing Feedback Loops for Hiring Products",
    summary:
      "How we used real-time analytics and qualitative insights to shorten the candidate decision cycle.",
    link: "https://example.com/hiring-feedback",
    date: "Jan 2025",
  },
  {
    title: "Scaling Feature Flags in Remote Teams",
    summary:
      "Lessons from migrating to a multi-tenant toggle architecture with zero downtime deployments.",
    link: "https://example.com/feature-flags",
    date: "Nov 2024",
  },
];

const BlogSection = ({ userBlogs = [] }: { userBlogs?: BlogEntry[] }) => {
  const articles = userBlogs.length
    ? userBlogs.map((blog) => ({
        title: "Published Article",
        summary: "Read more about this piece on my external publication.",
        link: blog.url,
        date: "Live link",
      }))
    : fallbackArticles;

  return (
    <section id="blog" className={styles.section}>
      <div className={styles.sectionHeaderRow}>
        <div>
          <h2 className={styles.sectionTitle}>Articles &amp; Writing</h2>
          <p className={styles.sectionSubtitle}>
            Long-form notes on product delivery, hiring systems, and the
            interfaces between teams.
          </p>
        </div>
      </div>

      <div className={styles.articleList}>
        {articles.map((article, idx) => (
          <a
            key={idx}
            href={article.link}
            target="_blank"
            rel="noopener noreferrer"
            className={styles.articleCard}
          >
            <div className={styles.articleMeta}>
              <span>{article.date}</span>
              <FaExternalLinkAlt />
            </div>
            <h3>{article.title}</h3>
            <p>{article.summary}</p>
          </a>
        ))}
      </div>
    </section>
  );
};

export default BlogSection;
