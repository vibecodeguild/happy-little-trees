// The gentle voice over your shoulder. Original writing in the spirit of the
// man himself — soft, kind, and quietly funny.
const MESSAGES = {
  firstStroke: [
    'There you go. This canvas was waiting its whole life for that.',
    'See? Anyone can do this. You just did.',
    'That\'s a brave stroke. The canvas likes you already.',
  ],
  stroke: [
    'No pressure here. Just you, the brush, and a world you\'re inventing.',
    'If it went somewhere unexpected — good. That\'s a happy accident.',
    'Beat the devil out of that brush and keep going.',
    'This is your world. In your world, that goes exactly there.',
  ],
  elementAdded: [
    'Everybody needs a friend. Maybe give it one.',
    'A happy little decision. It lives there now.',
    'That belongs here. Funny how that works.',
  ],
  mixed: [
    'Look at that color. You made that. Nobody else, just you.',
    'Mixing paint is just making friends between colors.',
  ],
  save: [
    'Saved. Your masterpiece is safe and sound.',
    'Tucked away gently. It\'ll be here when you come back.',
  ],
  export: [
    'Framed and ready for the world. Go show somebody.',
    'That one deserves a wall. Or at least a feed.',
  ],
  duplicate: [
    'Two of a kind. Now take this one somewhere new.',
    'A twin! They can grow up completely different. That\'s allowed.',
  ],
  undo: [
    'We don\'t make mistakes — but we do have an undo button.',
    'Gone like it never happened. Only you and I know.',
  ],
  vote: [
    'Kindness given is kindness kept.',
    'Somebody worked hard on that. Nice of you to notice.',
  ],
  submit: [
    'Off it goes to meet the neighbors. Proud of you.',
    'Shared! Art gets happier when people see it.',
  ],
};

export function encouragement(event) {
  const list = MESSAGES[event];
  if (!list) return null;
  return list[Math.floor(Math.random() * list.length)];
}

export const ENCOURAGEMENT_EVENTS = Object.keys(MESSAGES);
