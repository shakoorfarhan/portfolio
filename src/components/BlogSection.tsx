import React from 'react';
import styles from '../styles/Portfolio.module.css';

const articles = [
  {
    title: 'Build and Deploy a Full Shopify App with Laravel, React, Vite & GitLab CI/CD: A Complete Developer Guide',
    summary: 'Step-by-step guide to building and deploying a production-ready Shopify app using Laravel, React, Vite, and GitLab CI/CD.',
    link: 'https://medium.com/@shakoorfarhan4/build-and-deploy-a-full-shopify-app-with-laravel-react-vite-gitlab-ci-cd-a-complete-developer-49e213fe0efd',
    date: '2024-06-01'
  }
];

const BlogSection = ({ userBlogs = [] }: { userBlogs?: any[] }) => {
  // Use user blogs if available, otherwise use default articles
  const articlesToShow = userBlogs.length > 0 ? userBlogs.map(blog => ({
    title: 'Blog Post',
    summary: 'Check out this blog post',
    link: blog.url,
    date: 'Personal Blog'
  })) : articles;

  return (
    <section id="blog" className={styles.section}>
      <h2 className={styles.sectionTitle}>Blog & Articles</h2>
      <div className={styles.cardList}>
        {articlesToShow.map((article, idx) => (
          <a href={article.link} className={styles.card} key={idx} style={{ textDecoration: 'none' }} target="_blank" rel="noopener noreferrer">
            <div className={styles.cardName} style={{ marginBottom: '0.5rem' }}>{article.title}</div>
            <div className={styles.cardText}>{article.summary}</div>
            <div style={{ fontSize: '0.95rem', color: '#888', marginTop: '0.5rem' }}>{article.date}</div>
          </a>
        ))}
      </div>
      {userBlogs.length === 0 && (
        <div style={{ marginTop: '1.5rem', color: '#888', fontSize: '1rem' }}>
          More articles coming soon!
        </div>
      )}
    </section>
  );
};

export default BlogSection; 