// German content. Anything missing here falls back to English.
export const projectsDe = {
  coach: { part: 'Linse', title: 'KI-Fitnesscoach', text: 'Zählt Kniebeugen, Liegestütze und Curls per Webcam oder Video und korrigiert die Ausführung in Echtzeit. Das Video wird auf dem Gerät verarbeitet.', linkText: 'Live-App ausprobieren' },
  mri: { part: 'Sensor', title: 'Erkennung von Hirntumoren und Alzheimer', when: 'Juni – Aug. 2023', text: 'Deep-Learning-Modelle, die MRT-Aufnahmen klassifizieren und Hirntumoren und Alzheimer mit über 93 % Genauigkeit erkennen. Für Forschung und Lernen gebaut, nicht für klinische Diagnosen.', linkText: 'Code und Modelle auf Hugging Face' },
  agent: { part: 'Prozessor', title: 'Portfolio-Agent', text: 'Der Assistent hinter „Frag meine KI“. Er durchsucht den Lebenslauf nach Bedeutung, kann Aktionen auf der Seite auslösen und prüft seine Antwort gegen die gefundenen Fakten. Die Modelle laufen auf deinem eigenen Gerät.' },
  movies: { part: 'Speicher', title: 'Filmempfehlungssystem', when: 'Feb. – Apr. 2023', text: 'Eine Empfehlungs-Engine, die kollaboratives Filtern mit inhaltsbasierten Methoden verbindet. Auf Testdaten erreichte sie 78 % Genauigkeit.' },
  leave: { part: 'Funkmodul', title: 'Urlaubsverwaltung für ein College', when: 'Okt. 2023 – Jan. 2024', text: 'Ein webbasiertes System für die College-Verwaltung, das Urlaubsgenehmigungen und Aufzeichnungen automatisiert und jeden Antrag leichter nachvollziehbar macht.' },
};

export const jobsDe = {
  softron: { role: 'Praktikum Machine Learning', org: 'Softron Pvt. Ltd., Kolhapur, Indien', when: 'Feb. – Juli 2025', points: [
    'Vorhersagemodelle in Python und R entwickelt und verbessert, um Entscheidungen in zentralen Geschäftsprozessen zu unterstützen.',
    'Daten für überwachtes und unüberwachtes Lernen analysiert und aufbereitet, einschließlich Feature Selection und Feature Engineering.',
    'Wiederkehrende Teile des ML-Workflows mit Python-Skripten und R-Funktionen automatisiert, damit Ergebnisse leichter reproduzierbar sind.'] },
  threestar: { role: 'Praktikum Computer Vision', org: 'Three Star Infotech Pvt. Ltd., Kolhapur, Indien', when: 'Juni – Aug. 2024', points: [
    'Gesichtserkennung für die Sicherung von Schließfächern mit Python, OpenCV und Deep-Learning-Modellen entwickelt.',
    'Echtzeit-Pipelines für Bildaufnahme und Gesichtsauthentifizierung mit verschiedenen Nutzerprofilen gebaut, getestet und verbessert.'] },
};

export const skillsDe = { 'AI and machine learning': 'KI und Machine Learning', Programming: 'Programmierung', Data: 'Daten', 'IoT and networking': 'IoT und Netzwerke', Tools: 'Werkzeuge' };

export const educationDe = {
  master: { title: 'M.Sc. Internet of Things', org: 'Westsächsische Hochschule Zwickau', when: 'seit Sept. 2025', text: 'IoT-Systemarchitektur, Dashboards, Mensch-Computer-Interaktion, Cloud-Plattformen, Edge Computing, smarte Systeme und Datenverarbeitung.' },
  btech: { title: 'B.Tech. Informatik (Data Science)', org: 'Dr. D. Y. Patil Pratishthan’s College of Engineering, Indien', when: 'Mai 2020 – Juni 2024', text: 'Machine Learning, Deep Learning, NLP, Big-Data-Analyse, Cloud Computing, Datenbanken, Algorithmen und Rechnernetze.' },
  hsc: { title: 'Higher Secondary Certificate, Naturwissenschaften', org: 'Chate Jr. College of Science, Indien', when: 'Apr. 2018 – März 2020' },
};
export const certificatesDe = [['Prompt Engineering', 'Okt. – Dez. 2025'], ['Generative KI', 'Apr. – Aug. 2025'], ['Machine Learning von Andrew Ng, Coursera', 'Jan. – Mai 2024']];
export const languagesDe = { English: 'Englisch', German: 'Deutsch', Marathi: 'Marathi', Hindi: 'Hindi', Spanish: 'Spanisch' };

export const factsDe = {
  'softron-models': 'Harshvardhan war von Februar bis Juli 2025 im Machine-Learning-Praktikum bei Softron Pvt. Ltd. in Kolhapur, Indien, und entwickelte dort Vorhersagemodelle in Python und R.',
  'softron-data': 'Bei Softron analysierte und bereitete Harshvardhan Daten für überwachtes und unüberwachtes Lernen auf, mit Feature Selection und Feature Engineering.',
  'softron-auto': 'Bei Softron automatisierte Harshvardhan wiederkehrende Teile des Machine-Learning-Workflows mit Python-Skripten und R-Funktionen.',
  'threestar-face': 'Harshvardhan entwickelte von Juni bis August 2024 im Praktikum bei Three Star Infotech in Kolhapur, Indien, Gesichtserkennung für Schließfächer mit Python, OpenCV und Deep Learning.',
  'threestar-pipeline': 'Bei Three Star Infotech baute und testete Harshvardhan Echtzeit-Pipelines für Bildaufnahme und Gesichtsauthentifizierung.',
  coach: 'Harshvardhan hat einen KI-Fitnesscoach gebaut, eine Browser-App, die per Posenerkennung Wiederholungen zählt und die Ausführung in Echtzeit korrigiert.',
  mri: 'Harshvardhan hat Deep-Learning-Modelle gebaut, die Hirntumoren und Alzheimer auf MRT-Aufnahmen mit über 93 % Genauigkeit erkennen, für Forschung und Lernen, nicht für klinische Diagnosen.',
  'mri-app': 'Code und Modelle des MRT-Projekts sind auf Hugging Face veröffentlicht, mit einer Streamlit-Oberfläche auf Basis von TensorFlow.',
  movies: 'Harshvardhan hat eine Filmempfehlungs-Engine mit kollaborativem Filtern und inhaltsbasierten Methoden gebaut, die auf Testdaten 78 % Genauigkeit erreichte.',
  leave: 'Harshvardhan hat eine webbasierte Urlaubsverwaltung für ein College entwickelt, die Genehmigungen und Aufzeichnungen automatisiert.',
  agent: 'Dieser Agent durchsucht den Lebenslauf, kann Aktionen auf der Seite auslösen und nutzt offene Modelle auf dem Gerät der Besucher.',
  genai: 'Zu Harshvardhans Kenntnissen in generativer KI gehören LLMs, RAG, Prompt Engineering und NLP.',
  'cert-genai': 'Harshvardhan hat Kurse in generativer KI (April bis August 2025) und Prompt Engineering (Oktober bis Dezember 2025) abgeschlossen.',
  'cert-ml': 'Harshvardhan hat zwischen Januar und Mai 2024 den Kurs Machine Learning von Andrew Ng auf Coursera abgeschlossen.',
  master: 'Harshvardhan studiert seit September 2025 im Master Internet of Things an der Westsächsischen Hochschule Zwickau.',
  'iot-courses': 'Harshvardhans IoT-Master umfasst Systemarchitektur, Dashboards, Mensch-Computer-Interaktion, Cloud-Plattformen, Edge Computing, smarte Systeme und Datenverarbeitung.',
  'iot-protocols': 'Zu Harshvardhans IoT- und Netzwerkkenntnissen gehören MQTT, CoAP, OPC-UA, REST-APIs und TLS/SSL-Verschlüsselung.',
  dashboards: 'Für Dashboards und Datenvisualisierung nutzt Harshvardhan Grafana, Power BI und Tableau.',
  btech: 'Harshvardhan hat einen B.Tech. in Informatik (Data Science) vom Dr. D. Y. Patil Pratishthan’s College of Engineering, Indien, abgeschlossen im Juni 2024.',
  programming: 'Harshvardhan programmiert in Python, SQL, R und C/C++.',
  databases: 'Zu Harshvardhans Datenwerkzeugen gehören Apache Spark, Oracle DB, MySQL und MongoDB.',
  tools: 'Harshvardhan arbeitet mit Git, GitHub, CI/CD-Pipelines, VS Code und Jupyter Notebook.',
  spoken: 'Harshvardhan spricht Englisch (C1), Deutsch (B1), Marathi, Hindi und Spanisch.',
  soft: 'Harshvardhans Stärken sind Teamarbeit, Zeitmanagement, Problemlösung und Eigeninitiative.',
  contact: 'Am besten erreichst du Harshvardhan über LinkedIn. Der Link steht im Kontaktbereich.',
};
export const factTitlesDe = {
  'softron-models': 'Praktikum bei Softron', 'softron-data': 'Datenaufbereitung', 'softron-auto': 'ML-Automatisierung', 'threestar-face': 'Gesichtserkennung', 'threestar-pipeline': 'Echtzeit-Vision',
  coach: 'KI-Fitnesscoach', mri: 'MRT-Klassifikation', 'mri-app': 'MRT-Modelle auf Hugging Face', movies: 'Filmempfehlungen', leave: 'Urlaubsverwaltung', agent: 'Dieser Agent', genai: 'Generative KI',
  'cert-genai': 'Kurse zu generativer KI', 'cert-ml': 'Kurs von Andrew Ng', master: 'M.Sc. Internet of Things', 'iot-courses': 'Inhalte des IoT-Masters', 'iot-protocols': 'IoT-Protokolle', dashboards: 'Dashboards',
  btech: 'B.Tech. Data Science', programming: 'Programmiersprachen', databases: 'Datenbanken und Big Data', tools: 'Entwicklerwerkzeuge', spoken: 'Sprachen', soft: 'Arbeitsweise', contact: 'Kontakt',
};

// Longer patterns first: each match is replaced by English search words.
const dictionary = [
  [/fitness(-?coach|app)?/g, 'fitness coach'],
  [/programmiersprachen?/g, 'programming'], [/sprachen|sprichst|spricht/g, 'languages speak'], [/dunkel(modus|er modus|n modus)?|dunkle[nr]? modus/g, 'dark mode'], [/hell(modus|er modus|en modus)|helle[nr]? modus/g, 'light mode'],
  [/praktik(um|a)|praktikantin?/g, 'internship'], [/berufserfahrung|arbeitserfahrung|erfahrung(en)?/g, 'experience'], [/gearbeitet|arbeit/g, 'work'], [/projekte?n?/g, 'project'],
  [/stud(ium|iert|ierst)|ausbildung|abschluss/g, 'degree education university'], [/hochschule|universität/g, 'university'], [/hirntumore?n?|tumore?n?/g, 'brain tumor'], [/mrt/g, 'mri'], [/genau(igkeit)?/g, 'accuracy'],
  [/filme?|empfehlung(en|ssystem)?/g, 'movie recommendation'], [/urlaub(sverwaltung)?/g, 'leave'], [/kontakt(ieren)?|erreichen?|einstellen/g, 'contact'], [/protokolle?/g, 'iot protocols'],
  [/datenbank(en)?/g, 'database'], [/daten/g, 'data'], [/gesichtserkennung|gesicht(er)?/g, 'face detection'], [/bildverarbeitung|kamera/g, 'computer vision image'], [/kurse?|zertifikate?/g, 'certificate'],
  [/generativer? ki/g, 'generative ai'], [/künstliche intelligenz|\bki\b/g, 'ai'], [/fähigkeiten|kenntnisse/g, 'skills'], [/zeig(e|en)?|öffne/g, 'show'], [/englisch/g, 'english'], [/deutsch/g, 'german speak'], [/spanisch/g, 'spanish'],
  [/internet der dinge/g, 'internet of things'], [/stärken|teamarbeit/g, 'strengths teamwork'], [/werkzeuge?/g, 'tools'], [/(nimm|bau).*(auseinander)|zerlege?/g, 'take it apart'],
];
const fillers = /\b(der|die|das|den|dem|ein|eine|einen|einer|was|wie|wo|wer|welche[rsn]?|hat|hast|ist|bist|sind|war|du|er|sie|mir|mich|dich|dir|ich|und|oder|über|von|vom|mit|für|auf|im|in|an|zu|zum|zur|gemacht|macht|machst|gibt|es|kann|kannst|sag|erzähl|mal|bitte|dein|deine|deinen|deiner|nach|ein|noch|gut|war|modell)\b/g;
export const toEnglish = text => dictionary.reduce((t, [from, to]) => t.replace(from, ` ${to} `), text.toLowerCase()).replace(fillers, ' ').replace(/\s+/g, ' ').trim();
