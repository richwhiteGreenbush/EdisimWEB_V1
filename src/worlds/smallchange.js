import { SC, GRAPH, RULER_FEET_PER_MULTIPLE } from '../props/MoneyProps.js';
import {
  money, cents, paycheck, budget, subscriptionCost, buyNowPayLater, savedBy, growthFactor, doublingYears,
  buyingPower, payoff, carLoan, CAR_SHORT, CAR_LONG, SCORE_FACTORS, insuranceCompare, feeDrag, stackFeet,
  GROW, CARD, RISK, PAY, MONTHLY_TAKE_HOME,
} from '../props/MoneyModel.js';
import { PROGRAMS as MONEY_PROGRAMS, BOARD_STEPS as MONEY_BOARDS } from '../props/MoneyPrograms.js';
import { prop, block, facing, ctrlStep, moveStep, lookStep, activity, browserStation } from './kit.js';

// ---------------------------------------------------------------------------
// Small Change
// ---------------------------------------------------------------------------

// A personal-finance world for high school, set on a kitchen table at sixty times life size
// and built around the first adult paperwork: a pay stub, a budget, a card, a car loan, an
// accident, a retirement account. Six stations down an avenue, one topic of the National
// Standards for Personal Financial Education each, in the order money moves.
//
// THE DESIGN RESTS ON ONE FINDING ABOUT THE RUNTIME. Blocks have no variables, but a program
// in JavaScript does, and `setSize` is enough to make any number visible. So each exhibit is a
// small financial model that ships RUNNING, whose assumptions are the constants at the top of
// its own code: the interaction is the one a spreadsheet offers, change an assumption and
// watch the result. Scripts share no data and `say` carries no value, so each model is
// self-contained. Two activity boards keep a way in for a student who has never coded,
// because `change size by 7` multiplies by 1.07 and therefore IS compound interest.
//
// Every figure comes from MoneyModel.js. Nothing is typed here.
export default function smallChangeLayout() {
  const items = [];
  const SP = { x: 0, z: 165 };
  // Where each station is read from: on the bills down the middle, which are the path.
  const VIEWS = {
    earn: [2, 110, -48, 96, 10],
    spend: [-4, 78, 46, 84, 10],
    save: [6, 24, -54, 15, 10],
    credit: [-6, -8, 46, 12, 8],
    risk: [6, -70, -44, -90, 8],
    invest: [-4, -96, 56, -112, 16],
    towers: [0, -122, 0, -178, 38],
  };

  const placard = (x, z, tx, tz, eyebrow, title, body, accent) => {
    items.push(prop('info-placard', x, z, { rotY: facing(x, z, tx, tz), options: { eyebrow, title, body, accent, width: 3.4, height: 4.2 } }));
  };
  const code = (x, z, tx, tz, number, title, steps, caption, accent) => {
    items.push(prop('block-board', x, z, { rotY: facing(x, z, tx, tz), options: { number, title, steps, caption, accent } }));
  };
  const facts = (x, z, tx, tz, options) => {
    items.push(prop('sc-fact-board', x, z, { rotY: facing(x, z, tx, tz), options }));
  };

  // --- the room --------------------------------------------------------------
  items.push(prop('sc-kitchen-room', 0, 0, { absoluteY: true, y: 0 }));

  // --- arrival ---------------------------------------------------------------
  items.push(prop('welcome-board', -22, 134, {
    rotY: facing(-22, 134, ...VIEWS.earn),
    options: {
      eyebrow: 'SMALL CHANGE',
      lead: 'You are now the size of a quarter.',
      lines: ['Six stations. Every exhibit is a live money model.', 'Click one, press Program, change a number.'],
      footnote: 'Rates here are classroom examples, not predictions or financial advice',
    },
  }));
  items.push(...browserStation(16, 146, {
    faceX: SP.x, faceZ: SP.z, url: 'https://edusim3dweb.com/worlds/world.php?slug=small-change#lesson-card',
  }));
  // One coin on its edge beside the first bill: the first thing a student sees is how small they
  // are, and the milled rim is the only place that detail can be seen.
  items.push(prop('sc-loose-coin', 9.5, 131, { rotY: -0.5, options: { upright: true } }));

  // The bills run down the middle of the avenue as a path, and that strip stays empty:
  // a fresh construction piece lands 10ft ahead of the student.
  [122, 84, 46, 8, -30, -68, -106].forEach((z, i) => {
    items.push(prop('sc-bill', 0, z, { rotY: Math.PI / 2 + (i % 2 ? 0.05 : -0.04), options: { seed: 5 + i } }));
  });

  // --- 1. EARNING ------------------------------------------------------------
  const pay = paycheck();
  const earn = SC.earn;
  items.push(prop('sc-pay-stub', -60, 100, {
    rotY: facing(-60, 100, -6, 96),
    options: {
      rows: [
        { label: `${PAY.hours} hours at $${PAY.wage}`, value: cents(pay.gross), bold: true },
        { label: 'Social Security 6.2%', value: `-${cents(pay.socialSecurity)}` },
        { label: 'Medicare 1.45%', value: `-${cents(pay.medicare)}` },
        { label: 'Federal tax (example)', value: `-${cents(pay.federal)}` },
        { label: 'State tax (example)', value: `-${cents(pay.state)}` },
        { label: 'NET PAY', value: cents(pay.net), bold: true, rule: true, color: earn },
      ],
    },
  }));
  items.push(prop('sc-coin-stack', -38, 82, { options: { dollars: 20, seed: 13 }, program: MONEY_PROGRAMS.paycheck(), homeFromRecord: true }));
  code(-20, 76, 0, 108, 1, 'The take-home model',
    MONEY_BOARDS.paycheck(),
    'Click the coin stack, press Program, change the wage.', earn);
  placard(-34, 112, -6, 120, 'GROSS, NET, TAXABLE', 'Your W-4 sets the withholding',
    'FICA is 7.65%, set by law. Income tax depends on your W-4 and is settled when you file. Withhold too much and you get a refund, which is your own money coming back.', earn);
  placard(-26, 122, 0, 111, 'TAX BRACKETS', 'A new bracket will not cut your pay',
    'Brackets are marginal: a higher rate applies only to the dollars above the line, not to all of your pay. Moving into a new bracket does not shrink what you already had.', earn);

  // --- 2. SPENDING -----------------------------------------------------------
  const spend = SC.spend;
  const plan = budget();
  const subs = subscriptionCost();
  const bnpl = buyNowPayLater();
  items.push(prop('sc-phone', 62, 84, { rotY: facing(62, 84, 6, 96), options: { screen: 'bnpl' } }));
  items.push(prop('sc-receipt', 40, 76, {
    rotY: facing(40, 76, 6, 96),
    options: {
      rows: [
        { label: 'Music', value: '10.99' }, { label: 'Video', value: '11.99' },
        { label: 'Cloud', value: '5.99' }, { label: 'Game pass', value: '8.99' },
        { label: 'A MONTH', value: subs.monthly.toFixed(2), bold: true, rule: true },
        { label: 'A YEAR', value: subs.yearly.toFixed(2), bold: true },
      ],
      footer: 'Nothing here is expensive. That is how it works.',
    },
    program: MONEY_PROGRAMS.subscriptions(),
    homeFromRecord: true,
  }));
  code(24, 60, -2, 76, 2, 'What small charges add up to',
    MONEY_BOARDS.subscriptions(),
    'Click the receipt. Put in what you really pay for.', spend);
  facts(46, 110, 8, 128, {
    eyebrow: 'A STARTING POINT, NOT A RULE',
    title: `50 / 30 / 20 on ${money(MONTHLY_TAKE_HOME)} a month`,
    columns: ['', 'Monthly', 'Includes'],
    rows: [
      { cells: ['Needs 50%', money(plan.needs), 'rent, food, ride'] },
      { cells: ['Wants 30%', money(plan.wants), 'fun, extras'] },
      { cells: ['Savings 20%', money(plan.savings), 'goals, safety net'] },
    ],
    note: 'Where rent takes more than half, the split has to bend. A budget that fits your life beats one that fits the rule.',
    accent: spend,
  });
  placard(50, 63, 0, 77, 'BUY NOW, PAY LATER', 'Each plan looks small on its own',
    `Five $100 purchases split into 4 payments is ${cents(bnpl.dueEveryTwoWeeks)} due every two weeks: ${Math.round(bnpl.shareOfCheck * 100)}% of the paycheck at Station 1, before rent.`, spend);
  items.push(prop('sc-ruler', 74, 134, { rotY: facing(74, 134, 20, 150), options: { money: false } }));
  items.push(prop('tutorial-board', 84, 112, {
    rotY: facing(84, 112, 40, 138),
    options: {
      kicker: 'BUILD IT',
      number: 1,
      title: 'Build your budget as a bar',
      intro: `Press Build. Make one bar for ${money(MONTHLY_TAKE_HOME)} a month, 1ft for every $100. The ruler's numbers are 5ft apart.`,
      steps: [
        { lead: 'Needs', text: `A Cube stretched ${plan.needs / 100}ft tall.` },
        { lead: 'Wants', text: `A second Cube, ${plan.wants / 100}ft. Lift it onto the first with the green ball.` },
        { lead: 'Savings', text: `A third, ${plan.savings / 100}ft, on top. Then Connect and Render Model.` },
      ],
      tip: 'Now rent goes up $100. Which block shrinks? That choice IS your budget.',
      accent: spend,
    },
  }));

  // --- 3. SAVING ------------------------------------------------------------
  const save = SC.save;
  const early = savedBy({ startAge: GROW.earlyAge });
  const late = savedBy({ startAge: GROW.lateAge });
  const ROW_X = -54;
  items.push(prop('sc-ruler', ROW_X, 16, { rotY: Math.PI / 2, options: { feetPerMultiple: RULER_FEET_PER_MULTIPLE } }));
  items.push(prop('sc-jar-lid', ROW_X, -4, { options: { seed: 23 } }));
  items.push(prop('sc-sprout', ROW_X, -4, { y: 1.05, absoluteY: true, rotY: 0.2, options: { seed: 21 }, program: MONEY_PROGRAMS.sprout(GROW.earlyAge), homeFromRecord: true }));
  items.push(prop('sc-jar-lid', ROW_X, 34, { options: { seed: 24 } }));
  items.push(prop('sc-sprout', ROW_X, 34, { y: 1.05, absoluteY: true, rotY: 1.1, options: { seed: 22 }, program: MONEY_PROGRAMS.sprout(GROW.lateAge), homeFromRecord: true }));
  placard(-40, -4, -8, 12, 'SPROUT A', `Invested at ${GROW.earlyAge}`, `Every $1 becomes $${growthFactor(GROW.rate, GROW.retireAge - GROW.earlyAge).toFixed(2)} by ${GROW.retireAge}. Read its height on the ruler, not its bulk: it grows in every direction, so it looks bigger than it is.`, save);
  placard(-40, 34, -8, 18, 'SPROUT B', `Invested at ${GROW.lateAge}`, `Every $1 becomes $${growthFactor(GROW.rate, GROW.retireAge - GROW.lateAge).toFixed(2)} by ${GROW.retireAge}. Ten years later, about half as much.`, save);
  code(-22, -3, 4, 22, 3, 'Compounding is one block',
    MONEY_BOARDS.compounding(),
    'Click a sprout. Change startAge or rate. Press Save.', save);
  facts(-20, -24, -4, 6, {
    eyebrow: `${money(GROW.monthly)} A MONTH AT 7% (AN EXAMPLE, NOT A PROMISE)`,
    title: 'Starting ten years sooner',
    columns: ['', `Start at ${GROW.earlyAge}`, `Start at ${GROW.lateAge}`],
    rows: [
      { cells: ['You pay in', money(early.paidIn), money(late.paidIn)] },
      { cells: [`Worth at ${GROW.retireAge}`, money(early.balance), money(late.balance)], highlight: true },
      { cells: ['Growth', money(early.growth), money(late.growth)] },
    ],
    note: `Money doubles about every ${doublingYears(GROW.rate).toFixed(0)} years at 7%: the rule of 72, 72 / 7. Check it against the sprouts.`,
    accent: save,
  });
  // Inflation: the same 3% that does nothing dramatic in a year.
  items.push(prop('sc-saucer', -48, 60, {}));
  items.push(prop('sc-ice-cube', -48, 60, { y: 0.55, absoluteY: true, rotY: 0.4, program: MONEY_PROGRAMS.iceCube(), homeFromRecord: true }));
  placard(-34, 52, -6, 70, 'INFLATION', 'Cash in a drawer melts',
    `At 3% a year, $100 buys only $${buyingPower().toFixed(0)} worth of today's stuff after 24 years. Saving keeps your money. Beating inflation is what keeps its value.`, save);
  items.push(prop('sc-jar-lid', -44, -46, { options: { seed: 25 } }));
  items.push(prop('sc-sprout', -44, -46, { y: 1.05, absoluteY: true, rotY: 2.2, options: { seed: 26 } }));
  items.push(activity(-24, -52, {
    number: 1,
    rotY: facing(-24, -52, -6, -24),
    title: 'Grow $1 for ten years',
    target: 'Click the third sprout (no green arrow), press Program:',
    steps: [
      ctrlStep('repeat 10 times'),
      lookStep('change size by 7 %', 1),
      ctrlStep('wait 0.5 seconds', 1),
    ],
    tip: 'change size by 7 multiplies by 1.07, which IS 7% interest. After ten rounds it has about doubled. Press the green arrow, then try 1%.',
    accent: save,
  }));

  // --- 4. CREDIT ------------------------------------------------------------
  const credit = SC.credit;
  items.push(prop('sc-debt-balloon', 46, 14, { program: MONEY_PROGRAMS.debt(), homeFromRecord: true }));
  items.push(prop('sc-bank-card', 68, 34, { rotY: facing(68, 34, 8, 40), options: { apr: `${CARD.apr * 100}% APR` } }));
  code(17, 24.5, -5, -6, 4, 'The debt model',
    MONEY_BOARDS.debt(),
    'Click the balloon, change the payment, press Save.', credit);
  const payRow = (payment) => {
    const p = payoff({ payment });
    return p
      ? { cells: [`$${payment}`, `${p.months} months`, money(p.paid)] }
      : { cells: [`$${payment}`, 'Never', 'Interest equals it'], highlight: true };
  };
  facts(17, 44, -4, -4, {
    eyebrow: `${money(CARD.balance)} ON A CARD AT ${CARD.apr * 100}% APR (AN EXAMPLE)`,
    title: 'The payment decides everything',
    columns: ['Paying a month', 'Paid off in', 'Total paid'],
    rows: [payRow(10), payRow(15), payRow(25), payRow(50)],
    note: 'A minimum payment is what the lender needs from you, not what you need to pay.',
    accent: credit,
  });
  const maxPct = Math.max(...SCORE_FACTORS.map((f) => f.pct));
  facts(34, -12, -4, -8, {
    eyebrow: 'FICO SCORES RUN FROM 300 TO 850',
    title: 'What goes into a credit score',
    columns: ['', 'Weight'],
    rows: SCORE_FACTORS.map((f) => ({ cells: [f.label, `${f.pct}%`], bar: f.pct / maxPct })),
    note: 'Landlords and insurers may check your credit too. You can get your reports free at annualcreditreport.com.',
    accent: credit,
  });
  const shortLoan = carLoan(CAR_SHORT);
  const longLoan = carLoan(CAR_LONG);
  facts(33.5, -38, -4, -10, {
    eyebrow: 'THE SAME $20,000 CAR, TWO EXAMPLE LOANS',
    title: 'The lower payment costs more',
    columns: ['', `${CAR_SHORT.months} mo at ${CAR_SHORT.apr * 100}%`, `${CAR_LONG.months} mo at ${CAR_LONG.apr * 100}%`],
    rows: [
      { cells: ['Each month', money(shortLoan.payment), money(longLoan.payment)] },
      { cells: ['Total paid', money(shortLoan.total), money(longLoan.total)], highlight: true },
      { cells: ['Interest', money(shortLoan.interest), money(longLoan.interest)] },
    ],
    note: 'A dealer who asks "what payment can you afford?" is not asking about the total.',
    accent: credit,
  });
  items.push(prop('sc-car-key', 54, -36, { rotY: 2.3 }));

  // --- 5. RISK --------------------------------------------------------------
  const risk = SC.risk;
  const ins = insuranceCompare();
  items.push(prop('sc-mug', -62, -96, { rotY: 0.9, program: MONEY_PROGRAMS.accident(), homeFromRecord: true }));
  items.push(prop('sc-rainy-jar', -28, -100, { rotY: facing(-28, -100, -6, -76) }));
  items.push(prop('sc-jar-savings', -28, -100, { y: 0.75, absoluteY: true, program: MONEY_PROGRAMS.rainyDay(), homeFromRecord: true }));
  code(-17, -122, 2, -80, 5, 'The emergency model',
    MONEY_BOARDS.emergency(),
    'Click the coins in the jar. Set insured to 1. Press Save.', risk);
  facts(-32, -127, 2, -78, {
    eyebrow: `AN EXAMPLE ${money(RISK.repair)} ACCIDENT, ${money(RISK.savings)} SAVED`,
    title: 'Why people pay for insurance',
    columns: ['', 'Uninsured', 'Insured'],
    rows: [
      { cells: ['You pay now', money(RISK.repair), money(RISK.deductible)] },
      { cells: ['Savings left', money(ins.leftUninsured), money(ins.leftInsured)], highlight: true },
      { cells: ['Cost a year', '$0', money(ins.premiumYearly)] },
    ],
    note: 'Insure what you could not afford to replace. A lost $20 charger is not worth a policy; a car crash is.',
    accent: risk,
  });
  items.push(prop('sc-phone', -72, -62, { rotY: facing(-72, -62, 0, -68), options: { screen: 'scam' } }));
  placard(-46, -58, 0, -68, 'SCAMS', 'Count the red flags',
    'Urgency. A threat. A prize you never entered for. A request for a password or Social Security number. No real bank asks for those by text. Go to the real site yourself.', risk);
  placard(-48, -78, 0, -72, 'IDENTITY THEFT', 'Freezing your credit is free',
    'A credit freeze stops new accounts being opened in your name, and federal law makes it free at all three bureaus. Deposits at an FDIC-insured bank are covered up to $250,000 per depositor.', risk);
  items.push(prop('sc-rainy-jar', -24, -146, { rotY: facing(-24, -146, -6, -120), options: { label: 'YOUR TURN' } }));
  items.push(prop('sc-jar-savings', -24, -146, { y: 0.75, absoluteY: true, options: { seed: 46 } }));
  items.push(activity(-42, -148, {
    number: 2,
    rotY: facing(-42, -148, -6, -120),
    title: 'Make savings react to an accident',
    target: 'Click the coins in the YOUR TURN jar, press Program:',
    steps: [
      ctrlStep('when an object says accident'),
      lookStep('change size by -50 %', 1),
      lookStep('say Half my savings are gone', 1),
      ctrlStep('wait 5 seconds', 1),
      moveStep('go back to start', 1),
    ],
    tip: 'The mug says "accident" every 12 seconds. Any object in the world can listen for it, which is how one event reaches another.',
    accent: risk,
  }));

  // --- 6. INVESTING ---------------------------------------------------------
  const invest = SC.invest;
  const fees = feeDrag();
  const GX = 56; const GZ = -112;
  const graphYaw = facing(GX, GZ, 6, -70);
  const sheetX = [Math.cos(graphYaw), -Math.sin(graphYaw)]; // the sheet's own +X, in world x/z
  const sheetN = [Math.sin(graphYaw), Math.cos(graphYaw)];  // the way the sheet faces
  items.push(prop('sc-graph-sheet', GX, GZ, {
    rotY: graphYaw,
    options: { note: 'Red: one company. Blue: twenty. Press the green arrow on a pencil to draw another.' },
  }));
  const pencil = (color, standoff, holdings, marker) => {
    const x = GX + sheetX[0] * GRAPH.x0 + sheetN[0] * standoff;
    const z = GZ + sheetX[1] * GRAPH.x0 + sheetN[1] * standoff;
    // A pencil's forward (+Z) has to run along the sheet's +X, which is a quarter turn on
    // from the sheet's own yaw.
    items.push(prop('sc-pencil', x, z, {
      y: GRAPH.startY, absoluteY: true, rotY: graphYaw + Math.PI / 2,
      options: { color },
      program: MONEY_PROGRAMS.market(marker, holdings),
      homeFromRecord: true,
    }));
  };
  pencil('red', GRAPH.standoff, 1, '#c7382f');
  pencil('blue', GRAPH.standoff + 0.45, 20, '#2f6fd6');
  code(32.5, -83, -2, -95, 6, 'Diversifying',
    MONEY_BOARDS.diversify(),
    'Click a pencil, change holdings, press Save.', invest);
  facts(52, -65.5, 0, -94, {
    eyebrow: '$10,000 FOR 40 YEARS AT 7%, AN EXAMPLE',
    title: 'A 1% fee looks small',
    columns: ['', 'Ends with'],
    rows: [
      { cells: ['No fee', money(fees.noFee)], bar: 1, color: invest },
      { cells: ['1% yearly fee', money(fees.withFee)], bar: fees.withFee / fees.noFee, color: '#c7382f' },
    ],
    note: `That one percent takes ${Math.round(fees.lostShare * 100)}% of the final amount. Compare expense ratios before you buy a fund.`,
    accent: invest,
  });
  placard(41, -90.5, 0, -95, 'WHY THE RED LINE IS BUMPIER', 'Most single stocks are risky',
    'The model treats companies as independent. Real stocks tend to fall together, so diversifying helps less than this chart shows. It still helps. Returns here are invented, and real markets do lose money.', invest);
  placard(31, -72, 0, -94, 'EMPLOYER MATCH', 'Take the match first',
    'Many jobs match retirement contributions up to a limit. A 100% match doubles your money the day it goes in, before any market return. Skipping it is turning down part of your pay.', invest);
  items.push(prop('sc-calculator', 84, -38, { rotY: facing(84, -38, 8, -30) }));

  // --- the skyline: what money looks like at this scale -----------------------
  //
  // Four towers at the far end of the table, and the view down the avenue ends on them. A
  // stack's height IS its value, so this is the world's own bar chart.
  [
    { x: -34, z: -170, dollars: 10, seed: 71 },
    { x: -12, z: -178, dollars: 25, seed: 72 },
    { x: 12, z: -178, dollars: 50, seed: 73 },
    { x: 34, z: -170, dollars: 100, seed: 74 },
  ].forEach(({ x, z, dollars, seed }) => {
    items.push(prop('sc-coin-stack', x, z, { options: { dollars, seed } }));
    placard(x, z + 11, 0, -130, `$${dollars} IN QUARTERS`, `${Math.round(stackFeet(dollars))}ft tall`,
      `${dollars * 4} coins, each 4.8ft across at this scale.`, SC.save);
  });
  items.push(prop('tutorial-board', 22, -138, {
    rotY: facing(22, -138, 4, -112),
    options: {
      kicker: 'BUILD IT',
      number: 2,
      title: 'Your savings goal',
      intro: 'Build ▸ Draw. Paint the thing you are saving for and it inflates.',
      steps: [
        { lead: 'Price it', text: 'Pick a real price and a monthly amount you could set aside.' },
        { lead: 'Program it', text: 'Click your balloon, press Program, and repeat for each month you must save.' },
        { lead: 'Watch it', text: 'Inside the repeat: change size by 5 %, then wait 0.5 seconds.' },
      ],
      tip: 'Months needed = price / monthly amount. Use that number in the repeat.',
      accent: SC.save,
    },
  }));
  items.push(prop('tutorial-board', 44, -146, {
    rotY: facing(44, -146, 8, -116),
    options: {
      kicker: 'BUILD IT',
      number: 3,
      title: 'Your side business',
      intro: 'Build the stand, table or van you would run out of shapes, and then make it talk.',
      steps: [
        { lead: 'Build', text: 'Press Build: at least four pieces. Connect them, then Render Model.' },
        { lead: 'Cost it', text: 'What do you pay per sale? What do you charge? The gap is your profit.' },
        { lead: 'Program it', text: 'Use forever, say and wait to announce the price, the cost and the profit.' },
      ],
      tip: 'Remember Station 1: self-employed people pay both halves of FICA, 15.3%.',
      accent: SC.earn,
    },
  }));

  // --- table clutter: scale, and the honest mess of a real kitchen table ------
  items.push(prop('sc-mail-pile', 86, 42, { rotY: 0.5, options: { seed: 61 } }));
  items.push(prop('sc-mail-pile', -84, 92, { rotY: -0.7, options: { seed: 62, count: 4 } }));
  items.push(prop('sc-loose-coin', -74, 44, { rotY: 1.2, options: { label: '10', radius: 3.5, thickness: 0.28 } }));
  items.push(prop('sc-loose-coin', 76, 66, { rotY: 0.3 }));
  items.push(prop('sc-loose-coin', 92, 6, { rotY: 2.1, options: { label: '1', radius: 3.75, thickness: 0.3, tone: 0xb0704a } }));
  items.push(prop('sc-loose-coin', -86, -20, { rotY: 2.8, options: { label: '5', radius: 4.2, thickness: 0.38 } }));
  items.push(prop('sc-loose-coin', 84, -128, { rotY: 0.8 }));

  const trail = {
    surface: false,
    posts: 'metal',
    floorAt: () => 0.12, // the table top is a painted sheet that far above the terrain (MoneyProps.js)
    ground: '#c9995f',
    features: [
      ...[122, 84, 46, 8, -30, -68, -106].map((z) => ({ x: 0, z, w: 13, d: 30, color: '#9dc08b' })),
      { x: 52, z: 92, w: 40, d: 40, color: '#e9b27c' },
      { x: -50, z: 95, w: 40, d: 40, color: '#8fcfa6' },
      { x: -52, z: 22, w: 24, d: 82, color: '#93d3d0' },
      { x: 48, z: 6, w: 44, d: 66, color: '#eba39b' },
      { x: -50, z: -88, w: 52, d: 60, color: '#b9abe8' },
      { x: 58, z: -100, w: 50, d: 62, color: '#9dbcf0' },
    ],
    stops: [
      { title: 'Earning', icon: '💵', view: VIEWS.earn, post: [-9.3, 115.7], color: earn },
      { title: 'Spending', icon: '🧾', view: VIEWS.spend, post: [4.3, 87.5], color: spend },
      { title: 'Saving', icon: '🌱', view: VIEWS.save, post: [-4.6, 31], color: save },
      { title: 'Credit', icon: '💳', view: VIEWS.credit, post: [6, -13], color: credit },
      { title: 'Risk', icon: '☕', view: VIEWS.risk, post: [-6, -65], color: risk },
      { title: 'Investing', icon: '📈', view: VIEWS.invest, post: [2.8, -107], color: invest },
      { title: 'Towers of Quarters', icon: '🪙', view: VIEWS.towers },
    ],
  };

  return { theme: 'smallchange', spawn: { ...SP, yaw: 0 }, items, trail };
}
