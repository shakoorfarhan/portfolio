import React from "react";
import { FaExternalLinkAlt } from "react-icons/fa";
import styles from "../styles/Portfolio.module.css";

interface BlogEntry {
  id?: string;
  url: string;
}

const fallbackArticles: { title: string; summary: string; link: string; date: string }[] = [
  {
    title: "Share your published writing",
    summary:
      "Link to posts, talks, or newsletters that show how you think about product, engineering, or the job market. Replace this placeholder with your content.",
    link: "#",
    date: "Pending",
  },
  {
    title: "Add another article or resource",
    summary:
      "Use this slot to surface tutorials, conference talks, or case studies you've authored. Remove this example once you add real links.",
    link: "#",
    date: "Pending",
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
