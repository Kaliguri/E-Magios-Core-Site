/** Exact odds of a 1st level spell: d12 + Arcana against Evasion or the Save, then Toughness. */

/** Probability by value: `dist[7]` is the chance to get exactly 7. */
export type Dist = number[];

export interface Foe {
  key: string;
  name: string;
  hint: string;
  health: number;
  evasion: number;
  save: number;
  toughness: [number, number, number];
}

export const FOES: Foe[] = [
  {
    key: 'weak',
    name: 'Слабый',
    hint: 'Сброд',
    health: 1,
    evasion: 4,
    save: 7,
    toughness: [4, 8, 12],
  },
  {
    key: 'common',
    name: 'Обычный',
    hint: 'Рядовой враг',
    health: 3,
    evasion: 6,
    save: 9,
    toughness: [6, 12, 18],
  },
  {
    key: 'equal',
    name: 'Равный',
    hint: 'Элита, как игрок',
    health: 6,
    evasion: 6,
    save: 9,
    toughness: [8, 16, 24],
  },
  {
    key: 'strong',
    name: 'Сильный',
    hint: 'Элита на уровень выше',
    health: 6,
    evasion: 8,
    save: 11,
    toughness: [8, 16, 24],
  },
];

const ARCANA = 2;
const DIE = 12;
const CRIT_MARGIN = 10;
/** Missing by this much is a Critical Failure. */
const FAIL_MARGIN = 5;
const SPARKS = 1;

export interface Outcome {
  crit: number;
  /** Success that is not critical. */
  hit: number;
  /** Failure that is not critical: short by 1-4 and not a natural 1. */
  fail: number;
}

/** A spell without a roll still rolls d12 when cast: 12 is a critical success. */
const NO_ROLL: Outcome = { crit: 1 / DIE, hit: 1 - 1 / DIE, fail: 0 };

export function check(bonus: number, target: number, best = false): Outcome {
  let crit = 0;
  let success = 0;
  let wrecked = 0;
  for (let face = 1; face <= DIE; face++) {
    const total = face + ARCANA + bonus;
    if (face === DIE || total >= target + CRIT_MARGIN) crit += 1 / DIE;
    if (face === DIE || (face > 1 && total >= target)) success += 1 / DIE;
    else if (face === 1 || total <= target - FAIL_MARGIN) wrecked += 1 / DIE;
  }
  if (best) {
    crit = 1 - (1 - crit) ** 2;
    success = 1 - (1 - success) ** 2;
    wrecked **= 2;
  }
  return { crit, hit: success - crit, fail: 1 - success - wrecked };
}

export function add(a: Dist, b: Dist): Dist {
  const out: Dist = new Array<number>(a.length + b.length - 1).fill(0);
  a.forEach((p, i) => p && b.forEach((q, j) => (out[i + j]! += p * q)));
  return out;
}

const times = (dist: Dist, count: number): Dist =>
  Array.from({ length: count }).reduce<Dist>((sum) => add(sum, dist), [1]);

const constant = (value: number): Dist => [...new Array<number>(value).fill(0), 1];

/** Distribution of "2d6+1"; `mul` multiplies both the dice and the number. */
export function roll(formula: string, mul = 1): Dist {
  const [, count, sides, bonus] = /^(\d+)d(\d+)(?:\+(\d+))?$/.exec(formula) ?? [];
  if (!count || !sides) throw new Error(`Bad dice formula: ${formula}`);
  const die: Dist = [0, ...new Array<number>(Number(sides)).fill(1 / Number(sides))];
  return add(times(die, Number(count) * mul), constant(Number(bonus ?? 0) * mul));
}

/** Weighted mix of distributions; the missing weight goes to zero. */
function mix(parts: [weight: number, dist: Dist][]): Dist {
  const out: Dist = new Array<number>(Math.max(1, ...parts.map(([, d]) => d.length))).fill(0);
  out[0] = 1 - parts.reduce((sum, [weight]) => sum + weight, 0);
  for (const [weight, dist] of parts) dist.forEach((p, i) => (out[i]! += weight * p));
  return out;
}

function sumOf(a: Dist, b: Dist): Dist {
  return Array.from({ length: Math.max(a.length, b.length) }, (_, i) => (a[i] ?? 0) + (b[i] ?? 0));
}

export interface Attack {
  /** Modifier of the hit roll; undefined when the spell does not roll to hit. */
  hit?: number;
  /** Modifier of the effect roll, or 'hit' when the hit itself imposes the effect. */
  effect?: number | 'hit';
  /** Formulas that make one blow. */
  dice: string[];
  /** Extra damage that also needs the effect to land, such as hitting a wall. */
  extra?: string;
  /** What replaces it when the effect roll is a Failure. */
  weakExtra?: string;
  /** The text gives a weaker effect on a Failure. */
  weak?: boolean;
  /** What lets the damage through. A tick is damage over time and never crits. */
  damageOn: 'hit' | 'effect' | 'tick';
  projectiles: number;
  /** Two hit rolls, the better one counts. */
  best: boolean;
  /** Multiplier of the dice before any crit. */
  mul: number;
  /** A crit doubles the damage, rolls other dice, or casts the spell again. */
  crit: 'double' | 'again' | { dice: string };
  fire: boolean;
  repeats: number;
  /** Quick spells add up into one blow, the others wound separately. */
  series: boolean;
}

export interface Odds {
  effect?: number;
  /** Chance of the weaker effect of a Failure. */
  weak?: number;
  damage?: {
    /** Chance of at least one Wound. */
    chance: number;
    /** Average number of Wounds. */
    average: number;
    /** Chances of exactly 1, exactly 2 and of 3 or more Wounds. */
    split: [number, number, number];
    /** Average raw damage. */
    raw: number;
  };
}

/** Average damage of a spell that fully lands, without rolls to hit and crits. */
export const fullDamage = ({ dice, extra, mul, projectiles }: Attack): number =>
  projectiles * dice.reduce((sum, formula) => sum + mean(roll(formula, mul)), 0) +
  (extra ? mean(roll(extra)) : 0);

const mean = (dist: Dist) => dist.reduce((sum, p, value) => sum + p * value, 0);

function wounds(damage: Dist, foe: Foe): Dist {
  const out: Dist = [0, 0, 0, 0];
  damage.forEach((p, value) => (out[foe.toughness.filter((limit) => value >= limit).length]! += p));
  return out;
}

/** Chance that the effect lands. A critical hit makes the target fail the Save. */
export function effectChance(attack: Attack, foe: Foe): number | undefined {
  if (attack.effect === undefined) return undefined;
  const save = attack.effect === 'hit' ? undefined : check(attack.effect, foe.save);
  const lands = save ? save.crit + save.hit : 1;
  if (attack.hit === undefined) return lands;
  const strike = check(attack.hit, foe.evasion, attack.best);
  return strike.crit + strike.hit * lands;
}

/** Chance of the weaker effect: the spell hits, but the effect roll is a Failure. */
export function weakChance(attack: Attack, foe: Foe): number | undefined {
  if (!attack.weak || typeof attack.effect !== 'number') return undefined;
  const { fail } = check(attack.effect, foe.save);
  return attack.hit === undefined ? fail : check(attack.hit, foe.evasion, attack.best).hit * fail;
}

/**
 * Damage of one cast, split by whether the target was thrown into the wall. Both
 * parts are weighted, so together they add up to one.
 */
function castDamage(attack: Attack, foe: Foe, sparks: boolean): { free: Dist; thrown: Dist } {
  const flat = attack.fire && sparks ? SPARKS : 0;
  const blow = (mul: number) => {
    const dice = attack.dice.map((formula) => roll(formula, mul * attack.mul));
    // Sparks add to the spell once, however many arrows it has.
    const bonus = attack.projectiles === 1 ? flat * mul : 0;
    return [...dice, constant(bonus)].reduce(add);
  };
  if (attack.damageOn === 'tick') return { free: blow(1), thrown: [0] };

  const save = check(Number(attack.effect) || 0, foe.save);
  const strike =
    attack.damageOn === 'effect'
      ? save
      : attack.hit === undefined
        ? NO_ROLL
        : check(attack.hit, foe.evasion, attack.best);
  const normal = blow(1);

  if (attack.extra) {
    const lands = save.crit + save.hit;
    const weak = attack.weakExtra ? save.fail : 0;
    const miss = 1 - strike.crit - strike.hit;
    const part = (weight: number, dist: Dist) => dist.map((p) => p * weight);
    return {
      free: sumOf([miss], part(strike.hit * (1 - lands - weak), normal)),
      thrown: sumOf(
        part(strike.crit, add(blow(2), roll(attack.extra, 2))),
        sumOf(
          part(strike.hit * lands, add(normal, roll(attack.extra))),
          weak ? part(strike.hit * weak, add(normal, roll(attack.weakExtra!))) : [0],
        ),
      ),
    };
  }

  const critical =
    attack.crit === 'double'
      ? blow(2)
      : attack.crit === 'again'
        ? add(normal, mix([[strike.crit + strike.hit, normal]]))
        : roll(attack.crit.dice);
  const total = times(
    mix([
      [strike.crit, critical],
      [strike.hit, normal],
      ...(attack.damageOn === 'effect' && attack.weakExtra
        ? [[strike.fail, roll(attack.weakExtra)] as [number, Dist]]
        : []),
    ]),
    attack.projectiles,
  );
  if (attack.projectiles === 1 || !flat) return { free: total, thrown: [0] };
  const missed = total[0]!;
  return { free: [missed, ...new Array<number>(flat).fill(0), ...total.slice(1)], thrown: [0] };
}

/** Damage of several casts in a row: a target already at the wall cannot hit it again. */
function seriesDamage(attack: Attack, foe: Foe, sparks: boolean, repeats: number): Dist {
  const { free, thrown } = castDamage(attack, foe, sparks);
  const atWall = castDamage({ ...attack, extra: undefined }, foe, sparks).free;
  let away: Dist = [1];
  let stuck: Dist = [0];
  for (let cast = 0; cast < repeats; cast++) {
    stuck = sumOf(add(stuck, atWall), add(away, thrown));
    away = add(away, free);
  }
  return sumOf(away, stuck);
}

/** Odds of one cast, or of a whole turn spent on the spell. */
export function odds(
  attack: Attack,
  foe: Foe,
  { turn = false, sparks = false }: { turn?: boolean; sparks?: boolean } = {},
): Odds {
  const repeats = turn ? attack.repeats : 1;
  const effect = effectChance(attack, foe);
  const result: Odds = {};
  if (effect !== undefined) result.effect = 1 - (1 - effect) ** repeats;
  // A weaker effect counts only while the full one never landed.
  const weak = weakChance(attack, foe);
  if (weak !== undefined)
    result.weak = (1 - (effect ?? 0)) ** repeats - (1 - (effect ?? 0) - weak) ** repeats;
  if (attack.dice.length === 0) return result;

  const cast = seriesDamage(attack, foe, sparks, 1);
  const series = seriesDamage(attack, foe, sparks, repeats);
  const hurt = attack.series ? wounds(series, foe) : times(wounds(cast, foe), repeats);
  result.damage = {
    chance: 1 - hurt[0]!,
    average: mean(hurt),
    split: [hurt[1]!, hurt[2]!, hurt.slice(3).reduce((sum, p) => sum + p, 0)],
    raw: mean(series),
  };
  return result;
}
