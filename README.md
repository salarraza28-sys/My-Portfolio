# Salar Raza — 3D Developer Portfolio

A dark, cinematic 3D developer portfolio for **Salar Raza** (*Software Developer | AI & Generative AI Enthusiast*), combining genuine personal content, projects, and academic background with custom WebGL/GLSL shaders and interactive 3D visualizations.

## Features

- **Immersive 3D Hero**: Custom GLSL particle typography (`"SALAR RAZA"`), mouse-responsive camera parallax, ambient dust, volumetric smoke veils, and a smoke-condense portrait shader with red-backdrop chroma keying and edge despill.
- **Interactive 3D Skills Constellation**: Fibonacci-sphere network of 26 technical skills with traveling signal pulses, rotating icosahedron core, domain filtering, and 3D-to-2D projected labels.
- **Project Showcase**: 6 detailed engineering & AI projects with problem statements, Input → Processing → Output pipelines, expandable implementation details, technology badges, and verified GitHub / Live Demo links.
- **Education Timeline & Certifications**: IIIT Hyderabad (MS in Data Science) and GITAM University (B.Tech CSE — Data Science) timeline cards with graduation photo slots and verified certifications.
- **Performance & Accessibility**: Lazy-loaded 3D canvases, `IntersectionObserver` frameloop pausing when offscreen, `CanvasErrorBoundary` + non-WebGL fallbacks, `prefers-reduced-motion` support, and responsive mobile layouts.

## Technology Stack

- **Core**: React 19, TypeScript, Vite 6
- **3D & Shaders**: Three.js, React Three Fiber (`@react-three/fiber`), Drei (`@react-three/drei`), custom GLSL shaders
- **Scrolling & UI**: Lenis smooth scroll, Lucide React icons

## Installation

```bash
npm install
```

## Development

```bash
npm run dev
```

## Production Build

```bash
npm run build
```

Preview the production bundle locally:

```bash
npm run preview
```

## Project Structure

```text
public/
  character.png.png           # Hero portrait source
  images/
    profile-photo.jpg         # About section portrait
    education/                # Optional graduation photos (btech-graduation.jpg, ms-graduation.jpg)
src/
  components/
    three/
      Hero3DCanvas.tsx        # 3D Hero scene (particles, smoke portrait, parallax)
      SkillsConstellation3D.tsx # 3D Skills neural constellation
      shaders.ts              # Custom GLSL vertex/fragment shaders & word sampler
      WebGLFallback.tsx       # Error boundary & WebGL capability check
    CustomCursor.tsx          # Pointer-tracking cursor for fine pointers
    EducationCard.tsx         # Education timeline card with graceful photo fallback
    Navbar.tsx                # Floating frosted-glass navigation pill
    ProjectCard.tsx           # 3D-tilt project card with I/P/O pipeline
  data/
    portfolioData.ts          # Verified profile, projects, skills, education, certifications
  App.tsx                     # Main layout, Lenis scroll, and section composition
  index.css                   # Dark editorial design system & responsive styles
```
