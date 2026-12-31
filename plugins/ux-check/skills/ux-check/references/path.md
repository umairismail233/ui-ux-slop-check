# The way to the goal, one action at a time

`site.md` says whether the pages tell the right story. This says whether a person can get through. Use it for the way to the goal (post, page, button, form, thank-you page, first use) and for any task inside an app.

## 1. Set it up

Write four things first. Guessing one of them later makes the walk about an invented person.

- **Who:** what they know and which words they use. Take the wanted reader from `readers.md`.
- **Task:** in their words, with a definite end. "Get someone to show me this on my own product", not "use the contact form".
- **Start:** where they are and what is on the screen.
- **The right actions:** a numbered list, one tap or one field each. Take it from the pages or the code, never from memory. For a link to a place in a page (`#form`), look at that place, not at the top of the page.

## 2. Four questions at every action

Answer yes, at risk or no, with the reason. Answer them also where it looks obvious: such steps fail most often, because nobody looks.

1. **Do they expect this step?** The costliest failure. A better label does not help someone who does not know that the step exists.
2. **Do they see it,** now, on this screen, without scrolling or guessing?
3. **Do they connect it to what they want?** In their words, and not with two buttons that could both be right.
4. **Do they know that it worked,** and that they are closer?

- Use only what the screen says. What you know from the code or from the author does not count.
- Name the likely wrong action: what they press instead, and where they are then.
- Do not repair while walking. Write it down and go on; the repair comes after the last step.
- Someone who is wrong and believes they are done is worse off than someone who is stuck. Look for it at every "sent", "saved" and "done".

## 3. What it costs

`walk.mjs --goal` counts clicks, questions, needed answers and typing. Add by hand: choices, waits, and each time they must leave (find a password, open the email, ask the boss).

For each question ask who uses the answer and when, and then try in this order:

1. **Leave out** what nobody uses.
2. **Work out** what can be known (the company from the email address).
3. **Fill in** the usual answer, when it is right for most people and easy to see.
4. **Join** two steps, or **ask later**, when the answer is really needed.
5. **Explain** what stays: why you ask, beside the field.

Put the question that can end it for them first ("Do you have a web app?"), so that nobody fills in eight fields to hear no.

Fewer is not a law. Tests go both ways: some forms lost requests when fields were taken away (`evidence.md`). Remove the fields that ask without a reason, and count before and after. Never promise a percentage.

## 4. On a phone

Most people do the walk with one thumb, standing, on a slow network. Do it again at 360 x 640, not only on the tall phone of the pictures.

- **The first screen of a small phone** shows what it is and the main button, without scrolling (`small phone` in the report).
- **Each field brings its own keys:** `type="email"`, `type="tel"`, `type="url"`, `inputmode="numeric"` for a code or a card (`wrong keyboard`). Never `type="number"` for a phone number, a card or a postcode: it drops zeros at the front.
- **The phone fills in what it knows:** `autocomplete="email"`, `name`, `tel`, `postal-code`, `one-time-code` (`typed by hand`). Paste is always allowed.
- **The keyboard covers half of the screen.** Is the field still in sight, and is the button reachable when it is open? Look at this by hand; the script does not open a keyboard.
- **Leaving and coming back** (to read a code, to look something up) must not empty the form.
- A phone number is a `tel:` link, an address opens the map.
- Nothing that matters appears only when a mouse rests on it.

How it looks on each device (sizes, edges, landscape) is the work of `ui-check:ui-check --devices`.

## 5. When it goes wrong

| Moment | They must be able to answer |
| --- | --- |
| Empty | Why is there nothing here, and what is the first thing to do? |
| Waiting | Is it working? May I leave? |
| Mistake in a field | Which one, what is wrong, how do I repair it? Is the rest still there? |
| It failed | Did it go through or not? Do I try again, or have I now sent it twice? |
| Not allowed, too late, sold out | Why, who can change it, what can I do instead? |
| Stopped halfway | Where do I go on tomorrow? |
| "Not now" | Can I leave without a fight and come back? |

Read these in the code or in a test copy. Never send a real form or cause a real error on a live site.

## 6. The end

- Say what is true: "sent", "received" and "done" are three things. No party for a step that is only half done.
- Name what completed, what happens next, who does it and by when. The form's own promise must return here, in the same words.
- Give one small thing to do while they wait, or let them go. Not five links.
- A pleasant ending does not cover a broken step before it.

## Write it as

| # | Action | Expect it? | See it? | Connect it? | Know it worked? | What they do instead |
| --- | --- | --- | --- | --- | --- | --- |
