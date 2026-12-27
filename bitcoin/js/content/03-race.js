/* Lesson 3: whitepaper section 11. */
'use strict';
{
const PAPER = 'Nakamoto (2008), Bitcoin: A Peer-to-Peer Electronic Cash System';
const pc = (x, d = 1) => fmt(100 * x, d) + '%';
const CODE = `#include <math.h>
double AttackerSuccessProbability(double q, int z)
{
    double p = 1.0 - q;
    double lambda = z * (q / p);
    double sum = 1.0;
    int i, k;
    for (k = 0; k <= z; k++)
    {
        double poisson = exp(-lambda);
        for (i = 1; i <= k; i++)
            poisson *= lambda / i;
        sum -= poisson * (1 - pow(q / p, z - k));
    }
    return sum;
}`;
const qs = [0.05, 0.1, 0.15, 0.2, 0.25, 0.3, 0.35, 0.4, 0.45];

addLesson({
  id: 'race', lane: 'paper', title: 'The attacker’s race: the maths of section 11', mins: 45,
  short: 'Whitepaper §11: random walk, gambler’s ruin, the Poisson distribution, the table of z',
  idea: 'An attacker with the smaller share q, z blocks behind, ever catches up with probability (q/p)^z. Averaged over his unseen head start, the risk still falls roughly exponentially with the blocks waited.',
  needs: ['coins', 'work'],
  goals: [
    ['describe the race between the honest chain and an attacker’s secret chain as a random walk', 'walk'],
    ['compute the chance that an attacker ever catches up from z blocks behind, (q/p)^z', 'ruin'],
    ['compute λ and the Poisson probabilities of the attacker’s secret progress', 'unknown'],
    ['combine them into the paper’s probability for small z, and read the table to choose z', 'combine'],
    ['name what the calculation assumes and where it is too optimistic', 'limits']
  ],
  blocks: [
    H('A race of blocks', 'walk'),
    P('Lesson 2 left a question: an attacker with less computing power could still get lucky for a while. How likely is that? Section 11 first limits what he can win. Even with a faster chain he cannot create coins or take other people’s money, because “honest nodes will never accept a block containing” an invalid transaction. “An attacker can only try to change one of his own transactions to take back money he recently spent.”'),
    P('So picture Alice paying Bob, and secretly mining a second chain in which the coin goes back to herself. Let $p$ be the share of all computing power held by honest nodes and $q$ the attacker’s share, so $p + q = 1$. Each new block found anywhere is honest with probability $p$ and the attacker’s with probability $q$. An honest block puts the attacker one further behind; one of his own brings him one closer. The paper calls this a [[random walk|binomial random walk]].'),
    ASK({ q: 'An attacker has 30% of the computing power and is 2 blocks behind the honest chain. He keeps mining forever. What is the chance that he ever draws level?', opts: ['About 18%', 'About 9%, which is 0.3 × 0.3', 'Close to 0%, since he is the slower side', '100%: with endless time any gap closes'], a: 0,
      no: ['', '0.3 × 0.3 is the chance that the next two blocks are both his. He also gets other routes: losing a block first and winning it back later.', 'Slower is not hopeless: early on, luck can carry him forward.', 'That holds only when he is at least as fast as the honest nodes. Here every block pushes him back more often than forward.'],
      why: 'He needs to gain one block twice, and each gain happens with chance $q/p = 0.3/0.7 ≈ 0.43$: $0.43^2 ≈$ **18%**. The next section shows why.' }),
    LAB('race', { task: 'Keep 30% and 2 blocks behind. Run one race and watch it; then run 100 races and compare the share that caught up with your prediction. Then change only the gap to 4: how does the share change?' }),
    P('What did you see that you did not expect? Most races drift upwards, because honest blocks come more often. Those that succeed usually do it early, with a lucky run in the first blocks; the paper says the attacker needs “a lucky lunge forward early on”. Each extra block of gap cuts the share by roughly the same factor.'),

    H('Catching up from z behind', 'ruin'),
    P('The paper borrows a classic result, the [[gambler’s ruin]]: a gambler with unlimited credit, behind by some amount, plays on forever. How likely is he ever to break even? Call $r$ the chance to ever close a gap of **one** block. Look at the next block. With probability $q$ it is the attacker’s, and the gap is closed. With probability $p$ it is honest, the gap is 2, and he has to close a gap of one twice in a row: chance $r^2$. So'),
    FORM('$r = q + p\\,r^2$', 'A quadratic equation in $r$. Its two solutions are $r = 1$ and $r = q/p$.'),
    P('When the attacker is slower ($q < p$), probability theory picks the smaller solution, $r = q/p$; the race simulation agrees. A gap of $z$ blocks is $z$ gaps of one, closed one after the other, so the chances multiply:'),
    FORM('$q_z = \\begin{cases} 1 & \\text{if } p \\le q \\\\ \\left(\\frac{q}{p}\\right)^{z} & \\text{if } p > q \\end{cases}$', '$q_z$: probability that the attacker ever catches up from $z$ blocks behind. $p$, $q$: shares of the honest nodes and of the attacker.'),
    EX({
      title: 'An attacker with 10%, two blocks behind',
      given: '$q = 0.1$, so $p = 0.9$; $z = 2$.',
      steps: [
        ['Find the ratio of the two shares', '$q/p = 0.1 / 0.9 = 1/9 ≈ 0.111$.'],
        ['Raise it to the power of the gap', '$(1/9)^2 = 1/81 ≈ 0.0123$, about **1.2%**.']
      ],
      end: 'Each further block multiplies this by 1/9. That is the exponential drop the paper speaks of.'
    }),
    YOU({ unit: '%', tol: .1, vary: r => {
      const q = r.pick([0.2, 0.25, 0.3, 0.4]), z = r.pick([2, 3, 4]), v = Math.pow(q / (1 - q), z) * 100;
      return { q: `An attacker holds ${fmt(q * 100)}% of the computing power and is ${z} blocks behind. What is the probability, in percent, that he ever catches up?`, num: v, calc: () => Math.pow(q / (1 - q), z) * 100,
        no: [[Math.pow(q, z) * 100, `That is $q^{${z}}$, the chance that the next ${z} blocks are all his. Use the ratio $q/p$ instead.`], [q / (1 - q) * 100, `That is a gap of one block. Raise $q/p$ to the power ${z}.`]].filter(([x]) => Math.abs(x - v) > .1),
        why: `$q/p = ${fmt(q)} / ${fmt(1 - q)} ≈ ${fmt(q / (1 - q), 3)}$, and $${fmt(q / (1 - q), 3)}^{${z}} ≈$ **${fmt(v, 2)}%**.` };
    } }),
    TRAP('“With enough time, a determined minority attacker always wins”', 'Endless time does not help a slower attacker: at 30% his chance from 2 blocks behind stays near 18% however long he mines, because the gap tends to grow. Only an attacker with at least half of the computing power ($p \\le q$) catches up for certain.'),

    H('The progress the payee cannot see', 'unknown'),
    P('Bob does not know how far Alice’s secret chain has got. In the paper’s setup, Bob gives Alice a fresh public key “shortly before signing”, so she cannot have mined ahead before the payment. Then Bob waits until the payment is in a block and $z$ more blocks have been linked after it. Meanwhile Alice has found some number $k$ of secret blocks.'),
    P('While the honest nodes find $z$ blocks, Alice finds on average $q/p$ blocks for each of theirs. That average is the [[expected value]] of her progress:'),
    FORM('$\\lambda = z\\,\\frac{q}{p}$', '$\\lambda$ (lambda): the number of blocks the attacker finds on average while the honest nodes find $z$.'),
    P('The actual $k$ varies around $\\lambda$. The paper models it with the [[Poisson distribution]], which gives the probability of exactly $k$ events when they occur at random at a steady average rate:'),
    FORM('$P(k) = \\frac{\\lambda^{k}\\,e^{-\\lambda}}{k!}$', '$e ≈ 2.71828$, a constant on every scientific calculator. $k!$ ([[factorial|“k factorial”]]) is $1 \\cdot 2 \\cdots k$, and $0! = 1$.'),
    EX({
      title: 'Attacker with 10%, payee waits 2 blocks',
      given: '$q = 0.1$, $p = 0.9$, $z = 2$.',
      steps: [
        ['Expected secret blocks', '$\\lambda = 2 \\cdot 0.1/0.9 ≈ 0.2222$.'],
        ['No secret block yet', '$P(0) = e^{-0.2222} ≈ 0.8007$.'],
        ['Each next term from the one before', '$P(k) = P(k-1) \\cdot \\lambda / k$. So $P(1) ≈ 0.8007 \\cdot 0.2222 ≈ 0.1779$, and $P(2) ≈ 0.1779 \\cdot 0.2222 / 2 ≈ 0.0198$.']
      ],
      end: 'About 80% of the time Alice has found nothing yet, 18% of the time one block, 2% of the time two.'
    }),
    YOU({ tol: .005, vary: r => {
      const [q, z] = r.pick([[0.25, 3], [0.2, 4], [0.25, 6], [0.2, 2]]), l = z * q / (1 - q), k = r.pick([1, 2]), v = poisson(l, k);
      return { q: `An attacker holds ${fmt(q * 100)}% of the computing power, and the payee waits for ${z} blocks. Using the Poisson model of section 11, what is the probability that the attacker has found exactly ${k} secret block${k > 1 ? 's' : ''} in that time? Give a decimal between 0 and 1.`, num: v, calc: () => poisson(l, k),
        no: [[Math.exp(-l), 'That is $P(0)$, no secret block at all.'], [l, 'That is $\\lambda$, the average number, not a probability.']].filter(([x]) => Math.abs(x - v) > .005),
        why: `$\\lambda = ${z} \\cdot ${fmt(q)}/${fmt(1 - q)} = ${fmt(l, 4)}$. $P(${k}) = \\lambda^{${k}} e^{-\\lambda}/${k}! ≈$ **${fmt(v, 4)}**.` };
    } }),

    H('Putting the two together', 'combine'),
    P('Now combine. If Alice has $k$ secret blocks while the honest chain has $z$, she is $z - k$ behind and catches up with $q_{z-k}$; if $k > z$ she is already ahead. The paper multiplies the probability of each $k$ by her chance from there and adds them all up:'),
    FORM('$P = \\sum_{k=0}^{\\infty} \\frac{\\lambda^{k} e^{-\\lambda}}{k!} \\cdot \\begin{cases} (q/p)^{z-k} & \\text{if } k \\le z \\\\ 1 & \\text{if } k > z \\end{cases}$', 'The sum runs over every possible $k$: $\\sum_{k=0}^{\\infty}$ means “add the terms for k = 0, 1, 2, … for ever”.'),
    P('An endless sum is awkward, so the paper rearranges it. All the $P(k)$ together add up to 1. Start from 1 and subtract, for each $k$ from 0 to $z$, the probability of that $k$ times the chance that Alice does **not** catch up from there:'),
    FORM('$P = 1 - \\sum_{k=0}^{z} \\frac{\\lambda^{k} e^{-\\lambda}}{k!}\\left(1 - \\left(\\frac{q}{p}\\right)^{z-k}\\right)$', 'Only $z + 1$ terms: this is the form the paper turns into code.'),
    EX({
      title: 'Attacker with 10%, payee waits 1 block',
      given: '$q = 0.1$, $z = 1$, so $\\lambda = 1/9 ≈ 0.1111$ and $q/p = 1/9$.',
      steps: [
        ['Probabilities of each k up to z', '$P(0) = e^{-0.1111} ≈ 0.8948$; $P(1) ≈ 0.8948 \\cdot 0.1111 ≈ 0.0994$.'],
        ['Chance of not catching up from each k', '$k = 0$: one behind, $1 - 1/9 ≈ 0.8889$. $k = 1$: level already, $1 - 1 = 0$.'],
        ['Subtract from 1', '$P = 1 - (0.8948 \\cdot 0.8889 + 0.0994 \\cdot 0) ≈ 1 - 0.7954 =$ **0.2046**.']
      ],
      end: 'The paper’s table says 0.2045873 for q = 0.1, z = 1. That is almost twice the 0.111 of $q_1$: not knowing her head start makes Bob’s risk larger.'
    }),
    EX({
      title: 'Attacker with 10%, payee waits 2 blocks',
      given: 'From the Poisson example: $P(0) ≈ 0.8007$, $P(1) ≈ 0.1779$, $P(2) ≈ 0.0198$. And $q/p = 1/9$.',
      steps: [
        ['Chance of not catching up from each k', '$k = 0$: $1 - 1/81 ≈ 0.9877$. $k = 1$: $1 - 1/9 ≈ 0.8889$. $k = 2$: 0.'],
        ['Subtract from 1', YOU({ q: 'An attacker holds 10% of the computing power and the payee waits 2 blocks. The Poisson probabilities of the attacker’s secret progress are P(0) ≈ 0.8007, P(1) ≈ 0.1779, P(2) ≈ 0.0198, and the chances of not catching up from there are 0.9877, 0.8889 and 0. What is the paper’s probability P that the attacker succeeds? Give a decimal.', num: 0.051, calc: () => attackerSuccess(0.1, 2), tol: .0015,
          no: [[0.949, 'That is the part subtracted, the chance that the attacker fails. Take it away from 1.'], [0.0123, 'That is $q_2$ alone, as if Bob knew the attacker had nothing yet.']],
          why: '$0.8007 \\cdot 0.9877 + 0.1779 \\cdot 0.8889 ≈ 0.7909 + 0.1581 = 0.9490$, and $1 - 0.9490 ≈$ **0.051**. The paper: 0.0509779.' })]
      ],
      end: 'From one block to two, the risk fell from about 20% to about 5%.'
    }),
    WALK({ title: 'The paper’s C code, line by line', intro: 'Section 11 ends the derivation with a short program. You do not need to program to read it: each line is one step you have just done by hand.', code: CODE, steps: [
      { h: 'The two shares and λ', lines: [[4, 5]], d: '$p = 1 - q$, and $\\lambda = z\\,q/p$.' },
      { h: 'Start from 1', lines: [6], d: 'The rearranged formula begins with 1 and subtracts.' },
      { h: 'One round for each k from 0 to z', lines: [8], d: 'The ‹for› line repeats the next lines with k = 0, 1, …, z.' },
      { h: 'The Poisson term', lines: [[10, 12]], d: 'Start from $e^{-\\lambda}$, then multiply by $\\lambda/i$ for i = 1 … k: that builds $\\lambda^k e^{-\\lambda}/k!$ the same way as the trick in the worked example.' },
      { h: 'Subtract one term', lines: [13], d: '‹-=› means “take away”: subtract $P(k)\\,(1 - (q/p)^{z-k})$.' },
      { h: 'The answer', lines: [15], d: 'What is left is $P$, the attacker’s probability of success.' }
    ] }),
    P('With the program the paper prints tables, and the last one answers Bob’s question: how many blocks $z$ to wait so that $P$ falls below 0.1%?'),
    TABLE(['Attacker’s share q', 'z for P < 0.1%'], qs.slice(1).map(q => [pc(q, 0), String(blocksNeeded(q, 0.001))])),
    ASK({ q: 'In the paper’s table, an attacker with 10% requires 5 blocks for a risk below 0.1%, and one with 30% requires 24. How many does an attacker with 45% require?', opts: ['340', 'About 40', 'About 75'], a: 0,
      no: ['', 'Growing by a similar step each time would give that. But the factor $q/p$ creeps towards 1 as $q$ nears 50%, so each block helps less and less.', 'That is a straight continuation of the table’s first rows. Near 50% the numbers explode.'],
      why: 'At 45%, $q/p ≈ 0.82$: each block cuts the risk only a little. The paper’s answer is 340.' }),
    LAB('wait', { task: 'For an attacker with 25%, predict how many blocks bring the risk below 0.1%. Then move only the blocks waited until the verdict turns.' }),

    H('What the calculation assumes', 'limits'),
    P('Section 11 is a model, and its answer rests on its assumptions:'),
    UL('**The attacker is slower.** With $q \\ge p$ the attacker catches up for certain and no number of blocks helps.',
      '**No head start.** The fresh public key keeps Alice from mining ahead before the payment.',
      '**The honest blocks took their average time.** The Poisson step assumes the $z$ honest blocks came exactly on schedule. In reality they may come slowly, giving the attacker more time.'),
    P('The third point has been worked out exactly since. Grunspan and Pérez-Marco (2017) “correct the double spend race analysis given in Nakamoto’s foundational Bitcoin article” and find that more blocks are needed. For an attacker with 10%, the exact calculation gives P ≈ 0.18% after 5 blocks, so a payee needs 6 to stay below 0.1%.'),
    TABLE(['Attacker’s share q', 'Paper (Poisson): z', 'Exact: z'], [0.1, 0.2, 0.3].map(q => [pc(q, 0), String(blocksNeeded(q, 0.001)), String((() => { let z = 0; while (attackerSuccessExact(q, z) >= 0.001) z++; return z; })())])),
    TRAP('“Six blocks make a payment safe”', 'Safety depends on the attacker’s share. With 10%, six blocks leave a risk of about 0.02% in the paper’s model. With 30%, six blocks still leave about 13%.'),
    TRY({ title: 'Rebuild the table in a spreadsheet', intro: 'Twenty minutes with any spreadsheet program (Excel, LibreOffice, Google Sheets).', steps: [
      ['Predict', 'Before you start: for an attacker with 30%, guess the risk after 5 blocks.'],
      ['Run', 'Put q = 0.3 and z = 5 in two cells. In a column write k = 0 … 5. Next to it compute λ, then P(k) = λ^k·e^(−λ)/k! (spreadsheets have EXP and FACT), then P(k)·(1 − (q/p)^(z − k)). Subtract their sum from 1.', 'The paper’s table: 0.1773523 for q = 0.3, z = 5.'],
      ['Investigate', 'If your number is off, look at the row k = z: (q/p)^0 is 1, so that row adds nothing to the sum.'],
      ['Modify', 'Change z to 10, then try q = 0.2 and find the smallest z with a result below 0.001.', 'The paper: z = 11 for q = 0.2.'],
      ['Make', 'Suppose you sold something worth a month’s wages for bitcoin. Decide what share a cheater could rent, what risk you accept, and how many blocks you would wait.']
    ] })
  ],
  quiz: [
    { id: 'two-steps', sec: 'walk', tol: .2, unit: '%', vary: r => {
      const q = r.pick([0.2, 0.25, 0.3, 0.4]), [ask, v, how] = r.pick([
        ['closer by 2 blocks after the next 2 blocks', q * q, 'both blocks must be the attacker’s: $q \\cdot q$'],
        ['exactly as far behind as now after the next 2 blocks', 2 * q * (1 - q), 'one block of each kind, in either order: $2pq$'],
        ['2 blocks further behind after the next 2 blocks', (1 - q) * (1 - q), 'both blocks must be honest: $p \\cdot p$']]);
      return { q: `In the race of section 11, an attacker holds ${fmt(q * 100)}% of all computing power and is 3 blocks behind. What is the probability, in percent, that he is ${ask}?`, num: v * 100, calc: () => v * 100,
        no: [[q * 100, 'That is one block. Two blocks are found, each independently.'], [(1 - q) * 100, 'That is the honest share for one block.']].filter(([x]) => Math.abs(x - v * 100) > .2),
        why: `Each block is the attacker’s with chance ${fmt(q)} and honest with chance ${fmt(1 - q)}; ${how} ≈ **${fmt(v * 100, 1)}%**.` };
    } },
    { id: 'qz', sec: 'ruin', unit: '%', tol: .05, vary: r => {
      const q = r.pick([0.15, 0.2, 0.35]), z = r.pick([2, 3, 5]), v = Math.pow(q / (1 - q), z) * 100;
      const who = r.pick(['A mining pool that turned dishonest', 'A cheater who rented computing power', 'A group of attackers']);
      return { q: `${who} controls ${fmt(q * 100)}% of all computing power and is ${z} blocks behind the honest chain. Assuming the race goes on forever, what is the probability, in percent, that it ever draws level?`, num: v, calc: () => Math.pow(q / (1 - q), z) * 100,
        no: [[Math.pow(q, z) * 100, 'That is the chance that the next blocks are all the attacker’s. The ratio of the shares, q/p, is what is raised to the power.'], [(1 - Math.pow(1 - q, z)) * 100, 'That is the chance of at least one attacker block among the next few.']].filter(([x]) => Math.abs(x - v) > .05),
        why: `$(q/p)^z = (${fmt(q)}/${fmt(1 - q)})^{${z}} ≈$ **${fmt(v, 2)}%**.` };
    } },
    { id: 'one-more', sec: 'ruin', vary: r => {
      const q = r.pick([0.2, 0.25, 0.55, 0.6]), f = q / (1 - q);
      const opts = q >= 0.5 ? ['It stays at 100%', `It is multiplied by ${fmt(f, 2)}`, 'It halves'] : [`It is multiplied by ${fmt(f, 2)}`, 'It stays at 100%', 'It halves'];
      return { q: `An attacker has ${fmt(q * 100)}% of the computing power. How does his chance of ever catching up change when he starts one more block behind?`, opts, a: 0, keep: true,
        no: q >= 0.5 ? ['', `That ratio would apply to a slower attacker. With ${fmt(q * 100)}% he is not slower: he catches up for certain.`, 'Halving has no basis here; and with at least half the power, nothing shrinks.'] : ['', 'Certainty needs at least half of the power.', 'Halving would need q/p = 0.5, that is q = 1/3.'],
        why: q >= 0.5 ? 'With $p \\le q$ the attacker catches up for certain from any gap.' : `Each extra block multiplies the chance by $q/p = ${fmt(f, 2)}$.` };
    } },
    { id: 'lambda', sec: 'unknown', tol: .01, vary: r => {
      const q = r.pick([0.1, 0.2, 0.25, 0.4]), z = r.pick([3, 6, 12]), l = z * q / (1 - q);
      return { q: `A seller waits for ${z} blocks after the block that holds a payment. A dishonest buyer mines a secret chain with ${fmt(q * 100)}% of all computing power. How many secret blocks does the buyer find on average in that time?`, num: l, calc: () => z * q / (1 - q),
        no: [[z * q, `That uses q alone. The buyer finds q/p blocks for each honest block, not q.`], [z, 'That is the number of honest blocks.']].filter(([x]) => Math.abs(x - l) > .01),
        why: `$\\lambda = z\\,q/p = ${z} \\cdot ${fmt(q)}/${fmt(1 - q)} ≈$ **${fmt(l, 3)}**.` };
    } },
    { id: 'p-zero', sec: 'unknown', tol: .003, vary: r => {
      const l = r.pick([0.5, 1, 2]), v = Math.exp(-l);
      return { q: `In the Poisson model of section 11, the attacker is expected to find λ = ${fmt(l)} secret blocks while the payee waits. What is the probability that he has found none at all? Give a decimal.`, num: v, calc: () => Math.exp(-l),
        no: [[1 - l / 2, 'There is no straight-line rule; use $P(0) = e^{-\\lambda}$.'], [1 / (1 + l), 'That is not the Poisson formula. With $k = 0$: $\\lambda^0 = 1$ and $0! = 1$, so $P(0) = e^{-\\lambda}$.']].filter(([x]) => Math.abs(x - v) > .003),
        why: `$P(0) = e^{-${fmt(l)}} ≈$ **${fmt(v, 3)}**.` };
    } },
    { id: 'z-one', sec: 'combine', tol: .002, vary: r => {
      const q = r.pick([0.15, 0.2, 0.25]), f = q / (1 - q), v = attackerSuccess(q, 1);
      return { q: `An attacker holds ${fmt(q * 100)}% of the computing power, and the payee waits for just 1 block after the block with the payment. With the formula of section 11, what is the probability that the attacker succeeds? Give a decimal.`, num: v, calc: () => attackerSuccess(q, 1),
        hint: 'With z = 1 there are two terms, k = 0 and k = 1, and λ = q/p.',
        no: [[f, 'That is $q_1 = q/p$, as if the attacker certainly had no secret block yet.'], [1 - v, 'That is the chance that the attacker fails.']].filter(([x]) => Math.abs(x - v) > .002),
        why: `$\\lambda = q/p ≈ ${fmt(f, 4)}$. $P = 1 - e^{-\\lambda}(1 - q/p) - P(1) \\cdot 0 ≈$ **${fmt(v, 3)}**.` };
    } },
    { id: 'read-table', sec: 'combine', vary: r => {
      const q = r.pick([0.1, 0.15, 0.2, 0.25]), zs = { 0.1: [3, 4, 5, 6], 0.15: [6, 7, 8, 9], 0.2: [9, 10, 11, 12], 0.25: [13, 14, 15, 16] }[q], vals = zs.map(z => attackerSuccess(q, z)), need = zs.find((z, i) => vals[i] < 0.001);
      return { q: `A shop accepts at most a 0.1% risk of a double spend and assumes a cheater could have ${fmt(q * 100)}% of the computing power. The paper’s formula gives: ${zs.map((z, i) => `z = ${z}: ${fmt(vals[i] * 100, 4)}%`).join('; ')}. How many blocks should the shop wait at least?`, num: need, calc: () => need, unit: 'blocks',
        no: [[zs.find((z, i) => vals[i] < 0.01), 'That gets below 1%, not below 0.1%.'], [need - 1, 'At that z the risk is still above 0.1%.']].filter(([x]) => x !== need),
        why: `The first z with a risk below 0.1% is **${need}**.` };
    } },
    { id: 'assumes', sec: 'limits', q: 'Which of these does the calculation of section 11 assume?', sort: ['Assumed', 'Not assumed'],
      items: [
        ['The honest blocks the payee waited for came at their average pace', 0, 'The Poisson step takes the expected time per block; the exact analyses drop this.'],
        ['The attacker began his secret chain only when the payment was made', 0, 'The fresh public key, given shortly before signing, is what makes this hold.'],
        ['The payee can see how many secret blocks the attacker has', 1, 'The opposite: the Poisson step exists because the payee cannot see them.'],
        ['The attacker can get blocks with other people’s coins accepted', 1, 'Section 11 says honest nodes never accept a block with an invalid transaction.']
      ],
      why: 'The model limits the attacker to taking back his own payment, gives him no head start, and averages over his unseen progress as if the honest blocks were on schedule.' },
    { id: 'majority', sec: 'ruin', q: 'A shop hears that one group controls 55% of all computing power. It decides to wait 100 blocks instead of 6 before handing over goods. In the model of section 11, how much does the longer wait protect it against that group?',
      opts: ['Not at all: with the larger share the group catches up from any gap', 'A lot: the risk falls exponentially with every block', 'Somewhat: 100 blocks bring the risk to about 45%', 'Fully: after 100 blocks no chain can be replaced'], a: 0,
      no: ['', 'That holds only for an attacker with less than half. Here $q/p > 1$.', '45% is just 100% minus the group’s share; the model gives certainty.', 'With more than half of the power, any depth can be overtaken in time.'],
      why: 'With $p \\le q$, $q_z = 1$ for every $z$. Waiting only helps against a minority.' },
    { id: 'why-wait', sec: 'combine', q: 'Explain in three or four sentences why a payee who waits for more blocks is safer, and when waiting does not help.', write: '',
      solution: 'The attacker must replace the payment’s block and every block after it, while honest nodes keep adding blocks. With a smaller share, each extra block he is behind multiplies his chance of ever catching up by q/p, which is less than 1, so the risk falls roughly exponentially with the blocks waited. The payee cannot see the secret chain, so the paper averages over the attacker’s possible progress. If the attacker has at least half of the computing power, he catches up for certain and waiting does not help.',
      points: ['says the attacker must catch up with an honest chain that keeps growing', 'says each extra block multiplies the chance by q/p (less than 1)', 'mentions that the payee cannot see the attacker’s progress, so it is averaged over', 'says that with half or more of the computing power, waiting does not help'],
      why: 'The two ideas of section 11: the gambler’s ruin from a known gap, and the average over an unknown head start.' }
  ],
  cards: [
    { id: 'factor', sec: 'ruin', q: 'In a double-spend race, why does a slower attacker’s chance of catching up fall exponentially with the number of blocks he is behind?', a: 'Each block of gap has to be closed separately, each with chance q/p, so the chances multiply: (q/p)^z.' },
    { id: 'lambda-card', sec: 'unknown', q: 'What does λ = z·q/p stand for in section 11 of the Bitcoin whitepaper?', a: 'The number of blocks the attacker finds on average while the honest nodes find z.' },
    { id: 'optimistic', sec: 'limits', q: 'Where is the double-spend calculation in section 11 of the Bitcoin whitepaper too optimistic, and how many extra blocks does the exact calculation need for a 10% attacker at 0.1% risk?', a: 'It assumes the honest blocks came on schedule. The exact calculation needs 6 blocks instead of 5 (1 extra block) for a risk below 0.1%.' }
  ],
  challenges: [
    { lab: 'race', sec: 'ruin', q: 'An attacker with 40% of the computing power starts 3 blocks behind the honest chain. In about how many of 100 such races should he ever draw level? Decide, then run 100 races.', a: '$(0.4/0.6)^3 ≈ 0.30$, about 30 of 100. Any single batch of 100 varies by several races.' },
    { lab: 'wait', sec: 'combine', q: 'An attacker holds 40% of the computing power. With the formula of section 11, how many blocks must a payee wait for the risk of a successful double spend to fall below 0.1%?', a: '89, as in the paper’s table.' }
  ],
  rules: [
    { s: 'In the paper’s setup, Bob gives Alice a fresh public key “shortly before signing”, so she cannot have mined ahead before the payment.', sec: 'unknown', tried: 'the paper’s own argument (§11); it holds only if the payee really hands over a fresh key just before the payment, which the text says is the setup' },
    { s: 'Averaged over his unseen head start, the risk still falls roughly exponentially with the blocks waited.', sec: 'combine', all: () => qs.map(q => q), when: () => true, then: q => { const r = [10, 20, 30, 40].map(z => attackerSuccessSum(q, z + 10) / attackerSuccessSum(q, z)); return r.every(x => x < 1) && Math.max(...r) / Math.min(...r) < 2; }, show: q => `q = ${q}: the factor per 10 blocks stays within a factor 2 from z = 10 to 50` },
    { s: 'A gap of $z$ blocks is $z$ gaps of one, closed one after the other, so the chances multiply:', sec: 'ruin', all: () => qs.flatMap(q => [1, 2, 3, 5, 8].map(z => [q, z])), when: () => true, then: ([q, z]) => Math.abs(catchUp(q, z) - catchUpByWalking(q, z)) < 1e-6, show: ([q, z]) => `q = ${q}, z = ${z}` },
    { s: 'Each further block multiplies this by 1/9.', sec: 'ruin', all: () => Array.from({ length: 30 }, (_, z) => z), when: () => true, then: z => Math.abs(catchUpByWalking(0.1, z + 1) / catchUpByWalking(0.1, z) - 1 / 9) < 1e-6, show: z => `from ${z} to ${z + 1} blocks behind` },
    { s: 'Only an attacker with at least half of the computing power ($p \\le q$) catches up for certain.', sec: 'ruin', all: () => [0.45, 0.49, 0.5, 0.51, 0.6], when: () => true, then: q => (q >= 0.5) === (catchUpByWalking(q, 3, 400, 60000) > 0.99), show: q => `q = ${q}` },
    { s: 'With $q \\ge p$ the attacker catches up for certain and no number of blocks helps.', sec: 'limits', tried: 'the walk computed step by step: at q = 0.5 and 0.6 the chance from 3 behind tends to 1 (slowly at exactly 0.5); see the rule above' }
  ],
  sums: [
    ['catch-up at 30%, 2 behind, %', 18, () => catchUp(0.3, 2) * 100],
    ['q/p at 30%', 0.43, () => 0.3 / 0.7],
    ['q/p at 10%', 0.111, () => 1 / 9],
    ['(1/9)^2', 0.0123, () => 1 / 81],
    ['(1/9)^2 in %', 1.2, () => 100 / 81],
    ['lambda, q 0.1 z 2', 0.2222, () => 2 / 9],
    ['P(0), z 2', 0.8007, () => poisson(2 / 9, 0)],
    ['P(1), z 2', 0.1779, () => poisson(2 / 9, 1)],
    ['P(2), z 2', 0.0198, () => poisson(2 / 9, 2)],
    ['lambda, z 1', 0.1111, () => 1 / 9],
    ['P(0), z 1', 0.8948, () => poisson(1 / 9, 0)],
    ['P(1), z 1', 0.0994, () => poisson(1 / 9, 1)],
    ['1 - 1/9', 0.8889, () => 8 / 9],
    ['P(0)·(8/9)', 0.7954, () => poisson(1 / 9, 0) * 8 / 9],
    ['P, z 1, q 0.1', 0.2046, () => attackerSuccess(0.1, 1)],
    ['paper table z 1', 0.2045873, () => attackerSuccess(0.1, 1)],
    ['1 - 1/81', 0.9877, () => 1 - 1 / 81],
    ['first product, z 2', 0.7909, () => 0.8007 * 0.9877],
    ['second product, z 2', 0.1581, () => 0.1779 * 0.8889],
    ['sum, z 2', 0.949, () => 0.8007 * 0.9877 + 0.1779 * 0.8889],
    ['P, z 2, q 0.1', 0.051, () => attackerSuccess(0.1, 2)],
    ['paper table z 2', 0.0509779, () => attackerSuccess(0.1, 2)],
    ['z for 10%', 5, () => blocksNeeded(0.1, 0.001)],
    ['z for 30%', 24, () => blocksNeeded(0.3, 0.001)],
    ['z for 45%', 340, () => blocksNeeded(0.45, 0.001)],
    ['z for 20%', 11, () => blocksNeeded(0.2, 0.001)],
    ['z for 40%', 89, () => blocksNeeded(0.4, 0.001)],
    ['q/p at 45%', 0.82, () => 0.45 / 0.55],
    ['exact P at q 0.1, z 5, %', 0.18, () => attackerSuccessExact(0.1, 5) * 100],
    ['exact z for 10%', 6, () => { let z = 0; while (attackerSuccessExact(0.1, z) >= 0.001) z++; return z; }],
    ['paper P at 10%, z 6, %', 0.02, () => attackerSuccess(0.1, 6) * 100],
    ['paper P at 30%, z 6, %', 13, () => attackerSuccess(0.3, 6) * 100],
    ['paper table q .3 z 5', 0.1773523, () => attackerSuccess(0.3, 5)],
    ['risk after one block, %', 20, () => attackerSuccess(0.1, 1) * 100],
    ['risk after two blocks, %', 5, () => attackerSuccess(0.1, 2) * 100],
    ['about 80% none', 80, () => poisson(2 / 9, 0) * 100],
    ['18% one block', 18, () => poisson(2 / 9, 1) * 100],
    ['2% two blocks', 2, () => poisson(2 / 9, 2) * 100],
    ['catch-up at 40%, 3 behind', 0.3, () => catchUp(0.4, 3)]
  ],
  checked: '2026-12-26',
  claims: [
    ['An attacker cannot create value or take money that never belonged to him; honest nodes never accept a block with an invalid transaction. He can only try to take back money he recently spent.', 'walk', PAPER + ', §11, p. 6', '', '“An attacker can only try to change one of his own transactions to take back money he recently spent.”'],
    ['The race between the honest chain and an attacker chain is a binomial random walk.', 'walk', PAPER + ', §11, p. 6', '', '“The race between the honest chain and an attacker chain can be characterized as a Binomial Random Walk.”'],
    ['A slower attacker needs a lucky lunge forward early on.', 'walk', PAPER + ', §11, p. 7', '', '“if he doesn\'t make a lucky lunge forward early on, his chances become vanishingly small”'],
    ['The probability of catching up is analogous to the gambler’s ruin: (q/p)^z if p > q, else 1.', 'ruin', PAPER + ', §11, p. 6', '', '“The probability of an attacker catching up from a given deficit is analogous to a Gambler\'s Ruin problem.”'],
    ['The receiver gives the sender a new public key shortly before signing, which keeps the sender from preparing a chain ahead of time.', 'unknown', PAPER + ', §11, p. 7', '', '“This prevents the sender from preparing a chain of blocks ahead of time”'],
    ['Assuming the honest blocks took the average expected time, the attacker’s progress is a Poisson distribution with expected value λ = z q/p.', 'unknown', PAPER + ', §11, p. 7', '', '“assuming the honest blocks took the average expected time per block, the attacker\'s potential progress will be a Poisson distribution”'],
    ['The paper multiplies the Poisson density of each amount of progress by the probability of catching up from there, and rearranges to avoid the infinite tail.', 'combine', PAPER + ', §11, p. 7', '', '“we multiply the Poisson density for each amount of progress he could have made by the probability he could catch up from that point”'],
    ['The paper’s tables: q = 0.1, z = 1: P = 0.2045873; z = 2: 0.0509779; q = 0.3, z = 5: 0.1773523; z for P < 0.1%: 5, 8, 11, 15, 24, 41, 89, 340 for q = 0.10 … 0.45.', 'combine', PAPER + ', §11, p. 8', '', '“Solving for P less than 0.1%...”'],
    ['Grunspan and Pérez-Marco correct Nakamoto’s double-spend analysis and find that more confirmations are needed than he suggested; for q = 10% they need 6 instead of 5 for P < 0.1%.', 'limits', 'Grunspan & Pérez-Marco (2017), Double spend races, arXiv:1702.02867, abstract and table 1 (read through a fetch tool, which summarised the table)', 'https://arxiv.org/abs/1702.02867v3', '“We correct the double spend race analysis given in Nakamoto\'s foundational Bitcoin article”']
  ],
  more: [['Grunspan & Pérez-Marco (2017), Double spend races', 'https://arxiv.org/abs/1702.02867v3', 'The exact version of the section 11 calculation, for readers who want the next step in the maths.']]
});
}
