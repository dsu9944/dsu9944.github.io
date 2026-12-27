(function() {
    'use strict';

    const KidsHubPlanWordProblems = (function() {
        const STORAGE_KEY = 'kids_hub_plan_state';

        function injectStyles() {
            if (document.getElementById('plan-word-problems-styles')) return;
            const style = document.createElement('style');
            style.id = 'plan-word-problems-styles';
            style.textContent = `
                .plan-gate { 
                    background: #f8f9fa; 
                    border: 2px solid #007bff; 
                    padding: 20px; 
                    border-radius: 12px; 
                    margin: 15px 0; 
                    box-shadow: 0 4px 6px rgba(0,0,0,0.05);
                }
                .plan-gate h4 { margin-top: 0; color: #0056b3; font-size: 1.1rem; }
                .plan-opt { 
                    display: block; 
                    width: 100%; 
                    text-align: left; 
                    margin: 10px 0; 
                    padding: 12px 15px; 
                    border: 2px solid #dee2e6; 
                    background: #fff; 
                    cursor: pointer; 
                    border-radius: 8px; 
                    font-size: 1rem;
                    transition: all 0.2s ease;
                    font-family: inherit;
                }
                .plan-opt:hover:not(.plan-wrong) { border-color: #007bff; background: #e7f1ff; }
                .plan-wrong { 
                    background: #f8d7da !important; 
                    color: #721c24; 
                    border-color: #f5c6cb !important; 
                    cursor: not-allowed; 
                    text-decoration: line-through;
                }
                .plan-banner { 
                    background: #d4edda; 
                    color: #155724; 
                    padding: 15px; 
                    border-radius: 10px; 
                    border: 2px solid #c3e6cb; 
                    margin: 15px 0; 
                    font-weight: 600;
                    display: flex;
                    align-items: center;
                }
                .plan-banner-icon { font-size: 1.4rem; margin-right: 10px; }
                .plan-hint { 
                    color: #856404; 
                    background-color: #fff3cd; 
                    border: 1px solid #ffeeba; 
                    padding: 12px; 
                    margin-top: 12px; 
                    border-radius: 6px; 
                    font-size: 0.95rem;
                    line-height: 1.4;
                }
                .plan-missed-note {
                    font-size: 0.85rem;
                    font-weight: normal;
                    display: block;
                    margin-top: 4px;
                    opacity: 0.9;
                }
                .hidden-plan { display: none !important; }
            `;
            document.head.appendChild(style);
        }

        function getSeededRandom(seedStr) {
            let h = 1779033703 ^ seedStr.length;
            for (let i = 0; i < seedStr.length; i++) {
                h = Math.imul(h ^ seedStr.charCodeAt(i), 3432918353);
                h = h << 13 | h >>> 19;
            }
            return function() {
                h = Math.imul(h ^ (h >>> 16), 2246822507);
                h = Math.imul(h ^ (h >>> 13), 3266489909);
                return ((h ^= h >>> 16) >>> 0) / 4294967296;
            };
        }

        const ALEXIA_TEMPLATES = [
            // 1. Money: N items @ $P, $Bill change
            (rng) => {
                let n = Math.floor(rng() * 5) + 3;
                const p = (Math.floor(rng() * 10) + 5) + (rng() > 0.5 ? 0.5 : 0.25);
                const bill = 100;
                /* ST-21: e.g. 7 books at $14.50 = $101.50 cost more than the $100 bill (negative change, untypable). Use fewer books. */
                while (n > 1 && n * p >= bill) n--;
                const total = n * p;
                const change = (bill - total).toFixed(2);
                return {
                    prompt: `Alexia buys ${n} books for $${p.toFixed(2)} each. She pays with a $${bill} bill. How much change does she get?`,
                    layout: `$[[a]]`,
                    fields: [{ id: 'a', len: 6 }],
                    answer: { a: change },
                    dot: true,
                    planStep: {
                        question: 'Step 1: What do we work out first?',
                        choices: [
                            `Multiply ${n} by ${p.toFixed(2)} to find the total cost.`,
                            `Subtract ${p.toFixed(2)} from ${bill}.`,
                            `Add ${n} and ${p.toFixed(2)}.`,
                            `Divide ${bill} by ${n}.`
                        ],
                        answer: 0,
                        hint: `First, find the total cost of the ${n} books by multiplying ${n} by ${p.toFixed(2)}.`,
                        hint2: `After finding the total cost, subtract it from ${bill} to find the change.`
                    }
                };
            },
            // 2. Time: Start + two durations
            (rng) => {
                const h = Math.floor(rng() * 3) + 1;
                const m = Math.floor(rng() * 4) * 10 + 10;
                const d1 = Math.floor(rng() * 20) + 30;
                const d2 = Math.floor(rng() * 15) + 10;
                const totalMins = d1 + d2;
                let endM = m + totalMins;
                let endH = h + Math.floor(endM / 60);
                endM = endM % 60;
                const ans = `${endH}:${endM.toString().padStart(2, '0')}`; /* kept for reference; entry uses two boxes */
                return {
                    prompt: `A movie starts at ${h}:${m.toString().padStart(2, '0')}. It lasts for ${d1} minutes, then there is a ${d2} minute short film. What time does it finish?`,
                    layout: `<span class="tentry">[[h]]<b>:</b>[[m]]</span>`,
                    fields: [{ id: 'h', len: 2 }, { id: 'm', len: 2 }],
                    answer: { h: String(endH), m: endM.toString().padStart(2, '0') },
                    planStep: {
                        question: 'Step 1: What do we work out first?',
                        choices: [
                            `Add ${d1} and ${d2} to find the total duration.`,
                            `Subtract ${d2} from ${d1}.`,
                            `Multiply ${h} by ${d1}.`,
                            `Subtract ${d1} from the start time.`
                        ],
                        answer: 0,
                        hint: `First, add the two durations (${d1} and ${d2}) to see how many minutes pass in total.`,
                        hint2: `Then, add that total number of minutes to the start time ${h}:${m.toString().padStart(2, '0')}.`
                    }
                };
            },
            // 3. Fraction of amount + share
            (rng) => {
                const total = (Math.floor(rng() * 5) + 4) * 12;
                const fraction = 4;
                const givenAway = total / fraction;
                const remaining = total - givenAway;
                const friends = 3;
                const each = remaining / friends;
                return {
                    prompt: `Alexia has ${total} stickers. She gives 1/${fraction} of them to her brother. She shares the rest equally between ${friends} friends. How many does each friend get?`,
                    layout: `[[a]] stickers`,
                    fields: [{ id: 'a', len: 3 }],
                    answer: { a: each.toString() },
                    planStep: {
                        question: 'Step 1: What do we work out first?',
                        choices: [
                            `Find 1/${fraction} of ${total} to see how many she gave away.`,
                            `Divide ${total} by ${friends}.`,
                            `Subtract ${friends} from ${total}.`,
                            `Multiply ${total} by ${fraction}.`
                        ],
                        answer: 0,
                        hint: `First, calculate 1/${fraction} of ${total} by dividing ${total} by ${fraction}.`,
                        hint2: `Subtract that from ${total} to find the remaining stickers, then divide by ${friends}.`
                    }
                };
            },
            // 4. Money: Two different items
            (rng) => {
                const n1 = 2; const p1 = 15.50;
                const n2 = 3; const p2 = 4.00;
                const total = (n1 * p1) + (n2 * p2);
                return {
                    prompt: `Alexia buys ${n1} shirts for $${p1.toFixed(2)} each and ${n2} hats for $${p2.toFixed(2)} each. What is the total cost?`,
                    layout: `$[[a]]`,
                    fields: [{ id: 'a', len: 6 }],
                    answer: { a: total.toFixed(2) },
                    dot: true,
                    planStep: {
                        question: 'Step 1: What do we work out first?',
                        choices: [
                            `Find the cost of the shirts and the cost of the hats separately.`,
                            `Add ${n1} and ${n2}.`,
                            `Add ${p1.toFixed(2)} and ${p2.toFixed(2)}.`,
                            `Multiply ${n1} by ${n2}.`
                        ],
                        answer: 0,
                        hint: `First, find the total for the shirts (${n1} × ${p1.toFixed(2)}) and the total for the hats (${n2} × ${p2.toFixed(2)}).`,
                        hint2: `Finally, add those two totals together.`
                    }
                };
            },
            // 5. Time: Total minus break
            (rng) => {
                const total = 120; const breakTime = 15;
                const sessions = 3;
                const each = (total - breakTime) / sessions;
                return {
                    prompt: `Alexia has ${total} minutes for her hobby. She takes a ${breakTime} minute break. She spends the rest of the time doing ${sessions} equal activities. How long is each activity?`,
                    layout: `[[a]] minutes`,
                    fields: [{ id: 'a', len: 3 }],
                    answer: { a: each.toString() },
                    planStep: {
                        question: 'Step 1: What do we work out first?',
                        choices: [
                            `Subtract the ${breakTime} minute break from the ${total} minutes.`,
                            `Divide ${total} by ${sessions}.`,
                            `Add ${total} and ${breakTime}.`,
                            `Multiply ${breakTime} by ${sessions}.`
                        ],
                        answer: 0,
                        hint: `First, subtract the ${breakTime} minute break from the total ${total} minutes to find the active time.`,
                        hint2: `Then, divide that active time by ${sessions}.`
                    }
                };
            },
            // 6. Savings
            (rng) => {
                const weekly = 12; const weeks = 5; const cost = 45;
                const left = (weekly * weeks) - cost;
                return {
                    prompt: `Alexia saves $${weekly} every week for ${weeks} weeks. She then buys a game for $${cost}. How much money does she have left?`,
                    layout: `$[[a]]`,
                    fields: [{ id: 'a', len: 4 }],
                    answer: { a: left.toString() },
                    planStep: {
                        question: 'Step 1: What do we work out first?',
                        choices: [
                            `Multiply $${weekly} by ${weeks} to find the total savings.`,
                            `Subtract $${cost} from $${weekly}.`,
                            `Add ${weeks} and ${cost}.`,
                            `Divide $${cost} by ${weeks}.`
                        ],
                        answer: 0,
                        hint: `First, find out how much she saved in total by multiplying ${weekly} by ${weeks}.`,
                        hint2: `Then, subtract the $${cost} she spent from that total.`
                    }
                };
            },
            // 7. Capacity
            (rng) => {
                const n = 8; const ml = 250;
                const totalL = (n * ml) / 1000;
                return {
                    prompt: `Alexia has ${n} bottles of water. Each bottle holds ${ml}ml. How many Litres of water does she have in total?`,
                    layout: `[[a]] Litres`,
                    fields: [{ id: 'a', len: 3 }],
                    answer: { a: totalL.toString() },
                    planStep: {
                        question: 'Step 1: What do we work out first?',
                        choices: [
                            `Multiply ${n} by ${ml} to find the total millilitres.`,
                            `Divide ${ml} by ${n}.`,
                            `Add ${n} and ${ml}.`,
                            `Subtract ${ml} from 1000.`
                        ],
                        answer: 0,
                        hint: `First, find the total volume in millilitres by multiplying ${n} by ${ml}.`,
                        hint2: `Then, convert the total millilitres to Litres by dividing by 1000.`
                    }
                };
            },
            // 8. Mass
            (rng) => {
                const bags = 5; const kg = 2; const usedG = 500;
                const leftG = (bags * kg * 1000) - usedG;
                return {
                    prompt: `Alexia has ${bags} bags of flour, each weighing ${kg}kg. She uses ${usedG}g for a cake. How many grams of flour are left?`,
                    layout: `[[a]]g`,
                    fields: [{ id: 'a', len: 5 }],
                    answer: { a: leftG.toString() },
                    planStep: {
                        question: 'Step 1: What do we work out first?',
                        choices: [
                            `Find the total mass in grams (${bags} × ${kg}kg × 1000).`,
                            `Subtract ${usedG} from ${kg}.`,
                            `Add ${bags} and ${usedG}.`,
                            `Divide ${usedG} by ${bags}.`
                        ],
                        answer: 0,
                        hint: `First, find the total mass of the ${bags} bags in grams. (Remember 1kg = 1000g).`,
                        hint2: `Then, subtract the ${usedG}g she used from that total.`
                    }
                };
            },
            // 9. Area subtraction
            (rng) => {
                const l = 10; const w = 8; const small = 15;
                const area = (l * w) - small;
                return {
                    prompt: `A rectangular garden is ${l}m long and ${w}m wide. A small shed takes up ${small} square metres. What is the remaining area of the garden?`,
                    layout: `[[a]] sq m`,
                    fields: [{ id: 'a', len: 4 }],
                    answer: { a: area.toString() },
                    planStep: {
                        question: 'Step 1: What do we work out first?',
                        choices: [
                            `Multiply ${l} by ${w} to find the total area.`,
                            `Add ${l} and ${w}.`,
                            `Subtract ${small} from ${l}.`,
                            `Multiply ${l} by 2 and ${w} by 2.`
                        ],
                        answer: 0,
                        hint: `First, find the total area of the garden by multiplying the length (${l}) by the width (${w}).`,
                        hint2: `Then, subtract the shed's area (${small}) from the total area.`
                    }
                };
            },
            // 10. Perimeter doubling
            (rng) => {
                const l = 12; const w = 5;
                const perim = (l + w) * 2;
                const total = perim * 2;
                return {
                    prompt: `Alexia runs around a rectangular field that is ${l}m long and ${w}m wide. She runs around it twice. How far does she run in total?`,
                    layout: `[[a]]m`,
                    fields: [{ id: 'a', len: 4 }],
                    answer: { a: total.toString() },
                    planStep: {
                        question: 'Step 1: What do we work out first?',
                        choices: [
                            `Find the perimeter of the field ((${l} + ${w}) × 2).`,
                            `Multiply ${l} by ${w}.`,
                            `Add ${l}, ${w}, and 2.`,
                            `Divide ${l} by 2.`
                        ],
                        answer: 0,
                        hint: `First, find the perimeter (the distance around the field once) by adding ${l} and ${w} and then doubling it.`,
                        hint2: `Since she runs around it twice, multiply that perimeter by 2.`
                    }
                };
            },
            // 11. Sharing with remainder
            (rng) => {
                const total = 50; const kept = 2; const friends = 8;
                const each = (total - kept) / friends;
                return {
                    prompt: `Alexia has ${total} sweets. She keeps ${kept} for herself and shares the rest equally among ${friends} friends. How many sweets does each friend get?`,
                    layout: `[[a]] sweets`,
                    fields: [{ id: 'a', len: 3 }],
                    answer: { a: each.toString() },
                    planStep: {
                        question: 'Step 1: What do we work out first?',
                        choices: [
                            `Subtract the ${kept} sweets she kept from the total ${total}.`,
                            `Divide ${total} by ${friends}.`,
                            `Add ${total} and ${kept}.`,
                            `Multiply ${friends} by ${kept}.`
                        ],
                        answer: 0,
                        hint: `First, subtract the ${kept} sweets Alexia kept to find out how many are left to share.`,
                        hint2: `Then, divide that number by the ${friends} friends.`
                    }
                };
            },
            // 12. Temperature
            (rng) => {
                const start = 15; const rise = 8; const fall = 5;
                const final = start + rise - fall;
                return {
                    prompt: `The temperature was ${start}°C in the morning. It rose by ${rise}°C by noon, then fell by ${fall}°C by evening. What was the final temperature?`,
                    layout: `[[a]]°C`,
                    fields: [{ id: 'a', len: 3 }],
                    answer: { a: final.toString() },
                    planStep: {
                        question: 'Step 1: What do we work out first?',
                        choices: [
                            `Add the rise of ${rise}°C to the starting ${start}°C.`,
                            `Subtract ${fall} from ${rise}.`,
                            `Add ${start}, ${rise}, and ${fall}.`,
                            `Subtract ${rise} from ${start}.`
                        ],
                        answer: 0,
                        hint: `First, find the temperature at noon by adding the ${rise}°C rise to the starting ${start}°C.`,
                        hint2: `Then, subtract the ${fall}°C fall from that noon temperature.`
                    }
                };
            },
            // 13. Distance conversion
            (rng) => {
                const d1 = 1.5; const d2 = 0.8;
                const totalM = (d1 + d2) * 1000;
                return {
                    prompt: `Alexia walks ${d1}km to the park and then another ${d2}km to the shops. How many metres did she walk in total?`,
                    layout: `[[a]]m`,
                    fields: [{ id: 'a', len: 5 }],
                    answer: { a: totalM.toString() },
                    planStep: {
                        question: 'Step 1: What do we work out first?',
                        choices: [
                            `Add ${d1} and ${d2} to find the total distance in km.`,
                            `Multiply ${d1} by 1000.`,
                            `Subtract ${d2} from ${d1}.`,
                            `Divide 1000 by ${d1}.`
                        ],
                        answer: 0,
                        hint: `First, add the two distances (${d1}km and ${d2}km) to find the total distance in kilometres.`,
                        hint2: `Then, multiply that total by 1000 to convert it into metres.`
                    }
                };
            },
            // 14. Multi-step addition/multiplication
            (rng) => {
                const a = 12; const b = 8; const c = 3;
                const total = (a + b) * c;
                return {
                    prompt: `Alexia has ${a} red pens and ${b} blue pens. She buys ${c} times as many pens as she already has. How many new pens does she buy?`,
                    layout: `[[a]] pens`,
                    fields: [{ id: 'a', len: 4 }],
                    answer: { a: total.toString() },
                    planStep: {
                        question: 'Step 1: What do we work out first?',
                        choices: [
                            `Add ${a} and ${b} to find the total number of pens she has now.`,
                            `Multiply ${a} by ${c}.`,
                            `Subtract ${b} from ${a}.`,
                            `Divide ${a} by ${c}.`
                        ],
                        answer: 0,
                        hint: `First, find the total number of pens Alexia currently has by adding ${a} and ${b}.`,
                        hint2: `Then, multiply that total by ${c} to find how many new pens she buys.`
                    }
                };
            },
            // 15. Fraction of amount + addition
            (rng) => {
                const total = 30; const frac = 3; const extra = 10;
                const ans = (total / frac) + extra;
                return {
                    prompt: `Alexia has ${total} coins. She puts 1/${frac} of them in her piggy bank and then adds ${extra} more coins to the bank. How many coins are in the bank?`,
                    layout: `[[a]] coins`,
                    fields: [{ id: 'a', len: 3 }],
                    answer: { a: ans.toString() },
                    planStep: {
                        question: 'Step 1: What do we work out first?',
                        choices: [
                            `Find 1/${frac} of ${total} to see how many coins she first put in.`,
                            `Add ${total} and ${extra}.`,
                            `Subtract ${extra} from ${total}.`,
                            `Multiply ${total} by ${frac}.`
                        ],
                        answer: 0,
                        hint: `First, calculate 1/${frac} of ${total} by dividing ${total} by ${frac}.`,
                        hint2: `Then, add the ${extra} extra coins to that amount.`
                    }
                };
            },
            // 16. Money: Total minus multiple items
            (rng) => {
                const start = 50; const n = 4; const p = 5.50;
                const left = start - (n * p);
                return {
                    prompt: `Alexia has $${start}. She buys ${n} notebooks for $${p.toFixed(2)} each. How much money does she have left?`,
                    layout: `$[[a]]`,
                    fields: [{ id: 'a', len: 5 }],
                    answer: { a: left.toFixed(2) },
                    dot: true,
                    planStep: {
                        question: 'Step 1: What do we work out first?',
                        choices: [
                            `Multiply ${n} by $${p.toFixed(2)} to find the total cost of notebooks.`,
                            `Subtract $${p.toFixed(2)} from $${start}.`,
                            `Add ${n} and $${start}.`,
                            `Divide $${start} by ${n}.`
                        ],
                        answer: 0,
                        hint: `First, find the total cost of the ${n} notebooks by multiplying ${n} by ${p.toFixed(2)}.`,
                        hint2: `Then, subtract that total from her starting $${start}.`
                    }
                };
            },
            // 17. Time: Duration subtraction
            (rng) => {
                const total = 90; const part1 = 40; const part2 = 25;
                const part3 = total - part1 - part2;
                return {
                    prompt: `A sports practice lasts ${total} minutes. They spend ${part1} minutes on drills and ${part2} minutes on a game. How many minutes are left for stretching?`,
                    layout: `[[a]] minutes`,
                    fields: [{ id: 'a', len: 3 }],
                    answer: { a: part3.toString() },
                    planStep: {
                        question: 'Step 1: What do we work out first?',
                        choices: [
                            `Add ${part1} and ${part2} to find the total time used so far.`,
                            `Subtract ${part2} from ${part1}.`,
                            `Multiply ${total} by 2.`,
                            `Divide ${total} by 3.`
                        ],
                        answer: 0,
                        hint: `First, add the time spent on drills (${part1}) and the game (${part2}) to see the total time used.`,
                        hint2: `Then, subtract that total from the overall ${total} minutes.`
                    }
                };
            },
            // 18. Money: Sharing total
            (rng) => {
                const n1 = 10; const n2 = 20; const people = 5;
                const each = (n1 + n2) / people;
                return {
                    prompt: `Alexia finds $${n1} and her friend finds $${n2}. They put the money together and share it equally between ${people} people. How much does each person get?`,
                    layout: `$[[a]]`,
                    fields: [{ id: 'a', len: 3 }],
                    answer: { a: each.toString() },
                    planStep: {
                        question: 'Step 1: What do we work out first?',
                        choices: [
                            `Add $${n1} and $${n2} to find the total amount of money.`,
                            `Divide $${n2} by ${people}.`,
                            `Subtract $${n1} from $${n2}.`,
                            `Multiply ${n1} by ${people}.`
                        ],
                        answer: 0,
                        hint: `First, find the total amount of money by adding ${n1} and ${n2}.`,
                        hint2: `Then, divide that total by the ${people} people.`
                    }
                };
            },
            // 19. Percentage discount (25% off, includes .50 cents practice)
            (rng) => {
                const bases = [44, 60, 78, 84];
                const base = bases[Math.floor(rng() * bases.length)];
                const pc = 25;
                const sale = base - (base * pc / 100);
                const saleStr = Number.isInteger(sale) ? sale.toString() : sale.toFixed(2);
                return {
                    prompt: `A scooter costs $${base}, and it is on sale for ${pc}% off. What is the sale price?`,
                    layout: `$[[a]]`,
                    fields: [{ id: 'a', len: 6 }],
                    answer: { a: saleStr },
                    planStep: {
                        question: 'Step 1: What do we work out first?',
                        choices: [
                            `Find ${pc}% of $${base} (halve it, then halve again) to get the discount.`,
                            `Subtract ${pc} directly from $${base}.`,
                            `Add $${pc} to $${base}.`,
                            `Divide $${base} by 2 and stop.`
                        ],
                        answer: 0,
                        hint: `Step 1: Find 25% of $${base} by halving $${base}, then halving again.`,
                        hint2: `Step 2: Subtract that exact discount (keep any .50 cents!) from $${base}.`
                    }
                };
            },
            // 20. Percentage discount (20% off + buying an extra item)
            (rng) => {
                const bases = [50, 60, 80, 100];
                const base = bases[Math.floor(rng() * bases.length)];
                const pc = 20;
                const extra = 8;
                const total = (base - (base * pc / 100)) + extra;
                return {
                    prompt: `A jacket costs $${base}, and it is on sale for ${pc}% off. Alexia buys the jacket on sale plus a $${extra} scarf. How much does she pay altogether?`,
                    layout: `$[[a]]`,
                    fields: [{ id: 'a', len: 5 }],
                    answer: { a: total.toString() },
                    planStep: {
                        question: 'Step 1: What do we work out first?',
                        choices: [
                            `Find ${pc}% of $${base} (find 10% then double it) and subtract it from $${base}.`,
                            `Subtract ${pc} from $${base} and add $${extra}.`,
                            `Add $${base} and $${extra} and divide by ${pc}.`,
                            `Multiply $${base} by $${extra}.`
                        ],
                        answer: 0,
                        hint: `Step 1: Find 10% of $${base} ($${base} ÷ 10), double it for 20%, and take that off $${base}.`,
                        hint2: `Step 2: Add the $${extra} scarf to the sale price of the jacket.`
                    }
                };
            }
        ];

        const ETHAN_TEMPLATES = [
            // 1. Money: 2 items, change from $20
            (rng) => {
                const a = 5; const b = 8; const bill = 20;
                const change = bill - (a + b);
                return {
                    prompt: `Ethan buys a toy for $${a} and a snack for $${b}. He pays with a $${bill} bill. How much change does he get?`,
                    layout: `$[[a]]`,
                    fields: [{ id: 'a', len: 3 }],
                    answer: { a: change.toString() },
                    planStep: {
                        question: 'Step 1: What do we work out first?',
                        choices: [
                            `Add ${a} and ${b} to find the total spent.`,
                            `Subtract ${a} from ${bill}.`,
                            `Multiply ${a} and ${b}.`
                        ],
                        answer: 0,
                        hint: `First, add ${a} and ${b} to see how much Ethan spent in total.`,
                        hint2: `Then, subtract that total from ${bill} to find the change.`
                    }
                };
            },
            // 2. Time: 2 activities, left in 60
            (rng) => {
                const a = 20; const b = 15;
                const left = 60 - (a + b);
                return {
                    prompt: `Ethan spends ${a} minutes reading and ${b} minutes drawing. How many minutes are left in one hour (60 minutes)?`,
                    layout: `[[a]] minutes`,
                    fields: [{ id: 'a', len: 3 }],
                    answer: { a: left.toString() },
                    planStep: {
                        question: 'Step 1: What do we work out first?',
                        choices: [
                            `Add ${a} and ${b} to find the total time used.`,
                            `Subtract ${b} from ${a}.`,
                            `Multiply ${a} by 60.`
                        ],
                        answer: 0,
                        hint: `First, add ${a} and ${b} to find the total minutes Ethan has already used.`,
                        hint2: `Then, subtract that total from 60.`
                    }
                };
            },
            // 3. Groups: Packs, give away
            (rng) => {
                const packs = 3; const per = 10; const give = 5;
                const left = (packs * per) - give;
                return {
                    prompt: `Ethan has ${packs} packs of stickers. Each pack has ${per} stickers. He gives ${give} stickers to a friend. How many does he have left?`,
                    layout: `[[a]] stickers`,
                    fields: [{ id: 'a', len: 3 }],
                    answer: { a: left.toString() },
                    planStep: {
                        question: 'Step 1: What do we work out first?',
                        choices: [
                            `Multiply ${packs} by ${per} to find the total stickers.`,
                            `Subtract ${give} from ${per}.`,
                            `Add ${packs} and ${give}.`
                        ],
                        answer: 0,
                        hint: `First, multiply ${packs} by ${per} to find out how many stickers Ethan has in total.`,
                        hint2: `Then, subtract the ${give} stickers he gave away.`
                    }
                };
            },
            // 4. Groups: Boxes, add more
            (rng) => {
                const boxes = 4; const per = 5; const add = 12;
                const total = (boxes * per) + add;
                return {
                    prompt: `Ethan has ${boxes} boxes of crayons with ${per} in each. He finds ${add} more loose crayons. How many crayons does he have in total?`,
                    layout: `[[a]] crayons`,
                    fields: [{ id: 'a', len: 3 }],
                    answer: { a: total.toString() },
                    planStep: {
                        question: 'Step 1: What do we work out first?',
                        choices: [
                            `Multiply ${boxes} by ${per} to find the crayons in boxes.`,
                            `Add ${per} and ${add}.`,
                            `Subtract ${boxes} from ${add}.`
                        ],
                        answer: 0,
                        hint: `First, multiply ${boxes} by ${per} to find how many crayons are in the boxes.`,
                        hint2: `Then, add the ${add} loose crayons to that number.`
                    }
                };
            },
            // 5. Money: 2 items, change from $50
            (rng) => {
                const a = 15; const b = 10; const bill = 50;
                const change = bill - (a + b);
                return {
                    prompt: `Ethan buys a shirt for $${a} and a cap for $${b}. He pays with a $${bill} bill. How much change does he get?`,
                    layout: `$[[a]]`,
                    fields: [{ id: 'a', len: 3 }],
                    answer: { a: change.toString() },
                    planStep: {
                        question: 'Step 1: What do we work out first?',
                        choices: [
                            `Add ${a} and ${b} to find the total cost.`,
                            `Subtract ${a} from ${bill}.`,
                            `Multiply ${a} and ${b}.`
                        ],
                        answer: 0,
                        hint: `First, add ${a} and ${b} to find the total cost of the shirt and cap.`,
                        hint2: `Then, subtract that total from ${bill}.`
                    }
                };
            },
            // 6. Sharing: Total, give to two people
            (rng) => {
                const total = 20; const p1 = 5; const p2 = 3;
                const left = total - p1 - p2;
                return {
                    prompt: `Ethan has ${total} apples. He gives ${p1} to his friend and ${p2} to his sister. How many apples does he have left?`,
                    layout: `[[a]] apples`,
                    fields: [{ id: 'a', len: 3 }],
                    answer: { a: left.toString() },
                    planStep: {
                        question: 'Step 1: What do we work out first?',
                        choices: [
                            `Add ${p1} and ${p2} to find the total apples given away.`,
                            `Subtract ${p2} from ${p1}.`,
                            `Multiply ${total} by 2.`
                        ],
                        answer: 0,
                        hint: `First, add ${p1} and ${p2} to see how many apples Ethan gave away in total.`,
                        hint2: `Then, subtract that total from ${total}.`
                    }
                };
            },
            // 7. Addition: 3 groups
            (rng) => {
                const r = 12; const b = 8; const g = 5;
                const total = r + b + g;
                return {
                    prompt: `Ethan has ${r} red blocks, ${b} blue blocks, and ${g} green blocks. How many blocks does he have in total?`,
                    layout: `[[a]] blocks`,
                    fields: [{ id: 'a', len: 3 }],
                    answer: { a: total.toString() },
                    planStep: {
                        question: 'Step 1: What do we work out first?',
                        choices: [
                            `Add two of the numbers together first (like ${r} + ${b}).`,
                            `Subtract ${g} from ${r}.`,
                            `Multiply ${r} and ${b}.`
                        ],
                        answer: 0,
                        hint: `First, add ${r} and ${b} together.`,
                        hint2: `Then, add the ${g} green blocks to that result.`
                    }
                };
            },
            // 8. Subtraction: Total, lose two amounts
            (rng) => {
                const total = 30; const lose1 = 10; const lose2 = 5;
                const left = total - lose1 - lose2;
                return {
                    prompt: `Ethan has ${total} marbles. He loses ${lose1} in the morning and ${lose2} in the afternoon. How many marbles does he have left?`,
                    layout: `[[a]] marbles`,
                    fields: [{ id: 'a', len: 3 }],
                    answer: { a: left.toString() },
                    planStep: {
                        question: 'Step 1: What do we work out first?',
                        choices: [
                            `Add ${lose1} and ${lose2} to find the total lost.`,
                            `Subtract ${lose2} from ${lose1}.`,
                            `Multiply ${total} by 2.`
                        ],
                        answer: 0,
                        hint: `First, add ${lose1} and ${lose2} to find the total number of marbles lost.`,
                        hint2: `Then, subtract that total from ${total}.`
                    }
                };
            },
            // 9. Money: 2 of one, 1 of another
            (rng) => {
                const n = 2; const p1 = 6; const p2 = 10;
                const total = (n * p1) + p2;
                return {
                    prompt: `Ethan buys ${n} toy cars for $${p1} each and a book for $${p2}. What is the total cost?`,
                    layout: `$[[a]]`,
                    fields: [{ id: 'a', len: 3 }],
                    answer: { a: total.toString() },
                    planStep: {
                        question: 'Step 1: What do we work out first?',
                        choices: [
                            `Multiply ${n} by $${p1} to find the cost of the cars.`,
                            `Add $${p1} and $${p2}.`,
                            `Subtract $${p1} from $${p2}.`
                        ],
                        answer: 0,
                        hint: `First, find the cost of the ${n} cars by multiplying ${n} by ${p1}.`,
                        hint2: `Then, add the $${p2} for the book to that total.`
                    }
                };
            },
            // 10. Time: Start, play, play
            (rng) => {
                const start = 2; const m1 = 20; const m2 = 15;
                const totalM = m1 + m2;
                return {
                    prompt: `Ethan starts playing at ${start} o'clock. He plays soccer for ${m1} minutes and then runs for ${m2} minutes. How many minutes did he play in total?`,
                    layout: `[[a]] minutes`,
                    fields: [{ id: 'a', len: 3 }],
                    answer: { a: totalM.toString() },
                    planStep: {
                        question: 'Step 1: What do we work out first?',
                        choices: [
                            `Add ${m1} and ${m2} to find the total time.`,
                            `Subtract ${m2} from ${m1}.`,
                            `Multiply ${start} by ${m1}.`
                        ],
                        answer: 0,
                        hint: `First, add the two play times (${m1} and ${m2}) together.`,
                        hint2: `The start time of ${start} o'clock doesn't change the total minutes played!`
                    }
                };
            },
            // 11. Groups: 2 groups of A, 3 groups of B
            (rng) => {
                const n1 = 2; const p1 = 5; const n2 = 3; const p2 = 4;
                const total = (n1 * p1) + (n2 * p2);
                return {
                    prompt: `Ethan has ${n1} bags with ${p1} nuts in each, and ${n2} bags with ${p2} nuts in each. How many nuts does he have in total?`,
                    layout: `[[a]] nuts`,
                    fields: [{ id: 'a', len: 3 }],
                    answer: { a: total.toString() },
                    planStep: {
                        question: 'Step 1: What do we work out first?',
                        choices: [
                            `Find the total nuts in each type of bag separately.`,
                            `Add ${n1} and ${n2}.`,
                            `Add ${p1} and ${p2}.`
                        ],
                        answer: 0,
                        hint: `First, find the total for the first bags (${n1} × ${p1}) and the second bags (${n2} × ${p2}).`,
                        hint2: `Then, add those two totals together.`
                    }
                };
            },
            // 12. Measurement: Add
            (rng) => {
                const a = 45; const b = 30;
                const total = a + b;
                return {
                    prompt: `Ethan has a piece of string ${a}cm long. He ties it to another piece that is ${b}cm long. How long is the string now?`,
                    layout: `[[a]]cm`,
                    fields: [{ id: 'a', len: 3 }],
                    answer: { a: total.toString() },
                    planStep: {
                        question: 'Step 1: What do we work out first?',
                        choices: [
                            `Add ${a} and ${b} to find the total length.`,
                            `Subtract ${b} from ${a}.`,
                            `Multiply ${a} by 2.`
                        ],
                        answer: 0,
                        hint: `First, add the two lengths (${a} and ${b}) together.`,
                        hint2: `This will give you the total length of the string.`
                    }
                };
            },
            // 13. Measurement: Cut
            (rng) => {
                const total = 100; const cut1 = 20; const cut2 = 30;
                const left = total - cut1 - cut2;
                return {
                    prompt: `Ethan has a ${total}cm ribbon. He cuts off ${cut1}cm and then another ${cut2}cm. How much ribbon is left?`,
                    layout: `[[a]]cm`,
                    fields: [{ id: 'a', len: 3 }],
                    answer: { a: left.toString() },
                    planStep: {
                        question: 'Step 1: What do we work out first?',
                        choices: [
                            `Add ${cut1} and ${cut2} to find the total cut off.`,
                            `Subtract ${cut2} from ${cut1}.`,
                            `Multiply ${total} by 2.`
                        ],
                        answer: 0,
                        hint: `First, add the two pieces that were cut off (${cut1} and ${cut2}).`,
                        hint2: `Then, subtract that total from the original ${total}cm.`
                    }
                };
            },
            // 14. Savings: Daily
            (rng) => {
                const daily = 2; const days = 5; const extra = 10;
                const total = (daily * days) + extra;
                return {
                    prompt: `Ethan saves $${daily} every day for ${days} days. His dad gives him an extra $${extra}. How much does he have now?`,
                    layout: `$[[a]]`,
                    fields: [{ id: 'a', len: 3 }],
                    answer: { a: total.toString() },
                    planStep: {
                        question: 'Step 1: What do we work out first?',
                        choices: [
                            `Multiply $${daily} by ${days} to find the savings.`,
                            `Add ${days} and ${extra}.`,
                            `Subtract $${daily} from $${extra}.`
                        ],
                        answer: 0,
                        hint: `First, find out how much Ethan saved in ${days} days by multiplying ${daily} by ${days}.`,
                        hint2: `Then, add the extra $${extra} to that amount.`
                    }
                };
            },
            // 15. Simple sharing
            (rng) => {
                const total = 12; const friends = 2;
                const each = total / friends;
                const left = total - each;
                return {
                    prompt: `Ethan has ${total} stickers. He gives half to his friend. How many stickers does he have left?`,
                    layout: `[[a]] stickers`,
                    fields: [{ id: 'a', len: 3 }],
                    answer: { a: left.toString() },
                    planStep: {
                        question: 'Step 1: What do we work out first?',
                        choices: [
                            `Divide ${total} by 2 to find half.`,
                            `Subtract 2 from ${total}.`,
                            `Multiply ${total} by 2.`
                        ],
                        answer: 0,
                        hint: `First, find half of ${total} by dividing it by 2.`,
                        hint2: `Since he gave half away, the amount left is the same as the amount he gave!`
                    }
                };
            }
        ];

        function shufflePlanStep(ps, rng) {
            if (!ps || !Array.isArray(ps.choices) || ps.choices.length < 2) return ps;
            const indexed = ps.choices.map((c, i) => ({ c, ok: i === ps.answer }));
            for (let i = indexed.length - 1; i > 0; i--) {
                const j = Math.floor(rng() * (i + 1));
                const tmp = indexed[i]; indexed[i] = indexed[j]; indexed[j] = tmp;
            }
            return Object.assign({}, ps, {
                choices: indexed.map(x => x.c),
                answer: indexed.findIndex(x => x.ok)
            });
        }

        /* Older saved lessons / banked reviews stored clock-time answers as one box "h:mm",
           but the keypad has no ':' key. Convert them to the hour : minute two-box entry. */
        function normalizeTimeEntry(q) {
            if (!q || !q.answer || !Array.isArray(q.fields) || q.fields.length !== 1 || q.fields[0].id !== 'a') return q;
            const a = String(q.answer.a == null ? '' : q.answer.a).trim();
            const m = a.match(/^(\d{1,2}):(\d{2})$/);
            if (!m || String(q.layout || '').trim() !== '[[a]]') return q;
            q.fields = [{ id: 'h', len: 2 }, { id: 'm', len: 2 }];
            q.answer = { h: m[1], m: m[2] };
            q.layout = '<span class="tentry">[[h]]<b>:</b>[[m]]</span>';
            return q;
        }

        function getQuestionsForLesson(child, date, variant, count = 3) {
            const seedStr = `${child}-${date}-${variant}`;
            const rng = getSeededRandom(seedStr);
            const templates = (String(child || '').toLowerCase() === 'alexia') ? ALEXIA_TEMPLATES : ETHAN_TEMPLATES;
            const questions = [];
            const usedIndices = new Set();

            while (questions.length < count && usedIndices.size < templates.length) {
                const idx = Math.floor(rng() * templates.length);
                if (!usedIndices.has(idx)) {
                    usedIndices.add(idx);
                    const q = templates[idx](rng);
                    q.id = `plan-${child}-${idx}-${date}`;
                    q.kind = 'entry';
                    q.sub = q.sub || 'plan_2step';
                    q.vis = q.vis || '';
                    if (q.planStep) q.planStep = shufflePlanStep(q.planStep, rng);
                    if (!q.hint && q.planStep) q.hint = q.planStep.hint;
                    if (!q.hint2 && q.planStep) q.hint2 = q.planStep.hint2 || '';
                    if (!q.explain && q.planStep) {
                        const ansTxt = q.layout.replace(/<[^>]*>/g, '').replace(/\[\[(\w+)\]\]/g, (m, id) => String((q.answer && q.answer[id]) || ''));
                        q.explain = q.planStep.hint + (q.planStep.hint2 ? ' ' + q.planStep.hint2 : '') + ' Final answer: ' + ansTxt + '.';
                    }
                    normalizeTimeEntry(q);
                    if (q.fields) {
                        q.fields.forEach(f => {
                            const ansLen = String((q.answer && q.answer[f.id]) || '').length;
                            if (ansLen > f.len) f.len = ansLen + 1;
                            if (String((q.answer && q.answer[f.id]) || '').includes('.')) q.dot = true;
                        });
                    }
                    questions.push(q);
                }
            }
            return questions;
        }

        function maybeAttachPlan(q, child) {
            // Plan is already attached by the generator if applicable
            return q;
        }

        function renderPlanGate(q, stageEl, controlsEl, onStep1Miss, onUnlock) {
            if (q && q.planStep) q._planUnlocked = true;
            return;
            if (!q.planStep) return;
            injectStyles();

            // Check if already unlocked in this session
            if (q._planUnlocked) {
                showUnlockedBanner(q, stageEl);
                return;
            }

            // Hide entry row and keypad
            const entryRow = document.querySelector('.entryrow');
            const keypad = document.querySelector('.keypad');
            const checkBtn = document.getElementById('checkBtn');

            if (entryRow) entryRow.classList.add('hidden-plan');
            if (keypad) keypad.classList.add('hidden-plan');
            if (checkBtn) checkBtn.style.display = 'none';

            const gateDiv = document.createElement('div');
            gateDiv.className = 'plan-gate';
            gateDiv.id = 'planGate';

            const title = document.createElement('h4');
            title.textContent = '🧭 Step 1: Plan your solving';
            gateDiv.appendChild(title);

            const prompt = document.createElement('p');
            prompt.textContent = q.planStep.question;
            gateDiv.appendChild(prompt);

            const optionsContainer = document.createElement('div');
            q.planStep.choices.forEach((choice, idx) => {
                const btn = document.createElement('button');
                btn.className = 'plan-opt';
                btn.dataset.planOpt = idx;
                btn.textContent = choice;
                
                if (q._planWrongChoices && q._planWrongChoices.includes(idx)) {
                    btn.classList.add('plan-wrong');
                    btn.disabled = true;
                }

                btn.onclick = () => {
                    if (idx === q.planStep.answer) {
                        q._planUnlocked = true;
                        gateDiv.remove();
                        showUnlockedBanner(q, stageEl);
                        if (entryRow) entryRow.classList.remove('hidden-plan');
                        if (keypad) keypad.classList.remove('hidden-plan');
                        if (checkBtn) checkBtn.style.display = '';
                        onUnlock();
                    } else {
                        q._planMissed = true;
                        q._planWrongChoices = q._planWrongChoices || [];
                        q._planWrongChoices.push(idx);
                        q._planWrongChoice = choice;
                        btn.classList.add('plan-wrong');
                        btn.disabled = true;
                        
                        let hintEl = document.getElementById('planHint');
                        if (!hintEl) {
                            hintEl = document.createElement('div');
                            hintEl.id = 'planHint';
                            hintEl.className = 'plan-hint';
                            gateDiv.appendChild(hintEl);
                        }
                        hintEl.textContent = q.planStep.hint;
                        onStep1Miss(idx);
                    }
                };
                optionsContainer.appendChild(btn);
            });
            gateDiv.appendChild(optionsContainer);

            stageEl.prepend(gateDiv);
        }

        function showUnlockedBanner(q, stageEl) {
            const banner = document.createElement('div');
            banner.className = 'plan-banner';
            
            const icon = document.createElement('span');
            icon.className = 'plan-banner-icon';
            icon.textContent = '✅';
            banner.appendChild(icon);

            const text = document.createElement('div');
            const chosenPlan = q.planStep.choices[q.planStep.answer];
            text.innerHTML = `Plan: ${chosenPlan}`;
            
            if (q._planMissed) {
                const note = document.createElement('span');
                note.className = 'plan-missed-note';
                note.textContent = "Good catch — now finish solving!";
                text.appendChild(note);
            }
            
            banner.appendChild(text);
            stageEl.prepend(banner);
        }

        return {
            getQuestionsForLesson,
            normalizeTimeEntry,
            renderPlanGate,
            maybeAttachPlan,
            injectStyles
        };
    })();

    window.KidsHubPlanWordProblems = KidsHubPlanWordProblems;
})();
