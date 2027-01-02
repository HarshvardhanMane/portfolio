// Understands when someone asks to be guided, in English or German, and what they want to see.
// Everything else returns null and is answered from the facts.
const places = [
  ['coach', /fitness|\bcoach\b|workout|squat|trainer|kniebeuge/], ['mri', /\bmri\b|brain|tumou?r|alzheimer|\bmrt\b|gehirn/], ['movies', /movie|film|recommend|empfehlung|leave (management|system)|urlaub/],
  ['work', /internship|work experience|locker|face detection|softron|three star|praktik(um|a)|schließf|gesichtserkennung/], ['match', /job (ad|match|check)|stellenanzeige|job-check/], ['about', /stud(y|ies|ium)|education|degree|certificate|abschluss|ausbildung|zertifikat/],
  ['contact', /contact|linkedin|kontakt/], ['agent', /\bagents?\b|chatbot/], ['hello', /\b(start|home|beginning|first) (page|scene|screen)|\bstartseite|\bto the (start|beginning)|zum anfang/],
];
const moves = /\b(show|open|go to|take me|bring me|lead me|guide|walk me|explain|jump to|where (is|are|can i (find|see))|zeig\w*|öffne|geh\w* (zurück )?(zu|zum|zur)|bring mich|führ\w*|erklär\w*|spring|wo (ist|sind|finde ich))(?![\p{L}])/u;
const anything = /\b(guide me|guide|guided tour|tour|show me (around|everything|all)|walk me through|lead me|where (do|should|can) i (start|begin)|what should i (see|look at)( first)?|führ\w* mich|führung|rundgang|zeig\w* mir (alles|die seite|das portfolio)|herumführen|wo (soll ich anfangen|fange ich an))(?![\p{L}])/u;
const hurry = /\b(quick|short|brief|fast|one.minute|hurry|no time|(only|just) (have )?(a|one|two|1|2) min\w*|kurz\w*|schnell\w*|eilig|keine zeit|nur (eine|zwei|1|2) minuten?)(?![\p{L}])/u;
const whole = /\b(portfolio|page|site|website|everything|all|it|this|here|projects?|work|you|seite|alles|projekte?|hier|dich|rum)\b/;

export const quickTour = ['hello', 'coach', 'mri', 'work', 'contact'];

export function commandOf(question) {
  const q = question.toLowerCase().replace(/[’']/g, '').replace(/[?!.,]+/g, ' ').replace(/\s+/g, ' ').trim().replace(/^(hey |hi |hallo )?(fuzzy )?(please |bitte )?/, '').replace(/ (please|bitte|fuzzy)$/, '');
  if (/^(stop|stop (talking|the tour|it)|be quiet|quiet|shut up|pause|stopp?|halt|sei still|ruhe)$/.test(q)) return { name: 'stop' };
  if (/^(next|next (one|scene|project)|skip|weiter|nächste[rs]?( szene| projekt)?)$/.test(q)) return { name: 'next' };
  if (/^(back|go back|previous|zurück|geh zurück)$/.test(q)) return { name: 'back' };
  if (/^(continue|resume|go on|carry on|continue the tour|keep going|mach weiter|tour fortsetzen)$/.test(q)) return { name: 'continue' };
  if (/^(mute|voice off|sound off|ton aus|stimme aus)$/.test(q)) return { name: 'mute' };
  if (/^(unmute|voice on|sound on|talk to me|speak|speak to me|ton an|stimme an|sprich( mit mir)?)$/.test(q)) return { name: 'unmute' };
  if (/^(repeat|again|say (that|it) again|what did you say|nochmal|noch ?mal|wiederhol\w*( das)?|was hast du gesagt)$/.test(q)) return { name: 'repeat' };
  if (/^(help|help me|can you help( me)?|what can (you|i) do( here)?|hilfe|hilf mir|was kannst du|was kann ich hier (tun|machen))$/.test(q) || /\b(im|i am|ich bin) (a |an )?(recruiter\w*|hiring|hr\b|personaler\w*)/.test(q)) return { name: 'help' };
  if (/^(explain (this|it)|what is this|whats this|what am i looking at|tell me (more )?about this|what do i see( here)?|erklär\w* (mir )?das|was ist das( hier)?|was sehe ich( hier)?)$/.test(q)) return { name: 'here' };
  const place = moves.test(q) && places.find(([, r]) => r.test(q)); if (place) return { name: 'scene', id: place[0] };
  const ask = q.match(anything); if (!ask) return hurry.test(q) && /\b(have|only|just|time|hurry|zeit|eilig|nur)\b/.test(q) ? { name: 'quick' } : null;
  // "Guide me to your Python skills" names something that isn't a scene, so it's a question.
  const rest = q.slice(ask.index + ask[0].length), to = rest.match(/\b(?:to|through|about|zu|zum|zur|durch|über)\b(.*)/);
  if (to && !whole.test(to[1]) && !hurry.test(to[1])) return null;
  return { name: hurry.test(q) ? 'quick' : 'tour' };
}
