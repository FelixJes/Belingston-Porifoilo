/* Everything Ravan says. The recordings in public/audio are made from this
   file, so after editing a line run: python scripts/make-voice.py */
window.GUIDE_LINES = {
  // Said once, when the visitor reaches the matching section
  sections: {
    '#intro': { id: 'intro', text: "Hi, I'm Ravan. Ten heads, and today they're all here to talk about Belingston. Keep scrolling, I'll explain as we go." },
    '#about': { id: 'about', text: 'The short version? More than six years of building software, over four of them in Flutter. These days, Belingston leads Flutter development at Sumanas Technology.' },
    '#skills': { id: 'skills', text: 'Twelve cards here, but really one idea. Flutter at the front, Node and PHP at the back, and real-time everything in between.' },
    '#projects': { id: 'projects', text: 'In a hurry? Start with these two. Stutzee moved from GetX to BLoC, and Medizura runs real video consultations.' },
    '.achievement-card': { id: 'reminder', text: 'Ah, my favourite. An iPhone app can only queue sixty-four notifications. So this one schedules a few at a time, and quietly refills itself.' },
    '#experience': { id: 'experience', text: 'Web developer in 2020. Team lead by 2024. Senior Flutter developer today. Not a bad climb.' },
    '#leadership': { id: 'leadership', text: 'Writing code is only half the job. This is the other half: reviews, standards, and helping juniors grow.' },
    '#education': { id: 'education', text: "First a diploma in mechanical engineering, then a bachelor's degree. And then, software won." },
    '#contact': { id: 'contact', text: "That's everything from me. Now it's your turn. Write a message, and Belingston will take it from here." }
  },

  // Said when the visitor taps the orb
  hello: { id: 'hello', text: 'Go on, ask me anything. With ten heads, one of them is bound to know.' },
  again: { id: 'again', text: 'What else would you like to know?' },
  questions: [
    { q: 'Who is Belingston?', id: 'who', text: 'Belingston is a senior full stack developer from Thoothukudi, India. More than six years in, with eleven-plus production apps shipped.', link: ['Read more', '#about'] },
    { q: 'What should I look at first?', id: 'first', text: 'The medication reminder in Medizura. It gets around a hard limit in iOS, and it is out there in production. Well worth a minute.', link: ['See the projects', '#projects'] },
    { q: "What's the tech stack?", id: 'stack', text: 'Flutter and Dart for mobile. React and Next for the web. Node and PHP on the server, with Firebase, Google Cloud, AWS and Docker underneath.', link: ['See all skills', '#skills'] },
    { q: 'Available for work?', id: 'hire', text: "Yes! Full-time roles, contract work, freelance Flutter projects, all welcome. Say hello, it's the next button.", link: ['Get in touch', '#contact'] }
  ]
};
