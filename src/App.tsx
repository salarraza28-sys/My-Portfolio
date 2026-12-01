import React, { Suspense, lazy, useEffect, useRef, useState } from 'react';
import Lenis from 'lenis';
import {
  ArrowDown,
  ArrowUpRight,
  Award,
  Check,
  Copy,
  Download,
  Mail,
} from 'lucide-react';
import { GitHubIcon, LinkedInIcon } from './components/Icons';
import { CustomCursor } from './components/CustomCursor';
import { CursorCharacterCanvas } from './components/CursorCharacterCanvas';
import { Navbar } from './components/Navbar';
import { ProjectCard } from './components/ProjectCard';
import { EducationCard } from './components/EducationCard';
import {
  CERTIFICATIONS,
  EDUCATION,
  PROFILE,
  PROJECTS,
  SKILL_GROUPS,
} from './data/portfolioData';

const SkillsConstellation3D = lazy(() =>
  import('./components/three/SkillsConstellation3D').then((m) => ({
    default: m.SkillsConstellation3D,
  }))
);

export const App: React.FC = () => {
  const lenisRef = useRef<Lenis | null>(null);
  const [activeSection, setActiveSection] = useState('top');
  const [activeSkillGroup, setActiveSkillGroup] = useState<string | null>(null);
  const [copiedEmail, setCopiedEmail] = useState(false);
  const [theme, setTheme] = useState<'light' | 'dark'>(() => {
    if (typeof window !== 'undefined') {
      const saved = window.localStorage.getItem('portfolio-theme');
      if (saved === 'dark' || saved === 'light') return saved;
    }
    return 'light';
  });

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    window.localStorage.setItem('portfolio-theme', theme);
  }, [theme]);

  const toggleTheme = () => {
    setTheme((prev) => (prev === 'light' ? 'dark' : 'light'));
  };

  // Smooth scrolling via Lenis (non-scroll-jacked, respects reduced motion)
  useEffect(() => {
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduced) return;

    const lenis = new Lenis({
      duration: 1.1,
      easing: (t) => 1 - Math.pow(1 - t, 3),
      smoothWheel: true,
      wheelMultiplier: 0.95,
    });
    lenisRef.current = lenis;

    let rafId = 0;
    const raf = (time: number) => {
      lenis.raf(time);
      rafId = requestAnimationFrame(raf);
    };
    rafId = requestAnimationFrame(raf);

    return () => {
      cancelAnimationFrame(rafId);
      lenis.destroy();
      lenisRef.current = null;
    };
  }, []);

  // Track active section in viewport for floating navbar highlight
  useEffect(() => {
    const ids = ['top', 'work', 'about', 'skills', 'education', 'certifications', 'contact'];
    const elements = ids
      .map((id) => document.getElementById(id))
      .filter((el): el is HTMLElement => Boolean(el));

    if (!elements.length || typeof IntersectionObserver === 'undefined') return;

    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((e) => e.isIntersecting)
          .sort((a, b) => b.intersectionRatio - a.intersectionRatio);
        if (visible[0]?.target.id) {
          const id = visible[0].target.id;
          setActiveSection(id === 'certifications' ? 'education' : id);
        }
      },
      { rootMargin: '-25% 0px -45% 0px', threshold: [0.1, 0.35, 0.6] }
    );

    elements.forEach((el) => observer.observe(el));
    return () => observer.disconnect();
  }, []);

  // Scroll-reveal observer for editorial sections
  useEffect(() => {
    const els = Array.from(document.querySelectorAll('.reveal-block'));
    if (!els.length || typeof IntersectionObserver === 'undefined') return;

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-visible');
            observer.unobserve(entry.target);
          }
        });
      },
      { rootMargin: '220px 0px', threshold: 0.01 }
    );

    els.forEach((el) => observer.observe(el));
    return () => observer.disconnect();
  }, []);

  const navigateTo = (id: string) => {
    const target = document.getElementById(id);
    if (!target) return;
    target.classList.add('is-visible');
    setActiveSection(id === 'certifications' ? 'education' : id);
    if (document.activeElement instanceof HTMLElement) {
      document.activeElement.blur();
    }
    if (lenisRef.current) {
      lenisRef.current.scrollTo(target, { offset: id === 'top' ? 0 : -24 });
    } else {
      target.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  const handleCopyEmail = async () => {
    try {
      await navigator.clipboard.writeText(PROFILE.email);
      setCopiedEmail(true);
      setTimeout(() => setCopiedEmail(false), 2200);
    } catch {
      window.location.href = `mailto:${PROFILE.email}`;
    }
  };

  return (
    <div className="portfolio-root">
      <CustomCursor />
      <Navbar
        activeSection={activeSection}
        onNavigate={navigateTo}
        theme={theme}
        onToggleTheme={toggleTheme}
      />

      <main>
        {/* 1. INTERACTIVE CURSOR-TRACKING HERO */}
        <section id="top" className="hero-section" aria-label="Introduction">
          <div className="hero-container hero-split">
            <div className="hero-content">
              <p className="hero-greeting mono">Hi, I&apos;m</p>
              <h1 className="hero-name">{PROFILE.name}</h1>
              <p className="hero-role">{PROFILE.role}</p>
              <p className="hero-bio">{PROFILE.heroIntro}</p>

              <div className="hero-cta-row">
                <a
                  href="#work"
                  className="pill-btn pill-btn-solid"
                  onClick={(e) => {
                    e.preventDefault();
                    navigateTo('work');
                  }}
                >
                  <span>View Projects</span>
                  <ArrowDown size={15} />
                </a>

                <a
                  href={PROFILE.resumeUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="pill-btn pill-btn-glass"
                >
                  <Download size={15} />
                  <span>Download Resume</span>
                </a>
              </div>
            </div>

            <div className="hero-character-frame">
              <CursorCharacterCanvas />
            </div>
          </div>
        </section>

        {/* 2. ABOUT ME */}
        <section id="about" className="section-shell reveal-block" aria-labelledby="about-heading">
          <div className="section-container">
            <div className="section-header">
              <span className="section-kicker mono">(01) — About Me</span>
              <h2 id="about-heading" className="section-title">
                Engineering intelligent systems with <span className="serif-em">clarity</span> and
                purpose.
              </h2>
            </div>

            <div className="about-grid">
              <div className="about-prose">
                {PROFILE.aboutParagraphs.map((paragraph, idx) => (
                  <p key={idx} className="about-paragraph">
                    {paragraph}
                  </p>
                ))}
              </div>

              <aside className="about-side-stack" aria-label="Experience and Engineering Snapshot">
                <div className="about-experience-note">
                  <div className="experience-meta mono">
                    <span>{PROFILE.experienceNote.company}</span>
                    <span>{PROFILE.experienceNote.period}</span>
                  </div>
                  <div className="experience-role">{PROFILE.experienceNote.role}</div>
                  <div className="experience-loc mono">{PROFILE.experienceNote.location}</div>
                  <p className="experience-summary">{PROFILE.experienceNote.summary}</p>
                </div>

                <div className="about-experience-note">
                  <div className="experience-meta mono">
                    <span>{PROFILE.previousExperience.company}</span>
                    <span>{PROFILE.previousExperience.period}</span>
                  </div>
                  <div className="experience-role">{PROFILE.previousExperience.role}</div>
                  <div className="experience-loc mono">{PROFILE.previousExperience.location}</div>
                  <p className="experience-summary">{PROFILE.previousExperience.summary}</p>
                </div>

                <div className="about-highlights-card">
                  <div className="highlights-heading mono">Engineering Snapshot</div>
                  <dl className="highlights-list">
                    {PROFILE.aboutHighlights.map((item) => (
                      <div key={item.label} className="highlight-row">
                        <dt className="highlight-label mono">{item.label}</dt>
                        <dd className="highlight-value">{item.value}</dd>
                      </div>
                    ))}
                  </dl>
                </div>
              </aside>
            </div>
          </div>
        </section>

        {/* 3. WORK / PROJECT SHOWCASE */}
        <section id="work" className="section-shell reveal-block" aria-labelledby="work-heading">
          <div className="section-container">
            <div className="section-header">
              <span className="section-kicker mono">(02) — Selected Work</span>
              <h2 id="work-heading" className="section-title">
                Applied AI, automation &amp; <span className="serif-em">full-stack</span> builds.
              </h2>
              <p className="section-subtitle">
                Each project below outlines the problem solved, system input, internal processing,
                and produced output—with direct links to source repositories and live deployments.
              </p>
            </div>

            <div className="projects-grid">
              {PROJECTS.map((project, index) => (
                <ProjectCard key={project.id} project={project} index={index} />
              ))}
            </div>
          </div>
        </section>

        {/* 4. INTERACTIVE 3D SKILLS CONSTELLATION */}
        <section id="skills" className="section-shell reveal-block" aria-labelledby="skills-heading">
          <div className="section-container">
            <div className="section-header">
              <span className="section-kicker mono">(03) — Technical Capabilities</span>
              <h2 id="skills-heading" className="section-title">
                Interactive 3D <span className="serif-em">skills</span> constellation.
              </h2>
              <p className="section-subtitle">
                Select or hover a domain below to isolate its connected nodes inside the 3D
                constellation.
              </p>
            </div>

            <div className="skills-layout">
              <div className="skills-controls" role="group" aria-label="Filter skills by domain">
                <button
                  type="button"
                  className={`skill-group-btn ${activeSkillGroup === null ? 'is-active' : ''}`}
                  onClick={() => setActiveSkillGroup(null)}
                >
                  <span className="mono">00</span>
                  <span className="group-name">All Domains</span>
                  <span className="mono group-count">26</span>
                </button>

                {SKILL_GROUPS.map((group, idx) => (
                  <button
                    key={group.id}
                    type="button"
                    className={`skill-group-btn ${
                      activeSkillGroup === group.id ? 'is-active' : ''
                    }`}
                    onMouseEnter={() => setActiveSkillGroup(group.id)}
                    onClick={() =>
                      setActiveSkillGroup((prev) => (prev === group.id ? null : group.id))
                    }
                  >
                    <span className="mono">0{idx + 1}</span>
                    <span className="group-name">{group.label}</span>
                    <span className="mono group-count">{group.skills.length}</span>
                  </button>
                ))}
              </div>

              <div className="skills-visual-panel">
                <Suspense
                  fallback={
                    <div className="constellation-loading mono">
                      Initializing 3D constellation...
                    </div>
                  }
                >
                  <SkillsConstellation3D activeGroupId={activeSkillGroup} theme={theme} />
                </Suspense>
              </div>
            </div>

            {/* Clean, accessible structured skill list for mobile & quick scanning */}
            <div className="skills-matrix">
              {SKILL_GROUPS.map((group) => (
                <div
                  key={group.id}
                  className={`skill-matrix-card ${
                    activeSkillGroup === null || activeSkillGroup === group.id
                      ? 'is-highlighted'
                      : 'is-dimmed'
                  }`}
                >
                  <h3 className="skill-matrix-title">{group.label}</h3>
                  <div className="skill-matrix-tags">
                    {group.skills.map((skill) => (
                      <span key={skill} className="tech-badge">
                        {skill}
                      </span>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* 5. EDUCATION TIMELINE */}
        <section
          id="education"
          className="section-shell reveal-block"
          aria-labelledby="education-heading"
        >
          <div className="section-container">
            <div className="section-header">
              <span className="section-kicker mono">(04) — Academic Background</span>
              <h2 id="education-heading" className="section-title">
                Education <span className="serif-em">timeline</span>.
              </h2>
            </div>

            <div className="education-timeline">
              {EDUCATION.map((item) => (
                <EducationCard key={item.id} item={item} />
              ))}
            </div>
          </div>
        </section>

        {/* 6. CERTIFICATIONS */}
        <section
          id="certifications"
          className="section-shell reveal-block"
          aria-labelledby="certs-heading"
        >
          <div className="section-container">
            <div className="section-header">
              <span className="section-kicker mono">(05) — Verified Credentials</span>
              <h2 id="certs-heading" className="section-title">
                Certifications &amp; <span className="serif-em">coursework</span>.
              </h2>
            </div>

            <div className="certs-grid">
              {CERTIFICATIONS.map((cert, idx) => (
                <article key={cert.id} className="cert-card">
                  <div className="cert-top">
                    <span className="cert-issuer mono">{cert.issuer}</span>
                    <span className="cert-num mono">0{idx + 1}</span>
                  </div>
                  <h3 className="cert-title">{cert.title}</h3>
                  <div className="cert-footer mono">
                    <Award size={14} />
                    <span>{cert.category}</span>
                  </div>
                </article>
              ))}
            </div>
          </div>
        </section>

        {/* 7. CONTACT */}
        <section
          id="contact"
          className="section-shell contact-section reveal-block"
          aria-labelledby="contact-heading"
        >
          <div className="section-container">
            <div className="contact-panel">
              <span className="section-kicker mono">(06) — Get in Touch</span>
              <h2 id="contact-heading" className="contact-title">
                Let&apos;s build something <span className="serif-em">meaningful</span>.
              </h2>
              <p className="contact-lead">
                Open to software engineering, AI/ML, and generative AI engineering opportunities.
              </p>

              <div className="contact-actions">
                <a href={`mailto:${PROFILE.email}`} className="pill-btn pill-btn-solid">
                  <Mail size={16} />
                  <span>{PROFILE.email}</span>
                </a>

                <button
                  type="button"
                  className="pill-btn pill-btn-glass"
                  onClick={handleCopyEmail}
                >
                  {copiedEmail ? <Check size={16} /> : <Copy size={16} />}
                  <span>{copiedEmail ? 'Email Copied' : 'Copy Email'}</span>
                </button>
              </div>

              <div className="contact-links-row">
                <a
                  href={PROFILE.githubUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="contact-social-link"
                >
                  <GitHubIcon size={16} />
                  <span>GitHub</span>
                  <ArrowUpRight size={14} />
                </a>

                <a
                  href={PROFILE.linkedinUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="contact-social-link"
                >
                  <LinkedInIcon size={16} />
                  <span>LinkedIn</span>
                  <ArrowUpRight size={14} />
                </a>

                <a
                  href={PROFILE.resumeUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="contact-social-link"
                >
                  <Download size={16} />
                  <span>Resume</span>
                  <ArrowUpRight size={14} />
                </a>
              </div>
            </div>
          </div>
        </section>
      </main>

      {/* 8. FOOTER */}
      <footer className="site-footer">
        <div className="footer-container">
          <div className="footer-brand">
            <span className="footer-name">{PROFILE.name}</span>
            <span className="footer-role mono">{PROFILE.role}</span>
          </div>

          <nav className="footer-nav" aria-label="Footer Navigation">
            <a
              href="#work"
              onClick={(e) => {
                e.preventDefault();
                navigateTo('work');
              }}
            >
              Work
            </a>
            <a
              href="#about"
              onClick={(e) => {
                e.preventDefault();
                navigateTo('about');
              }}
            >
              About
            </a>
            <a
              href="#skills"
              onClick={(e) => {
                e.preventDefault();
                navigateTo('skills');
              }}
            >
              Skills
            </a>
            <a
              href="#education"
              onClick={(e) => {
                e.preventDefault();
                navigateTo('education');
              }}
            >
              Education
            </a>
            <a
              href="#contact"
              onClick={(e) => {
                e.preventDefault();
                navigateTo('contact');
              }}
            >
              Contact
            </a>
          </nav>

          <div className="footer-social">
            {PROFILE.socialLinks.map((link) => (
              <a
                key={link.label}
                href={link.url}
                target="_blank"
                rel="noopener noreferrer"
                className="footer-social-link mono"
              >
                {link.label}
              </a>
            ))}
          </div>
        </div>

        <div className="footer-bottom">
          <p className="mono">&copy; {new Date().getFullYear()} {PROFILE.name}. All rights reserved.</p>
        </div>
      </footer>
    </div>
  );
};

export default App;
