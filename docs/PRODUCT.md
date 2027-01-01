# Whirbook: what it is and how we know it works

Port 5248, tests 5348.

**Buyer.** The service manager of a firm that repairs and maintains machine tools for job shops: a dealer's service department, an independent service firm or a spindle repair shop.

**Their job today.** An engineer puts a hand or a vibration pen on the spindle, listens, and gives an opinion. The next engineer starts from nothing. Recordings, if there are any, sit on a laptop. When a spindle is opened, nobody writes the finding beside the opinion that came before it.

**Promise.** You see what is new in a spindle compared with its own good past, with the evidence, and you make the call. We never promise that a machine is safe, and never give a date when it will fail.

**The one group we serve better.** Small service firms that already own a vibration sensor, look after mixed makes of machines, and visit them a few times a year. Systems that stay on the machine are bought by the factory. Analysers are made for a specialist.

## The full journey
1. Look at a made-up spindle on the home page, or open a filled sample with no account. Or sign up.
2. Add your sensor, write down one routine, and add a spindle model with its bearing sizes.
3. Add a machine and start a visit.
4. Record at each step of the routine, and add the CSV or WAV files.
5. Read the program's call and its evidence.
6. Accept it or change it with a reason. Say whether these recordings are part of the good past.
7. Send the report as PDF or as a link. The customer can ask for a call.
8. When the spindle is opened, write down what was inside. A new past begins.
9. See how often your own calls were right.

## Acceptance criteria
1. A stranger opens a filled, marked sample from the home page in one click, and every screen has something in it.
2. The picture on the home page comes from the same rule as the product.
3. The call is compared with visits that a person named good. That past doesn't move by itself. A teardown or rebuild starts a new one.
4. A strong bearing pattern on the first day is shown.
5. Another speed, sensor, spot or sampling gives no grade, and the page says why.
6. "Look inside soon" needs two recordings, a new bearing pattern and a rise. "Fine" needs three good recordings.
7. The page says how many recordings the call rests on, and what could be chance.
8. Bearing sizes that can't be are refused. A missing pattern never turns a rise into "fine".
9. Clipped, short, broken and repeated files are refused with a reason.
10. A person decides. Both calls are kept. A decided call doesn't change later.
11. What was found stands beside the call before it, and is counted, never turned into a percentage.
12. The rule was frozen before the test recordings were opened, and scored once. False alarms come first, for each bearing by itself.
13. No workspace can read or change another's data. A link shows one decided visit and nothing else.
14. Plan limits hold, and without Stripe keys nothing pretends to take money.
15. Every page passes automated WCAG 2.1 AA checks and fits a screen 360 pixels wide.
16. "Today" is the day where the firm works, for new visits, findings, due dates and the days shown.
17. Once a visit was decided, only an owner can delete it or the recordings it had, also after the call is taken back. The same goes for what was found inside.

## Not in version one
- Recording by the phone, or a live link to a sensor. It reads files.
- A sensor that stays on the machine, or readings from the machine's control.
- A forecast of the time left.
- Learning from your teardowns. They are counted, and the rule stays the same for everybody.
- Comparison with other firms' machines. Similar spindles in your own book are shown beside the call, and never decide it.
