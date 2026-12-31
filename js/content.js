// Every word on the page lives here. Change any line, save, and refresh.
export const CONTENT = {
  music: {
    videoId: 'bq-tDY4LYKg',
    startAt: 49, // seconds into the song
    labels: { playing: 'Song on', play: 'Play song', failed: 'Open song on YouTube' },
  },
  names: { bear: 'SM', bunny: 'You' }, // little boards in front of the couple
  year: '2027',
  skyLove: ['I love', 'you'], // two lines on phones, one line on wide screens

  intro: {
    stamp: 'Urgent',
    title: 'You have been summoned',
    body: 'Someone has been smiling far too much this year. We looked into it, and all the evidence points to you.',
    button: 'Open the case',
    note: 'Complaint filed by Subhashis (SM). Please turn your sound on.',
  },

  hud: {
    start: 'Tap a glowing lantern to see the evidence',
    progress: (done, total) => `${done} of ${total} lanterns released`,
    free: 'Tap the sky for fireworks, or tap us for a kiss',
  },

  charges: [
    {
      title: 'Causing public smiling',
      body: 'One text from you and I am grinning at my phone in front of everyone. People have started asking questions.',
    },
    {
      title: 'Theft of sleep',
      body: '“Okay, five more minutes” has never once been five minutes. I would like it noted that I did not complain.',
    },
    {
      title: 'Being cute without warning',
      body: 'No notice given. No time to prepare. Just you, being like that, on an ordinary Tuesday.',
    },
    {
      title: 'Tampering with my playlist',
      body: 'Songs I used to skip now make perfect sense. The one playing right now is Exhibit A.',
    },
    {
      title: 'Improving bad days',
      body: 'Repeatedly, and without even trying. You say one silly thing and I forget what I was upset about.',
    },
  ],
  stamp: 'Guilty',
  release: 'Let it fly',

  verdict: {
    no: 'The verdict',
    title: 'Sab tumhara kasoor hai',
    body: 'All five charges proved. The smiling, the late nights, the songs: it is entirely your fault. Please look up for your sentence.',
    button: 'Hear my sentence',
  },

  letter: {
    no: 'The sentence',
    title: 'Happy New Year, cutie',
    body: 'You are sentenced to 365 days of tight hugs, forehead kisses and dessert first. I love you, and I blame you for that too. Thank you for being the best kind of trouble.',
    sign: 'Yours, Subhashis (SM)',
    accept: 'Accept with a kiss',
    object: 'Objection!',
    overruled: [
      'Overruled. Too cute.',
      'Overruled again.',
      'The judge is blushing.',
      'Fine. Extra dessert.',
    ],
  },

  closing: {
    no: 'Case closed',
    title: 'See you in 2027',
    body: 'The sky is all yours now. So are the kisses.',
    button: 'Light up the sky',
    replay: 'Open the case again',
  },
};
