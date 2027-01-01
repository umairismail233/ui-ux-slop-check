// For --strict: what to do for each kind of fault, one plain order an agent can follow without having to judge.
// The order of this list is the order of the work.
export const RECIPES = {
  files: 'Correct the path of the file, or remove the line that asks for it.',
  'script error': 'Repair the script error first; it can hide other faults.',
  size: 'Give the picture exactly the size named here.',
  edge: 'Find the element named here that is wider than the screen. Give it max-width: 100%; in a flex or grid row also min-width: 0; let the row wrap on small screens. Do not use overflow: hidden on the page.',
  covered: 'Move the element or give it its own space, so that nothing lies on top of it.',
  'cut text': 'Let the text wrap: remove the fixed height, white-space: nowrap or the line limit.',
  'without script': 'The text waits for a script. Turn it round: the text is visible in the CSS, and only the script itself hides it just before it moves it (add a class to <html> in the script, and hide under that class).',
  'hover only': 'Show it always on a touch screen: @media (hover: none) { … { opacity: 1; visibility: visible } }. Or open it with a button that has aria-expanded.',
  'field zoom': 'Set font-size: 16px or more on input, select and textarea.',
  'broken word': 'Give the word room: less padding at the side, a shorter word that means the same, or one column less on a phone. Not smaller than 14px.',
  bars: 'On screens under 500px high let the bar scroll away: @media (max-height: 500px) { … { position: static } }.',
  movement: 'Keep one thing that moves, the one the page is about. Take the movement off everything else; the text simply stands there.',
  'costly movement': 'Move with transform and opacity only, not with width, height, top, left or margin.',
  contrast: 'Make the text darker on a light ground, or lighter on a dark one, until it reaches the needed number. On a picture or gradient: put a plain ground behind the text.',
  names: 'Give the button or field a visible text or a <label for>. For an icon alone: aria-label with the action, such as "Close".',
  keyboard: 'Add :focus-visible { outline: 3px solid; outline-offset: 2px } and remove outline: none.',
  'tap size': 'Give the control min-height: 44px and min-width: 44px.',
  'out of sight': 'On screens under 600px show every row of the table as its own block, one under the other: table, tbody, tr, td { display: block }, and in each cell also the name of its column. Nothing important may lie to the side.',
  'table columns': 'Take the long note out of the cell and put it under the table, word for word. Then set table-layout: fixed on the table, so that the columns are equal.',
  'text size': 'Set the text to 14px or more; running text to 16px.',
  'text sizes': 'Choose a few sizes for the whole page, for example 14, 16, 18, 24, 32, 48px, and change every other size to the nearest one of them.',
  'drawing and words': 'The empty drawing belongs over the heading where the drawn thing is not there, the filled one where it is there. A coat that nobody has collected is still there: filled. Change the places of the two drawings; when the thing is there in both, use the filled drawing twice.',
  'scene end': 'Let the last word in data-then say what the product did about it, such as "Marked|Texted". Only something that your facts say. A row has one trouble, and only the marked place tells it: in the other cells of that row write what is true before and after, or take that column out.',
  'single step': 'A step was lost. Put it back from the version before, or write the other step from your facts: what happens when all goes well, and what happens when not. Only one fact? Then take the list away and say it in one sentence under the heading.',
  'uneven text': 'Put one true sentence from the facts under the heading that has none, one that the heading does not say yet. No such fact? Then shorten all of them: each says everything in its heading, and no sentence stands under any.',
  'sentence break': 'Put each sentence of the heading into its own <span style="display: inline-block">, with a space between the spans. Change no word.',
  'last line': 'Add text-wrap: balance to headings and to centred text.',
  fonts: 'Use one font family that is really loaded; for button, input, select, textarea set font: inherit; line-height 1.5 and max-width: 65ch for running text.',
  pictures: 'Add width, height and alt. Keep the shape with object-fit: cover. Use alt="" only when the picture says nothing.',
  'raw values': 'Something was not filled in (undefined, NaN, {{…}}). Repair the data or show a sentence for "nothing yet".',
  'safe zone': 'Move the text inside the safe zone named here.',
  words: 'Use fewer or shorter words, as named here.',
  labels: 'Take the boxes, ribbons and badges away and let the words stand on the ground. Keep one box at most, around the one thing to do.',
  'icon list': 'Take the small icons away. Put the word that helps to find the line (When, Where, Price) in bold in front of it, or draw one large thing that shows the idea.',
  'another post': 'Go back to the old picture. Put its ground colour, its photo and its two or three colours back, and place things where they stood. You may word the headline better. You may not make a new post.',
  emptied: 'You took too much away. Make the photo larger, or bring back the second photo or the ornament of the day. Do not add icons, boxes or praise.',
  'tight lines': 'Move the lower text down until the room named here is there, then make the photo or the band below it smaller by the same amount.',
  'tight edge': 'Move the text away from the edge until the room named here is there, or make the box larger. The letters need air on every side.',
  'across an edge': 'Put the whole text on one ground: all of it on the photo or all of it on the plain area.',
  sliver: 'Make one of the two areas longer, so that they meet without a strip between them.',
  'letters touch': 'Set letter-spacing to 0, or not under -0.03em. Does the line not fit? Then make the letters smaller.',
  'squashed letters': 'Take away the transform that pulls the letters. For narrow letters use a narrow typeface.',
  crooked: 'Set the text straight (rotate: 0). When it has to lean, 6 degrees or more.',
  'outlined letters': 'Take the line and the hard shadow away from the letters. When they are then hard to read, put them on a plain ground.',
  'texts touch': 'Leave room of at least one letter between the two: shorten one of them, or put it on a line of its own.',
  slogan: 'Take this line out. When it holds a fact, write that fact as one sentence.',
  'size steps': 'Use one ladder of text sizes, each step times 1.4: on a picture 1080px wide 36, 51, 72, 102, 144px. Set the two sizes named here to the same step or to two different ones, and let the heading be the largest.',
  'small letters': 'Set this text one step larger on the ladder (36 to 51px on a picture 1080px wide), and shorten it when it no longer fits.',
  edges: 'Give both texts the same left edge, one of the column lines: on a picture 1080px wide 75, 155, 235, 315, 395, 475, 555, 635, 715px.',
  'letter colours': 'Give all letters of the headline one colour and the small text the same one. At most one word or one number may have the accent colour.',
  'said again': 'Say it once, in the place where it belongs to all of them, and take the others out.',
  spacing: 'Remove the single margins in this row or column and set one gap on the parent.',
  'even rows': 'Set align-items: stretch on the parent and remove fixed heights, so that the boxes of a row are equally high.',
  alignment: 'Give the blocks the same parent width and remove the single left margin or padding.',
  balance: 'Use the same padding left and right, and centre the label with display: inline-flex; align-items: center; justify-content: center.',
  symmetry: 'Use equal columns: grid-template-columns: repeat(N, minmax(0, 1fr)).',
  theme: 'Replace the value with the nearest one the project already uses.',
  jumps: 'Give pictures, adverts and late parts their final width and height before they load.',
  'generated look': 'Take out the habits named here: flat brand colour instead of the gradient, plain letters, no emoji as icons, no glow. Put a real picture of the product there.',
};
/** "look" findings that an agent without an eye must also settle: each has one clear repair. */
export const GATE = new Set(['generated look', 'out of sight', 'text sizes', 'last line', 'uneven text', 'sentence break', 'movement', 'costly movement', 'labels', 'icon list', 'slogan', 'letter colours', 'size steps', 'edges', 'small letters', 'crooked', 'outlined letters']);
const KEEP = 'Change only this. Keep every other word, and every name, price, link and picture. Do not hide, shrink or delete the element, and do not add it to "ignore".';

/** The next three tasks over all pages and widths, or PASS. Returns true when the work is done. */
export function strict(results, ignored) {
  const tasks = new Map();
  for (const r of results)
    for (const f of r.findings) {
      if (f.level !== 'fix' && !GATE.has(f.check)) continue;
      const task = tasks.get(f.check) ?? { check: f.check, says: new Set(), where: new Set(), widths: new Set() };
      task.says.add(f.message);
      for (const w of f.where) task.where.add(w);
      task.widths.add(r.place);
      tasks.set(f.check, task);
    }
  const order = Object.keys(RECIPES);
  const list = [...tasks.values()].sort((a, b) => (order.indexOf(a.check) + 1 || 99) - (order.indexOf(b.check) + 1 || 99));
  const unread = results.filter((r) => r.error);
  for (const r of unread) console.log(`NOT CHECKED: ${r.url}, ${r.place}: ${r.error}`);
  if (ignored?.length) console.log(`Left out by .ui-check.json: ${ignored.join(', ')}. Tell the user.`);
  if (list.length) {
    console.log(`RESULT: FAIL. ${list.length} kinds of fault left. Do ${list.length > 3 ? 'these 3 now' : 'these now'}, in this order.\n`);
    list.slice(0, 3).forEach((t, i) => {
      console.log(`TASK ${i + 1}: ${t.check} (${[...t.widths].join(', ')})\n  Wrong: ${[...t.says].slice(0, 3).join('; ')}\n  Where: ${[...t.where].slice(0, 6).join('\n         ') || 'the whole page'}\n  Do:    ${RECIPES[t.check] ?? 'Correct what is named here.'}\n`);
    });
    console.log(`${KEEP}\nThen run the same command again. The work is not done before it prints RESULT: PASS. Do not tell the user that it is done.`);
    return false;
  }
  if (unread.length) {
    console.log('RESULT: FAIL. A page could not be opened. Repair the address or start the page, then run the same command again.');
    return false;
  }
  const pictures = results.flatMap((r) => r.pictures);
  console.log(`RESULT: PASS on ${[...new Set(results.map((r) => r.place))].join(', ')}.\n${pictures.length ? `Open these pictures and look at them before you answer:\n  ${pictures.join('\n  ')}\n` : ''}Tell the user: what you changed, what was checked, and that nobody has looked at it on a real iPhone yet (this is Chrome playing the devices). A PASS means no measured faults. It does not mean that the page is beautiful.`);
  return true;
}
