import React, { useRef, useState } from 'react';
import { ArrowUpRight, ChevronDown, ChevronUp } from 'lucide-react';
import { GitHubIcon } from './Icons';
import { ProjectItem } from '../data/portfolioData';

interface ProjectCardProps {
  project: ProjectItem;
  index: number;
}

export const ProjectCard: React.FC<ProjectCardProps> = ({ project, index }) => {
  const cardRef = useRef<HTMLElement>(null);
  const [expanded, setExpanded] = useState(false);

  const handleMouseMove = (e: React.MouseEvent<HTMLElement>) => {
    const el = cardRef.current;
    if (!el) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const rect = el.getBoundingClientRect();
    const px = (e.clientX - rect.left) / rect.width - 0.5;
    const py = (e.clientY - rect.top) / rect.height - 0.5;
    el.style.setProperty('--rx', `${(-py * 5.5).toFixed(2)}deg`);
    el.style.setProperty('--ry', `${(px * 5.5).toFixed(2)}deg`);
    el.style.setProperty('--mx', `${((px + 0.5) * 100).toFixed(1)}%`);
    el.style.setProperty('--my', `${((py + 0.5) * 100).toFixed(1)}%`);
  };

  const handleMouseLeave = () => {
    const el = cardRef.current;
    if (!el) return;
    el.style.setProperty('--rx', '0deg');
    el.style.setProperty('--ry', '0deg');
  };

  return (
    <article
      ref={cardRef}
      className="project-card"
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
    >
      <div className="project-card-glow" aria-hidden="true" />

      <div className="project-card-header">
        <span className="project-index mono">0{index + 1}</span>
        <span className="project-category mono">{project.category}</span>
      </div>

      <h3 className="project-title">{project.title}</h3>

      <div className="project-problem">
        <span className="field-label mono">Problem</span>
        <p>{project.problemStatement}</p>
      </div>

      <p className="project-desc">{project.description}</p>

      <div className="project-pipeline" aria-label="Application data flow">
        <div className="pipeline-step">
          <span className="field-label mono">Input</span>
          <p>{project.input}</p>
        </div>
        <div className="pipeline-step">
          <span className="field-label mono">Processing</span>
          <p>{project.processing}</p>
        </div>
        <div className="pipeline-step">
          <span className="field-label mono">Output</span>
          <p>{project.output}</p>
        </div>
      </div>

      <button
        type="button"
        className="project-details-toggle"
        onClick={() => setExpanded((prev) => !prev)}
        aria-expanded={expanded}
      >
        <span>Key Implementation Details</span>
        {expanded ? <ChevronUp size={15} /> : <ChevronDown size={15} />}
      </button>

      {expanded && (
        <ul className="project-impl-list">
          {project.implementationDetails.map((detail) => (
            <li key={detail}>{detail}</li>
          ))}
        </ul>
      )}

      <div className="project-tech-list">
        {project.technologies.map((tech) => (
          <span key={tech} className="tech-badge">
            {tech}
          </span>
        ))}
      </div>

      <div className="project-actions">
        <a
          href={project.githubUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="action-btn action-btn-secondary"
        >
          <GitHubIcon size={15} />
          <span>GitHub</span>
        </a>

        {project.liveDemoUrl && (
          <a
            href={project.liveDemoUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="action-btn action-btn-primary"
          >
            <span>Live Demo</span>
            <ArrowUpRight size={15} />
          </a>
        )}
      </div>
    </article>
  );
};
