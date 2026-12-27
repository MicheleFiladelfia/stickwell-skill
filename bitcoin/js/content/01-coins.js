/* Lesson 1: whitepaper sections 1, 2, 6 (fees) and 9. */
'use strict';
{
const PAPER = 'Nakamoto (2008), Bitcoin: A Peer-to-Peer Electronic Cash System';
const c = x => String(+x.toFixed(4));          // coins as written: 0.002, 0.09, 1.45

/* The chain of signatures of section 2, redrawn: three payments, each signed by the owner before. */
const chainSvg = (() => {
  const box = (x, i) => `<g transform="translate(${x} 0)">
    <rect x="0" y="8" width="104" height="176" fill="var(--bg2)" stroke="var(--ink2)" stroke-width="1.5"/>
    <text x="52" y="28" text-anchor="middle" font-size="13" font-weight="700" fill="var(--ink)">Payment ${i}</text>
    <rect x="8" y="38" width="88" height="34" fill="var(--bg)" stroke="var(--rule)"/><text x="52" y="52" text-anchor="middle" font-size="12" fill="var(--ink)">hash of</text><text x="52" y="66" text-anchor="middle" font-size="12" fill="var(--ink)">payment ${i - 1}</text>
    <rect x="8" y="80" width="88" height="34" fill="var(--bg)" stroke="var(--rule)"/><text x="52" y="94" text-anchor="middle" font-size="12" fill="var(--ink)">owner ${i}’s</text><text x="52" y="108" text-anchor="middle" font-size="12" fill="var(--ink)">public key</text>
    <rect x="8" y="132" width="88" height="40" fill="var(--bg)" stroke="var(--t0)" stroke-width="2"/><text x="52" y="148" text-anchor="middle" font-size="12" fill="var(--ink)">signed with</text><text x="52" y="163" text-anchor="middle" font-size="12" fill="var(--ink)">owner ${i - 1}’s key</text>
    <path d="M52 114v14" stroke="var(--ink2)" stroke-width="1.5"/><path d="M47 124l5 6 5-6" fill="none" stroke="var(--ink2)" stroke-width="1.5"/></g>`;
  const link = x => `<path d="M${x - 8} 97 C ${x + 10} 97, ${x + 8} 152, ${x + 26} 152" fill="none" stroke="var(--t0)" stroke-width="2" stroke-dasharray="4 3"/><path d="M${x + 20} 147l7 5-7 5" fill="none" stroke="var(--t0)" stroke-width="2"/>`;
  return `<svg viewBox="0 0 360 196" xmlns="http://www.w3.org/2000/svg">${box(4, 1)}${box(128, 2)}${box(252, 3)}${link(108)}${link(232)}</svg>`;
})();

addLesson({
  id: 'coins', lane: 'paper', title: 'Coins, signatures and the double spend', mins: 30,
  short: 'Whitepaper §1, 2, 6, 9: signed payments, the double spend, inputs and outputs',
  idea: 'A signature proves that the owner authorised a payment, not that it was the only one. Stopping a double spend needs the whole network to agree which payment came first.',
  leads: 'How can thousands of strangers, with no clock in common and no one in charge, agree on one order of payments?',
  needs: [],
  goals: [
    ['say what a valid signature on a payment proves, and what it does not', 'signed'],
    ['trace who must sign the next payment of a coin', 'signed'],
    ['explain why the payee cannot see a double spend from the payment alone', 'double', 'order'],
    ['balance a payment’s inputs, outputs, change and fee', 'split']
  ],
  blocks: [
    H('A coin is a chain of signatures', 'signed'),
    P('When you pay online today, a bank or a card company keeps the record of who owns what, and it can refuse or reverse a payment. The whitepaper sets out to “allow online payments to be sent directly from one party to another without going through a financial institution” (abstract). Its first tool is the [[digital signature]].'),
    P('Every owner has a pair of keys. The [[private key]] stays secret and is used to sign. The [[public key]] is shown to everybody and lets anyone check a signature made with the matching private key. A signature belongs to one message: change one character of the message and the check fails. Without the private key, nobody can make a signature that passes. In the words of the US standard FIPS 186-5, signatures are used “to detect unauthorized modifications to data and to authenticate the identity of the signatory”.'),
    YOU({ q: 'Bob has Alice’s public key and a message that claims to be signed by Alice. What can he find out with the public key alone?', opts: ['Whether Alice’s private key signed exactly this message', 'What Alice’s private key is', 'Whether Alice has signed any other messages'], a: 0, keep: true,
      no: ['', 'The public key only checks signatures. The private key stays secret, or anybody could sign as Alice.', 'A check looks at one message and one signature. Other messages are not in front of Bob.'],
      why: 'The public key answers one question: was this exact message signed with the matching private key?' }),
    P('In section 2 a coin is a chain of such signatures. To pass a coin on, its owner signs two things together. One is a [[hash]] of the previous payment: a short fingerprint that identifies that payment exactly (lesson 2 opens it up). The other is the public key of the next owner. The new owner can then check every signature back along the chain.'),
    FIG({ svg: chainSvg, alt: 'Three payments side by side. Each contains the hash of the payment before, the public key of the new owner, and a signature made with the private key of the previous owner. A dashed arrow runs from each new owner’s public key to the signature in the next payment, which that key checks.', cap: 'The chain of section 2, redrawn. Follow owner 2: their public key stands in payment 2; their private key makes the signature in payment 3, and the dashed arrow shows which public key checks it.' }),
    ASK({ q: 'A coin passes from owner to owner: each payment names the next owner’s public key and carries a signature. Owner 2 now wants to pass the coin to owner 3. Whose key must make the new signature?', opts: ['Owner 2’s private key', 'Owner 3’s private key', 'Owner 2’s public key', 'Owner 1’s private key, since owner 1 put the coin into circulation'], a: 0,
      no: ['', 'Owner 3 receives the coin. If the receiver could sign, anyone could pay themselves with somebody else’s coin.', 'A public key only checks signatures; everybody has it, so it cannot prove that the owner agreed.', 'Owner 1 gave the coin away in payment 2 and has no say over it any more.'],
      why: 'The current owner signs with their private key. Anyone can then check that signature against the public key that the previous payment named.' }),
    YOU({ vary: r => {
      const [story, a, no, why] = r.pick([
        ['Alice has signed a payment of her coin to Bob. Mallory intercepts it, swaps Bob’s public key for her own, and leaves Alice’s signature as it was.', 0,
          ['', 'The signature was made over Bob’s key. A different key is a different message.', 'Alice’s signature was made for the payment to Bob, not for this changed one.'],
          'Alice signed the hash of the previous payment together with Bob’s key. With Mallory’s key in its place the message has changed, so Alice’s signature no longer fits it.'],
        ['Alice owns a coin. Mallory writes a payment of that coin to herself and signs it with her own private key.', 1,
          ['The message is new and Mallory signed exactly this message, so it fits the message.', '', 'It fits the message, but the check also asks whose key made it: it must be Alice’s.'],
          'The check uses the public key named in the payment before, which is Alice’s. Mallory’s signature does not match Alice’s public key.'],
        ['Mallory copies Alice’s signed payment to Bob character for character and sends the copy to a shop.', 2,
          ['Nothing was changed, so the signature still fits.', 'The signature is still Alice’s, made with Alice’s private key.', ''],
          'The copy passes, but it is the same payment: it still gives the coin to Bob’s public key. Mallory gains nothing.']]);
      return { q: `${story} What happens when somebody checks it with the public keys?`, a, no, why,
        opts: ['It fails: the signature does not fit the changed message', 'It fails: the signature does not match the previous owner’s public key', 'It passes: the signature fits the payment it was made for'] , keep: true };
    } }),

    H('Signed twice', 'double'),
    P('Alice owns a coin. She signs it over to Bob, and an hour later she signs the same coin over to Carol. Bob checks his payment: the hash of the previous payment is right, his public key is in it, and Alice’s signature fits.'),
    ASK({ q: 'Alice has signed one coin over to Bob and the same coin over to Carol. Bob holds only his own payment and checks its signature. Can he tell that the coin was also given to Carol?', opts: ['No: both payments are correctly signed by the owner', 'Yes: the second signature on a coin fails the check', 'Yes: Bob’s copy of the coin would show the second owner'], a: 0,
      no: ['', 'Alice was the owner when she signed each one, and each signature fits its own message.', 'Nothing travels from Carol’s payment to Bob’s copy. Each payment is a separate message.'],
      why: 'Both payments are valid signatures by the owner. The paper: “the payee can’t verify that one of the owners did not double-spend the coin.”' }),
    P('Signing the same coin twice is a [[double spend]]. A signature proves that the owner authorised a payment; it says nothing about other payments the owner also signed.'),
    P('The usual fix, says section 2, is a trusted [[mint]]. Every coin goes back to it after each payment; the mint checks that the coin was not spent before and issues a new one. It works, but then “the fate of the entire money system depends on the company running the mint”. Every payment has to go through that company, just like a bank, and that is the trusted third party the paper wants to remove.'),
    TRAP('“The danger is that digital coins can be copied”', 'Copying is harmless here. A copy of Alice’s payment to Bob is the same payment and still gives the coin to Bob, as you saw above. The danger is the owner signing two different payments of one coin.'),

    H('Agreeing on what came first', 'order'),
    P('Without a mint, the paper takes a simple rule: the earliest payment of a coin counts, and later attempts are ignored. But a missing payment cannot be seen in Bob’s copy. “The only way to confirm the absence of a transaction is to be aware of all transactions.” So every payment is announced to everybody. The computers that pass the announcements on are called [[node|nodes]].'),
    P('Two facts decide what happens next. A message needs time to travel from node to node. And each node, seeing two payments of one coin, keeps the one it heard first and drops the other.'),
    ASK({ q: 'Alice sends a payment to Bob into a network at one end and, at the same moment, a payment of the same coin to Carol at the other end. Every node keeps the payment it hears first. What do the nodes end up with?', opts: ['Some nodes keep Bob’s payment, others keep Carol’s', 'The nodes keep Bob’s payment, because Alice signed it first', 'The nodes keep both payments until Alice says which one she meant'], a: 0,
      no: ['', 'A node only knows the order in which payments reached it. Nodes near Carol’s entry point are reached by hers first.', 'Each node drops the second payment of a coin that it hears. Asking Alice would let the cheater decide.'],
      why: 'Each node keeps what reached it first, and that depends on where the node sits. Nodes near Carol’s entry point keep hers.' }),
    LAB('gossip', { task: 'Find the head start that Bob’s payment needs before every node keeps it. Predict first: is a head start of a few milliseconds enough?' }),
    P('What did the network do differently from your prediction? Until one payment reaches every node before the other, the nodes disagree, and every node is right about what it saw. No node can prove to the others when it heard something, because there is no clock that all of them trust. The paper asks for more than broadcasting: “we need a system for participants to agree on a single history of the order in which they were received.”'),
    KEYP('Signatures settle who may spend a coin. Only an order that the whole network agrees on settles which of two spends counts.'),

    H('Coins of any size', 'split'),
    P('Real payments are seldom exactly one coin. In section 9 a [[transaction]] has inputs and outputs. An [[output]] is an amount locked to a public key. An [[input]] points to an earlier output and spends it whole. Today’s developer guide puts it this way: “the full value of the included UTXOs must be spent or given to a miner as a transaction fee”. (UTXO means unspent output.) What the payer does not want to give away comes back to them as a second output, the [[change]].'),
    P('If the outputs add up to less than the inputs, the difference is a [[transaction fee]] (section 6). It goes to whoever adds the payment to the record, which lesson 2 explains.'),
    EX({
      title: 'A payment of 0.7 coins',
      given: 'Alice holds two outputs: 0.5 and 0.3 coins. She wants to pay Bob 0.7 and leave a fee of 0.01.',
      steps: [
        ['Choose inputs that cover the payment and the fee', '0.5 alone is too little, so both go in: inputs worth **0.8**.'],
        ['Write the payment output', '0.7 locked to Bob’s public key.'],
        ['Write the change output', '0.8 − 0.7 − 0.01 = **0.09**, locked to a public key of Alice’s own.'],
        ['Check the balance', 'Outputs 0.7 + 0.09 = 0.79, so the fee is 0.8 − 0.79 = 0.01, as planned.']
      ],
      end: 'After this transaction, Alice’s outputs of 0.5 and 0.3 are spent. Spending either of them again would be a double spend.'
    }),
    FORM('$\\text{sum of inputs} = \\text{sum of outputs} + \\text{fee}$', 'Outputs include the change. The fee is whatever the outputs leave over.'),
    YOU({ unit: 'coins', tol: .0005, vary: r => {
      const a = r.pick([0.7, 1.2, 2.5]), b = r.pick([0.25, 0.4]), pay = r.pick([0.75, 0.9]), fee = r.pick([0.002, 0.005, 0.01]), inp = a + b, change = inp - pay - fee;
      return { q: `Dan spends two outputs of ${c(a)} and ${c(b)} coins to pay a shop ${c(pay)} coins and wants to leave a fee of exactly ${c(fee)} coins. How many coins must the change output to Dan hold?`, num: change, calc: () => inp - pay - fee,
        no: [[inp - pay, 'That leaves no fee: the difference between inputs and outputs would be zero.'], [inp - pay + fee, 'The fee is taken out of what comes back, not added to it.']].filter(([x]) => Math.abs(x - change) > .0005),
        why: `${c(a)} + ${c(b)} = ${c(inp)} in. Out go ${c(pay)} to the shop and ${c(fee)} as fee, so the change is ${c(inp)} − ${c(pay)} − ${c(fee)} = **${c(change)}**.` };
    } }),
    TRAP('“The rest of the output stays where it was”', 'An output of 0.5 used to pay 0.2 does not keep 0.3 behind. The whole 0.5 is spent. If the transaction has no change output, the other 0.3 becomes the fee.')
  ],
  quiz: [
    { id: 'what-proves', sec: 'signed', vary: r => {
      const [story, a] = r.pick([
        ['A shop receives a payment, and every signature in its chain checks out against the public keys named in the payments before it.', 0],
        ['A shop receives a payment whose signature does not match the public key named in the payment before it.', 1],
        ['A shop is shown two different payments of the same coin, and the signatures of both check out.', 2]]);
      return { q: `${story} What does that show?`, a, keep: true,
        opts: ['That the owner of the coin authorised this exact payment', 'That the payment was changed after signing, or was not signed by the owner', 'That the owner signed both: the coin was double spent', 'That the coin has not been given to anybody else'],
        no: [a === 0 ? '' : 'Something failed or doubled here: a clean check would say only that much.', a === 1 ? '' : 'A failed match means the signed message and the key do not belong together. Here nothing failed.', a === 2 ? '' : 'For that you would need two different payments of one coin, both valid.', 'No signature check can show that: the owner could have signed another payment that is not in front of you.'],
        why: 'A signature check answers one thing: did the owner’s private key sign exactly this message? Two valid payments of one coin are a double spend.' };
    } },
    { id: 'next-signer', sec: 'signed', q: 'A coin has passed from Ana to Ben to Cleo. Cleo now pays Dev. Which key signs this new payment, and which key does anybody use to check that signature?',
      opts: ['Cleo’s private key signs; Cleo’s public key, named in the payment from Ben, checks it', 'Dev’s private key signs; Dev’s public key checks it', 'Ben’s private key signs, since Ben gave the coin to Cleo; Cleo’s public key checks it', 'Cleo’s public key signs; Cleo’s private key checks it'], a: 0,
      no: ['', 'Dev is the receiver. If receivers signed, anyone could take any coin.', 'Ben gave up the coin when he paid Cleo and has no say over it now.', 'The keys work the other way: the secret one signs, the shared one checks.'],
      why: 'The current owner signs with the private key. The previous payment named the current owner’s public key, and that key checks the signature.' },
    { id: 'which-double', sec: 'double', q: 'Which of these are double spends?', sort: ['Double spend', 'Not a double spend'],
      items: [
        ['Eva signs her only coin over to a café, then signs the same coin over to a bookshop.', 0, 'Two different payments of one coin, both signed by its owner.'],
        ['A café forwards Eva’s signed payment to two friends, who both check it.', 1, 'It is one payment, copied. It still gives the coin to the café.'],
        ['Eva pays the café with one output and the bookshop with another.', 1, 'Two different outputs, each spent once.'],
        ['Eva uses one output as the input of a payment to herself and also of a payment to Finn.', 0, 'One output, used as the input of two transactions.']
      ],
      why: 'A double spend is the owner using the same coin, or the same output, in two different payments. Copies of one payment are not.' },
    { id: 'mint-problem', sec: 'double', q: 'A company offers to stop double spending: all coins are sent back to it after each payment, it checks its own list and hands out fresh ones. According to the whitepaper, what is wrong with relying on such a mint?',
      opts: ['Every payment must go through the company, so the whole money system depends on it', 'The company cannot check signatures, so forged payments get through', 'The company can only see payments signed after it was founded', 'Each coin can only be paid once, so the company must issue new coins'], a: 0,
      no: ['', 'Checking a signature needs only the public key, which the company has like everybody else.', 'Nothing in the mint scheme limits which payments it can see; every payment comes to it.', 'Issuing a new coin after each payment is how the mint works, not its drawback.'],
      why: 'Trust moves to one company: “the fate of the entire money system depends on the company running the mint”.' },
    { id: 'fee', sec: 'split', unit: 'coins', tol: .0005, vary: r => {
      const ins = r.pick([[0.4, 0.35], [1, 0.2], [0.8, 0.15]]), pay = r.pick([0.5, 0.55]), ch = r.pick([0.04, 0.08]), inp = ins[0] + ins[1], fee = inp - pay - ch;
      return { q: `A transaction has two inputs of ${c(ins[0])} and ${c(ins[1])} coins and two outputs: ${c(pay)} coins to a seller and ${c(ch)} coins of change. How large is the fee, in coins?`, num: fee, calc: () => inp - pay - ch,
        no: [[inp - pay, 'You left out the change output. It is an output too.'], [pay + ch, 'That is the sum of the outputs. The fee is what is left of the inputs after them.']].filter(([x]) => Math.abs(x - fee) > .0005),
        why: `${c(inp)} in, ${c(pay + ch)} out: the fee is **${c(fee)}** coins.` };
    } },
    { id: 'no-change', sec: 'split', unit: 'coins', tol: .0005, vary: r => {
      const out = r.pick([0.5, 0.8, 1.5]), pay = r.pick([0.1, 0.2, 0.3]), fee = out - pay;
      return { q: `Someone spends a single output of ${c(out)} coins to pay ${c(pay)} coins and forgets to add a change output. How many coins go as the fee?`, num: fee, calc: () => out - pay,
        no: [[0, 'The output is spent whole. With no change output, everything the payment does not take is left as the fee.'], [out, 'The payment output still gets its share.']],
        why: `An input spends its output whole. ${c(out)} − ${c(pay)} = **${c(fee)}** coins are left over, and left-over coins are the fee.` };
    } },
    { id: 'agree', sec: 'order', q: 'In a network, each computer keeps the first of two clashing messages that reaches it and forwards only that one. Message A is pushed in at one computer and message B at another. Under what condition do all computers end up keeping A?',
      opts: ['A reaches every computer before B does', 'A and B both carry valid signatures', 'A was written earlier than B', 'A was pushed in at a computer with more links than the one where B came in'], a: 0,
      no: ['', 'In a double spend both are validly signed; that is the problem.', 'A computer only knows when a message arrived, not when it was written.', 'More links help A spread faster, but B still wins the computers that it reaches first.'],
      why: 'Each computer decides by arrival. Only when A wins the race to every single computer do all of them keep it.' },
    { id: 'explain', sec: 'order', q: 'A friend says: “Bitcoin payments are digitally signed, so nobody can spend the same coin twice.” Answer in three or four sentences.', write: '',
      solution: 'Signatures only prove that the owner of a coin authorised a payment. The owner can sign two different payments of the same coin, and each one checks out on its own. To stop that, everybody has to know about every payment and agree which one came first. Messages take time to travel, so the network needs an extra mechanism for that agreement.',
      points: ['says that a signature proves the owner authorised the payment', 'says the owner can sign two payments of one coin and both check out', 'says that the network must agree which payment came first', 'says why broadcasting alone does not give that agreement (time, no common clock)'],
      why: 'The signature answers “who may spend?”, not “has it been spent already?”.' }
  ],
  cards: [
    { id: 'no-clock', sec: 'order', q: 'Two payments of the same coin reach a Bitcoin node. Why can the node not simply keep the one that was signed first?', a: 'A node only knows when a payment reached it. A time written into the payment by the payer proves nothing, because the payer can write any time.' },
    { id: 'absence', sec: 'order', q: 'In the Bitcoin whitepaper’s design, why must every payment be announced to every node?', a: 'Because you can only be sure that no earlier payment of a coin exists if you know all payments.' },
    { id: 'whole', sec: 'split', q: 'In a Bitcoin transaction, an output of 0.5 coins is spent to pay someone 0.2. What happens to the other 0.3?', a: 'The output is spent whole: the 0.3 must come back as a change output, or it becomes the fee.' }
  ],
  challenges: [
    { lab: 'gossip', sec: 'order', q: 'Alice sends a payment to Bob in at one end of a 16-node network and, 100 ms later, a payment of the same coin to Carol at the other end. Every node keeps the payment it hears first. About how many nodes keep Carol’s? Decide, then send both.', a: '6 nodes keep Carol’s payment. Bob’s needs a head start of 320 ms before all 16 nodes keep it: by then it has reached the node where Carol’s payment enters.' }
  ],
  rules: [
    { s: 'But a missing payment cannot be seen in Bob’s copy.', sec: 'order', tried: 'a payment holds only the hash of the payment before, the next owner’s public key and a signature (whitepaper §2 and its diagram); nothing in it refers to later payments. The paper says the same: “the payee can’t verify that one of the owners did not double-spend”.' }
  ],
  sums: [
    ['inputs in the worked example', 0.8, () => 0.5 + 0.3],
    ['change in the worked example', 0.09, () => 0.5 + 0.3 - 0.7 - 0.01],
    ['outputs in the worked example', 0.79, () => 0.7 + 0.09],
    ['fee check in the worked example', 0.01, () => 0.8 - 0.79],
    ['nodes keeping Carol’s payment at 100 ms', 6, () => { const N = [[30, 120], [70, 60], [75, 180], [120, 110], [140, 40], [150, 200], [180, 130], [200, 70], [215, 185], [250, 110], [265, 40], [280, 200], [300, 140], [330, 80], [335, 190], [110, 150]], L = [[0, 1], [0, 2], [0, 3], [1, 3], [1, 4], [2, 15], [3, 15], [15, 5], [2, 5], [3, 6], [4, 7], [3, 7], [5, 8], [6, 8], [6, 9], [7, 9], [7, 10], [8, 11], [9, 12], [10, 13], [9, 13], [11, 12], [12, 14], [11, 14], [12, 13], [6, 7], [15, 6]]; return gossip(N, L, [[0, 0], [13, 100]]).filter(x => x.which === 1).length; }],
    ['head start for all 16 nodes, ms', 320, () => { const N = [[30, 120], [70, 60], [75, 180], [120, 110], [140, 40], [150, 200], [180, 130], [200, 70], [215, 185], [250, 110], [265, 40], [280, 200], [300, 140], [330, 80], [335, 190], [110, 150]], L = [[0, 1], [0, 2], [0, 3], [1, 3], [1, 4], [2, 15], [3, 15], [15, 5], [2, 5], [3, 6], [4, 7], [3, 7], [5, 8], [6, 8], [6, 9], [7, 9], [7, 10], [8, 11], [9, 12], [10, 13], [9, 13], [11, 12], [12, 14], [11, 14], [12, 13], [6, 7], [15, 6]]; for (let g = 0; g <= 400; g += 20) if (gossip(N, L, [[0, 0], [13, g]]).every(x => x.which === 0)) return g; return -1; }]
  ],
  checked: '2026-12-26',
  claims: [
    ['The whitepaper aims to let online payments go directly from one party to another without a financial institution.', 'signed', PAPER + ', abstract, p. 1', '', '“allow online payments to be sent directly from one party to another without going through a financial institution”'],
    ['Digital signatures detect changes to data and show who signed.', 'signed', 'NIST, FIPS 186-5 Digital Signature Standard (2023), abstract', 'https://csrc.nist.gov/pubs/fips/186-5/final', '“Digital signatures are used to detect unauthorized modifications to data and to authenticate the identity of the signatory.”'],
    ['A coin is a chain of signatures: each owner signs a hash of the previous transaction and the public key of the next owner.', 'signed', PAPER + ', §2, p. 2', '', '“Each owner transfers the coin to the next by digitally signing a hash of the previous transaction and the public key of the next owner”'],
    ['The payee cannot verify from the signatures that an owner did not double-spend.', 'double', PAPER + ', §2, p. 2', '', '“the payee can\'t verify that one of the owners did not double-spend the coin”'],
    ['With a mint, the whole money system depends on the company running it.', 'double', PAPER + ', §2, p. 2', '', '“the fate of the entire money system depends on the company running the mint”'],
    ['The earliest transaction counts, and absence can only be confirmed by knowing all transactions.', 'order', PAPER + ', §2, p. 2', '', '“The only way to confirm the absence of a transaction is to be aware of all transactions.”'],
    ['Participants need a system to agree on a single history of the order of transactions.', 'order', PAPER + ', §2, p. 2', '', '“we need a system for participants to agree on a single history of the order in which they were received”'],
    ['Transactions contain multiple inputs and outputs, usually a payment output and a change output.', 'split', PAPER + ', §9, p. 5', '', '“transactions contain multiple inputs and outputs”'],
    ['Inputs are spent in full; the rest goes back as change or to a miner as fee.', 'split', 'Bitcoin Developer Guide: Transactions', 'https://developer.bitcoin.org/devguide/transactions.html', '“the full value of the included UTXOs must be spent or given to a miner as a transaction fee”'],
    ['If outputs are worth less than inputs, the difference is a transaction fee added to the block’s incentive.', 'split', PAPER + ', §6, p. 4', '', '“the difference is a transaction fee that is added to the incentive value of the block containing the transaction”']
  ],
  more: [['Bitcoin Developer Guide: Transactions', 'https://developer.bitcoin.org/devguide/transactions.html', 'Inputs, outputs, change and fees as today’s software handles them.']]
});
}
