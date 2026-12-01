export interface ProjectItem {
  id: string;
  title: string;
  category: string;
  problemStatement: string;
  description: string;
  input: string;
  processing: string;
  output: string;
  technologies: string[];
  implementationDetails: string[];
  githubUrl: string;
  liveDemoUrl?: string;
}

export interface EducationItem {
  id: string;
  degree: string;
  specialization?: string;
  institution: string;
  shortName: string;
  years: string;
  imagePath: string;
  caption: string;
  focus: string[];
}

export interface SkillGroup {
  id: string;
  label: string;
  skills: string[];
}

export interface CertificationItem {
  id: string;
  issuer: string;
  title: string;
  category: string;
}

export const PROFILE = {
  name: 'Salar Raza',
  fullName: 'Ahmed Moin Salar Raza',
  role: 'Software Developer | AI & Generative AI Enthusiast',
  heroIntro:
    'Computer Science graduate and IIIT Hyderabad Data Science postgraduate building intelligent software systems, RAG applications, and scalable full-stack solutions.',
  location: 'Hyderabad, India',
  email: 'salarraza28@gmail.com',
  githubUrl: 'https://github.com/salarraza28-sys',
  linkedinUrl: 'https://linkedin.com/in/salarraza',
  resumeUrl:
    'https://drive.google.com/file/d/1QreGserI0HH-w5pscy85Mha4qvB5ZrQz/view?usp=sharing',
  aboutParagraphs: [
    "I'm a Computer Science graduate with a Master's degree in Data Science from IIIT Hyderabad, passionate about building intelligent, scalable, and practical software solutions.",
    'My interests lie at the intersection of Software Engineering, Artificial Intelligence, and Generative AI. I enjoy transforming complex problems into efficient applications using Python, Java, Machine Learning, NLP, and modern AI technologies.',
    "Through hands-on projects, I've worked on AI-powered assistants, Retrieval-Augmented Generation (RAG) applications, predictive analytics, and automation systems. I believe in writing clean, maintainable code, understanding the fundamentals behind technology, and continuously improving my engineering skills.",
    "I'm always interested in exploring challenging problems, learning emerging technologies, and building solutions that create meaningful impact.",
  ],
  experienceNote: {
    role: 'Data Science & Analytics Intern',
    company: 'Zidio Development',
    period: 'Oct 2026 – Jan 2027',
    location: 'Bengaluru, India (Remote)',
    summary:
      'Developing data analytics pipelines, exploratory data workflows, and predictive machine learning models to extract actionable insights.',
  },
  previousExperience: {
    role: 'AI/ML Intern',
    company: 'Hexnbit / Tevatron',
    period: 'Jan 2024 – Apr 2024',
    location: 'Noida, India (Remote)',
    summary:
      'Worked on a Car Model Acceptance Prediction project applying data preparation, exploratory analysis, and predictive machine-learning modeling.',
  },
  aboutHighlights: [
    {
      label: 'Graduate Degree',
      value: 'MS in Data Science, IIIT Hyderabad',
    },
    {
      label: 'Primary Focus',
      value: 'Software Engineering, AI/ML & Generative AI (RAG)',
    },
    {
      label: 'Core Stack',
      value: 'Python · Java · SQL · React · Gemini API',
    },
    {
      label: 'Location',
      value: 'Hyderabad, India',
    },
  ],
  socialLinks: [
    {
      label: 'GitHub',
      url: 'https://github.com/salarraza28-sys',
    },
    {
      label: 'LinkedIn',
      url: 'https://linkedin.com/in/salarraza',
    },
    {
      label: 'X / Twitter',
      url: 'https://x.com/AmsRaza10',
    },
  ],
};

export const EDUCATION: EducationItem[] = [
  {
    id: 'ms-iiith',
    degree: 'MS in Data Science',
    institution: 'International Institute of Information Technology, Hyderabad (IIIT Hyderabad)',
    shortName: 'IIIT Hyderabad',
    years: '2024–2026',
    imagePath: `${import.meta.env.BASE_URL}images/education/PG Certificate.jpeg`,
    caption: 'Master of Science in Data Science — IIIT Hyderabad (2024–2026)',
    focus: [
      'Machine Learning & Deep Learning',
      'Natural Language Processing & Generative AI',
      'Statistical Modeling & Predictive Analytics',
    ],
  },
  {
    id: 'btech-gitam',
    degree: 'B.Tech in Computer Science and Engineering',
    specialization: 'Specialization: Data Science',
    institution: 'GITAM University',
    shortName: 'GITAM University',
    years: '2020–2024',
    imagePath: `${import.meta.env.BASE_URL}images/education/Grad pic.jpg`,
    caption: 'B.Tech in Computer Science & Engineering (Data Science) — GITAM University (2020–2024)',
    focus: [
      'Data Structures & Algorithms',
      'Object-Oriented Design & Databases',
      'Applied Data Science Foundations',
    ],
  },
];

export const SKILL_GROUPS: SkillGroup[] = [
  {
    id: 'programming',
    label: 'Programming',
    skills: ['Python', 'Java', 'SQL', 'JavaScript'],
  },
  {
    id: 'software',
    label: 'Software Development',
    skills: ['React', 'Flask', 'Streamlit', 'REST APIs'],
  },
  {
    id: 'datascience',
    label: 'Data Science',
    skills: ['Pandas', 'NumPy', 'Scikit-Learn', 'TensorFlow', 'Keras'],
  },
  {
    id: 'ai',
    label: 'Artificial Intelligence',
    skills: [
      'Machine Learning',
      'Deep Learning',
      'Natural Language Processing',
      'Computer Vision',
    ],
  },
  {
    id: 'genai',
    label: 'Generative AI',
    skills: [
      'LLMs',
      'Retrieval-Augmented Generation',
      'Prompt Engineering',
      'Vector Search',
      'Gemini API',
      'AI Assistants',
    ],
  },
  {
    id: 'databases',
    label: 'Databases',
    skills: ['PostgreSQL', 'MySQL'],
  },
  {
    id: 'tools',
    label: 'Development Tools',
    skills: ['Git', 'GitHub', 'VS Code'],
  },
];

export interface FlattenedSkill {
  name: string;
  groupId: string;
  groupLabel: string;
}

export const ALL_SKILLS: FlattenedSkill[] = SKILL_GROUPS.flatMap((group) =>
  group.skills.map((name) => ({
    name,
    groupId: group.id,
    groupLabel: group.label,
  }))
);

export const PROJECTS: ProjectItem[] = [
  {
    id: 'nova-ai',
    title: 'NOVA AI Assistant',
    category: 'Generative AI · RAG',
    problemStatement:
      'General-purpose LLM interfaces often lack grounded context from user-specific knowledge and require structured prompt orchestration for reliable assistant workflows.',
    description:
      'An AI-powered assistant built with the Gemini API, contextual retrieval, and structured prompt engineering to deliver grounded, responsive answers.',
    input: 'Natural language user queries combined with retrieved contextual documents and conversation state.',
    processing:
      'Applies Retrieval-Augmented Generation (RAG) and engineered prompt templates before invoking the Gemini API.',
    output: 'Context-aware, structured natural language responses tailored to the user’s workflow.',
    technologies: ['Python', 'Gemini API', 'RAG', 'Prompt Engineering', 'REST APIs'],
    implementationDetails: [
      'Integrated Gemini API for low-latency conversational generation',
      'Designed RAG context injection pipeline for grounded responses',
      'Structured system and task prompts for consistent assistant behavior',
    ],
    githubUrl: 'https://github.com/salarraza28-sys',
  },
  {
    id: 'erp-whatsapp-json',
    title: 'ERP WhatsApp-to-JSON Automation',
    category: 'Automation · Backend APIs',
    problemStatement:
      'Business orders and updates arriving as unstructured WhatsApp messages require tedious manual entry and are error-prone when transferred into ERP systems.',
    description:
      'An automation pipeline that converts unstructured WhatsApp business messages into validated, structured JSON payloads ready for ERP integration.',
    input: 'Unstructured WhatsApp business text messages containing order, customer, or operational details.',
    processing:
      'Extracts key entities, normalizes fields against an ERP schema, validates data types, and formats payloads.',
    output: 'Clean, schema-validated JSON objects ready for downstream ERP REST API ingestion.',
    technologies: ['Python', 'JSON', 'REST APIs', 'Schema Validation'],
    implementationDetails: [
      'Built parsing and entity extraction logic for free-form business messages',
      'Added strict JSON schema validation to prevent malformed ERP records',
      'Designed API integration layer to automate end-to-end record transfer',
    ],
    githubUrl: 'https://github.com/salarraza28-sys',
  },
  {
    id: 'retailpulse',
    title: 'RetailPulse',
    category: 'AI Analytics · Forecasting',
    problemStatement:
      'Retail teams need unified visibility into customer lifetime behavior, churn risk, and future demand without stitching together disconnected spreadsheets.',
    description:
      'An AI-powered retail analytics and forecasting application combining RFM customer segmentation, churn identification, and sales forecasting.',
    input: 'Historical retail transaction logs, customer purchase timestamps, order quantities, and revenue.',
    processing:
      'Computes RFM features with K-Means clustering, trains supervised churn classifiers, and runs time-series forecasting.',
    output: 'Interactive analytics views with customer segments, churn-risk cohorts, and demand forecasts.',
    technologies: ['Python', 'Scikit-Learn', 'Pandas', 'Prophet / LSTM', 'Streamlit'],
    implementationDetails: [
      'Engineered Recency, Frequency, and Monetary (RFM) customer segmentation',
      'Built churn identification models evaluated with Recall and ROC-AUC',
      'Integrated sales forecasting and interactive web deployment on Render',
    ],
    githubUrl: 'https://github.com/salarraza28-sys/RetailPulse-AI-Analytics-Forecasting',
    liveDemoUrl: 'https://retailpulse-ai-analytics-forecasting.onrender.com',
  },
  {
    id: 'customer-churn',
    title: 'Customer Churn Prediction',
    category: 'Machine Learning · Classification',
    problemStatement:
      'Subscription and service businesses lose revenue when at-risk customers churn silently before retention teams can intervene.',
    description:
      'A machine learning classification application that predicts customer churn probability from historical customer account and usage data.',
    input: 'Customer demographic attributes, tenure, service usage metrics, and billing history.',
    processing:
      'Performs data cleaning, feature encoding, scaling, and supervised classification with model evaluation.',
    output: 'Binary churn predictions with probability scores and key feature drivers for retention action.',
    technologies: ['Python', 'Scikit-Learn', 'Pandas', 'NumPy', 'Classification'],
    implementationDetails: [
      'Preprocessed imbalanced customer datasets and engineered behavioral features',
      'Compared ensemble and tree-based classifiers using Recall and ROC-AUC',
      'Packaged reproducible training and inference workflow on GitHub',
    ],
    githubUrl: 'https://github.com/salarraza28-sys/Customer-Churn-Prediction',
  },
  {
    id: 'todo-task-manager',
    title: 'ToDoTaskManager',
    category: 'Full-Stack · MERN',
    problemStatement:
      'Managing daily tasks across personal and project workflows requires a responsive full-stack interface backed by persistent storage and clean CRUD APIs.',
    description:
      'A full-stack task management web application built with the MERN stack for creating, organizing, updating, and tracking tasks.',
    input: 'User task titles, descriptions, completion states, and filter/action requests from the UI.',
    processing:
      'Routes React client actions through Express/Node.js REST endpoints to persist and query documents in MongoDB.',
    output: 'Real-time updated task lists with persistent state across sessions.',
    technologies: ['MongoDB', 'Express.js', 'React', 'Node.js', 'JavaScript'],
    implementationDetails: [
      'Implemented RESTful CRUD endpoints in Express and Node.js',
      'Built responsive React task interface with state synchronization',
      'Persisted task records and status updates in MongoDB',
    ],
    githubUrl: 'https://github.com/salarraza28-sys/ToDoTaskManager',
  },
  {
    id: 'student-performance',
    title: 'Student Performance Predictor',
    category: 'Machine Learning · Regression',
    problemStatement:
      'Educators and students benefit from early visibility into how study habits and academic factors correlate with final exam outcomes.',
    description:
      'A machine learning regression application that predicts student academic performance from demographic and study-related features.',
    input: 'Student academic background, parental education, test preparation status, and reading/writing scores.',
    processing:
      'Applies preprocessing pipelines, categorical encoding, feature scaling, and trained regression models.',
    output: 'Predicted math/exam performance scores delivered through a live web interface.',
    technologies: ['Python', 'Scikit-Learn', 'Flask / Streamlit', 'Pandas', 'Regression'],
    implementationDetails: [
      'Evaluated multiple regression algorithms with cross-validated error metrics',
      'Built clean preprocessing pipeline for consistent inference on user inputs',
      'Deployed interactive prediction app live on Render',
    ],
    githubUrl: 'https://github.com/salarraza28-sys/Student_Performance_Regression',
    liveDemoUrl: 'https://student-performance-predictor-hb4o.onrender.com',
  },
];

export const CERTIFICATIONS: CertificationItem[] = [
  {
    id: 'ibm-python',
    issuer: 'IBM',
    title: 'Python for Data Science, AI and Development',
    category: 'Data Science & AI',
  },
  {
    id: 'hse-stats',
    issuer: 'Higher School of Economics',
    title: 'Probability Theory, Statistics and Exploratory Data Analysis',
    category: 'Mathematics & Statistics',
  },
  {
    id: 'aws-cloud',
    issuer: 'AWS Academy',
    title: 'Cloud Foundations',
    category: 'Cloud Architecture',
  },
  {
    id: 'aws-analytics',
    issuer: 'AWS Academy',
    title: 'Data Analytics',
    category: 'Cloud & Data Engineering',
  },
  {
    id: 'cisco-cyber',
    issuer: 'Cisco',
    title: 'Introduction to Cybersecurity',
    category: 'Security Fundamentals',
  },
];
