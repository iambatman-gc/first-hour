(function() {
  'use strict';

  var RM = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var $ = function(s) { return document.querySelector(s); };

  function esc(s) {
    return String(s).replace(/[&<>"']/g, function(c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

  function B(en, ur) { return { en: en, ur: ur }; }
  function C(en, ur, to) { return { label: B(en, ur), to: to }; }
  function G(en, ur, tab) { return { label: B(en, ur), go: tab }; }

  var state = {
    lang: 'en',
    tab: 'talk',
    started: false,
    typing: false,
    msgs: [],
    chips: [],
    steps: {},
    open: {},
    ev: {},
    form: null,
    seq: 0
  };

  /* ---------------- icons ---------------- */
  var P = {
    talk: 'M21 12a8 8 0 0 1-11.6 7.1L4 20l1-4.6A8 8 0 1 1 21 12z',
    act: 'M12 3l8 3v6c0 4.5-3.2 8-8 9-4.8-1-8-4.5-8-9V6z M8.5 12l2.5 2.5 4.5-5',
    evidence: 'M6 3h8l4 4v14H6z M14 3v4h4 M9 12h6 M9 16h6',
    report: 'M5 21V4 M5 4h12l-2.500 4 2.500 4H5',
    support: 'M12 20s-7-4.400-7-10a4 4 0 0 1 7-2.500A4 4 0 0 1 19 10c0 5.600-7 10-7 10z',
    lock: 'M6 11h12v9H6z M8.500 11V8a3.500 3.500 0 0 1 7 0v3',
    x: 'M6 6l12 12 M18 6L6 18',
    send: 'M21 3L3 11l7 3 3 7z',
    copy: 'M9 9h11v11H9z M5 15V4h10',
    chev: 'M9 6l6 6-6 6',
    check: 'M5 12.500l4.500 4.500L19 7.500'
  };

  function ic(n) {
    return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="' + P[n] + '"/></svg>';
  }

  var LAMP = '<svg class="avatar" viewBox="0 0 32 32" aria-hidden="true"><circle cx="16" cy="16" r="15" fill="var(--glow-soft)"/><circle cx="16" cy="14.5" r="6.2" fill="var(--glow)"/><path d="M4.500 25c4.200-3.200 8.200-4.400 11.500-4.400S23.300 21.800 27.500 25" fill="none" stroke="var(--primary)" stroke-width="2.400" stroke-linecap="round"/></svg>';

  function t(o) {
    return typeof o === 'string' ? o : (o[state.lang] || o.en);
  }

  /* ---------------- interface strings ---------------- */
  var S = {
    privacy: B('Private. Nothing is saved on this device.', 'Nijji. Is device par kuch save nahi hota.'),
    exit: B('Quick exit', 'Foran bahar'),
    exitAria: B('Quick exit: hide this app now', 'Foran bahar: yeh app abhi chhupa dein'),
    ph: B('Write here, or tap a reply', 'Yahan likhein, ya koi jawab chunein'),
    send: B('Send', 'Bhejein'),
    copied: B('Copied', 'Copy ho gaya'),
    copyFail: B('Select the text and copy it by hand.', 'Text select karke haath se copy karein.'),
    conv: B('Conversation', 'Guftagu'),
    tabs: {
      talk: B('Talk', 'Baat'),
      act: B('Act now', 'Abhi karein'),
      evidence: B('Evidence', 'Saboot'),
      report: B('Report', 'Report'),
      support: B('Support', 'Madad')
    },
    actH: B('First 24 hours', 'Pehle 24 ghante'),
    actLead: B('Do what you can. You do not have to finish today, and you can stop at any time.', 'Jitna ho sake karein. Aaj sab khatam karna zaroori nahi, aur aap kisi bhi waqt ruk sakte hain.'),
    evH: B('Save evidence', 'Saboot mehfooz karein'),
    evLead: B('Evidence makes any report stronger. Keep everything exactly as you received it.', 'Saboot har report ko mazboot banate hain. Jo kuch jaisa mila, waisa hi rakhein.'),
    evSave: B('What to save', 'Kya mehfooz karna hai'),
    evTip: B('Do not edit or crop screenshots. Do not send the images to anyone except the authorities. If the images may be AI-made, keep them as they are anyway.', 'Screenshots ko edit ya crop na karein. Tasveerein sirf idaray ke ilawa kisi ko na bhejein. Agar tasveerein AI se bani lagti hon tab bhi unhein jaisa hai waisa rakhein.'),
    csH: B('Case summary', 'Case summary'),
    csLead: B('Fill this in once. You can paste it into a complaint or read it out. The summary is always written in English.', 'Yeh ek baar bharein. Aap ise shikayat mein paste kar sakte hain ya parh kar suna sakte hain. Summary hamesha English mein likhi jati hai.'),
    exBanner: B('Example details are filled in. Replace them with your own.', 'Misaali tafseelat bhari hui hain. Inhein apni tafseelat se badal dein.'),
    exClear: B('Clear example', 'Misaal hata dein'),
    fPlatform: B('Platform', 'Platform'),
    fHandle: B('Their username or number', 'Un ka username ya number'),
    fLink: B('Profile link', 'Profile ka link'),
    fFirst: B('First contact date', 'Pehle raabte ki tareekh'),
    fThreat: B('What they threaten to do', 'Woh kya karne ki dhamki dete hain'),
    fDemand: B('What they demand', 'Un ka mutalba'),
    fPaid: B('Have you sent money?', 'Kya aap ne paisay bheje hain?'),
    fPaidD: B('Payment details (receipt, transaction ID, account)', 'Payment ki tafseelat (raseed, transaction ID, account)'),
    fImgs: B('The images are', 'Tasveerein'),
    fNotes: B('Anything else', 'Aur kuch'),
    select: B('Select', 'Chunein'),
    preview: B('Preview', 'Jhalak'),
    copySum: B('Copy summary', 'Summary copy karein'),
    repH: B('Where to report', 'Report kahan karein'),
    repLead: B('Reporting is your choice, and you can take it one step at a time. Several options are open at once.', 'Report karna aap ka faisla hai, aur aap ek ek qadam utha sakte hain. Kai raaste ek saath khule hain.'),
    supH: B('People who can help', 'Jo madad kar sakte hain'),
    supLead: B('You do not have to carry this alone. These services are listed for people in Pakistan.', 'Yeh bojh aap ko akele uthane ki zaroorat nahi. Yeh sahoolatein Pakistan mein rehne walon ke liye hain.')
  };

  /* ---------------- chat script ---------------- */
  var MAIN = [
    C('Someone is threatening to share my photos or videos', 'Koi meri tasveerein ya videos share karne ki dhamki de raha hai', 'threat'),
    C('They are demanding money', 'Woh paisay maang raha hai', 'money'),
    C('My images were already shared', 'Meri tasveerein pehle hi share ho gayi hain', 'shared'),
    C('The images are fake or AI-made', 'Tasveerein fake ya AI se bani hain', 'ai'),
    C("I'm under 18", 'Meri umar 18 se kam hai', 'minor'),
    C('I just need to talk', 'Mujhe bas kisi se baat karni hai', 'talk')
  ];

  var NODES = {
    start: {
      say: [
        B("Assalam o alaikum. I'm FIRST HOUR, and I'm here with you.", "Assalam o alaikum. Main FIRST HOUR hoon, aur aap ke saath hoon."),
        B("What is happening to you is not your fault. The people who do this are criminals, and there are ways to stop them.", "Jo ho raha hai us mein aap ka qusoor nahi. Aisa karne wale mujrim hain, aur unhein rokne ke raaste maujood hain."),
        B("I will not ask for your name, and nothing you write here is saved. What is going on?", "Main aap ka naam nahi poochun ga, aur yahan jo likhein woh save nahi hota. Kya ho raha hai?")
      ],
      chips: MAIN
    },
    threat: {
      say: [
        B("Thank you for telling me. That is a frightening place to be.", "Bataane ka shukriya. Yeh bohat dara dene wali halat hai."),
        B("The most important things right now: do not pay, do not send anything more, and do not delete the chat. The messages are evidence.", "Abhi sab se zaroori baatein: paisay na dein, mazeed kuch na bhejein, aur chat delete na karein. Yeh messages saboot hain."),
        B("Paying rarely ends it. People who are paid usually come back and ask again. Would you like the safe first steps?", "Paisay dene se aam tor par yeh khatam nahi hota. Jinhein paisay milte hain woh aksar dobara maangte hain. Kya aap pehle mehfooz qadam dekhna chahein ge?")
      ],
      chips: [
        G('Yes, show me the steps', 'Ji, qadam dikhayein', 'act'),
        G('How do I report?', 'Report kaise karoon?', 'report'),
        C("I'm scared right now", 'Mujhe abhi bohat dar lag raha hai', 'calm')
      ]
    },
    money: {
      say: [
        B("Thank you for telling me. Blackmail for money is a crime.", "Bataane ka shukriya. Paisay ke liye blackmail karna jurm hai."),
        B("Please do not send any more. Have you already paid something?", "Meherbani karke mazeed paisay na bhejein. Kya aap pehle kuch bhej chuke hain?")
      ],
      chips: [
        C('Not yet', 'Abhi nahi', 'threat'),
        C('Yes, I already paid', 'Ji, pehle bhej diye hain', 'paid')
      ]
    },
    paid: {
      say: [
        B("Thank you for saying that. It happens to many people, and it does not make this your fault.", "Yeh batane ka shukriya. Bohat se log aisa kar dete hain, aur is se aap ka qusoor nahi banta."),
        B("Keep the receipt, the transaction ID and the account or wallet number you sent to. Investigators can use them. Do not send more.", "Raseed, transaction ID aur jis account ya wallet mein paisay bheje us ka number sambhaal kar rakhein. Tehqeeqati idare inhein istemal kar sakte hain. Mazeed paisay na bhejein.")
      ],
      chips: [
        G('Save the details', 'Tafseelat mehfooz karein', 'evidence'),
        G('How do I report?', 'Report kaise karoon?', 'report')
      ]
    },
    shared: {
      say: [
        B("I'm sorry. That is a painful thing to go through.", "Mujhe afsos hai. Yeh bohat takleef ki baat hai."),
        B("Two things can happen at the same time: getting the content taken down, and reporting the person. Takedown tools exist, and they do not need you to show your images to anyone.", "Do kaam saath saath ho sakte hain: content hatwana, aur us shakhs ki report karna. Takedown ke tools maujood hain aur unhein tasveerein kisi ko dikhane ki zaroorat nahi.")
      ],
      chips: [
        C('Take it down', 'Tasveerein hatwayein', 'takedown'),
        G('Save evidence first', 'Pehle saboot mehfooz karein', 'evidence'),
        G('Report', 'Report', 'report')
      ]
    },
    takedown: {
      say: [
        B("For adults, StopNCII.org makes a digital fingerprint of the image on your own device and shares only that fingerprint with partner platforms, so they can block it. For under 18, use Take It Down. Also report the post or account on the platform itself.", "18 saal se zyada umar ke liye StopNCII.org aap ke apne device par tasveer ka digital nishaan banata hai aur sirf wohi nishaan partner platforms ko bhejta hai, taake woh usay block kar saken. 18 se kam umar ke liye Take It Down istemal karein. Saath hi platform par post ya account ki report bhi karein.")
      ],
      chips: [
        G('Open the Report guide', 'Report guide kholein', 'report'),
        G('Back to evidence', 'Saboot par wapas', 'evidence')
      ]
    },
    ai: {
      say: [
        B("Thank you for telling me. Fake and AI-edited images are used in this crime more and more.", "Bataane ka shukriya. Is jurm mein fake aur AI se badli hui tasveerein ab aam ho rahi hain."),
        B("It does not matter whether the image is real. Threatening to share it is still blackmail, and you can report it. You do not have to prove it is fake, and there is no need to argue with the person about it.", "Tasveer asli ho ya na ho, farq nahi parta. Usay share karne ki dhamki dena phir bhi blackmail hai aur aap report kar sakte hain. Aap ko saabit karna zaroori nahi ke woh fake hai, aur us shakhs se behes ki bhi zaroorat nahi."),
        B("Keep the image and the messages exactly as you received them. Examiners can check them later.", "Tasveer aur messages bilkul usi tarah mehfooz rakhein jaise aap ko mile. Baad mein maahireen unhein jaanch sakte hain.")
      ],
      chips: [
        G('Save evidence', 'Saboot mehfooz karein', 'evidence'),
        G('Report', 'Report', 'report')
      ]
    },
    minor: {
      say: [
        B("I'm glad you reached out. You are not in trouble, whatever happened and whatever you sent.", "Achha kiya ke aap ne raabta kiya. Aap mushkil mein nahi hain, chahe kuch bhi hua ho ya aap ne kuch bhi bheja ho."),
        B("There is a tool called Take It Down that helps remove images of people under 18 from many platforms. It also helps a lot to tell one adult you trust, like a parent, a close relative or a teacher.", "Take It Down naam ka ek tool hai jo 18 se kam umar walon ki tasveerein kai platforms se hatwane mein madad karta hai. Kisi aise baalig ko batana bhi bohat madad karta hai jis par aap bharosa karte hon, jaise ammi abbu, koi qareebi rishtedaar ya ustaad."),
        B("Do not pay and do not send anything more.", "Paisay na dein aur mazeed kuch na bhejein.")
      ],
      chips: [
        C('Who can I tell?', 'Main kis ko bataoon?', 'whotell'),
        G('How do I report?', 'Report kaise karoon?', 'report')
      ]
    },
    whotell: {
      say: [
        B("Pick one person who is calm and on your side. The Support tab has a message you can copy and send to them.", "Aise ek shakhs ko chunein jo pur-sukoon ho aur aap ka saath de. Madad tab mein ek message hai jo aap copy karke bhej sakte hain.")
      ],
      chips: [
        G('Open Support', 'Madad kholein', 'support'),
        C('Something else', 'Kuch aur', 'talk')
      ]
    },
    talk: {
      say: [
        B("I'm here. Take your time.", "Main yahin hoon. Aap jaldi mat karein."),
        B("What feels heaviest right now?", "Is waqt sab se bhaari baat kya lag rahi hai?")
      ],
      chips: [
        C('Shame', 'Sharminda hona', 'shame'),
        C('Fear of my family finding out', 'Ghar walon ko pata chalne ka dar', 'family'),
        C("I can't think or sleep", 'Soch ya neend nahi aa rahi', 'calm'),
        C("I don't know who to trust", 'Kis par bharosa karoon, pata nahi', 'whotell')
      ]
    },
    shame: {
      say: [
        B("Shame is what these people rely on. It keeps victims quiet.", "Sharm wohi cheez hai jis par yeh log bharosa karte hain. Isi se shikaar khamosh rehte hain."),
        B("Sending a private photo to someone you trusted is not a crime. Using it to threaten you is.", "Kisi bharosemand ko nijji tasveer bhejna jurm nahi. Usay dhamki ke liye istemal karna jurm hai."),
        B("You did not cause this. The person threatening you did.", "Yeh aap ne nahi kiya. Dhamki dene wale ne kiya hai.")
      ],
      chips: [
        G('Show me the first steps', 'Pehle qadam dikhayein', 'act'),
        C('Something else', 'Kuch aur', 'talk')
      ]
    },
    family: {
      say: [
        B("That fear is real, and you decide who to tell and when.", "Yeh dar haqeeqi hai, aur kis ko kab batana hai yeh faisla aap ka hai."),
        B("You can report without telling your family first. When you contact the authorities, ask how your details will be handled. You can also talk to a helpline first and plan the next step from there.", "Aap ghar walon ko bataye baghair bhi report kar sakte hain. Idaray se raabta karte waqt poochhein ke aap ki maloomat ke saath kya kiya jaye ga. Aap pehle kisi helpline se baat karke agla qadam bhi soch sakte hain."),
        B("If you can, choose one person you trust, so you are not carrying this alone.", "Ho sake to ek bharosemand shakhs chun lein, taake aap yeh bojh akele na uthayein.")
      ],
      chips: [
        G('Helplines', 'Helplines', 'support'),
        G('Report', 'Report', 'report')
      ]
    },
    calm: {
      say: [
        B("Feeling this way when you are being threatened is normal. Here is something small that can help for a minute.", "Dhamki milne par aisa mehsoos hona aam baat hai. Ek chhoti si cheez hai jo ek minute ke liye madad kar sakti hai."),
        B("Breathe in through your nose for 4 counts, then out slowly for 6. Do this five times. Put both feet on the floor and name three things you can see.", "Naak se 4 ginti tak saans andar len, phir aahista se 6 ginti tak bahar nikaalein. Paanch baar dohrayein. Dono paon zameen par rakhein aur teen cheezein naam lekar batayein jo aap ko nazar aa rahi hain."),
        B("When you are ready, we can do one small step. Only one.", "Jab aap tayyar hon to hum sirf ek chhota qadam utha sakte hain.")
      ],
      chips: [
        G('One small step', 'Ek chhota qadam', 'act'),
        G('I need more help', 'Mujhe aur madad chahiye', 'support')
      ]
    },
    crisis: {
      say: [
        B("I'm really glad you told me. What you wrote matters to me.", "Achha kiya ke aap ne bataya. Aap ki baat meri nazar mein bohat ahem hai."),
        B("If you might act on these thoughts, or you are in danger right now, call 15, go to the nearest hospital, or tell someone near you right now.", "Agar aap in khayalaat par amal kar sakte hain, ya is waqt khatre mein hain, to 15 par call karein, qareebi hospital jayein, ya apne qareeb kisi ko abhi bata dein."),
        B("Please also reach out to a mental health helpline today. The Support tab lists numbers. You do not have to carry this alone, and I'm staying right here.", "Aaj kisi mental health helpline se bhi raabta karein. Madad tab mein numbers maujood hain. Aap ko yeh akele uthane ki zaroorat nahi, aur main yahin hoon.")
      ],
      chips: [
        G('Open helplines', 'Helplines kholein', 'support'),
        C('I want to talk about something else', 'Mujhe kisi aur baat par baat karni hai', 'talk')
      ]
    },
    toReport: {
      say: [
        B("Reporting is your choice, and you can take it one step at a time. The Report tab shows where to go and what to say.", "Report karna aap ka faisla hai, aur aap ek ek qadam utha sakte hain. Report tab mein bataya gaya hai ke kahan jana hai aur kya kehna hai.")
      ],
      chips: [
        G('Open the Report guide', 'Report guide kholein', 'report'),
        G('Save evidence first', 'Pehle saboot mehfooz karein', 'evidence')
      ]
    },
    toEvidence: {
      say: [
        B("Good idea. Saving evidence first helps with any report later. The Evidence tab has a checklist and a case summary you can copy.", "Achhi soch hai. Pehle saboot mehfooz karna baad ki har report mein madad deta hai. Saboot tab mein checklist aur case summary hai jo aap copy kar sakte hain.")
      ],
      chips: [
        G('Open Evidence', 'Saboot kholein', 'evidence'),
        G('First 24 hours', 'Pehle 24 ghante', 'act')
      ]
    },
    fallback: {
      say: [
        B("Thank you for telling me. This prototype can only help with a few things. Which of these is closest?", "Bataane ka shukriya. Yeh prototype sirf kuch cheezon mein madad kar sakta hai. In mein se kaun si baat qareeb hai?")
      ],
      chips: MAIN
    }
  };

  function route(txt) {
    var s = ' ' + txt.toLowerCase() + ' ';
    function has(a) { return a.some(function(k) { return s.indexOf(k) > -1; }); }
    if (has(['suicide', 'kill myself', 'end my life', 'want to die', 'wanna die', 'khudkushi', 'khud kushi', 'marna chahta', 'marna chahti', 'jaan de', 'zindagi khatam', 'jeena nahi'])) return 'crisis';
    if (has(['under 18', 'underage', 'kam umar', '14 saal', '15 saal', '16 saal', '17 saal', '14 years', '15 years', '16 years', '17 years'])) return 'minor';
    if (has(['already paid', 'i paid', 'paid him', 'paid her', 'paisay bhej', 'paise bhej', 'bhej diye'])) return 'paid';
    if (has([' ai ', 'deepfake', 'fake', 'edited', 'photoshop', 'generated', 'nakli', 'jaali'])) return 'ai';
    if (has(['money', 'pay ', 'paisa', 'paise', 'paisay', 'rupee', ' rs', 'bitcoin', 'easypaisa', 'jazzcash', 'sadapay', 'nayapay', 'demand', 'maang'])) return 'money';
    if (has(['leaked', 'viral', 'posted', 'uploaded', 'shared my', 'share ho gayi', 'share ho gaya', 'post kar di'])) return 'shared';
    if (has(['threat', 'blackmail', 'dhamki', 'dhamka', 'leak', 'expose', 'share'])) return 'threat';
    if (has(['report', 'fia', 'nccia', 'police', 'complaint', 'shikayat', '1799', 'court'])) return 'toReport';
    if (has(['evidence', 'screenshot', 'saboot', 'proof'])) return 'toEvidence';
    if (has(['ashamed', 'shame', 'sharminda', 'sharm', 'embarrass', 'guilty', 'stupid'])) return 'shame';
    if (has(['family', 'parents', 'ammi', 'abbu', 'ghar wale', 'mother', 'father', 'brother'])) return 'family';
    if (has(['scared', 'afraid', 'panic', 'anxious', "can't sleep", 'cant sleep', 'dar lag', 'ghabra', 'neend'])) return 'calm';
    if (has(['talk', 'baat', 'sad', 'alone', 'akela', 'akeli', 'lonely'])) return 'talk';
    return 'fallback';
  }

  /* ---------------- chat engine ---------------- */
  function msgHtml(m) {
    if (m.from === 'me') return '<div class="row me"><div class="bubble">' + esc(t(m.text)) + '</div></div>';
    return '<div class="row bot">' + LAMP + '<div class="bubble">' + esc(t(m.text)) + '</div></div>';
  }

  function chipsHtml() {
    return state.chips.map(function(c, i) {
      return '<button type="button" class="chip' + (c.go ? ' go' : '') + '" data-act="chip" data-i="' + i + '">' + esc(t(c.label)) + '</button>';
    }).join('');
  }

  function msgsEl() { return $('#msgs'); }
  function scrollMsgs() { var m = msgsEl(); if (m) m.scrollTop = m.scrollHeight; }
  function paintChips() { var c = $('#chips'); if (c) c.innerHTML = chipsHtml(); }

  function addMsg(m) {
    state.msgs.push(m);
    var el = msgsEl();
    if (el) {
      var ty = $('#typing');
      var tmp = document.createElement('div');
      tmp.innerHTML = msgHtml(m);
      if (ty) el.insertBefore(tmp.firstChild, ty);
      else el.appendChild(tmp.firstChild);
      scrollMsgs();
    }
  }

  function showTyping(on) {
    var el = msgsEl();
    if (!el) return;
    var ty = $('#typing');
    if (on && !ty) {
      var d = document.createElement('div');
      d.id = 'typing';
      d.className = 'row bot';
      d.innerHTML = LAMP + '<div class="bubble"><span class="dots" aria-label="Typing"><i></i><i></i><i></i></span></div>';
      el.appendChild(d);
      scrollMsgs();
    }
    if (!on && ty) ty.remove();
  }

  function say(key) {
    var n = NODES[key];
    if (!n) return;
    var seq = ++state.seq;
    state.typing = true;
    state.chips = [];
    paintChips();
    showTyping(true);
    var i = 0;
    (function next() {
      if (seq !== state.seq) return;
      if (i >= n.say.length) {
        state.typing = false;
        showTyping(false);
        state.chips = n.chips || [];
        paintChips();
        scrollMsgs();
        return;
      }
      var m = n.say[i++];
      var wait = RM ? 0 : Math.min(1100, 450 + t(m).length * 9);
      setTimeout(function() {
        if (seq !== state.seq) return;
        showTyping(false);
        addMsg({ from: 'bot', text: m });
        if (i < n.say.length) showTyping(true);
        next();
      }, wait);
    })();
  }

  function userSays(text) { addMsg({ from: 'me', text: text }); }

  /* ---------------- act steps ---------------- */
  var STEPS = [
    {
      id: 'nopay',
      t: B('Do not pay, and do not send more', 'Paisay na dein, aur mazeed kuch na bhejein'),
      d: B('Paying rarely ends it. People who are paid usually come back and ask for more. If you already paid, keep the receipt, the transaction ID and the account or wallet number.', 'Paisay dene se aam tor par yeh khatam nahi hota. Jinhein paisay milte hain woh aksar dobara maangte hain. Agar aap pehle de chuke hain to raseed, transaction ID aur account ya wallet ka number sambhaal kar rakhein.')
    },
    {
      id: 'keep',
      t: B('Keep everything as it is', 'Sab kuch jaisa hai waisa rehne dein'),
      d: B("Do not delete chats, posts or the person's profile yet. Take screenshots that show their username, the date and time, and the full message. Do not crop or edit them.", 'Chat, posts ya us shakhs ka profile abhi delete na karein. Aise screenshots lein jin mein un ka username, tareekh, waqt aur poora message nazar aaye. Unhein crop ya edit na karein.'),
      go: 'evidence',
      goL: B('Open Evidence', 'Saboot kholein')
    },
    {
      id: 'stop',
      t: B('Stop replying', 'Jawab dena band karein'),
      d: B('Once the evidence is saved, stop answering. Do not argue or negotiate. Before you block them, copy their profile link and username. Blocking is your choice.', 'Saboot mehfooz karne ke baad jawab dena band kar dein. Behes ya sauda na karein. Block karne se pehle un ka profile link aur username copy kar lein. Block karna aap ki marzi hai.')
    },
    {
      id: 'lock',
      t: B('Lock down your accounts', 'Apne accounts mehfooz karein'),
      d: B('Change your passwords, turn on two-step verification, and set your friends and followers lists to private. Check which devices are logged in and sign out the ones you do not know.', 'Passwords badal dein, two-step verification on karein, aur friends aur followers ki list private kar dein. Dekhein ke kaun se devices login hain aur jo aap ke nahi unhein sign out kar dein.')
    },
    {
      id: 'platform',
      t: B('Report the account to the platform', 'Platform par account ki report karein'),
      d: B('Use the in-app report option on the account and on any post. Pick the option about nude images, blackmail or harassment. Platforms can remove content and disable accounts.', 'Account aur kisi bhi post par app ki report ka option istemal karein. Nange tasveeron, blackmail ya harassment wala option chunein. Platforms content hata sakte hain aur account band kar sakte hain.')
    },
    {
      id: 'trust',
      t: B('Tell one person you trust', 'Ek bharosemand shakhs ko batayein'),
      d: B('You do not have to carry this alone. Choose someone calm. The Support tab has a message you can copy.', 'Yeh bojh aap ko akele uthane ki zaroorat nahi. Aise shakhs ko chunein jo pur-sukoon rahe. Madad tab mein ek message hai jo aap copy kar sakte hain.'),
      go: 'support',
      goL: B('Open Support', 'Madad kholein')
    },
    {
      id: 'ncc',
      t: B('Report to the NCCIA', 'NCCIA ko report karein'),
      d: B('Call 1799 or file a complaint online. Bring your case summary and screenshots.', '1799 par call karein ya online shikayat darj karein. Apna case summary aur screenshots saath rakhein.'),
      go: 'report',
      goL: B('Open the Report guide', 'Report guide kholein')
    }
  ];

  /* ---------------- evidence ---------------- */
  var EVI = [
    { id: 'profile', en: 'Their profile link, username and phone number', ur: 'Un ka profile link, username aur phone number' },
    { id: 'threats', en: 'Screenshots of the threats, with date and time visible', ur: 'Dhamkiyon ke screenshots, jin mein tareekh aur waqt nazar aaye' },
    { id: 'demand', en: 'What they demand: money, more images or something else', ur: 'Un ka mutalba: paisay, mazeed tasveerein ya kuch aur' },
    { id: 'payment', en: 'If you paid: receipt, transaction ID, account or wallet number', ur: 'Agar paisay diye: raseed, transaction ID, account ya wallet number' },
    { id: 'images', en: 'The images they are using, kept only for the authorities', ur: 'Jo tasveerein woh istemal kar raha hai, sirf idaray ke liye mehfooz' },
    { id: 'record', en: 'A screen recording of the chat as you scroll through it', ur: 'Chat scroll karte hue screen recording' }
  ];

  var OPTS = {
    platform: ['Instagram', 'Snapchat', 'WhatsApp', 'Facebook', 'TikTok', 'Telegram', 'Other'],
    threat: [
      { v: 'public', en: 'Post my images publicly', ur: 'Meri tasveerein public karna' },
      { v: 'contacts', en: 'Send them to my family or contacts', ur: 'Ghar walon ya jaanne walon ko bhejna' },
      { v: 'both', en: 'Both of these', ur: 'Dono' },
      { v: 'other', en: 'Something else', ur: 'Kuch aur' }
    ],
    paid: [
      { v: 'no', en: 'No', ur: 'Nahi' },
      { v: 'yes', en: 'Yes', ur: 'Ji haan' }
    ],
    imgs: [
      { v: 'real', en: 'Real photos or videos of me', ur: 'Meri asli tasveerein ya videos' },
      { v: 'edited', en: 'Edited or AI-made', ur: 'Edit ki hui ya AI se bani' },
      { v: 'unsure', en: 'Not sure', ur: 'Pata nahi' }
    ]
  };

  function exampleForm() {
    return {
      example: true,
      platform: 'Instagram',
      handle: '@example_account',
      link: '',
      first: '2026-10-21',
      threat: 'contacts',
      demand: 'Rs 50,000 by tonight',
      paid: 'no',
      paidD: '',
      imgs: 'edited',
      notes: ''
    };
  }

  function emptyForm() {
    return {
      example: false,
      platform: '',
      handle: '',
      link: '',
      first: '',
      threat: '',
      demand: '',
      paid: '',
      paidD: '',
      imgs: '',
      notes: ''
    };
  }

  state.form = exampleForm();
  state.ev = { profile: true, threats: true };

  function pad(n) { return n < 10 ? '0' + n : '' + n; }

  function summaryText() {
    var f = state.form;
    function v(x) { x = x == null ? '' : String(x).trim(); return x ? x : '(not provided)'; }
    function opt(k, val) { var o = OPTS[k].filter(function(o) { return o.v === val; })[0]; return o ? o.en : '(not provided)'; }
    var ev = EVI.filter(function(i) { return state.ev[i.id]; }).map(function(i) { return '- ' + i.en; });
    var d = new Date();
    var today = d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
    var L = [];
    if (f.example) L.push('EXAMPLE DATA - replace before using', '');
    L.push('CASE SUMMARY - online blackmail (sextortion)', 'Prepared on: ' + today, '');
    L.push('Platform: ' + v(f.platform));
    L.push('Their username or number: ' + v(f.handle));
    L.push('Profile link: ' + v(f.link));
    L.push('First contact: ' + v(f.first));
    L.push('They threaten to: ' + opt('threat', f.threat));
    L.push('They demand: ' + v(f.demand));
    L.push('Money sent: ' + opt('paid', f.paid));
    if (f.paid === 'yes') L.push('Payment details: ' + v(f.paidD));
    L.push('The images are: ' + opt('imgs', f.imgs));
    L.push('', 'Evidence I have saved:');
    if (ev.length) Array.prototype.push.apply(L, ev);
    else L.push('- (none ticked yet)');
    if (f.notes && f.notes.trim()) L.push('', 'Other details: ' + f.notes.trim());
    return L.join('\n');
  }

  function updateSummary() {
    var s = $('#sum');
    if (s) s.textContent = summaryText();
    var b = $('#exBanner');
    if (b) b.hidden = !state.form.example;
    var pd = $('#fPaidDWrap');
    if (pd) pd.hidden = state.form.paid !== 'yes';
  }

  /* ---------------- views ---------------- */
  function optionsHtml(list, cur) {
    return '<option value="">' + esc(t(S.select)) + '</option>' + list.map(function(o) {
      var val = typeof o === 'string' ? o : o.v;
      var lab = typeof o === 'string' ? o : t(o);
      return '<option value="' + esc(val) + '"' + (val === cur ? ' selected' : '') + '>' + esc(lab) + '</option>';
    }).join('');
  }

  function renderChat() {
    var h = '<div class="chat"><div class="msgs" id="msgs" role="log" aria-live="polite" aria-label="' + esc(t(S.conv)) + '">' + state.msgs.map(msgHtml).join('') + '</div>';
    h += '<div class="chips" id="chips">' + chipsHtml() + '</div>';
    h += '<form class="composer" id="composer" autocomplete="off"><label class="sr" for="say">' + esc(t(S.ph)) + '</label><input id="say" type="text" maxlength="400" placeholder="' + esc(t(S.ph)) + '"><button type="submit" class="send" aria-label="' + esc(t(S.send)) + '">' + ic('send') + '</button></form></div>';
    return h;
  }

  function stepHtml(s) {
    var done = !!state.steps[s.id], open = !!state.open[s.id];
    var h = '<article class="step' + (done ? ' done' : '') + (open ? ' open' : '') + '">';
    h += '<div class="step-head"><button type="button" class="check" role="checkbox" aria-checked="' + done + '" aria-label="' + esc(t(s.t)) + '" data-act="done" data-id="' + s.id + '">' + ic('check') + '</button>';
    h += '<button type="button" class="step-title" aria-expanded="' + open + '" data-act="open" data-id="' + s.id + '"><span>' + esc(t(s.t)) + '</span>' + ic('chev') + '</button></div>';
    if (open) {
      h += '<div class="step-body"><p>' + esc(t(s.d)) + '</p>';
      if (s.go) h += '<button type="button" class="btn ghost" data-act="go" data-tab="' + s.go + '">' + esc(t(s.goL)) + '</button>';
      h += '</div>';
    }
    return h + '</article>';
  }

  function renderAct() {
    var n = STEPS.length, done = STEPS.filter(function(s) { return state.steps[s.id]; }).length;
    var label = state.lang === 'en' ? done + ' of ' + n + ' steps done' : n + ' mein se ' + done + ' qadam mukammal';
    return '<section class="pane"><h2>' + esc(t(S.actH)) + '</h2><p class="lead">' + esc(t(S.actLead)) + '</p>' +
      '<div class="prog"><div class="bar"><span style="width:' + (done / n * 100) + '%"></span></div><p class="small">' + esc(label) + '</p></div>' +
      '<div class="steps">' + STEPS.map(stepHtml).join('') + '</div></section>';
  }

  function renderEvidence() {
    var f = state.form;
    var h = '<section class="pane"><h2>' + esc(t(S.evH)) + '</h2><p class="lead">' + esc(t(S.evLead)) + '</p>';
    h += '<h3>' + esc(t(S.evSave)) + '</h3><div class="list">' + EVI.map(function(i) {
      return '<label class="ck"><input type="checkbox" data-ev="' + i.id + '"' + (state.ev[i.id] ? ' checked' : '') + '><span>' + esc(i[state.lang]) + '</span></label>';
    }).join('') + '</div><p class="tip">' + esc(t(S.evTip)) + '</p>';
    h += '<h3>' + esc(t(S.csH)) + '</h3><p class="small">' + esc(t(S.csLead)) + '</p>';
    h += '<div class="banner" id="exBanner"' + (f.example ? '' : ' hidden') + '><span>' + esc(t(S.exBanner)) + '</span><button type="button" data-act="clearform">' + esc(t(S.exClear)) + '</button></div>';
    h += '<form class="form" id="cs" autocomplete="off">';
    h += '<div class="field"><label for="f-platform">' + esc(t(S.fPlatform)) + '</label><select id="f-platform" data-f="platform">' + optionsHtml(OPTS.platform, f.platform) + '</select></div>';
    h += '<div class="field"><label for="f-handle">' + esc(t(S.fHandle)) + '</label><input id="f-handle" type="text" data-f="handle" value="' + esc(f.handle) + '"></div>';
    h += '<div class="field"><label for="f-link">' + esc(t(S.fLink)) + '</label><input id="f-link" type="text" data-f="link" value="' + esc(f.link) + '"></div>';
    h += '<div class="field"><label for="f-first">' + esc(t(S.fFirst)) + '</label><input id="f-first" type="date" data-f="first" value="' + esc(f.first) + '"></div>';
    h += '<div class="field"><label for="f-threat">' + esc(t(S.fThreat)) + '</label><select id="f-threat" data-f="threat">' + optionsHtml(OPTS.threat, f.threat) + '</select></div>';
    h += '<div class="field"><label for="f-demand">' + esc(t(S.fDemand)) + '</label><input id="f-demand" type="text" data-f="demand" value="' + esc(f.demand) + '"></div>';
    h += '<div class="field"><label for="f-paid">' + esc(t(S.fPaid)) + '</label><select id="f-paid" data-f="paid">' + optionsHtml(OPTS.paid, f.paid) + '</select></div>';
    h += '<div class="field" id="fPaidDWrap"' + (f.paid === 'yes' ? '' : ' hidden') + '><label for="f-paidD">' + esc(t(S.fPaidD)) + '</label><input id="f-paidD" type="text" data-f="paidD" value="' + esc(f.paidD) + '"></div>';
    h += '<div class="field"><label for="f-imgs">' + esc(t(S.fImgs)) + '</label><select id="f-imgs" data-f="imgs">' + optionsHtml(OPTS.imgs, f.imgs) + '</select></div>';
    h += '<div class="field"><label for="f-notes">' + esc(t(S.fNotes)) + '</label><textarea id="f-notes" data-f="notes">' + esc(f.notes) + '</textarea></div>';
    h += '</form><h3>' + esc(t(S.preview)) + '</h3><pre class="summary" id="sum"></pre>';
    h += '<button type="button" class="btn" data-act="copysum">' + ic('copy') + esc(t(S.copySum)) + '</button></section>';
    return h;
  }

  function numCard(tag, big, desc, extra) {
    return '<div class="card"><span class="tag">' + esc(tag) + '</span><div class="row2"><span class="big">' + esc(big) + '</span><button type="button" class="mini" data-act="copy" data-v="' + esc(big) + '" aria-label="' + esc(t(S.copied) === 'Copied' ? 'Copy number' : 'Number copy karein') + '">' + ic('copy') + '</button></div><p>' + esc(desc) + '</p>' + (extra || '') + '</div>';
  }

  function renderReport() {
    var en = state.lang === 'en';
    var h = '<section class="pane"><h2>' + esc(t(S.repH)) + '</h2><p class="lead">' + esc(t(S.repLead)) + '</p>';
    h += numCard(en ? 'NCCIA helpline' : 'NCCIA helpline', '1799', en ? 'National Cyber Crime Investigation Agency. Blackmail, misuse of private images, fake profiles and harassment can be reported here.' : 'National Cyber Crime Investigation Agency. Blackmail, nijji tasveeron ka ghalat istemal, jaali profiles aur harassment ki report yahan ho sakti hai.');
    h += '<div class="card"><span class="tag">' + (en ? 'Online complaint' : 'Online shikayat') + '</span><h4 style="font-family:var(--font-mono);font-weight:500;overflow-wrap:anywhere">complaint.nccia.gov.pk</h4><p>' + (en ? 'File a complaint online and attach your screenshots. If the address does not open, check nccia.gov.pk.' : 'Online shikayat darj karein aur screenshots lagayein. Agar address na khule to nccia.gov.pk dekhein.') + '</p><a class="btn ghost" href="https://complaint.nccia.gov.pk" target="_blank" rel="noopener">' + (en ? 'Open the portal' : 'Portal kholein') + '</a></div>';
    h += numCard(en ? 'Police emergency' : 'Police emergency', '15', en ? 'If you are in danger, call now. According to news reports, cybercrime complaints made on 15 have been linked to the NCCIA since October 2026.' : 'Agar aap khatre mein hain to abhi call karein. Khabron ke mutabiq October 2026 se 15 par ki gayi cybercrime shikayat NCCIA se jor di gayi hain.');
    h += '<div class="card"><span class="tag">' + (en ? 'In the app' : 'App ke andar') + '</span><h4>' + (en ? 'Report the account and each post' : 'Account aur har post ki report') + '</h4><p>' + (en ? 'Use the report option inside the app. This can be done today and does not depend on the police report.' : 'App ke andar report ka option istemal karein. Yeh aaj ho sakta hai aur police report par mouqoof nahi.') + '</p></div>';
    h += '<div class="card"><span class="tag">' + (en ? 'Take images down' : 'Tasveerein hatwayein') + '</span><h4>StopNCII.org · Take It Down</h4><p>' + (en ? 'StopNCII.org is for adults and Take It Down is for people under 18. Both work from your own device, and your images stay on it.' : 'StopNCII.org baaligh afraad ke liye hai aur Take It Down 18 se kam umar walon ke liye. Dono aap ke apne device se chalte hain aur tasveerein usi mein rehti hain.') + '</p><div class="row2"><a class="btn ghost" href="https://stopncii.org" target="_blank" rel="noopener">StopNCII.org</a><a class="btn ghost" href="https://takeitdown.ncmec.org" target="_blank" rel="noopener">Take It Down</a></div></div>';
    h += '<h3>' + (en ? 'Questions you can ask when you report' : 'Report karte waqt aap kya pooch sakte hain') + '</h3><div class="card"><ul class="qs">' +
      (en ? ['How will my details and images be handled?', 'Can I bring someone I trust with me?', 'Can my statement be taken by a woman officer?', 'Will I get a complaint number to follow up with?', 'What happens after I file?'] :
            ['Meri maloomat aur tasveeron ke saath kya kiya jaye ga?', 'Kya mere saath koi bharosemand shakhs aa sakta hai?', 'Kya mera bayan koi khatoon afsar le sakti hain?', 'Kya mujhe pairvi ke liye complaint number milega?', 'Shikayat ke baad kya hota hai?']).map(function(q) { return '<li>' + esc(q) + '</li>'; }).join('') + '</ul></div>';
    var script = en ? 'I want to report online blackmail. Someone is threatening to share my private images unless I pay or send more. I have screenshots and I have not deleted anything. My case summary is ready.' : 'Mujhe online blackmail ki shikayat darj karwani hai. Koi meri nijji tasveerein share karne ki dhamki de raha hai jab tak main paisay na dun ya mazeed tasveerein na bhejun. Mere paas screenshots hain aur main ne kuch delete nahi kiya. Case summary bhi tayyar hai.';
    h += '<h3>' + (en ? 'What you can say' : 'Aap kya keh sakte hain') + '</h3><div class="card script"><p>' + esc(script) + '</p><button type="button" class="btn ghost" data-act="copy" data-v="' + esc(script) + '">' + ic('copy') + esc(t(S.copySum) === S.copySum.en ? 'Copy' : 'Copy karein') + '</button></div></section>';
    return h;
  }

  function helpRow(name, desc, num) {
    return '<div class="help"><div><h4>' + esc(name) + '</h4><p>' + esc(desc) + '</p></div><div class="num"><span class="mono">' + esc(num) + '</span><button type="button" class="mini" data-act="copy" data-v="' + esc(num) + '" aria-label="Copy ' + esc(num) + '">' + ic('copy') + '</button></div></div>';
  }

  function renderSupport() {
    var en = state.lang === 'en';
    var h = '<section class="pane"><h2>' + esc(t(S.supH)) + '</h2><p class="lead">' + esc(t(S.supLead)) + '</p><div class="steps">';
    h += helpRow(en ? 'Police emergency' : 'Police emergency', en ? 'If you or someone else is in danger right now.' : 'Agar aap ya koi aur is waqt khatre mein hai.', '15');
    h += helpRow('NCCIA', en ? 'Report blackmail, fake profiles and misuse of images.' : 'Blackmail, jaali profiles aur tasveeron ke ghalat istemal ki report.', '1799');
    h += helpRow('Digital Rights Foundation', en ? 'Cyber harassment helpline: support, legal advice and digital safety guidance.' : 'Cyber harassment helpline: sahaara, qanooni mashwara aur digital hifazat ki rehnumai.', '0800-39393');
    h += helpRow('Umang', en ? 'Mental health support line. Listed as open 24 hours.' : 'Zehni sehat ki madad ki line. 24 ghante khuli likhi gayi hai.', '0311-7786264');
    h += helpRow('Rozan', en ? 'Counselling for emotional distress and abuse.' : 'Zehni pareshani aur zyadti ke liye counselling.', '0304-111-1741');
    h += helpRow('Madadgar', en ? 'National helpline for children and young people.' : 'Bachon aur naujawanon ke liye qaumi helpline.', '1098');
    h += '</div><p class="small">' + (en ? 'Numbers and hours can change. Confirm each one before you rely on it.' : 'Numbers aur auqaat badal sakte hain. Bharosa karne se pehle har ek ki tasdeeq kar lein.') + '</p>';
    var msg = en ? 'I need your help with something serious and private. Someone is threatening me online. I am safe right now, but I do not want to handle it alone. Can we talk today, just the two of us?' : 'Mujhe aap ki madad chahiye, ek nijji aur sanjeeda maamle mein. Koi online mujhe dhamka raha hai. Main abhi mehfooz hoon, lekin yeh akele sambhalna mushkil hai. Kya aaj sirf hum dono baat kar sakte hain?';
    h += '<h3>' + (en ? 'A message to a person you trust' : 'Bharosemand shakhs ke liye paighaam') + '</h3><div class="card script"><p>' + esc(msg) + '</p><button type="button" class="btn ghost" data-act="copy" data-v="' + esc(msg) + '">' + ic('copy') + (en ? 'Copy' : 'Copy karein') + '</button></div>';
    h += '<h3>' + (en ? 'Small things for today' : 'Aaj ke liye chhoti baatein') + '</h3><div class="card"><ul class="qs">' + (en ? ['Drink some water and eat something.', 'After you have saved the evidence, put the phone down for a while. The messages can wait.', 'Sleep when you can. If today is too much, report tomorrow.'] : ['Thora paani piyein aur kuch khayein.', 'Saboot mehfooz karne ke baad kuch der phone rakh dein. Messages intezaar kar sakte hain.', 'Jab ho sake so jayein. Agar aaj bohat zyada hai to kal report karein.']).map(function(q) { return '<li>' + esc(q) + '</li>'; }).join('') + '</ul></div>';
    h += '<div class="card alert"><h4>' + (en ? 'This is a prototype' : 'Yeh ek prototype hai') + '</h4><p>' + (en ? 'FIRST HOUR does not replace the police, a lawyer or a mental health professional.' : 'FIRST HOUR police, wakeel ya zehni sehat ke maahir ka badal nahi.') + '</p></div></section>';
    return h;
  }

  /* ---------------- shell ---------------- */
  var TABS = ['talk', 'act', 'evidence', 'report', 'support'];

  function paintChrome() {
    document.documentElement.lang = state.lang === 'en' ? 'en' : 'ur-Latn';
    $('#privacy').innerHTML = ic('lock') + '<span>' + esc(t(S.privacy)) + '</span>';
    var ex = $('#exitBtn');
    ex.innerHTML = ic('x') + '<span>' + esc(t(S.exit)) + '</span>';
    ex.setAttribute('aria-label', t(S.exitAria));
    $('#nav').innerHTML = TABS.map(function(k) {
      return '<button type="button" data-act="go" data-tab="' + k + '"' + (state.tab === k ? ' aria-current="page"' : '') + '>' + ic(k) + '<span>' + esc(t(S.tabs[k])) + '</span></button>';
    }).join('');
    Array.prototype.forEach.call(document.querySelectorAll('[data-lang]'), function(b) {
      b.setAttribute('aria-pressed', b.getAttribute('data-lang') === state.lang ? 'true' : 'false');
    });
  }

  function paintView(keepScroll) {
    var v = $('#view'), st = keepScroll ? v.scrollTop : 0;
    var fn = {
      talk: renderChat,
      act: renderAct,
      evidence: renderEvidence,
      report: renderReport,
      support: renderSupport
    }[state.tab];
    v.innerHTML = fn();
    if (state.tab === 'evidence') updateSummary();
    if (state.tab === 'talk') {
      scrollMsgs();
      if (state.typing) showTyping(true);
    }
    v.scrollTop = st;
  }

  function go(tab) {
    state.tab = tab;
    paintChrome();
    paintView(false);
    if (tab === 'talk' && !state.started) {
      state.started = true;
      say('start');
    }
  }

  var toastT;
  function toast(msg) {
    var el = $('#toast');
    el.textContent = msg;
    el.hidden = false;
    clearTimeout(toastT);
    toastT = setTimeout(function() { el.hidden = true; }, 1800);
  }

  function fallbackCopy(text) {
    var ta = document.createElement('textarea');
    ta.value = text;
    ta.setAttribute('readonly', '');
    ta.style.cssText = 'position:fixed;opacity:0;top:0;left:0';
    document.body.appendChild(ta);
    ta.select();
    var ok = false;
    try { ok = document.execCommand('copy'); } catch (e) {}
    document.body.removeChild(ta);
    toast(ok ? t(S.copied) : t(S.copyFail));
  }

  function copy(text) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(function() {
        toast(t(S.copied));
      }, function() {
        fallbackCopy(text);
      });
    } else {
      fallbackCopy(text);
    }
  }

  /* quick exit clears everything held in the page */
  function doExit() {
    state.seq++;
    state.typing = false;
    state.msgs = [];
    state.chips = [];
    state.steps = {};
    state.open = {};
    state.ev = {};
    state.form = emptyForm();
    state.started = false;
    state.tab = 'talk';
    $('#view').innerHTML = '';
    $('#cover').hidden = false;
  }

  function doReturn() {
    $('#cover').hidden = true;
    state.form = exampleForm();
    state.ev = { profile: true, threats: true };
    go('talk');
  }

  /* ---------------- events ---------------- */
  document.addEventListener('click', function(e) {
    var lb = e.target.closest('[data-lang]');
    if (lb) {
      state.lang = lb.getAttribute('data-lang');
      paintChrome();
      paintView(true);
      return;
    }
    var el = e.target.closest('[data-act]');
    if (!el) return;
    var a = el.getAttribute('data-act');
    if (a === 'go') go(el.getAttribute('data-tab'));
    else if (a === 'exit') doExit();
    else if (a === 'return') doReturn();
    else if (a === 'chip') {
      var c = state.chips[+el.getAttribute('data-i')];
      if (!c) return;
      if (c.go) {
        go(c.go);
      } else {
        userSays(c.label);
        say(c.to);
      }
    } else if (a === 'done') {
      var id = el.getAttribute('data-id');
      state.steps[id] = !state.steps[id];
      paintView(true);
    } else if (a === 'open') {
      var id2 = el.getAttribute('data-id');
      state.open[id2] = !state.open[id2];
      paintView(true);
    } else if (a === 'copy') copy(el.getAttribute('data-v'));
    else if (a === 'copysum') copy(summaryText());
    else if (a === 'clearform') {
      state.form = emptyForm();
      paintView(true);
    }
  });

  document.addEventListener('submit', function(e) {
    e.preventDefault();
    if (e.target.id === 'composer') {
      var inp = $('#say'), txt = inp.value.trim();
      if (!txt) return;
      inp.value = '';
      userSays({ en: txt, ur: txt });
      say(route(txt));
    }
  });

  document.addEventListener('input', function(e) {
    var f = e.target.getAttribute && e.target.getAttribute('data-f');
    if (f) {
      state.form[f] = e.target.value;
      state.form.example = false;
      updateSummary();
    }
  });

  document.addEventListener('change', function(e) {
    var ev = e.target.getAttribute && e.target.getAttribute('data-ev');
    if (ev) {
      state.ev[ev] = e.target.checked;
      updateSummary();
    }
    var f = e.target.getAttribute && e.target.getAttribute('data-f');
    if (f && e.target.tagName === 'SELECT') {
      state.form[f] = e.target.value;
      state.form.example = false;
      updateSummary();
    }
  });

  var lastEsc = 0;
  document.addEventListener('keydown', function(e) {
    if (e.key === 'Escape') {
      var n = Date.now();
      if (n - lastEsc < 800 && $('#cover').hidden) doExit();
      lastEsc = n;
    }
  });

  /* ---------------- start ---------------- */
  paintChrome();
  go('talk');
})();