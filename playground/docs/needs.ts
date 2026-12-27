// Controls that have no effect until another one is set (Story `demo.needs`): which are waiting, and what the demo gets.
import type { Control, Need, Story } from '../story';
import type { Args } from './demo';

const met = (need: Need, args: Args) =>
  'when' in need ? need.when(args) : [need.value].flat().some((v) => String(v) === String(args[need.prop]));

/** The line under a waiting control. */
function noteOf(need: Need) {
  if ('when' in need) return need.note;
  if (typeof need.value === 'boolean') return `Works only when \`${need.prop}\` is ${need.value ? 'on' : 'off'}.`;
  const values = [need.value].flat().map((v) => `\`${v}\``);
  const last = values.pop();
  return `Works only when \`${need.prop}\` is ${values.length ? `${values.join(', ')} or ` : ''}${last}.`;
}

/**
 * `args`: what the panel shows and the demo renders. A waiting switch is off and a waiting choice is back at the
 * demo's first value; what was picked returns with the control. `waiting`: each waiting control's line.
 * `unused`: the waiting props the code leaves out.
 */
export function resolveNeeds(demo: NonNullable<Story['demo']>, controls: { name: string; control: Control }[], picked: Args) {
  const needs = Object.entries(demo.needs ?? {}).map(([name, need]) => [name, [need].flat()] as const);
  let args = picked;
  let waiting: Record<string, string> = {};
  let unused: string[] = [];
  // A control can wait for one that is itself waiting, so go round until nothing changes (at most once per control).
  for (let round = 0; round <= needs.length; round++) {
    const next = { ...picked };
    waiting = {};
    unused = [];
    for (const [name, list] of needs) {
      const missing = list.find((need) => !met(need, args));
      if (!missing) continue;
      waiting[name] = noteOf(missing);
      if (missing.keep) continue;
      unused.push(name);
      const kind = controls.find((c) => c.name === name)?.control.kind;
      if (kind === 'boolean') next[name] = false;
      else if (kind === 'select') next[name] = demo.args[name]; // typed text stays, grayed out
    }
    const same = Object.keys(next).every((name) => next[name] === args[name]);
    args = next;
    if (same) break;
  }
  return { args, waiting, unused };
}
