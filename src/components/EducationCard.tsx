import React, { useState } from 'react';
import { GraduationCap } from 'lucide-react';
import { EducationItem } from '../data/portfolioData';

interface EducationCardProps {
  item: EducationItem;
}

export const EducationCard: React.FC<EducationCardProps> = ({ item }) => {
  const [imageMissing, setImageMissing] = useState(false);

  return (
    <article className="education-card">
      <div className="education-timeline-dot" aria-hidden="true" />

      <div className="education-media">
        {!imageMissing ? (
          <img
            src={item.imagePath}
            alt={item.caption}
            className="education-photo"
            loading="lazy"
            onError={() => setImageMissing(true)}
          />
        ) : (
          <div className="education-photo-placeholder">
            <GraduationCap size={32} strokeWidth={1.5} />
            <span className="placeholder-institution">{item.shortName}</span>
            <span className="placeholder-hint mono">Graduation Photograph ({item.years})</span>
          </div>
        )}
        <span className="education-year-pill mono">{item.years}</span>
      </div>

      <div className="education-body">
        <h3 className="education-degree">{item.degree}</h3>
        {item.specialization && (
          <p className="education-specialization">{item.specialization}</p>
        )}
        <p className="education-institution">{item.institution}</p>

        <ul className="education-focus-list">
          {item.focus.map((topic) => (
            <li key={topic}>{topic}</li>
          ))}
        </ul>

        <p className="education-caption">{item.caption}</p>
      </div>
    </article>
  );
};
