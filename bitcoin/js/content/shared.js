/* What belongs to more than one lesson. Leave a list empty and its page disappears. */
'use strict';

const IDEAS = [];

GLOSSARY.push(
  { term: 'Digital signature', lesson: 'coins', def: 'A number made from a message and a private key. Anyone with the matching public key can check it; it fits only that exact message.', aliases: ['signature', 'signatures', 'digital signatures', 'signed', 'sign'] },
  { term: 'Private key', lesson: 'coins', def: 'The secret half of a key pair. Its owner uses it to sign.', aliases: ['private keys'] },
  { term: 'Public key', lesson: 'coins', def: 'The shared half of a key pair. Anyone can use it to check a signature; in Bitcoin it also says who owns a coin or an output.', aliases: ['public keys'] },
  { term: 'Hash', lesson: 'coins', def: 'A short fingerprint of data, computed by a fixed recipe (Bitcoin uses SHA-256). The same data always gives the same hash; any change gives a different one.', aliases: ['hashes', 'hashing', 'hashed'] },
  { term: 'Double spend', lesson: 'coins', def: 'The owner of a coin, or of an output, signing it over in two different payments.', aliases: ['double spending', 'double-spend', 'double-spending', 'double spends'] },
  { term: 'Mint', lesson: 'coins', def: 'In section 2 of the whitepaper: a trusted central authority that checks every payment for double spending and issues a new coin after each one.', aliases: [] },
  { term: 'Node', lesson: 'coins', def: 'A computer that takes part in the Bitcoin network: it receives payments and blocks, checks them and passes them on.', aliases: ['nodes'] },
  { term: 'Transaction', lesson: 'coins', def: 'A signed payment: it spends earlier outputs (its inputs) and creates new outputs.', aliases: ['transactions'] },
  { term: 'Output', lesson: 'coins', def: 'An amount in a transaction, locked to a public key. It can be spent once, and only whole.', aliases: ['outputs', 'UTXO', 'unspent output'] },
  { term: 'Input', lesson: 'coins', def: 'The part of a transaction that points to an earlier output and spends it.', aliases: ['inputs'] },
  { term: 'Change', lesson: 'coins', def: 'An output that returns to the payer what the inputs held beyond the payment and the fee.', aliases: ['change output'] },
  { term: 'SHA-256', lesson: 'work', def: 'The hash function Bitcoin uses. Its result has 256 bits, written as 64 hexadecimal digits.', aliases: [] },
  { term: 'Hexadecimal', lesson: 'work', def: 'Writing numbers with 16 digits, 0–9 and a–f. One hexadecimal digit stands for 4 bits.', aliases: ['hex'] },
  { term: 'Timestamp server', lesson: 'work', def: 'A service that hashes a block of items and publishes the hash, proving the items existed at that time. Each timestamp includes the one before.', aliases: [] },
  { term: 'Block', lesson: 'work', def: 'A batch of transactions together with the hash of the previous block and a nonce.', aliases: ['blocks'] },
  { term: 'Nonce', lesson: 'work', def: 'A number in a block with no meaning of its own, changed again and again until the block’s hash meets the difficulty.', aliases: ['nonces'] },
  { term: 'Proof-of-work', lesson: 'work', def: 'A hash that begins with many zeros (today: lies below a target). Finding one takes many tries; checking it takes one hash.', aliases: ['proof of work'] },
  { term: 'Miner', lesson: 'work', def: 'A node that searches for proof-of-work to add the next block, for the new coins and the fees in it.', aliases: ['miners', 'mining', 'mine'] },
  { term: 'Difficulty', lesson: 'work', def: 'How hard the proof-of-work is: how many zeros (today: how low a target) a block hash needs. It is adjusted so that blocks keep a steady pace.', aliases: [] },
  { term: 'Random walk', lesson: 'race', def: 'A position that moves one step up or down at random after each event. In section 11 it is the gap between the honest chain and the attacker’s chain.', aliases: ['binomial random walk'] },
  { term: 'Gambler’s ruin', lesson: 'race', def: 'The classic problem of a gambler behind by some amount who plays on: the chance of ever breaking even. Section 11 uses its answer, (q/p)^z.', aliases: ['gambler\'s ruin'] },
  { term: 'Poisson distribution', lesson: 'race', def: 'The probabilities of seeing exactly k events when events occur at random at a steady rate with λ expected: λ^k e^(−λ) / k!.', aliases: ['Poisson'] },
  { term: 'Factorial', lesson: 'race', def: 'k! = 1 · 2 · … · k, the product of the whole numbers up to k. By convention 0! = 1.', aliases: ['k factorial'] },
  { term: 'Expected value', lesson: 'race', def: 'The average result over many repetitions. In section 11, λ is the expected number of secret blocks.', aliases: ['expected'] },
  { term: 'Transaction fee', lesson: 'coins', def: 'Inputs minus outputs. It goes to the node that puts the transaction into a block.', aliases: ['fee', 'fees', 'transaction fees'] }
);

CASES.push({
  id: 'motorbike', title: 'Selling a motorbike for bitcoin', short: 'A buyer wants to ride off as soon as the payment shows on his phone.',
  story: [P('Sofia sells her motorbike to a buyer she met online. He arrives, pays in bitcoin from his phone, and shows her the signed payment on the screen. He wants to leave at once.')],
  steps: [
    { q: 'A buyer shows a seller a payment, signed with the key of the coins’ owner, that pays the seller. Nothing else has happened yet. Why should the seller not hand over the goods now?', at: ['coins', 'double'],
      opts: ['The buyer may also have signed the same coins over to someone else', 'The signature might be fake, and the phone cannot check it', 'Signed payments can be cancelled by the buyer’s bank', 'The payment is valid only after the seller signs it too'], a: 0,
      no: ['', 'Signatures can be checked with the public key by anyone; a fake one would fail.', 'There is no bank in between: that is the point of the system.', 'The receiver does not sign a payment to them.'],
      why: 'A valid signature does not rule out a double spend. Only the network’s agreed order does.' },
    { q: 'A payment to a seller has now been put into a block, and one more block has been added on top of it. The buyer says: “It’s in the chain, so it can never change.” What could still undo it?', at: ['work', 'longest'],
      opts: ['A secret branch without the payment that becomes longer than the honest one', 'Nothing: once a payment is in a block, nodes never drop the block', 'The buyer could edit the block and change the receiver', 'The seller’s node might forget the payment if it goes offline'], a: 0,
      no: ['', 'Nodes drop a block when a longer branch without it appears, as in a fork.', 'Editing a block changes its hash; without redoing its proof-of-work and the work after it, nobody accepts it.', 'A node that rejoins takes the longest chain from the others; the payment is not forgotten.'],
      why: 'Nodes follow the longest chain. A cheater who overtakes with a branch that leaves the payment out undoes it.' },
    { q: 'A seller assumes that a cheating buyer could rent at most 15% of all computing power and accepts at most a 0.1% risk. The formula of section 11 gives, for q = 15%: z = 6: 0.268%; z = 7: 0.106%; z = 8: 0.042%; z = 9: 0.017%. How many blocks after the block with the payment should the seller wait?', at: ['race', 'combine'],
      num: 8, calc: () => { let z = 0; while (attackerSuccess(0.15, z) >= 0.001) z++; return z; }, unit: 'blocks',
      no: [[7, 'At 7 blocks the risk is 0.106%, still just above 0.1%.'], [6, 'At 6 blocks the risk is 0.268%.']],
      why: 'The first z below 0.1% is 8, the same as the paper’s table for q = 0.15.' },
    { q: 'While a seller waits, the buyer boasts that his group controls 60% of all computing power. If that is true, how many blocks should the seller wait?', at: ['race', 'ruin'],
      opts: ['No number of blocks is safe against him', 'About twice as many as against 30%', 'About 340, as for an attacker with 45%', 'One block fewer, since he would not bother cheating'], a: 0,
      no: ['', 'Against a majority the chance does not shrink with the blocks at all.', '340 is for 45%, still a minority. At 60% catching up is certain.', 'The paper’s incentive argument is about motive, not a guarantee.'],
      why: 'With q ≥ p the attacker catches up for certain: waiting does not help. The paper’s security rests on honest nodes holding the majority.' }
  ],
  wrap: 'A signature shows that the owner paid, and the chain shows that the network agreed. The waiting time, chosen from the attacker’s share and the risk accepted, makes undoing it unlikely, as long as honest nodes hold the majority.',
  ideas: [['coins', 'double'], ['work', 'longest'], ['race', 'ruin'], ['race', 'combine']]
});
EXAMS.push();
ROSETTA.push();
