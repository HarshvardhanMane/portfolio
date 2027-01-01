// The scenes: where Fuzzy stands, what he does, what he says, and the color of the room.
// side is where the words go. sky is [dark, cloud, glow], net colors the neural network, and planet is what he stands on.
export const scenes = [
  { id: 'hello', nav: 'Hello', room: '#04131b', sky: ['#04131b', '#0e7383', '#d8623a'], net: '#8ff0e6', planet: '#3f7f8c', side: 'left', act: 'wave', rim: '#8ff0e6', says: ['Hi! I’m Fuzzy, Harshvardhan’s AI agent.', 'Ask me anything, or press the button at the bottom right.'] },
  { id: 'agent', nav: 'AI agent', room: '#0b0622', sky: ['#0b0622', '#4b30b8', '#c94a9c'], net: '#c3b2ff', planet: '#6a56b0', side: 'right', act: 'think', use: ['beads'], rim: '#c3b2ff', says: ['These are the 25 facts I know. Pick a question and watch which ones I use.'] },
  { id: 'coach', nav: 'Fitness coach', room: '#03140e', sky: ['#03140e', '#0c8a5a', '#a8d848'], net: '#a6ffd2', planet: '#3f8f6c', side: 'left', act: 'squat', rim: '#a6ffd2', says: ['Phew. He makes me do the demo.', 'Knees, hips, back. It checks them all.'] },
  { id: 'mri', nav: 'MRI scans', room: '#030914', sky: ['#030914', '#14549a', '#57d8f5'], net: '#8fe9ff', planet: '#4b6c96', side: 'right', act: 'scan', use: ['scanner'], rim: '#8fe9ff', says: ['Hold still, they said. It tickles.', 'Good news: there is something in there.'] },
  { id: 'movies', nav: 'Movies', room: '#16030c', sky: ['#16030c', '#a01647', '#f2744e'], net: '#ffa6c4', planet: '#98405f', side: 'left', act: 'movie', use: ['glasses', 'popcorn'], rim: '#ffa6c4', says: ['Shh. It picked this one for me.'] },
  { id: 'work', nav: 'Internships', room: '#030a22', sky: ['#030a22', '#1e54c9', '#58c4e8'], net: '#a9ccff', planet: '#4868ad', side: 'right', act: 'salute', rim: '#a9ccff', says: ['Face found. You may open the locker.'] },
  { id: 'match', nav: 'Job match', room: '#1a0608', sky: ['#1a0608', '#bb4029', '#f5b06c'], net: '#ffcdb0', planet: '#a85a48', side: 'left', act: 'hungry', rim: '#ffcdb0', says: ['Feed me a job ad. I’m starving.'] },
  { id: 'about', nav: 'Studies', room: '#081203', sky: ['#081203', '#55831a', '#d9e25c'], net: '#dcff9a', planet: '#728f3c', side: 'right', act: 'point', use: ['cap'], rim: '#dcff9a', says: ['Two degrees. I only wear the hat.'] },
  { id: 'contact', nav: 'Contact', room: '#190c02', sky: ['#190c02', '#bd7212', '#ff9a5c'], net: '#ffdf9a', planet: '#a87b3a', side: 'left', act: 'offer', use: ['letter'], rim: '#ffdf9a', says: ['He’s looking for an internship. I’ll carry your message.'] },
];
// Where an answer's fact can be seen.
export const sceneOf = { softron: 'work', threestar: 'work', coach: 'coach', mri: 'mri', movies: 'movies', leave: 'movies', agent: 'agent', skills: 'match', certificates: 'about', master: 'about', btech: 'about', languages: 'about', contact: 'contact' };
// How long the tour stays in each scene, in ms.
export const stay = { hello: 8500, agent: 10500, coach: 9500, mri: 8500, movies: 7000, work: 8000, match: 11000, about: 7000, contact: 5000 };
// What he says when you poke him.
export const pokes = ['Hey! That tickles.', 'Careful, that’s handmade fur. Well, code-made.', 'I’m not a button. Okay, I am.', 'Fuzzy logic. Get it?', 'Do that again and I’ll overfit.'];
