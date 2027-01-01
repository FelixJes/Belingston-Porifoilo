/* Everything Iniyal says. The recordings in public/audio are made from this
   file, so after editing a line run: python scripts/make-voice.py

   steps: when she reaches the phrase, she jumps to the element. An optional
   third value is an event she sends, only while leading the tour. */
window.GUIDE_LINES = {
  // Said once, when the visitor reaches the matching section. Also the tour, in order.
  sections: {
    '#intro': { id: 'intro', text: "Hi, I'm Iniyal. I'm here to tell you a little about Belingston. Just keep scrolling, and I'll explain as we go.",
      steps: [['Belingston.', '.hero-photo-ring'], ['Just keep', '#intro .hero-btns']] },
    '#highlights': { id: 'highlights', text: 'Here are the highlights. Stutzee sits at 4.7 on Google Play, with over five thousand downloads. And Belingston has led a team of eight.',
      steps: [['Stutzee', '.tile-rating'], ['led a team', '.tile-team']] },
    '#about': { id: 'about', text: 'The short version? More than six years of building software. Mobile apps in Flutter, web apps in React, and the Node services behind them.',
      steps: [['More than', '.about-lead'], ['Mobile apps', '#core-mobile'], ['web apps', '#core-web'], ['Node services', '#core-backend']] },
    '#skills': { id: 'skills', text: 'Three things sit at the core. Flutter for mobile, React for the web, and Node behind them both. Everything else builds on those.',
      steps: [['Flutter', '.skill-core > :nth-child(1)'], ['React', '.skill-core > :nth-child(2)'], ['Node', '.skill-core > :nth-child(3)'], ['Everything else', '.skill-grid > :nth-child(1)']] },
    '#demo': { id: 'demo', text: 'This one is fun. Add something on the phone, then place the order. Watch it travel through Node, and land in the React portal.',
      steps: [['Add something', '.demo-phone', 'guide:add'], ['place the order.', '.demo-phone', 'guide:order'], ['travel through', '.demo-server'], ['land in', '.demo-portal']] },
    '#projects': { id: 'projects', text: 'In a hurry? Start with SMAAKER. A React portal, a Flutter app and a Node backend, all in one product. Belingston led the whole thing.',
      steps: [['Start with', '.project-card:nth-child(1)']] },
    '.achievement-card': { id: 'reminder', text: 'Ah, my favourite. An iPhone app can only queue sixty-four notifications. So this one schedules a few at a time, and quietly refills itself.',
      steps: [['An iPhone', '.achievement-card'], ['schedules a few', '.queue', 'guide:queue']] },
    '#experience': { id: 'experience', text: "Web developer in 2020. Then full stack, with React, Node and Flutter. Team lead by 2024, and a senior developer today. A lovely climb, isn't it?",
      steps: [['Web developer', '.timeline-item:nth-child(4) .timeline-content'], ['Then full', '.timeline-item:nth-child(3) .timeline-content'], ['Team lead', '.timeline-item:nth-child(2) .timeline-content'], ['senior developer', '.timeline-item:nth-child(1) .timeline-content']] },
    '#process': { id: 'process', text: 'Four steps, every time. Agree the shape, build it clean, review it properly, then ship it and look after it.',
      steps: [['Agree', '.step-card:nth-child(1)']] },
    '#leadership': { id: 'leadership', text: 'Writing code is only half the job. This is the other half: reviews, standards, and helping juniors grow.',
      steps: [['reviews,', '.lead-card:nth-child(2)'], ['standards,', '.lead-card:nth-child(1)']] },
    '#education': { id: 'education', text: "First a diploma in mechanical engineering, then a bachelor's degree. And then, software won.",
      steps: [['First', '.edu-grid > :nth-child(2)'], ["bachelor's", '.edu-grid > :nth-child(1)']] },
    '#contact': { id: 'contact', text: "That's everything from me. Now it's your turn. Write a message, and Belingston will take it from here.",
      steps: [['Write a', '.contact-form']] }
  },

  // Said when the visitor plays with her
  tour: { id: 'tour', text: "Lovely, follow me! I'll show you around, and you can stop me any time." },
  tickle: { id: 'tickle', text: 'Hey, that tickles!' },
  toss: { id: 'toss', text: 'Whee! Okay, do that again.' },

  // Said when the visitor taps her
  hello: { id: 'hello', text: "Ask me anything you like. I know Belingston's work quite well." },
  again: { id: 'again', text: 'What else would you like to know?' },
  questions: [
    { q: 'Who is Belingston?', id: 'who', text: 'Belingston is a senior full stack developer from Thoothukudi, India. More than six years in, with eleven-plus production apps shipped.', link: ['Read more', '#about'] },
    { q: 'What should I look at first?', id: 'first', text: 'SMAAKER, if you want to see the full stack. And the medication reminder in Medizura, if you enjoy a clever fix. Both are well worth a minute.', link: ['Try the demo', '#demo'] },
    { q: "What's the tech stack?", id: 'stack', text: 'Flutter and Dart for mobile. React, TypeScript and Next JS for the web. Node and Express on the server, with Firebase, AWS and Docker underneath.', link: ['See all skills', '#skills'] },
    { q: 'Available for work?', id: 'hire', text: "Yes! Full-time roles, contract work, and freelance projects in Flutter, React or Node, all welcome. Say hello, it's the next button.", link: ['Get in touch', '#contact'] }
  ]
};
