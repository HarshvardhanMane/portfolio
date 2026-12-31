// Everything the site and its agent know. Edit this file to update both.
// Leave out anything you don't want public: visitors can read all of it.

export const profile = {
  name: 'Harshvardhan Mane',
  linkedin: 'https://rb.gy/0sdw94',
  huggingface: 'https://huggingface.co/HrshvrdhnM2323',
};

// Circles on the map. x, y and r are in the map's 640 x 640 space.
export const topics = {
  vision: { label: 'Computer vision', x: 190, y: 150, r: 142, ask: 'What computer vision work has Harshvardhan done?' },
  data: { label: 'Machine learning', x: 455, y: 205, r: 158, ask: 'What machine learning experience does Harshvardhan have?' },
  language: { label: 'Generative AI', x: 130, y: 400, r: 112, ask: 'What does Harshvardhan know about generative AI?' },
  iot: { label: 'Internet of Things', x: 350, y: 470, r: 138, ask: 'What does Harshvardhan study in IoT?' },
  person: { label: 'About me', x: 552, y: 480, r: 98, ask: 'Which languages does Harshvardhan speak?' },
};

export const projects = [
  {
    id: 'agent', title: 'Portfolio agent', when: '2026', tags: ['RAG', 'Tool calling', 'Transformers.js', 'WebGPU'],
    text: 'The assistant at the top of this page. It searches the resume by meaning, can choose an action on the page, and checks its answer against the facts it found. The models run on the visitor’s own device.',
  },
  {
    id: 'coach', title: 'AI fitness coach', when: '2026', tags: ['Pose estimation', 'MediaPipe', 'JavaScript', 'GitHub Actions'],
    text: 'Counts squats, push-ups and curls from a webcam or video and corrects form in real time. The video is processed on the device.',
    link: 'https://harshvardhanmane.github.io/ai-fitness-coach/', linkText: 'Try the live app',
  },
  {
    id: 'mri', title: 'Brain tumor and Alzheimer’s detection', when: 'Jun – Aug 2023', tags: ['Deep learning', 'TensorFlow', 'Streamlit', 'MRI'],
    text: 'Deep learning models that classify MRI scans, with over 93% accuracy in detecting brain tumors and Alzheimer’s. Built for research and learning, not for clinical diagnosis.',
    link: 'https://huggingface.co/spaces/HrshvrdhnM2323/Brain-Tumor-and-Alzheimer-Detection/tree/main', linkText: 'Code and models on Hugging Face',
  },
  {
    id: 'leave', title: 'College leave management system', when: 'Oct 2023 – Jan 2024', tags: ['Web app', 'Workflow automation'],
    text: 'A web-based system for college administration that automates leave approvals and record-keeping, and makes each request easier to follow.',
  },
  {
    id: 'movies', title: 'Movie recommendation system', when: 'Feb – Apr 2023', tags: ['Collaborative filtering', 'Content-based filtering'],
    text: 'A recommendation engine that combines collaborative filtering with content-based methods. It reached 78% accuracy on test datasets.',
  },
];

export const jobs = [
  {
    id: 'softron', role: 'Machine learning intern', org: 'Softron Pvt. Ltd., Kolhapur, India', when: 'Feb – Jul 2025',
    points: [
      'Developed and refined predictive models in Python and R to support decisions across key business processes.',
      'Analysed and prepared data for supervised and unsupervised learning, including feature selection and feature engineering.',
      'Automated repetitive parts of the ML workflow with Python scripts and R functions, so results were easier to reproduce.',
    ],
  },
  {
    id: 'threestar', role: 'Intern, computer vision', org: 'Three Star Infotech Pvt. Ltd., Kolhapur, India', when: 'Jun – Aug 2024',
    points: [
      'Developed face detection for locker security with Python, OpenCV and deep learning models.',
      'Built, tested and refined real-time pipelines for capturing images and authenticating faces across diverse user profiles.',
    ],
  },
];

export const skills = {
  'AI and machine learning': ['Machine learning', 'Deep learning', 'Computer vision', 'NLP', 'Generative AI', 'LLMs', 'RAG', 'Prompt engineering'],
  'Programming': ['Python', 'SQL', 'R', 'C/C++'],
  'Data': ['Data analysis', 'Data visualization', 'Apache Spark', 'Oracle DB', 'MySQL', 'MongoDB', 'Power BI', 'Tableau', 'Grafana'],
  'IoT and networking': ['MQTT', 'CoAP', 'OPC-UA', 'HTTP/HTTPS', 'REST APIs', 'TLS/SSL'],
  'Tools': ['Git', 'GitHub', 'CI/CD pipelines', 'VS Code', 'Jupyter Notebook'],
};

export const education = [
  { id: 'master', title: 'M.Sc. Internet of Things', org: 'University of Applied Sciences Zwickau, Germany', when: 'Sep 2025 – present',
    text: 'IoT system architecture, dashboards, human-computer interaction, cloud platforms, edge computing, smart systems and data processing.' },
  { id: 'btech', title: 'B.Tech. Computer Science and Engineering (Data Science)', org: 'Dr. D. Y. Patil Pratishthan’s College of Engineering, India', when: 'May 2020 – Jun 2024',
    text: 'Machine learning, deep learning, NLP, big data analytics, cloud computing, databases, algorithms and computer networks.' },
  { id: 'hsc', title: 'Higher Secondary Certificate, science', org: 'Chate Jr. College of Science, India', when: 'Apr 2018 – Mar 2020', text: '' },
];

export const certificates = [
  ['Prompt Engineering', 'Oct – Dec 2025'],
  ['Generative AI', 'Apr – Aug 2025'],
  ['Machine Learning by Andrew Ng, Coursera', 'Jan – May 2024'],
];
export const languages = [['English', 'C1'], ['German', 'B1'], ['Marathi', ''], ['Hindi', ''], ['Spanish', '']];

// What the agent searches. Each fact stands on its own, so any one can be an answer.
// `at` is the element on the page the fact comes from; `also` holds other words people use.
export const facts = [
  { id: 'softron-models', topic: 'data', at: 'softron', title: 'Softron internship', also: 'internship work experience job predictive business ai ml artificial intelligence', text: 'Harshvardhan was a machine learning intern at Softron Pvt. Ltd. in Kolhapur, India, from February to July 2025, developing and refining predictive models in Python and R.' },
  { id: 'softron-data', topic: 'data', at: 'softron', title: 'Data preparation', also: 'preprocessing cleaning experience', text: 'At Softron, Harshvardhan analysed and prepared data for supervised and unsupervised learning, using feature selection and feature engineering.' },
  { id: 'softron-auto', topic: 'data', at: 'softron', title: 'ML workflow automation', also: 'mlops scripts automate pipeline', text: 'At Softron, Harshvardhan automated repetitive parts of the machine learning workflow with Python scripts and R functions.' },
  { id: 'threestar-face', topic: 'vision', at: 'threestar', title: 'Face detection for lockers', also: 'internship work experience job facial recognition image security biometric', text: 'Harshvardhan was an intern at Three Star Infotech in Kolhapur, India, from June to August 2024, developing face detection for locker security with Python, OpenCV and deep learning.' },
  { id: 'threestar-pipeline', topic: 'vision', at: 'threestar', title: 'Real-time vision pipelines', also: 'camera image recognition authentication', text: 'At Three Star Infotech, Harshvardhan built and tested real-time computer vision pipelines for capturing images and authenticating faces.' },
  { id: 'coach', topic: 'vision', at: 'coach', title: 'AI fitness coach', also: 'project exercise workout sport webcam camera squat pushup gym app live demo', text: 'Harshvardhan built an AI fitness coach, a browser app that uses pose estimation to count exercise reps and correct form in real time.' },
  { id: 'mri', topic: 'vision', at: 'mri', title: 'MRI classification', also: 'project medical health healthcare brain tumour image best', text: 'Harshvardhan built deep learning models that detect brain tumors and Alzheimer’s from MRI scans with over 93% accuracy, for research and learning rather than clinical diagnosis.' },
  { id: 'mri-app', topic: 'vision', at: 'mri', title: 'MRI models on Hugging Face', also: 'project deploy deployment hosted demo code repository streamlit tensorflow', text: 'The code and models for the MRI project are published on Hugging Face, with a Streamlit interface built on TensorFlow.' },
  { id: 'movies', topic: 'data', at: 'movies', title: 'Movie recommendations', also: 'project recommender film engine', text: 'Harshvardhan built a movie recommendation engine with collaborative filtering and content-based methods, which reached 78% accuracy on test datasets.' },
  { id: 'leave', topic: 'person', at: 'leave', title: 'Leave management system', also: 'project web development website app fullstack software', text: 'Harshvardhan developed a web-based leave management system for college administration that automated approvals and record-keeping.' },
  { id: 'agent', topic: 'language', at: 'agent', title: 'This agent', also: 'project chatbot assistant how built work webgpu browser retrieval', text: 'This portfolio agent searches the resume, can choose an action on the page, and runs open models on the visitor’s own device.' },
  { id: 'genai', topic: 'language', at: 'skills', title: 'Generative AI skills', also: 'ai llm gpt chatbot language model retrieval augmented', text: 'Harshvardhan’s generative AI skills include LLMs, RAG, prompt engineering and NLP.' },
  { id: 'cert-genai', topic: 'language', at: 'certificates', title: 'Generative AI courses', also: 'certificate certification training learned', text: 'Harshvardhan completed courses in Generative AI (April to August 2025) and Prompt Engineering (October to December 2025).' },
  { id: 'cert-ml', topic: 'data', at: 'certificates', title: 'Andrew Ng course', also: 'certificate certification training stanford', text: 'Harshvardhan completed Andrew Ng’s Machine Learning course on Coursera between January and May 2024.' },
  { id: 'master', topic: 'iot', at: 'master', title: 'M.Sc. Internet of Things', also: 'masters university degree education study studying germany currently', text: 'Harshvardhan has been studying for a Master of Science in Internet of Things at the University of Applied Sciences Zwickau, Germany, since September 2025.' },
  { id: 'iot-courses', topic: 'iot', at: 'master', title: 'IoT coursework', also: 'internet of things study modules sensors embedded', text: 'Harshvardhan’s IoT master’s covers system architecture, dashboards, human-computer interaction, cloud platforms, edge computing, smart systems and data processing.' },
  { id: 'iot-protocols', topic: 'iot', at: 'skills', title: 'IoT protocols', also: 'internet of things networking communication industrial', text: 'Harshvardhan’s IoT and networking skills include MQTT, CoAP, OPC-UA, REST APIs and TLS/SSL encryption.' },
  { id: 'dashboards', topic: 'iot', at: 'skills', title: 'Dashboards', also: 'visualisation visualization charts reporting bi', text: 'For dashboards and data visualization, Harshvardhan uses Grafana, Power BI and Tableau.' },
  { id: 'btech', topic: 'data', at: 'btech', title: 'B.Tech. Data Science', also: 'bachelors bachelor university degree education study college graduate', text: 'Harshvardhan has a B.Tech. in Computer Science and Engineering (Data Science) from Dr. D. Y. Patil Pratishthan’s College of Engineering, India, completed in June 2024.' },
  { id: 'programming', topic: 'person', at: 'skills', title: 'Programming languages', also: 'code coding cpp', text: 'Harshvardhan programs in Python, SQL, R and C/C++.' },
  { id: 'databases', topic: 'data', at: 'skills', title: 'Databases and big data', also: 'database nosql', text: 'Harshvardhan’s data tools include Apache Spark, Oracle DB, MySQL and MongoDB.' },
  { id: 'tools', topic: 'person', at: 'skills', title: 'Developer tools', also: 'devops version control', text: 'Harshvardhan works with Git, GitHub, CI/CD pipelines, VS Code and Jupyter Notebook.' },
  { id: 'spoken', topic: 'person', at: 'languages', title: 'Spoken languages', also: 'speak speaks language deutsch fluent level', text: 'Harshvardhan speaks English (C1), German (B1), Marathi, Hindi and Spanish.' },
  { id: 'soft', topic: 'person', at: 'skills', title: 'Working style', also: 'soft strengths team teamwork personality', text: 'Harshvardhan’s soft skills are team collaboration, time management, problem solving and initiative.' },
  { id: 'contact', topic: 'person', at: 'contact', title: 'Contact', also: 'email mail reach hire message linkedin', text: 'The best way to reach Harshvardhan is through LinkedIn. The link is in the contact section.' },
];
