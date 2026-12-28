# Animations and simulations

How to make one that teaches. [lesson-design.md](lesson-design.md), section 6, says when a lesson needs one; [starter.md](starter.md), section 6, has the code. Numbers in brackets are sources in the skill’s [research notes](https://github.com/MicheleFiladelfia/stickwell-skill/blob/main/docs/learning-science.md), whose sections 15 and 16 say how strong the evidence is. What has no number is a decision taken here.

Contents: 1. Choose the form · 2. Plan it in seven lines · 3. Its place in the lesson · 4. An animation · 5. A simulation · 6. Worth watching · 7. For everybody · 8. Before you go on

**What the learner does with it seems to count for more than what it shows.** In 24 experiments with animated algorithms, merely watching seldom beat ordinary material [60]. So design the prediction and the task first, and the drawing for them.

## 1. Choose the form

| What has to be understood | Form |
|---|---|
| where things are, how parts fit | still drawings (`FIG`): in one experiment they beat the animation for this [61] |
| which stages there are, in which order | `FLOW` or small drawings in a row, if they can all be seen at once; an animation in steps (`STEPS`, or `playEl` with a drawing of your own), if each stage changes the same drawing |
| how something moves: direction, speed, what moves together; a movement of the hand | steps with real movement between them: here animation has its clearest advantage [45, 61] |
| how a result depends on conditions | a simulation: the learner changes a condition (`SLIDERS`, or your own `mount`) |
| how something develops under different conditions: a queue, an epidemic, a swing | set the conditions, then run it, with pause, steps and “Start again” |
| which rule applies to these facts | switches for the facts (`segEl`), a drawing such as a timeline, and the outcome with the rule that decided |
| a development in time or space, a history | a map or a timeline that plays |
| why something happened | take one cause away: which links still hold? Marked as a model |
| chance, a sample | many draws, and the share that settles (section 5) |
| what is heard | the same sound with one element changed, side by side (`SOUND`, or `tones` in a `mount`), and a drawing that marks this element |
| what to do in a situation that answers back | a simulation of the situation: they decide, it reacts |

An idea can need two: first the mechanism in steps, then the simulation in which its conditions change. Make them two simulations with ids of their own, not one with everything in it.

## 2. Plan it in seven lines

Write them into the plan, under the lesson, before the text around it and before the code. A line that stays empty means that it is not ready to be built.

1. **Question:** the one thing it answers.
2. **Wrong expectation:** one of the misconceptions of the lesson.
3. **Prediction:** what the learner commits to, and which sentence above it gives them something to reason from.
4. **Seen:** “After [action], the learner has *seen* [change in the drawing] when [condition].” If it is really “has read that…”, make a table or a drawing.
5. **States that decide:** the two or three in which the wrong expectation visibly fails, and one in which it seems to hold.
6. **Model:** what is computed, from which source, what is left out, which numbers are invented. A constant chosen to make the picture come out is an invented fact. It stands under the drawing, for the learner: one or two short sentences in everyday words, with no coordinates, tolerances or how the drawing was built.
7. **Question afterwards:** a case that it does not show.

**Words in and around the drawing.** A word never lies on a line, a curve, a dot or another word, in any state of the controls. Put it in free space; where there is none, name the colours in a row above the drawing. A line under a button says only what the learner needs to read the drawing. `page_check.js` reports words that are crossed.

## 3. Its place in the lesson

If the learner is to **find the idea** in it, it stands before the rule:

1. **The basis**, two or three facts. Without it a prediction is a guess.
2. **The prediction**, in one place. An `ASK` above it shows the right answer as soon as the learner has chosen: let it ask *what* happens, and let the simulation show *why*, or where it turns. If seeing the outcome is the point, no `ASK`: the learner chooses inside the `mount`, is not told whether it is right, and finds the choice still standing beside the result. Show this only when the lesson asks for it (`LAB('id', { task, predict: true })`, and `if (opts.predict)` in `mount`). The `ASK` asks the very thing the task asks them to predict. A prediction asked again and again (“each time”, “at each step”) needs `predict: true`: one `ASK` collects one answer.
3. **Watching or trying**, with one task that has an end.
4. **The explanation**. First one line that asks the learner what differed from their prediction, and why. Then yours: what happened, why, and why the wrong expectation fails.
5. **The question afterwards** (`YOU`, or the quiz), answered without the simulation. Weeks later the simulation returns with another task (`challenges`).

If a **method** was already explained and practised, the simulation comes after `YOU` and asks something new: where the rule turns, or what a changed condition does.

**Nothing gives the answer away:** not the first state, the title, the `blurb` or the `model`, which stands below it from the start. If the formula is the answer, `model` says where it comes from and what it leaves out, and the formula itself comes in the explanation.

In the review and on its own page the simulation opens without its `task` and without options. It has to be understandable there too.

## 4. An animation

- **One step is one event**, something that a person would tell as one thing: “the valve closes”. Cutting into segments helps, though it takes longer [30].
- **The movement is the message.** What moves on the screen stands for something that moves, grows, passes or changes in the idea, in the same direction and order. The strongest change belongs to the part that matters. What is exaggerated or slowed down says so (“bending × 20”). Beginners take everything they see as meant [62]: a stray gap, an extra dot or a colour that changes for no reason becomes a wrong idea.
- **Show where to look, and say why.** Mark the part that changes, before or while it does: a stronger line, its colour, its name beside it, in the drawing and not in a legend. Marks help on average [51], but in one animation of the heart they were best joined with an explanation [63]. One place at a time.
- **Few things move at once.** If several do in reality, show them one by one first, then together. If moving together is the idea, as with a boat and the water under it, show it together from the start.
- **What is gone cannot be compared.** Leave a trace: the path, the earlier position in grey, the values so far.
- **The last step is a summary**, a still picture with the stages or the result, that makes sense alone.
- **Time to look and read.** `ms` is one interval for all steps: 900 in `playEl`, 1600 in `STEPS`, too fast for a sentence. Allow about 300 milliseconds a word, plus one second, for the longest one. Keep the sentences short: they compete with the picture for the eye. “Next step” is the way to read, “Play” the way to see the movement.
- **Movement between steps** is slow enough to be followed, usually one to two seconds and well within `ms`. The code is in [starter.md](starter.md), section 6. It runs only between neighbouring steps: after a jump on the slider a thing must not fly along a path that does not exist. A curved path needs points in between.
- **If the durations are the subject**, make every step the same amount of real time, an hour or a beat, and say how much faster it runs. Only then are many small steps right. Otherwise “Next step” moves things by a hair.

## 5. A simulation

- **It shows the thing the lesson asks about**, the pay, the date, the sound, and not a stand-in. It carries the running case of the lesson, with its names and numbers: in a lesson on queues, Mia's order waits behind the three before it, not a box called item 4.
- **It opens quietly**, in a simple, typical state, with nothing moving. One that opened with its most impressive view left students staring [62].
- **Few controls**, one to three, and every one changes the drawing, not only a number. Their names have one to three words, no abbreviations, and the unit: longer ones are skipped [62]. They stand right beside the drawing, never over it, and it follows while they move.
- **The range is chosen.** Learners tend to try the ends [64]: something true and telling happens there. The turn lies between them, so that both sides of the claim can be reached. Where the model stops being valid, the range stops. Every real value that the lesson cites, and the learner's own case where the site invites them to try it, lies inside the range: a learner who cannot set the example of the text, or their own offer, finds the simulation useless at the moment it should help.
- **Compare, not only change.** Keep in grey the first state, or one that the learner fixes with a button, or show two cases side by side. `SLIDERS` with `plot` keeps the curve of the first state.
- **Two views of one thing are tied together.** If a drawing stands beside a curve or a formula, the same quantity has the same colour and name in both, the point on the curve moves with the drawing, and both are in sight at once.
- **One thing at a time.** Beginners easily change several things at once and cannot tell what did it [26]. The task says what stays fixed, or the other controls come only after it.
- **The task has a prediction, one instruction and an end:** “Which support gives way first? Decide, then raise only the load until one does.” Guided exploring teaches more than unguided [65], but students who read directions did only what these said [62]: so one instruction, not a list of clicks, and afterwards the controls are free. Never “play with the controls”. It is not solved as it opens, and it can be solved. A task that only says “predict” asks nothing: something must collect the prediction (section 3).
- **The sentence below says what this state means**, worked out from its numbers and not from the position of the slider. It knows three or four different situations, and does not solve the task before the learner gets there.
- **Chance needs many draws**: one, then a hundred, and the earlier ones stay visible.
- **A decision has a price.** Where the situation answers back, a wrong choice leads to what it would really lead to, and the page names the choice and the rule that led there. Then they can go back to that point.
- **A drawing of your own** often teaches better than `STEPS` and `SLIDERS`. `STEPS` with `flow` only lights up boxes with words: right for a chain of steps, wrong for whatever has a shape. `SLIDERS` has numbers and one curve: switches, named states, “Start again” or a control inside the drawing need a `mount`. One good engine with several presets beats three shallow ones.
- **A protocol, an algorithm, a machine with states.** Draw the parts and what passes between them, as the queue and its items. Let the learner add, move, lose or stop one, and watch what follows. A table of states is the record beside the drawing, not the simulation.

## 6. Worth watching

A thin line that changes when a slider moves is correct and forgettable. **When the idea is an event, something that flies, flows, collides, grows or breaks, the learner sets it up, starts it and watches it happen.** A path that is redrawn is a chart of the event, not the event.

- **A button that does it.** “Fire”, “Release”, “Run”: the learner commits to the settings and then sees what comes of them, in time, with speeding up where it is slow, faster where it is fast. Say how much the time is compressed.
- **The thing itself, filling the frame.** Draw what would be seen, not its symbol: the planet with its air and the darkness around it, the pipe with water in it, the cell with its wall. A scene may keep its own colours in both themes.
- **The result has weight.** A hit leaves a burst and a mark, a success goes on by itself, something that escapes leaves the frame or the view pulls back to follow it. The strongest change belongs to the moment in which the idea shows.
- **Attempts stay.** Earlier runs remain as faint traces with their setting beside them: comparing them is the lesson.
- **The cause can be seen.** On the moving thing, the force, flow or rate that drives it, as an arrow or a gauge that changes while it moves.
- **Nothing decorative that reads as part of the model.** Stars behind a planet are a background. A rotation, a wobble or a spark that the model does not compute is a wrong fact.

`canvas` with `requestAnimationFrame` carries trails and many particles; stop it with `onLeave`: the checker warns about a timer that still runs after the page is left. Build the drawing once and change its attributes in each frame: a drawing rebuilt every frame is slow on a phone, and `check_content.mjs` stops a simulation that runs over 20 seconds. Give it `role="img"` and say the outcome in words beside it. With less motion wanted, the run shows its whole path at once. The quiet opening of section 5 stays: before the button is pressed, nothing moves and nothing tells the outcome.

A complete one, short enough to read before you write your own: [example-event-lab.js](example-event-lab.js), a car that brakes before a box, with a “Drive” button.

## 7. For everybody

- Nothing starts by itself. Whoever wants less motion gets the steps without “Play” and without movement: each step makes sense as a still picture, and a task says “go through the steps”, never “press Play”.
- Whatever can be dragged can also be done without dragging, by a click or tap on a button [66], and by keyboard.
- Nothing flashes more than three times in a second [66].
- The change is also said in words (`role: 'status'`), and colour is never the only difference.

## 8. Before you go on

Read the code beside the seven lines, as somebody with the wrong expectation:

- Does the drawing, or the sound, contradict them without its sentence?
- Can they finish the task without a thought, by pulling everything to the end? Then change the task.
- What would they conclude at each end of each control? Is it true?
- What could go, a control, a part, a colour, a movement, without losing the answer? Take it out.
- If it is an event: does the learner see it happen, and would they start it a second time? If not: section 6.
- Would two still pictures teach the same? Then use them. If the lesson is then left without a simulation, say why in `still`: never build one to satisfy the checker. A section practised with questions made anew (`vary`: a new trace or case each time) has movement of its own: the checker does not count its `still` among the excused sections.
