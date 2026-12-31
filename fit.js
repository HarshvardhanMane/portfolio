// Compares a job ad with the resume. Plain matching, so every result can be traced and tested.
// have: [name, pattern, id of the place on the page that shows it]
const have = [
  ['Python', /\bpython\b/i, 'softron'], ['R', /(?<![\w&/+-])R(?![\w&+’'-]|\s?&)/, 'softron'], ['SQL', /\bsql\b/i, 'skill-programming'], ['C/C++', /\bc\+\+|\bc\/c\+\+/i, 'skill-programming'],
  ['Machine learning', /machine[- ]learning|maschinelle[sn]? lernen|\bml\b/i, 'softron'], ['Deep learning', /deep[- ]learning|neural net|neuronale/i, 'mri'],
  ['Computer vision', /computer[- ]vision|image (processing|recognition)|bild(verarbeitung|erkennung)/i, 'threestar'], ['OpenCV', /opencv/i, 'threestar'], ['TensorFlow', /tensorflow|keras/i, 'mri'], ['Streamlit', /streamlit/i, 'mri'],
  ['NLP', /\bnlp\b|natural language/i, 'skill-ai-and-machine-learning'], ['LLMs', /\bllms?\b|large language|sprachmodell/i, 'agent'], ['Generative AI', /generative (ai|ki)|gen ?ai\b/i, 'agent'], ['RAG', /\brag\b|retrieval[- ]augmented/i, 'agent'], ['Prompt engineering', /prompt[- ]engineering/i, 'certificates'],
  ['Data analysis', /data (analy|scien)|datenanaly/i, 'softron'], ['Data visualization', /data visuali|datenvisuali|dashboard/i, 'skill-data'], ['Apache Spark', /\b(apache )?spark\b/i, 'skill-data'], ['Oracle DB', /oracle/i, 'skill-data'], ['MySQL', /mysql/i, 'skill-data'], ['MongoDB', /mongo/i, 'skill-data'], ['Power BI', /power ?bi\b/i, 'skill-data'], ['Tableau', /tableau/i, 'skill-data'], ['Grafana', /grafana/i, 'skill-data'],
  ['IoT', /\biot\b|internet of things|internet der dinge/i, 'master'], ['Edge computing', /edge[- ]computing|edge[- ]ai/i, 'master'], ['Cloud platforms', /\bcloud\b/i, 'master'], ['MQTT', /mqtt/i, 'skill-iot-and-networking'], ['CoAP', /\bcoap\b/i, 'skill-iot-and-networking'], ['OPC UA', /opc[- ]?ua/i, 'skill-iot-and-networking'], ['REST APIs', /\brest\b.{0,12}(api|schnittstelle|service)|restful/i, 'skill-iot-and-networking'], ['TLS', /\btls\b|\bssl\b/i, 'skill-iot-and-networking'],
  ['Git', /\bgit(hub)?\b/i, 'skill-tools'], ['CI/CD', /\bci ?\/ ?cd\b|continuous integration/i, 'skill-tools'], ['Jupyter', /jupyter/i, 'skill-tools'], ['JavaScript', /javascript|\bjs\b/i, 'coach'],
  ['English', /\benglish\b|\benglisch/i, 'languages'], ['German', /\bgerman\b(?! (market|compan|customer))|\bdeutsch(kenntnis|e sprache|\b)/i, 'languages'],
];

// Common requirements the resume doesn't mention.
const absent = [
  ['Java', /\bjava\b(?!script)/i], ['TypeScript', /typescript/i], ['React', /\breact(\.js)?\b/i], ['Angular', /\bangular\b/i], ['Vue', /\bvue(\.js)?\b/i], ['Node.js', /node\.?js/i], ['C#', /\bc#|\.net\b/i], ['Go', /\bgolang\b/i], ['Rust', /\brust\b/i], ['PHP', /\bphp\b/i], ['Kotlin', /kotlin/i], ['Swift', /\bswift\b/i], ['Scala', /\bscala\b/i], ['MATLAB', /matlab/i],
  ['PyTorch', /pytorch/i], ['scikit-learn', /scikit|sklearn/i], ['pandas', /\bpandas\b/i], ['Docker', /docker/i], ['Kubernetes', /kubernetes|\bk8s\b/i], ['AWS', /\baws\b|amazon web services/i], ['Azure', /\bazure\b/i], ['Google Cloud', /\bgcp\b|google cloud/i], ['PostgreSQL', /postgres/i], ['Linux', /\blinux\b/i], ['Kafka', /kafka/i], ['Airflow', /airflow/i], ['MLflow', /mlflow/i], ['Terraform', /terraform/i], ['Jenkins', /jenkins/i], ['Embedded C', /embedded c\b/i], ['FreeRTOS', /rtos/i], ['ROS', /\bros ?2?\b/i], ['PLC', /\bplc\b|\bsps\b/i], ['SAP', /\bsap\b/i], ['Scrum', /scrum/i], ['French', /\bfrench\b|französisch/i],
];
const find = (list, text) => list.map(([name, re, at]) => ({ name, at, i: text.search(re) })).filter(x => x.i >= 0).sort((a, b) => a.i - b.i);

export const absentTerms = text => find(absent, text).map(x => x.name);
export function compare(ad) {
  const found = find(have, ad), missing = find(absent, ad);
  // Level shown beside languages, because an ad often asks for a specific one.
  for (const f of found) f.level = { English: 'C1', German: 'B1' }[f.name];
  return { found, missing, total: found.length + missing.length };
}
export const exampleAd = {
  en: 'Internship: computer vision for smart factories. You will build image processing pipelines in Python with OpenCV and PyTorch, and send results from edge devices over MQTT to Grafana dashboards. You know machine learning basics, Git and Docker. Good English and German.',
  de: 'Praktikum: Computer Vision für die smarte Fabrik. Du baust Pipelines für die Bildverarbeitung in Python mit OpenCV und PyTorch und sendest Ergebnisse von Edge-Geräten per MQTT an Grafana-Dashboards. Du kennst Machine Learning, Git und Docker. Gute Englisch- und Deutschkenntnisse.',
};
