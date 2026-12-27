(function() {
    'use strict';

    const STORAGE_KEY = 'kh_sf_state';

    const ETHAN_MODES = ['cap_end', 'speech', 'question_fix'];
    const ALEXIA_MODES = ['strong_verb', 'homophone', 'metaphor'];

    const ETHAN_BANK = [
        // cap_end
        { mode: 'cap_end', original: 'my dog max ran to the park', display: 'My dog Max ran to the park.', accepted: ['My dog Max ran to the park.'], hint: 'Start with a capital M and use a capital M for Max.', hint2: 'Put a full stop at the end.' },
        { mode: 'cap_end', original: 'last tuesday i went to sydney', display: 'Last Tuesday I went to Sydney.', accepted: ['Last Tuesday I went to Sydney.'], hint: 'Use capitals for Last, Tuesday, I, and Sydney.', hint2: 'Add a full stop.' },
        { mode: 'cap_end', original: 'sam and ben are playing soccer', display: 'Sam and Ben are playing soccer.', accepted: ['Sam and Ben are playing soccer.'], hint: 'Capitalise Sam and Ben.', hint2: 'Add a full stop.' },
        { mode: 'cap_end', original: 'we saw a big elephant at the zoo', display: 'We saw a big elephant at the zoo.', accepted: ['We saw a big elephant at the zoo.'], hint: 'Start with a capital W.', hint2: 'Add a full stop.' },
        { mode: 'cap_end', original: 'it is very cold in winter', display: 'It is very cold in winter.', accepted: ['It is very cold in winter.'], hint: 'Start with a capital I.', hint2: 'Add a full stop.' },
        { mode: 'cap_end', original: 'the cat sat on the mat', display: 'The cat sat on the mat.', accepted: ['The cat sat on the mat.'], hint: 'Start with a capital T.', hint2: 'Add a full stop.' },
        { mode: 'cap_end', original: 'i love eating red apples', display: 'I love eating red apples.', accepted: ['I love eating red apples.'], hint: 'Capitalise the word I.', hint2: 'Add a full stop.' },
        { mode: 'cap_end', original: 'on monday we go to the library', display: 'On Monday we go to the library.', accepted: ['On Monday we go to the library.'], hint: 'Capitalise On and Monday.', hint2: 'Add a full stop.' },
        { mode: 'cap_end', original: 'look at that giant plane', display: 'Look at that giant plane!', accepted: ['Look at that giant plane!', 'Look at that giant plane.'], hint: 'Start with a capital L.', hint2: 'Use an exclamation mark or full stop.' },
        { mode: 'cap_end', original: 'can we go to the beach today', display: 'Can we go to the beach today?', accepted: ['Can we go to the beach today?'], hint: 'Start with a capital C.', hint2: 'Use a question mark.' },
        // speech
        { mode: 'speech', original: 'mum said "come inside"', display: 'Mum said, "Come inside."', accepted: ['Mum said, "Come inside."', 'Mum said "Come inside."'], hint: '4-step speech check: (1) Capital at the start, (2) comma after said, (3) capital for the first spoken word.', hint2: '(4) Put the full stop INSIDE the closing speech mark, like "Hello."' },
        { mode: 'speech', original: 'dad yelled "watch out"', display: 'Dad yelled, "Watch out!"', accepted: ['Dad yelled, "Watch out!"', 'Dad yelled "Watch out!"'], hint: 'Capitalise Dad and Watch.', hint2: 'Use an exclamation mark inside the speech marks.' },
        { mode: 'speech', original: 'the teacher asked "who is ready"', display: 'The teacher asked, "Who is ready?"', accepted: ['The teacher asked, "Who is ready?"', 'The teacher asked "Who is ready?"'], hint: 'Capitalise The and Who.', hint2: 'Use a question mark inside the speech marks.' },
        { mode: 'speech', original: 'tom said "i am hungry"', display: 'Tom said, "I am hungry."', accepted: ['Tom said, "I am hungry."', 'Tom said "I am hungry."'], hint: '4-step speech check: (1) Capital at the start, (2) comma after said, (3) capital for the first spoken word.', hint2: '(4) Put the full stop INSIDE the closing speech mark, like "Hello."' },
        { mode: 'speech', original: 'she whispered "be quiet"', display: 'She whispered, "Be quiet."', accepted: ['She whispered, "Be quiet."', 'She whispered "Be quiet."'], hint: '4-step speech check: (1) Capital at the start, (2) comma after whispered, (3) capital for the first spoken word.', hint2: '(4) Don’t forget the full stop INSIDE the closing speech mark, like "Hello."' },
        { mode: 'speech', original: 'the boy shouted "help me"', display: 'The boy shouted, "Help me!"', accepted: ['The boy shouted, "Help me!"', 'The boy shouted "Help me!"'], hint: 'Capitalise The and Help.', hint2: 'Use an exclamation mark.' },
        { mode: 'speech', original: '"it is raining" said amy', display: '"It is raining," said Amy.', accepted: ['"It is raining," said Amy.', '"It is raining" said Amy.'], hint: 'Capitalise It and Amy.', hint2: 'Put a comma or full stop after raining.' },
        { mode: 'speech', original: '"where is my bag" asked leo', display: '"Where is my bag?" asked Leo.', accepted: ['"Where is my bag?" asked Leo.'], hint: 'Capitalise Where and Leo.', hint2: 'Put a question mark inside the speech marks.' },
        { mode: 'speech', original: 'the coach said "run fast"', display: 'The coach said, "Run fast!"', accepted: ['The coach said, "Run fast!"', 'The coach said "Run fast!"'], hint: 'Capitalise The and Run.', hint2: 'Add an exclamation mark.' },
        { mode: 'speech', original: 'grandpa said "sit down"', display: 'Grandpa said, "Sit down."', accepted: ['Grandpa said, "Sit down."', 'Grandpa said "Sit down."'], hint: 'Capitalise Grandpa and Sit.', hint2: 'Add a full stop.' },
        // question_fix
        { mode: 'question_fix', original: 'where did sam put his blue hat', display: 'Where did Sam put his blue hat?', accepted: ['Where did Sam put his blue hat?'], hint: 'Capitalise Where and Sam.', hint2: 'Add a question mark.' },
        { mode: 'question_fix', original: 'when is the party starting', display: 'When is the party starting?', accepted: ['When is the party starting?'], hint: 'Capitalise When.', hint2: 'Add a question mark.' },
        { mode: 'question_fix', original: 'why is the sky blue', display: 'Why is the sky blue?', accepted: ['Why is the sky blue?'], hint: 'Capitalise Why.', hint2: 'Add a question mark.' },
        { mode: 'question_fix', original: 'how many cakes are left', display: 'How many cakes are left?', accepted: ['How many cakes are left?'], hint: 'Capitalise How.', hint2: 'Add a question mark.' },
        { mode: 'question_fix', original: 'who is your best friend', display: 'Who is your best friend?', accepted: ['Who is your best friend?'], hint: 'Capitalise Who.', hint2: 'Add a question mark.' },
        { mode: 'question_fix', original: 'what time do we go home', display: 'What time do we go home?', accepted: ['What time do we go home?'], hint: 'Capitalise What.', hint2: 'Add a question mark.' },
        { mode: 'question_fix', original: 'are you coming to the park', display: 'Are you coming to the park?', accepted: ['Are you coming to the park?'], hint: 'Capitalise Are.', hint2: 'Add a question mark.' },
        { mode: 'question_fix', original: 'is it time for lunch yet', display: 'Is it time for lunch yet?', accepted: ['Is it time for lunch yet?'], hint: 'Capitalise Is.', hint2: 'Add a question mark.' },
        { mode: 'question_fix', original: 'which book do you want', display: 'Which book do you want?', accepted: ['Which book do you want?'], hint: 'Capitalise Which.', hint2: 'Add a question mark.' },
        { mode: 'question_fix', original: 'do you like swimming', display: 'Do you like swimming?', accepted: ['Do you like swimming?'], hint: 'Capitalise Do.', hint2: 'Add a question mark.' }
    ];

    const ALEXIA_BANK = [
        // strong_verb
        { mode: 'strong_verb', original: 'The tired hiker <span class="hl">walked</span> slowly up the steep hill.', display: 'The tired hiker trudged up the steep hill.', rubric: { type: 'verb_upgrade', mustInclude: ['hiker','hill'], mustNotInclude: ['walked'], strongVerbs: ['trudged','plodded','climbed','scrambled','trekked','stumbled','staggered','shuffled','marched','crept','lumbered','strode','dragged','pushed','laboured','labored','hiked','clambered','toiled','struggled'], requireCap: true, requireEndPunct: true }, hint: 'Replace "walked" with a word that shows how hard it was to climb.', hint2: 'Try using a word like "trudged" or "laboured".' },
        { mode: 'strong_verb', original: 'The hungry lion <span class="hl">ate</span> the meat quickly.', display: 'The hungry lion devoured the meat quickly.', rubric: { type: 'verb_upgrade', mustInclude: ['lion','meat'], mustNotInclude: ['ate'], strongVerbs: ['devoured','consumed','bolted','gobbled','wolfed','ravaged','tore','shredded','swallowed','finished'], requireCap: true, requireEndPunct: true }, hint: 'Replace "ate" with a more powerful verb for a lion.', hint2: 'Try "devoured" or "gobbled".' },
        { mode: 'strong_verb', original: 'The small bird <span class="hl">went</span> into the sky.', display: 'The small bird soared into the sky.', rubric: { type: 'verb_upgrade', mustInclude: ['bird','sky'], mustNotInclude: ['went'], strongVerbs: ['soared','darted','flew','ascended','swooped','glided','flapped','launched','dived','plunged'], requireCap: true, requireEndPunct: true }, hint: 'Replace "went" with a word that describes flying.', hint2: 'Try "soared" or "darted".' },
        { mode: 'strong_verb', original: 'The angry man <span class="hl">said</span> the words loudly.', display: 'The angry man bellowed the words loudly.', rubric: { type: 'verb_upgrade', mustInclude: ['man','words'], mustNotInclude: ['said'], strongVerbs: ['bellowed','shouted','roared','exclaimed','yelled','thundered','snarled','hissed','growled','hollered'], requireCap: true, requireEndPunct: true }, hint: 'Replace "said" with a word that shows anger and volume.', hint2: 'Try "bellowed" or "roared".' },
        { mode: 'strong_verb', original: 'The bright sun <span class="hl">shone</span> on the water.', display: 'The bright sun glistened on the water.', rubric: { type: 'verb_upgrade', mustInclude: ['sun','water'], mustNotInclude: ['shone'], strongVerbs: ['glistened','sparkled','shimmered','beamed','radiated','blazed','glared','reflected','dazzled','glowed'], requireCap: true, requireEndPunct: true }, hint: 'Replace "shone" with a more descriptive word for light on water.', hint2: 'Try "glistened" or "sparkled".' },
        { mode: 'strong_verb', original: 'The fast car <span class="hl">moved</span> down the street.', display: 'The fast car zoomed down the street.', rubric: { type: 'verb_upgrade', mustInclude: ['car','street'], mustNotInclude: ['moved'], strongVerbs: ['zoomed','sped','raced','tore','streaked','accelerated','whizzed','barreled','hurtled','dashed'], requireCap: true, requireEndPunct: true }, hint: 'Replace "moved" with a verb that emphasizes speed.', hint2: 'Try "zoomed" or "hurtled".' },
        { mode: 'strong_verb', original: 'The scared child <span class="hl">ran</span> away from the noise.', display: 'The scared child bolted away from the noise.', rubric: { type: 'verb_upgrade', mustInclude: ['child','noise'], mustNotInclude: ['ran'], strongVerbs: ['bolted','fled','scrambled','dashed','scurried','retreated','sprinted','escaped','hurried','rushed'], requireCap: true, requireEndPunct: true }, hint: 'Replace "ran" with a word that shows fear.', hint2: 'Try "bolted" or "fled".' },
        { mode: 'strong_verb', original: 'The heavy rain <span class="hl">fell</span> on the roof.', display: 'The heavy rain hammered on the roof.', rubric: { type: 'verb_upgrade', mustInclude: ['rain','roof'], mustNotInclude: ['fell'], strongVerbs: ['hammered','pounded','lashed','drummed','pelted','battered','slammed','splashed','poured','cascaded'], requireCap: true, requireEndPunct: true }, hint: 'Replace "fell" with a word that sounds like heavy rain.', hint2: 'Try "hammered" or "pelted".' },
        { mode: 'strong_verb', original: 'The sneaky thief <span class="hl">walked</span> through the house.', display: 'The sneaky thief crept through the house.', rubric: { type: 'verb_upgrade', mustInclude: ['thief','house'], mustNotInclude: ['walked'], strongVerbs: ['crept','sneaked','prowled','slunk','tiptoed','glided','stole','lurked','shuffled','slipped'], requireCap: true, requireEndPunct: true }, hint: 'Replace "walked" with a word for moving quietly.', hint2: 'Try "crept" or "prowled".' },
        { mode: 'strong_verb', original: 'The happy girl <span class="hl">laughed</span> at the joke.', display: 'The happy girl chuckled at the joke.', rubric: { type: 'verb_upgrade', mustInclude: ['girl','joke'], mustNotInclude: ['laughed'], strongVerbs: ['chuckled','giggled','cackled','chortled','snickered','tittered','roared','beamed','smiled','grinned'], requireCap: true, requireEndPunct: true }, hint: 'Replace "laughed" with a more specific type of laugh.', hint2: 'Try "giggled" or "chortled".' },
        // homophone
        { mode: 'homophone', original: 'There going to leave they\'re bags over their.', display: 'They\'re going to leave their bags over there.', accepted: ['They\'re going to leave their bags over there.'], hint: 'Check the three types of "there/their/they\'re".', hint2: 'Start with "They are" (They\'re), then use "their" for possession, and "there" for place.' },
        { mode: 'homophone', original: 'I can sea the blue see from hear.', display: 'I can see the blue sea from here.', accepted: ['I can see the blue sea from here.'], hint: 'Check "sea/see" and "hear/here".', hint2: 'You "see" with eyes, the "sea" is water, and "here" is a place.' },
        { mode: 'homophone', original: 'Its a shame the dog lost it\'s bone.', display: 'It\'s a shame the dog lost its bone.', accepted: ['It\'s a shame the dog lost its bone.'], hint: 'Check "its" and "it\'s".', hint2: 'Use "it\'s" for "it is" and "its" for belonging.' },
        { mode: 'homophone', original: 'Your going to love you\'re new bike.', display: 'You\'re going to love your new bike.', accepted: ['You\'re going to love your new bike.'], hint: 'Check "your" and "you\'re".', hint2: 'Use "you\'re" for "you are" and "your" for belonging.' },
        { mode: 'homophone', original: 'The hole family ate the whole cake.', display: 'The whole family ate the whole cake.', accepted: ['The whole family ate the whole cake.'], hint: 'Check "hole" and "whole".', hint2: 'A "hole" is a gap; "whole" means entire.' },
        { mode: 'homophone', original: 'I wood like to find some wood for the fire.', display: 'I would like to find some wood for the fire.', accepted: ['I would like to find some wood for the fire.'], hint: 'Check "wood" and "would".', hint2: 'Use "would" for the verb and "wood" for the material.' },
        { mode: 'homophone', original: 'He knew the new student in class.', display: 'He knew the new student in class.', accepted: ['He knew the new student in class.'], hint: 'Check "knew" and "new".', hint2: 'Use "knew" for knowledge and "new" for something fresh.' },
        { mode: 'homophone', original: 'Wear are you going to where that hat?', display: 'Where are you going to wear that hat?', accepted: ['Where are you going to wear that hat?'], hint: 'Check "wear" and "where".', hint2: 'Use "where" for location and "wear" for clothing.' },
        { mode: 'homophone', original: 'The sun and his son went for a walk.', display: 'The sun and his son went for a walk.', accepted: ['The sun and his son went for a walk.'], hint: 'Check "sun" and "son".', hint2: 'The "sun" is in the sky; a "son" is a child.' },
        { mode: 'homophone', original: 'Eye think I have something in my I.', display: 'I think I have something in my eye.', accepted: ['I think I have something in my eye.'], hint: 'Check "I" and "eye".', hint2: 'Use "I" for yourself and "eye" for the body part.' },
        // metaphor
        { mode: 'metaphor', original: 'The white snow covered the garden.', display: 'The snow was a white blanket over the garden.', rubric: { type: 'metaphor', mustIncludeAny: ['snow','garden'], mustNotInclude: [' like ',' as '], metaphorWords: ['blanket','carpet','quilt','sheet','cloak','coat','sea','ocean','frosting','icing','velvet','silk','pillow','feather','cloud','curtain','gown','robe'], requireCap: true, requireEndPunct: true }, hint: 'Rewrite this using a metaphor (e.g., the snow was a blanket).', hint2: 'Do not use "like" or "as".' },
        { mode: 'metaphor', original: 'The stars were bright in the night sky.', display: 'The stars were diamonds in the night sky.', rubric: { type: 'metaphor', mustIncludeAny: ['stars','sky'], mustNotInclude: [' like ',' as '], metaphorWords: ['diamonds','jewels','gems','pearls','sparks','lanterns','candles','eyes','dots','freckles','dust','glitter','silver'], requireCap: true, requireEndPunct: true }, hint: 'Compare the stars to something else without using "like" or "as".', hint2: 'Think of "diamonds" or "jewels".' },
        { mode: 'metaphor', original: 'The golden sun was hot in the sky.', display: 'The sun was a golden coin in the sky.', rubric: { type: 'metaphor', mustIncludeAny: ['sun','sky'], mustNotInclude: [' like ',' as '], metaphorWords: ['coin','ball','fire','eye','lamp','furnace','oven','wheel','disk','disc','crown','medal'], requireCap: true, requireEndPunct: true }, hint: 'Describe the sun as if it were a different object.', hint2: 'Try "a golden coin" or "a ball of fire".' },
        { mode: 'metaphor', original: 'The green grass was soft.', display: 'The grass was a velvet carpet.', rubric: { type: 'metaphor', mustIncludeAny: ['grass'], mustNotInclude: [' like ',' as '], metaphorWords: ['carpet','velvet','blanket','sea','ocean','rug','bed','cushion','fur','hair','emerald'], requireCap: true, requireEndPunct: true }, hint: 'Use a metaphor to describe the grass.', hint2: 'Try "a velvet carpet".' },
        { mode: 'metaphor', original: 'The blue ocean was very big.', display: 'The ocean was a vast blue mirror.', rubric: { type: 'metaphor', mustIncludeAny: ['ocean','sea'], mustNotInclude: [' like ',' as '], metaphorWords: ['mirror','sheet','glass','desert','monster','beast','heart','highway','road','blanket'], requireCap: true, requireEndPunct: true }, hint: 'Compare the ocean to something else without "like" or "as".', hint2: 'Try "a blue mirror" or "a giant beast".' },
        { mode: 'metaphor', original: 'The tall trees stood still.', display: 'The trees were silent giants.', rubric: { type: 'metaphor', mustIncludeAny: ['trees'], mustNotInclude: [' like ',' as '], metaphorWords: ['giants','soldiers','guards','towers','pillars','fingers','skeletons','umbrellas','canopy'], requireCap: true, requireEndPunct: true }, hint: 'Describe the trees using a metaphor.', hint2: 'Try "silent giants" or "tall soldiers".' },
        { mode: 'metaphor', original: 'The wind was very loud.', display: 'The wind was a howling wolf.', rubric: { type: 'metaphor', mustIncludeAny: ['wind'], mustNotInclude: [' like ',' as '], metaphorWords: ['wolf','beast','monster','ghost','whistle','scream','roar','whisper','song','breath'], requireCap: true, requireEndPunct: true }, hint: 'Give the wind a metaphor.', hint2: 'Try "a howling wolf" or "a screaming ghost".' },
        { mode: 'metaphor', original: 'The clouds were white and fluffy.', display: 'The clouds were cotton candy in the sky.', rubric: { type: 'metaphor', mustIncludeAny: ['clouds'], mustNotInclude: [' like ',' as '], metaphorWords: ['cotton','candy','sheep','pillows','marshmallows','smoke','islands','ships','sails','mountains'], requireCap: true, requireEndPunct: true }, hint: 'Use a metaphor for the clouds.', hint2: 'Try "cotton candy" or "white pillows".' },
        { mode: 'metaphor', original: 'The library was very quiet.', display: 'The library was a tomb.', rubric: { type: 'metaphor', mustIncludeAny: ['library'], mustNotInclude: [' like ',' as '], metaphorWords: ['tomb','sanctuary','forest','ocean','treasure','chest','vault','temple','world'], requireCap: true, requireEndPunct: true }, hint: 'Describe the library\'s silence with a metaphor.', hint2: 'Try "a silent tomb" or "a treasure chest of stories".' },
        { mode: 'metaphor', original: 'The classroom was noisy.', display: 'The classroom was a zoo.', rubric: { type: 'metaphor', mustIncludeAny: ['classroom','class'], mustNotInclude: [' like ',' as '], metaphorWords: ['zoo','beehive','circus','jungle','storm','riot','engine','factory'], requireCap: true, requireEndPunct: true }, hint: 'Use a metaphor for the noise in the classroom.', hint2: 'Try "a noisy zoo" or "a buzzing beehive".' }
    ];

    function mulberry32(a) {
        return function() {
            let t = a += 0x6D2B79F5;
            t = Math.imul(t ^ t >>> 15, t | 1);
            t ^= t + Math.imul(t ^ t >>> 7, t | 61);
            return ((t ^ t >>> 14) >>> 0) / 4294967296;
        };
    }

    function hashString(str) {
        let h = 2166136261 >>> 0;
        for (let i = 0; i < str.length; i++) {
            h = Math.imul(h ^ str.charCodeAt(i), 16777619);
        }
        return h >>> 0;
    }

    function normalize(s) {
        if (!s) return '';
        return s
            .replace(/[\u201C\u201D]/g, '"')
            .replace(/[\u2018\u2019]/g, "'")
            .replace(/[\u2013\u2014]/g, '-')
            .replace(/\s+/g, ' ')
            .replace(/\s+([.,!?])/g, '$1')
            .replace(/"\s+/g, '"')
            .replace(/\s+"/g, '"')
            .trim();
    }

    function grade(q, rawText) {
        const input = normalize(rawText);
        const meta = q.textMeta;
        
        // 1. Exact match in accepted list
        if (meta.accepted.some(a => normalize(a) === input)) return true;

        // 2. Rubric check
        const rubric = meta.rubric;
        if (!rubric) return false;

        const lower = input.toLowerCase();

        // Basic sentence rules
        if (rubric.requireCap && !/^[A-Z"]/.test(input)) return false;
        if (rubric.requireEndPunct && !/[.!?"]$/.test(input)) return false;

        if (rubric.type === 'verb_upgrade') {
            const hasMust = rubric.mustInclude.every(w => lower.includes(w.toLowerCase()));
            const noWeak = rubric.mustNotInclude.every(w => !lower.includes(w.toLowerCase()));
            const hasStrong = rubric.strongVerbs.some(v => lower.includes(v.toLowerCase()));
            return hasMust && noWeak && hasStrong;
        }

        if (rubric.type === 'metaphor') {
            const hasMust = rubric.mustIncludeAny.some(w => lower.includes(w.toLowerCase()));
            const noSimile = rubric.mustNotInclude.every(w => !lower.includes(w.toLowerCase()));
            const hasMetaphor = rubric.metaphorWords.some(v => lower.includes(v.toLowerCase()));
            return hasMust && noSimile && hasMetaphor;
        }

        return false;
    }

    function attachCheck(q) {
        q.check = (f) => {
            if (!f || typeof f.txt !== 'string') return false;
            return grade(q, f.txt);
        };
        return q;
    }

    function getQuestionsForLesson(child, date, variant, count = 4) {
        const seed = hashString(`${child}-${date}-${variant}`);
        const rng = mulberry32(seed);
        const bank = (child.toLowerCase() === 'alexia') ? ALEXIA_BANK : ETHAN_BANK;
        const modes = (child.toLowerCase() === 'alexia') ? ALEXIA_MODES : ETHAN_MODES;
        
        const n = Math.max(3, Math.min(5, count));
        const selected = [];
        const isEthan = child.toLowerCase() === 'ethan';
        const priorityPool = isEthan ? bank.filter(it => it.mode === 'speech' || it.mode === 'cap_end') : [];
        const otherPool = isEthan ? bank.filter(it => it.mode !== 'speech' && it.mode !== 'cap_end') : [...bank];
        const chosen = [];
        const wantPriority = isEthan ? Math.min(2, n, priorityPool.length) : 0;
        for (let i = 0; i < wantPriority; i++) {
            const idx = Math.floor(rng() * priorityPool.length);
            chosen.push(priorityPool.splice(idx, 1)[0]);
        }
        const restPool = [...priorityPool, ...otherPool];
        while (chosen.length < n && restPool.length > 0) {
            const idx = Math.floor(rng() * restPool.length);
            chosen.push(restPool.splice(idx, 1)[0]);
        }
        for (let i = 0; i < chosen.length; i++) {
            const item = chosen[i];
            
            const q = {
                kind: 'text',
                sub: 'sentfix_' + item.mode,
                prompt: `<div class="sf-prompt-text">${item.original}</div>`,
                vis: '',
                answer: { txt: item.display },
                hint: item.hint,
                hint2: item.hint2,
                explain: `Corrected: ${item.display}`,
                textMeta: {
                    id: `sf_${seed}_${i}`,
                    child: child,
                    mode: item.mode,
                    original: item.original,
                    displayAnswer: item.display,
                    accepted: item.accepted || [],
                    rubric: item.rubric || null
                },
                f: { txt: '' }
            };
            attachCheck(q);
            selected.push(q);
        }
        return selected;
    }

    function injectStyles() {
        if (document.getElementById('sf-styles')) return;
        const style = document.createElement('style');
        style.id = 'sf-styles';
        style.textContent = `
            .sf-container { font-family: sans-serif; max-width: 100%; margin: 10px 0; }
            .sf-original-box { background: #f0f4f8; border-left: 4px solid #3498db; padding: 12px; margin-bottom: 15px; border-radius: 4px; font-size: 1.1rem; color: #2c3e50; }
            .sf-original-box .hl { background: #fff3cd; padding: 0 4px; border-bottom: 2px solid #f39c12; font-weight: bold; }
            .sf-input-wrap { position: relative; }
            .sf-input { width: 100%; box-sizing: border-box; padding: 12px; font-size: 1.1rem; border: 2px solid #bdc3c7; border-radius: 8px; resize: none; font-family: inherit; transition: border-color 0.2s; }
            .sf-input:focus { outline: none; border-color: #3498db; }
            .sf-tip { font-size: 0.85rem; color: #7f8c8d; margin-top: 5px; }
            .sf-locked .sf-input { background: #f9f9f9; color: #7f8c8d; cursor: not-allowed; }
        `;
        document.head.appendChild(style);
    }

    function renderStage(q, stageEl, onChange, onEnter) {
        injectStyles();
        stageEl.innerHTML = '';
        const container = document.createElement('div');
        container.className = 'sf-container';

        const origBox = document.createElement('div');
        origBox.className = 'sf-original-box';
        origBox.innerHTML = q.textMeta.original;
        container.appendChild(origBox);

        const inputWrap = document.createElement('div');
        inputWrap.className = 'sf-input-wrap';

        const textarea = document.createElement('textarea');
        textarea.className = 'sf-input';
        textarea.rows = 2;
        textarea.autocomplete = 'off';
        textarea.autocorrect = 'off';
        textarea.autocapitalize = 'off';
        textarea.spellcheck = false;
        textarea.value = q.f.txt || '';
        textarea.placeholder = 'Type the corrected sentence here...';

        textarea.addEventListener('input', () => {
            q.f.txt = textarea.value;
            onChange();
        });

        textarea.addEventListener('keydown', (e) => {
            e.stopPropagation();
            if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault();
                onEnter();
            }
        });

        inputWrap.appendChild(textarea);
        
        const tip = document.createElement('div');
        tip.className = 'sf-tip';
        tip.textContent = 'Press Enter to check.';
        inputWrap.appendChild(tip);

        container.appendChild(inputWrap);
        stageEl.appendChild(container);
        
        setTimeout(() => textarea.focus(), 50);
    }

    function lockStage(stageEl, ok) {
        const container = stageEl.querySelector('.sf-container');
        if (container) {
            container.classList.add('sf-locked');
            const ta = container.querySelector('textarea');
            if (ta) ta.disabled = true;
        }
    }

    window.KidsHubSentenceFix = {
        normalize,
        grade,
        attachCheck,
        getQuestionsForLesson,
        renderStage,
        lockStage
    };
})();
