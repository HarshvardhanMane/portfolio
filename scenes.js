// The scenes: where Fuzzy stands, what he does, what he says, and the color of the room.
// side is where the words go. ink is the color of the words.
export const scenes = [
  { id: 'hello', nav: 'Hello', room: '#0d5661', ink: '#fff', side: 'left', act: 'wave', rim: '#9ff2ea', says: ['Hi! I’m Fuzzy, Harshvardhan’s AI agent.', 'Ask me anything, or press the button at the bottom right.'] },
  { id: 'agent', nav: 'AI agent', room: '#2a1f5e', ink: '#fff', side: 'right', act: 'think', use: ['beads'], rim: '#b9a8ff', says: ['These are the 25 facts I know. Pick a question and watch which ones I use.'] },
  { id: 'coach', nav: 'Fitness coach', room: '#0f6b4f', ink: '#fff', side: 'left', act: 'squat', rim: '#b8ffd8', says: ['Phew. He makes me do the demo.', 'Knees, hips, back. It checks them all.'] },
  { id: 'mri', nav: 'MRI scans', room: '#0e1a2b', ink: '#fff', side: 'right', act: 'scan', use: ['scanner'], rim: '#8fe9ff', says: ['Hold still, they said. It tickles.', 'Good news: there is something in there.'] },
  { id: 'movies', nav: 'Movies', room: '#5c0f2c', ink: '#fff', side: 'left', act: 'movie', use: ['glasses', 'popcorn'], rim: '#ff9fc0', says: ['Shh. It picked this one for me.'] },
  { id: 'work', nav: 'Internships', room: '#174a9c', ink: '#fff', side: 'right', act: 'salute', rim: '#a9ccff', says: ['Face found. You may open the locker.'] },
  { id: 'match', nav: 'Job match', room: '#ffd9c7', ink: '#3b1020', side: 'left', act: 'hungry', rim: '#fff', light: true, says: ['Feed me a job ad. I’m starving.'] },
  { id: 'about', nav: 'Studies', room: '#a8c94a', ink: '#1c2a06', side: 'right', act: 'point', use: ['cap'], rim: '#fff', light: true, says: ['Two degrees. I only wear the hat.'] },
  { id: 'contact', nav: 'Contact', room: '#ffbe3d', ink: '#3a1604', side: 'left', act: 'offer', use: ['letter'], rim: '#fff', light: true, says: ['He’s looking for an internship. I’ll carry your message.'] },
];
// Where an answer's fact can be seen.
export const sceneOf = { softron: 'work', threestar: 'work', coach: 'coach', mri: 'mri', movies: 'movies', leave: 'movies', agent: 'agent', skills: 'match', certificates: 'about', master: 'about', btech: 'about', languages: 'about', contact: 'contact' };
// How long the tour stays in each scene, in ms.
export const stay = { hello: 8500, agent: 10500, coach: 9500, mri: 8500, movies: 7000, work: 8000, match: 11000, about: 7000, contact: 5000 };
// What he says when you poke him.
export const pokes = ['Hey! That tickles.', 'Careful, that’s handmade fur. Well, code-made.', 'I’m not a button. Okay, I am.', 'Fuzzy logic. Get it?', 'Do that again and I’ll overfit.'];
