export const profile = {
  brandName: 'Hariram',
  name: 'Hariram Shankar\u00a0G',
  role: '.NET Full Stack Developer',
  location: 'Chennai, India',
  availability: 'Open to work',
  lead:
    'I build .NET APIs and React interfaces for warehouse and invoicing teams. I also troubleshoot live shipping systems using SQL Server, EDI and BizTalk.',
  experienceSummaryValue: '2+ years',
  experienceSummaryLabel: 'including internship',
  certQuickLabel: 'Azure AI Fundamentals',
  resumePath: '/assets/Hariram_Shankar_G_Resume.pdf',
  resumeDownloadName: 'Hariram_Shankar_G_Resume.pdf',
  email: 'hariram19102000@gmail.com',
  phone: '+91 63829 89639',
  phoneHref: 'tel:+916382989639',
  githubUrl: 'https://github.com/hariramshankar1910',
  linkedInUrl: 'https://www.linkedin.com/in/hariram-shankar-g-4ab8221b0/',
};

export const projects = [
  {
    id: 'warehouse',
    tabLabel: 'Warehouse',
    tabIcon: 'box',
    eyebrow: 'Majestic People Infotech',
    title: 'Gemar USA Warehouse Management',
    summary:
      'Dispatchers and warehouse staff handled different steps of the same WooCommerce order. I built .NET APIs and React components for their workflows, added barcode scanning and automated packing slips.',
    tags: ['.NET Core', 'React.js', 'SQL Server', 'WooCommerce'],
    detailsTitle: 'About the implementation',
    detailsText:
      'I separated dispatcher tasks from warehouse tasks by role. Scanning captured item data during packing, and generating the slip removed a manual documentation step. I also worked on SQL queries behind order processing.',
    date: 'July 2024 – November 2025',
    demoTitle: 'Pack an order',
    demoIcon: 'scan',
  },
  {
    id: 'shipping',
    tabLabel: 'Shipping',
    tabIcon: 'ship',
    eyebrow: 'MSC Technology',
    title: 'One Vision Agency',
    summary:
      'I supported booking, export, import and intermodal operations. When a shipment update went missing, I traced its path through EDI files, BizTalk and SQL Server to identify where processing stopped.',
    tags: ['C#', 'BizTalk', 'EDI', 'SQL Server'],
    detailsTitle: 'How I investigated incidents',
    detailsText:
      'I compared shipment identifiers in incoming messages with application logs and database records. I used ServiceNow to track incidents and worked through Citrix and virtual machines to investigate production issues.',
    date: 'December 2025 – May 2026',
    demoTitle: 'Trace a shipment',
    demoIcon: 'ship',
  },
  {
    id: 'invoice',
    tabLabel: 'Invoicing',
    tabIcon: 'file',
    eyebrow: 'Enterprise application',
    title: 'Invoice Management System',
    summary:
      'Vendors submit invoices and approvers decide which ones can move forward. I built the REST endpoints and validation rules that connect these steps and debugged invoice queries in SQL Server.',
    tags: ['.NET Core', 'ASP.NET Web API', 'SQL Server'],
    detailsTitle: 'About the implementation',
    detailsText:
      'I worked on role-based workflows for users, vendors and approvers. The API checked submitted data before the invoice moved to the approval stage. SQL troubleshooting helped trace problems in stored invoice records.',
    date: 'December 2024 – November 2025',
    demoTitle: 'Review an invoice',
    demoIcon: 'file',
  },
];

export const experiences = [
  {
    role: '.NET Developer',
    period: 'Dec 2025 – May 2026',
    company: 'MSC Technology',
    description:
      'I resolved production incidents in shipping applications by checking .NET logs, monitoring BizTalk and debugging SQL queries.',
  },
  {
    role: 'Associate Software Engineer',
    period: 'Jun 2024 – Nov 2025',
    company: 'Majestic People Infotech',
    description:
      'I built warehouse features, saved searches and email templates with ASP.NET Web API, React and Material-UI.',
  },
  {
    role: '.NET Full Stack Developer Intern',
    period: 'Dec 2023 – May 2024',
    company: 'J Square',
    description:
      'I built an e-commerce application using ASP.NET MVC and SQL Server, separating the user interface from database operations.',
  },
];

export const skillGroups = [
  {
    term: 'Backend',
    description:
      'C#, .NET Core, ASP.NET Web API, ASP.NET MVC, Entity Framework Core, LINQ, dependency injection, clean architecture, REST APIs, JWT authentication',
  },
  {
    term: 'Frontend',
    description: 'React.js, JavaScript, HTML, CSS, Bootstrap, Material-UI',
  },
  {
    term: 'Data & integration',
    description:
      'Microsoft SQL Server, query optimization, indexing, transactions, stored procedures, EDI, BizTalk, JSON, API integration',
  },
  {
    term: 'Cloud & tools',
    description:
      'Git, Docker, CI/CD, ServiceNow, Citrix, logging, error handling, Agile methodology',
  },
  {
    term: 'AI & learning',
    description:
      'Azure AI Fundamentals (AI-901), Microsoft Foundry, Azure App Service & Azure SQL (learning), GitHub Copilot, ChatGPT',
  },
];

export const certificationRecord = {
  title: 'Microsoft Certified: Azure AI Fundamentals',
  subtitle: 'Exam AI-901 · Earned on December 21, 2026',
  credentialId: 'E9B2890518C4C108',
  certificationNumber: '299CR0-52A059',
  pdfPath: '/assets/Microsoft_Azure_AI_Fundamentals_AI901.pdf',
  pdfDownloadName: 'Hariram_Shankar_G_Azure_AI_Fundamentals_AI901.pdf',
  verifyUrl:
    'https://learn.microsoft.com/en-us/users/hariramshankarg-5386/credentials/certification/azure-ai-fundamentals?tab=credentials-tab',
};

export const educationRecord = {
  title: 'B.E. in Computer Science and Engineering',
  subtitle: 'Anna University Regional Campus, Madurai · 2018–2022 · CGPA 8.0',
};

export const courseworkAndMore =
  'I studied ASP.NET through C# Corner and machine learning, Python and JavaScript through Udemy. In an internship project, I used pandas and Keras to explore stock price forecasting with LSTM networks, then visualized the results in Matplotlib. Also fluent in Tamil and English, and runner-up in the Zonal Hockey Championship during college.';
