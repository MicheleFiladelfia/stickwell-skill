/* Lesson 2: whitepaper sections 3, 4, 5 and 6. */
'use strict';
{
const PAPER = 'Nakamoto (2008), Bitcoin: A Peer-to-Peer Electronic Cash System';
const t = n => n.toLocaleString('en');

/* For the rule on rewriting: change block k of n, then repair the chain the only way the rules allow, and count the blocks mined again. */
const repairs = (n, k) => {
  const D = 1, blocks = []; let prev = '0'.repeat(64);
  for (let i = 0; i < n; i++) { const m = mineBlock(prev, 'pay ' + i, D); blocks.push({ prev, data: 'pay ' + i, nonce: m.nonce }); prev = m.hash; }
  const hashOf = b => sha256(blockText(b.prev, b.data, b.nonce));
  blocks[k - 1].data = 'pay ' + (k - 1) + ' to Mallory';
  let mined = 0;
  for (;;) {
    const bad = blocks.findIndex((b, i) => !meets(hashOf(b), D) || (i > 0 && b.prev !== hashOf(blocks[i - 1])));
    if (bad < 0) return mined;
    const b = blocks[bad]; b.prev = bad ? hashOf(blocks[bad - 1]) : '0'.repeat(64); b.nonce = mineBlock(b.prev, b.data, D).nonce; mined++;
  }
};
const shareWithZeros = d => { let hit = 0; const N = 40000; for (let i = 0; i < N; i++) if (meets(sha256('sample ' + i), d)) hit++; return hit / N; };

addLesson({
  id: 'work', lane: 'paper', title: 'Proof-of-work and the longest chain', mins: 35,
  short: 'Whitepaper §3–6: hashes, the chain of blocks, proof-of-work, forks and the longest chain',
  idea: 'Each block carries a proof that many hashes were tried, and the hash of the block before. Rewriting an old block means redoing its work and all the work after it, faster than the honest nodes add new blocks.',
  leads: 'An attacker with less computing power could still get lucky for a while. How likely is that, and how many blocks should a payee wait?',
  needs: ['coins'],
  goals: [
    ['say what a hash does when the data changes, and why it cannot be steered', 'hash'],
    ['compute the average number of tries for a hash that must begin with a given number of zeros', 'pow'],
    ['explain why changing an old block means redoing it and every block after it', 'chain', 'pow'],
    ['follow how nodes settle on one branch after two blocks are found at once', 'longest'],
    ['work out how the time between blocks depends on computing power and difficulty', 'pace']
  ],
  blocks: [
    H('Fingerprints of data', 'hash'),
    P('Lesson 1 ended with a question: how can strangers agree on one order of payments? Sections 3 and 4 answer it with one tool used twice, the [[hash]]. A hash function turns any data into a short fixed-size number. Bitcoin uses [[SHA-256]], whose result has 256 bits, written as 64 [[hexadecimal]] digits (0–9 and a–f, each standing for 4 bits).'),
    P('The US standard that defines SHA-256 promises two things. First: “Any change to a message will, with a very high probability, result in a different message digest.” Second, it is “computationally infeasible” to find a message for a given digest. The only way to get a hash with some property is to try inputs until one fits.'),
    ASK({ q: 'The SHA-256 hash of “Alice pays Bob 5 coins” is 64 hexadecimal digits long. You change the 5 into a 6. How many of the 64 digits of the hash change?', opts: ['About 60', 'One or two, near the end', 'About 32, the second half'], a: 0,
      no: ['', 'The change is small, but SHA-256 is built to scramble the whole result for any change.', 'No part of the hash belongs to one part of the text.'],
      why: 'The new hash looks unrelated to the old one. Each digit then matches the old one only by chance, 1 time in 16, so about 64 / 16 = 4 stay and about 60 change.' }),
    LAB('hasher', { task: 'Change a single letter of the text and count how many digits of the hash change. Then try to change the text so that the hash begins with 0. How many attempts did it take?' }),

    H('A chain of blocks', 'chain'),
    P('The design starts from a [[timestamp server]]: it collects items into a [[block]], hashes the block and publishes the hash widely, for example in a newspaper. The hash proves that the data existed at that time. “Each timestamp includes the previous timestamp in its hash, forming a chain.”'),
    P('So a block holds its payments and the hash of the block before. Change a payment in an old block and that block’s hash changes; the next block still names the old hash, and the link is broken where everybody can see it.'),
    ASK({ q: 'Mallory changes a payment in block 2 of a chain of five blocks. Then she recomputes the hash of block 2, writes it into block 3, recomputes block 3, and so on to block 5. Each hash takes a computer far less than a second. Would anyone notice?', opts: ['Not from the chain itself: every link fits again', 'Yes: block 3 still names the old hash of block 2', 'Yes: SHA-256 refuses to hash a changed payment'], a: 0,
      no: ['', 'She replaced that name too. A chain that she rebuilt from block 2 on is consistent.', 'SHA-256 hashes any data; it has no idea what a payment is.'],
      why: 'Links alone show that something changed only to people who kept the old hashes, like the newspaper readers above. Without a newspaper, rebuilding a chain must be made expensive.' }),

    H('Proof-of-work', 'pow'),
    P('To make rewriting expensive, Bitcoin adds a cost to every block. A block also holds a [[nonce]], a number with no meaning of its own. A block only counts if its hash begins with a required number of zeros. Since the hash cannot be steered, a [[miner|miner]] tries nonce after nonce until one fits. This is [[proof-of-work]]: the hash itself proves that much work was done, and anyone can check it by computing one hash.'),
    P('The paper counts zero *bits*; here we count zero hexadecimal digits, so one digit is 4 bits. Each digit of a fresh hash is 0 with chance 1 in 16. (Today’s software compares the hash with a target number, which allows finer steps.)'),
    EX({
      title: 'How many tries for four zeros?',
      given: 'A block counts only if its hash begins with 0000.',
      steps: [
        ['Chance that one try fits', 'Each of the four digits must be 0: $\\left(\\frac{1}{16}\\right)^4 = \\frac{1}{65\\,536}$.'],
        ['Average number of tries', 'If each try fits with chance $\\frac{1}{N}$, it takes $N$ tries on average: **65,536**.'],
        ['Cost of checking', 'Anyone who receives the block computes its hash once and sees the four zeros: **1** hash.']
      ],
      end: 'One more zero multiplies the work by 16; the check stays one hash. The paper: the work “is exponential in the number of zero bits required and can be verified by executing a single hash”.'
    }),
    FORM('$\\text{average tries} = 16^{d} = 2^{4d}$', '$d$: zero hexadecimal digits required at the start of the hash, $4d$ the same in zero bits.'),
    YOU({ unit: 'tries', vary: r => {
      const bits = r.pick([true, false]), d = bits ? r.pick([12, 16, 20]) : r.pick([3, 5]), n = bits ? 2 ** d : 16 ** d;
      return { q: bits ? `A hash must begin with ${d} zero bits. How many tries does a miner need on average?` : `A hash must begin with ${d} zero hexadecimal digits. How many tries does a miner need on average?`, num: n, calc: () => n,
        no: [[bits ? 16 ** d : 2 ** d, bits ? 'That counts hexadecimal digits. A bit is 0 with chance 1 in 2.' : 'That counts bits. A hexadecimal digit is 0 with chance 1 in 16.'], [bits ? d * 2 : d * 16, 'Chances multiply: each extra zero multiplies the tries, it does not add to them.']].filter(([x]) => x !== n),
        why: bits ? `Each bit is 0 with chance 1/2, so $2^{${d}}$ = **${t(n)}** tries.` : `Each digit is 0 with chance 1/16, so $16^{${d}}$ = **${t(n)}** tries.` };
    } }),
    P('Now Mallory’s rewrite costs real work. In the paper’s words, “the work to change the block would include redoing all the blocks after it”.'),
    ASK({ q: 'Before you touch the chain below: if you change the payment in block 2 of a 4-block chain, how many blocks will you have to mine again so every block counts?', opts: ['3 blocks (blocks 2, 3, and 4)', '1 block (only block 2)', 'All 4 blocks', '2 blocks (blocks 2 and 3)'], a: 0,
      no: ['', 'Mining block 2 gives it a new hash, which breaks the link stored in block 3—and fixing block 3 breaks block 4.', 'Block 1 comes before block 2, so its hash does not change.', 'Fixing block 3 gives it a new hash too, so block 4 breaks as well.'],
      why: 'Block 2 and every block after it: **3 blocks** (2, 3, and 4). Try it below.' }),
    LAB('miner', { task: 'Change the payment in block 2 (for example, to Mallory), then make all four blocks count again.' }),
    P('Which blocks did you have to mine, and why the later ones too? Each block names the hash of the one before. Mining block 2 again gives it a new hash, so block 3 names an old hash and must be mined again, and so on to the end of the chain.'),
    KEYP('To change a payment in a block, an attacker must mine that block and every block after it again.'),

    H('The longest chain', 'longest'),
    P('Who decides which chain is the real one? The whitepaper rejects “one-IP-address-one-vote”, because anybody “able to allocate many IPs” could outvote everybody. Proof-of-work is “essentially one-CPU-one-vote”: “the majority decision is represented by the longest chain, which has the greatest proof-of-work effort invested in it.”'),
    FLOW([['New transactions are broadcast', 'to all nodes.'], ['Each node collects them into a block', 'and checks them.'], ['Each node looks for a proof-of-work', 'for its block.'], ['A node that finds one broadcasts the block', ''], ['Nodes accept it only if all its payments are valid and not already spent', ''], ['Nodes build the next block on top of it', 'using its hash as the previous hash.']], { cap: 'The six steps of running the network. Step 5 is where a double spend is refused.', loop: 'the next block starts the same round again' }),
    P('Sometimes two nodes find the next block at almost the same moment. Then, the paper says, nodes work on the one they received first, “but save the other branch in case it becomes longer.”'),
    ASK({ q: 'Two blocks, D and D′, both extend the same chain and are found at almost the same moment. Your node received D first. A few minutes later, another node adds block E on top of D′. What does your node do?', opts: ['It switches to the branch with D′ and E', 'It stays with D, because it saw D first', 'It accepts D, D′ and E all together'], a: 0,
      no: ['', '“First received” only decides while the branches are equally long. Nodes “always consider the longest chain to be the correct one”.', 'One chain has one block in each place. D and D′ compete for the same place.'],
      why: 'The branch D′–E is now longer. The paper: “the nodes that were working on the other branch will then switch to the longer one.”' }),
    LAB('fork', { task: 'Step through the five pictures. Before the fourth one, decide where the nodes will end up.' }),
    P('Now the double spend of lesson 1 has a referee. Alice’s two payments cannot both sit in the chain: step 5 of the six steps refuses a block whose payment spends an output that is already spent. To undo her payment to Bob, Alice would need a branch without it that grows longer than the honest one. That means mining the block with the payment and every block after it again, while the honest nodes keep adding blocks. Section 4: “If a majority of CPU power is controlled by honest nodes, the honest chain will grow the fastest and outpace any competing chains.”'),
    TRAP('“Longest” means the most blocks', 'The paper means the chain with the “greatest proof-of-work effort invested in it”. Today’s nodes say it plainly: they “always follow the most difficult chain to recreate”. A long chain of easy blocks loses against a shorter chain of harder ones.'),

    H('Rewards and pace', 'pace'),
    P('Why would anyone spend electricity on this? Section 6: the first transaction of each block “starts a new coin owned by the creator of the block”, and the block’s creator also collects the [[transaction fee|fees]] of lesson 1. That is also how coins enter circulation without a mint.'),
    P('The pace is held steady. The time between blocks is the average number of tries divided by the number of tries the whole network makes per second. If computers get faster, blocks would come quicker, so the [[difficulty]] goes up: section 4 uses “a moving average targeting an average number of blocks per hour”. Today’s software adjusts every 2,016 blocks so that they take two weeks, which is 10 minutes per block.'),
    YOU({ unit: 'minutes', vary: r => {
      const f = r.pick([2, 3, 4]), m = 10 / f;
      return { q: `Blocks come every 10 minutes on average. The total computing power of the network becomes ${f} times as large, and the difficulty has not been adjusted yet. How many minutes between blocks now, on average?`, num: m, calc: () => 10 / f, tol: .05,
        no: [[10 * f, 'More tries per second find a block sooner, not later.'], [10, 'The average number of tries stays the same, but they are made faster.']],
        why: `Time = tries needed ÷ tries per second. The tries needed stay the same and the speed is ${f} times as large: 10 / ${f} ≈ **${fmt(m, 1)}** minutes, until the difficulty catches up.` };
    } }),
    P('Section 6 adds an argument about motive. An attacker with more power than everybody else “ought to find it more profitable to play by the rules”, earning new coins, than to undermine “the validity of his own wealth”. That is an argument about incentives, not a proof. Lesson 3 deals with attackers who have less power than the honest nodes.')
  ],
  quiz: [
    { id: 'tries', sec: 'pow', unit: 'tries', vary: r => {
      const d = r.pick([2, 4, 6]), n = 16 ** d, story = r.pick(['A puzzle website', 'A spam filter', 'A small test network']);
      return { q: `${story} accepts a message only if its SHA-256 hash begins with ${d} zero hexadecimal digits. How many tries does a sender need on average?`, num: n, calc: () => n,
        no: [[16 * d, 'Chances multiply for each digit: 16 × 16 × …, not 16 + 16 + ….'], [2 ** d, 'A hexadecimal digit is 0 with chance 1 in 16, not 1 in 2.']],
        why: `$16^{${d}}$ = **${t(n)}** tries on average.` };
    } },
    { id: 'check-cost', sec: 'pow', q: 'A miner tried about 65,000 nonces before finding a block whose hash begins with 0000. How much work does another node need to check that the block meets the rule?',
      opts: ['One hash: compute the block’s hash and look at its start', 'About 65,000 hashes, to repeat the search', 'About 32,000 hashes, half the search on average', 'None: the miner’s signature proves it'], a: 0,
      no: ['', 'The nonce is in the block. The checker does not search; it hashes the block as it is.', 'There is nothing to search for: the winning nonce is given.', 'A signature would only prove who sent it, not that the hash meets the rule.'],
      why: 'Finding takes many tries; checking takes one hash. That asymmetry is what makes the proof useful.' },
    { id: 'redo', sec: 'pow', unit: 'blocks', vary: r => {
      const n = r.pick([6, 8, 10]), k = r.pick([2, 3, 4]), redo = n - k + 1;
      return { q: `A chain has ${n} blocks. An attacker changes a payment in block ${k}. How many blocks must the attacker mine again for the chain to count?`, num: redo, calc: () => n - k + 1,
        no: [[1, 'Mining block ' + k + ' again changes its hash, so the block after it names an old hash.'], [n - k, `Block ${k} itself has to be mined again too.`], [n, `Blocks 1 to ${k - 1} still fit: they come before the change.`]].filter(([x]) => x !== redo),
        why: `Blocks ${k} to ${n}: **${redo}** blocks.` };
    } },
    { id: 'avalanche', sec: 'hash', vary: r => {
      const [q, a, why] = r.pick([
        ['Two files have the same SHA-256 hash. What is the most reasonable conclusion?', 0, 'Two different files with the same hash are so unlikely that the standard calls finding them computationally infeasible.'],
        ['You want a text whose SHA-256 hash begins with 00. What is the only practical way to get one?', 1, 'A hash cannot be steered: you change the text and try again, about 256 times on average.'],
        ['A one-letter typo is fixed in a long contract. What happens to the contract’s SHA-256 hash?', 2, 'Any change gives a hash that looks unrelated to the old one.']]);
      return { q, a, keep: true, why,
        opts: ['The files are almost certainly identical', 'Change the text and hash it again until it fits', 'It changes into a seemingly unrelated hash', 'Work backwards from the wanted hash to the text'],
        no: [a === 0 ? '' : 'That is the conclusion when two hashes match. Here nothing is being compared.', a === 1 ? '' : 'Trying is how to search for a hash with a property; here nothing is searched.', a === 2 ? '' : 'That is what happens after a change; here nothing was changed.', 'Working backwards is exactly what the standard calls computationally infeasible.'] };
    } },
    { id: 'vote', sec: 'longest', q: 'Why does the whitepaper count votes by proof-of-work instead of one vote per IP address?',
      opts: ['Anybody able to get many IP addresses could outvote everybody else', 'IP addresses change too often to be counted', 'Nodes have no IP address in a peer-to-peer network', 'Proof-of-work hides who is voting, IP addresses do not'], a: 0,
      no: ['', 'The paper’s reason is not churn: it is that addresses are cheap to collect.', 'Nodes do have addresses; they talk to each other over the internet.', 'The paper does not argue about privacy here.'],
      why: 'Section 4: “it could be subverted by anyone able to allocate many IPs”. Computing power is costly to multiply.' },
    { id: 'which-branch', sec: 'longest', q: 'Your node holds a chain ending in block D. It then receives a branch that splits off before D and is two blocks longer, but one of its blocks spends an output that is already spent. What does your node do?',
      opts: ['It keeps its own chain and refuses the branch', 'It switches to the branch, because it is longer', 'It switches, but removes the bad payment from that block', 'It asks the miner of the branch to fix the block'], a: 0,
      no: ['', 'Length only counts among valid blocks. Step 5: nodes accept a block only if its payments are valid and not already spent.', 'Removing a payment changes the block’s hash, so its proof-of-work would no longer fit.', 'Nodes do not negotiate; they refuse invalid blocks.'],
      why: 'A block with a spent output is not valid, so the branch does not count, however long it is.' },
    { id: 'pace-q', sec: 'pace', unit: 'minutes', tol: .5, vary: r => {
      const z = r.pick([3, 4, 5]), f = r.pick([1.5, 2]), mins = 10 * 16 / f;
      return { q: `In a network, blocks come every 10 minutes when a hash must begin with ${z} zero hexadecimal digits. The rule is raised to ${z + 1} zeros, and the network’s computing power becomes ${f} times as large. How many minutes between blocks now, on average?`, num: mins, calc: () => 10 * 16 / f,
        no: [[160, 'The extra zero gives 16 times the tries, but the network also makes them faster.'], [10 * f / 16 * 16, 'Faster computers shorten the time: divide by the growth, do not multiply.'], [10 / f, 'One more zero multiplies the tries by 16.']].filter(([x]) => Math.abs(x - mins) > .5),
        why: `16 times the tries at ${f} times the speed: 10 × 16 / ${f} ≈ **${fmt(mins, 1)}** minutes.` };
    } },
    { id: 'why-hard', sec: 'chain', q: 'Explain to a friend in three or four sentences why changing a payment that is ten blocks deep is hard, even though computing one hash takes no time at all.', write: '',
      solution: 'Each block holds the hash of the block before, so changing a payment changes its block’s hash and breaks the link to every later block. A block only counts with a proof-of-work: a hash that begins with many zeros, which takes a huge number of tries. So the cheater must redo the work of that block and of all ten after it. Meanwhile honest nodes keep adding blocks, and nodes follow the chain with the most work, so the cheater must also overtake them.',
      points: ['says that each block names the hash of the one before', 'says that a block only counts with a proof-of-work that takes many tries', 'says that the block and all later blocks must be redone', 'says that the honest chain keeps growing and the longest (most work) chain wins'],
      why: 'One hash is cheap; a valid block is not, and a rewrite needs many valid blocks in a race.' }
  ],
  cards: [
    { id: 'link', sec: 'chain', q: 'Why is a chain of hashes alone, without proof-of-work, not enough to stop a rewrite?', a: 'Anyone can recompute every hash after a change in moments. Only proof-of-work makes each block costly to redo.' },
    { id: 'asym', sec: 'pow', q: 'What makes proof-of-work useful as evidence?', a: 'Finding a fitting hash takes many tries, but anyone can check it with one hash.' },
    { id: 'tie', sec: 'longest', q: 'What do Bitcoin nodes do when two valid blocks for the same place in the chain arrive at almost the same time?', a: 'Work on the one received first, keep the other, and switch if the other branch becomes longer.' }
  ],
  challenges: [
    { lab: 'miner', sec: 'pow', q: 'A chain has 4 blocks, and a block counts only if its hash begins with 000. You change the payment in block 1. About how many tries will it take in total to make the chain count again?', a: 'All four blocks must be mined again, about 4 × 4,096 = 16,384 tries on average. Your count will differ: each search is luck.' },
    { lab: 'hasher', sec: 'hash', q: 'You change a text again and again, hashing it with SHA-256 each time. About how many attempts should it take to find one whose hash (in hexadecimal) begins with 00?', a: '256 on average, since each of the two digits is 0 with chance 1 in 16. Any single search can take far more or far fewer.' },
    { lab: 'fork', sec: 'longest', q: 'Two blocks D and D′ extend the same chain at almost the same time: 6 nodes work on top of D, 4 on top of D′. Then a node finds the next block on top of D. Where do all the nodes end up?', a: 'On the branch with D and the new block; D′ is dropped, and its payments wait for a later block unless they are already on the D side.' }
  ],
  rules: [
    { s: 'Since the hash cannot be steered, a miner tries nonce after nonce until one fits.', sec: 'pow', tried: 'rests on FIPS 180-4 (no message can be found for a given digest); searched for shortcuts in mining: none that steer SHA-256, only faster hardware' },
    { s: 'Alice’s two payments cannot both sit in the chain: step 5 of the six steps refuses a block whose payment spends an output that is already spent.', sec: 'longest', tried: 'whitepaper §5 step 5 (“valid and not already spent”); the miner model of this lesson never checks payments, so the rule rests on the paper and on today’s nodes refusing such blocks' },
    { s: 'One more zero multiplies the work by 16; the check stays one hash.', sec: 'pow', all: () => [1, 2], when: () => true, then: d => Math.abs(shareWithZeros(d) * 16 ** d - 1) < 0.25, show: d => `${d} zero digits: share of 40,000 hashes that fit, times 16^${d}` },
    { s: 'To change a payment in a block, an attacker must mine that block and every block after it again.', sec: 'pow', all: () => [2, 3, 4, 5].flatMap(n => Array.from({ length: n }, (_, i) => [n, i + 1])), when: () => true, then: ([n, k]) => repairs(n, k) === n - k + 1, show: ([n, k]) => `block ${k} of ${n}` }
  ],
  sums: [
    ['digits that stay when a hash changes', 4, () => 64 / 16],
    ['digits that change', 60, () => 64 - 64 / 16],
    ['hex digits in 256 bits', 64, () => 256 / 4],
    ['tries for four zeros', 65536, () => 16 ** 4],
    ['tries in the miner lab', 4096, () => 16 ** 3],
    ['tries to repair all four blocks', 16384, () => 4 * 16 ** 3],
    ['tries for two zeros', 256, () => 16 ** 2],
    ['minutes per block today', 10, () => 1209600 / 2016 / 60]
  ],
  checked: '2026-12-26',
  claims: [
    ['SHA-256 gives a 256-bit digest.', 'hash', 'NIST, FIPS 180-4 Secure Hash Standard (2015), §6.2', 'https://csrc.nist.gov/files/pubs/fips/180-4/final/docs/fips180-4.pdf', '“The final result of SHA-256 is a 256-bit message digest.”'],
    ['Any change to a message gives, with very high probability, a different digest.', 'hash', 'NIST, FIPS 180-4 Secure Hash Standard (2015), Explanation', 'https://csrc.nist.gov/files/pubs/fips/180-4/final/docs/fips180-4.pdf', '“Any change to a message will, with a very high probability, result in a different message digest.”'],
    ['It is computationally infeasible to find a message for a given digest, or two messages with the same digest.', 'hash', 'NIST, FIPS 180-4 Secure Hash Standard (2015), Explanation', 'https://csrc.nist.gov/files/pubs/fips/180-4/final/docs/fips180-4.pdf', '“it is computationally infeasible 1) to find a message that corresponds to a given message digest”'],
    ['A timestamp server hashes a block of items and publishes the hash widely, as in a newspaper.', 'chain', PAPER + ', §3, p. 2', '', '“A timestamp server works by taking a hash of a block of items to be timestamped and widely publishing the hash”'],
    ['Each timestamp includes the previous one in its hash, forming a chain.', 'chain', PAPER + ', §3, p. 2', '', '“Each timestamp includes the previous timestamp in its hash, forming a chain”'],
    ['The proof-of-work searches for a value whose hash begins with a number of zero bits; the work is exponential in their number and is checked with one hash.', 'pow', PAPER + ', §4, p. 3', '', '“The average work required is exponential in the number of zero bits required and can be verified by executing a single hash.”'],
    ['Changing a block requires redoing all blocks after it.', 'pow', PAPER + ', §4, p. 3', '', '“the work to change the block would include redoing all the blocks after it”'],
    ['Today a header hash must be at or below a target.', 'pow', 'Bitcoin Developer Reference: Block Chain', 'https://developer.bitcoin.org/reference/block_chain.html', '“this block’s header hash must be less than or equal to”'],
    ['One-IP-one-vote could be subverted by whoever can allocate many IPs; proof-of-work is one-CPU-one-vote, and the longest chain has the most work.', 'longest', PAPER + ', §4, p. 3', '', '“Proof-of-work is essentially one-CPU-one-vote.”'],
    ['The six steps of the network; nodes accept a block only if its transactions are valid and not already spent.', 'longest', PAPER + ', §5, p. 3', '', '“Nodes accept the block only if all transactions in it are valid and not already spent.”'],
    ['On a tie, nodes work on the first block received but save the other branch, and switch when it becomes longer.', 'longest', PAPER + ', §5, p. 3', '', '“save the other branch in case it becomes longer”'],
    ['If honest nodes control a majority of CPU power, the honest chain grows fastest.', 'longest', PAPER + ', §4, p. 3', '', '“the honest chain will grow the fastest and outpace any competing chains”'],
    ['Today’s nodes follow the chain that is most difficult to recreate.', 'longest', 'Bitcoin Developer Guide: Block Chain', 'https://developer.bitcoin.org/devguide/block_chain.html', '“normal peers always follow the most difficult chain to recreate”'],
    ['The first transaction of a block starts a new coin owned by the creator of the block.', 'pace', PAPER + ', §6, p. 4', '', '“the first transaction in a block is a special transaction that starts a new coin owned by the creator of the block”'],
    ['The difficulty follows a moving average targeting a number of blocks per hour.', 'pace', PAPER + ', §4, p. 3', '', '“a moving average targeting an average number of blocks per hour”'],
    ['Today the difficulty is adjusted every 2,016 blocks, aiming at two weeks (1,209,600 seconds) for them.', 'pace', 'Bitcoin Developer Guide: Block Chain', 'https://developer.bitcoin.org/devguide/block_chain.html', '“The ideal value is 1,209,600 seconds (two weeks).”'],
    ['A greedy attacker with more power ought to find playing by the rules more profitable.', 'pace', PAPER + ', §6, p. 4', '', '“He ought to find it more profitable to play by the rules”']
  ],
  more: [['Bitcoin Developer Guide: Block Chain', 'https://developer.bitcoin.org/devguide/block_chain.html', 'How today’s software does what sections 3 to 6 describe: headers, targets, difficulty, forks.']]
});
}
