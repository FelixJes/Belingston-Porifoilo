/* Everything Iniyal says. The recordings in public/audio are made from this
   file, so after editing a line run: python scripts/make-voice.py */
window.GUIDE_LINES = {
  // Said once, when the visitor reaches the matching section
  sections: {
    '#intro': { id: 'intro', text: "Hi, I'm Iniyal. I'm here to tell you a little about Belingston. Just keep scrolling, and I'll explain as we go." },
    '#about': { id: 'about', text: 'The short version? More than six years of building software. Mobile apps in Flutter, web apps in React, and the Node services behind them.' },
    '#skills': { id: 'skills', text: 'Three things sit at the core. Flutter for mobile, React for the web, and Node behind them both. Everything else builds on those.' },
    '#projects': { id: 'projects', text: 'In a hurry? Start with SMAAKER. A React portal, a Flutter app and a Node backend, all in one product. Belingston led the whole thing.' },
    '.achievement-card': { id: 'reminder', text: 'Ah, my favourite. An iPhone app can only queue sixty-four notifications. So this one schedules a few at a time, and quietly refills itself.' },
    '#experience': { id: 'experience', text: "Web developer in 2020. Then full stack, with React, Node and Flutter. Team lead by 2024, and a senior developer today. A lovely climb, isn't it?" },
    '#leadership': { id: 'leadership', text: 'Writing code is only half the job. This is the other half: reviews, standards, and helping juniors grow.' },
    '#education': { id: 'education', text: "First a diploma in mechanical engineering, then a bachelor's degree. And then, software won." },
    '#contact': { id: 'contact', text: "That's everything from me. Now it's your turn. Write a message, and Belingston will take it from here." }
  },

  // Said when the visitor taps the orb
  hello: { id: 'hello', text: "Ask me anything you like. I know Belingston's work quite well." },
  again: { id: 'again', text: 'What else would you like to know?' },
  questions: [
    { q: 'Who is Belingston?', id: 'who', text: 'Belingston is a senior full stack developer from Thoothukudi, India. More than six years in, with eleven-plus production apps shipped.', link: ['Read more', '#about'] },
    { q: 'What should I look at first?', id: 'first', text: 'SMAAKER, if you want to see the full stack. And the medication reminder in Medizura, if you enjoy a clever fix. Both are well worth a minute.', link: ['See the projects', '#projects'] },
    { q: "What's the tech stack?", id: 'stack', text: 'Flutter and Dart for mobile. React, TypeScript and Next JS for the web. Node and Express on the server, with Firebase, AWS and Docker underneath.', link: ['See all skills', '#skills'] },
    { q: 'Available for work?', id: 'hire', text: "Yes! Full-time roles, contract work, and freelance projects in Flutter, React or Node, all welcome. Say hello, it's the next button.", link: ['Get in touch', '#contact'] }
  ]
};
