/** Primary Paizo conditions from d20pfsrd.com/gamemastering/conditions (excluding other publishers). */
export const PRIMARY_CONDITIONS = [
  'Bleed',
  'Blinded',
  'Broken',
  'Confused',
  'Cowering',
  'Dazed',
  'Dazzled',
  'Dead',
  'Deafened',
  'Disabled',
  'Dying',
  'Energy Drained',
  'Entangled',
  'Exhausted',
  'Fascinated',
  'Fatigued',
  'Flat-Footed',
  'Frightened',
  'Grappled',
  'Helpless',
  'Incorporeal',
  'Invisible',
  'Nauseated',
  'Panicked',
  'Paralyzed',
  'Petrified',
  'Pinned',
  'Prone',
  'Shaken',
  'Sickened',
  'Sinking',
  'Stable',
  'Staggered',
  'Stunned',
  'Unconscious',
] as const

export type PrimaryCondition = (typeof PRIMARY_CONDITIONS)[number]

export const CIRCUMSTANCE_CONDITIONS = [
  'Cover',
  'Concealment',
  'Charging',
  'Fighting Defensively',
  'Total Defense',
] as const

export type CircumstanceCondition = (typeof CIRCUMSTANCE_CONDITIONS)[number]
export type ConditionName = PrimaryCondition | CircumstanceCondition

export const CONDITIONS_SOURCE_URL =
  'https://www.d20pfsrd.com/gamemastering/conditions/'

export const CONDITION_DESCRIPTIONS: Record<
  ConditionName,
  readonly string[]
> = {
  Bleed: [
    'A creature taking bleed damage takes the listed amount of damage at the beginning of its turn. Bleeding can be stopped by a DC 15 Heal check or by any spell that cures hit point damage, even if the bleed deals ability damage.',
    'Bleed effects do not stack unless they deal different kinds of damage. When multiple bleed effects deal the same kind of damage, apply the worse effect; ability drain is worse than ability damage.',
  ],
  Blinded: [
    'The creature cannot see. It takes a –2 penalty to Armor Class, loses its Dexterity bonus to AC (if any), and takes a –4 penalty on most Strength- and Dexterity-based skill checks and on opposed Perception checks.',
    'Checks and activities that rely on vision automatically fail. All opponents have total concealment (50% miss chance) against the blinded creature. It must succeed at a DC 10 Acrobatics check to move faster than half speed or fall prone.',
  ],
  Broken: [
    'An item with damage in excess of half its total hit points gains the broken condition and becomes less effective at its designated task.',
    'A broken weapon takes a –2 penalty on attack and damage rolls and only scores a critical hit on a natural 20. A broken suit of armor or shield grants half its normal AC bonus and doubles its armor check penalty. A broken tool takes a –2 penalty on checks made with it. A broken wand or staff uses twice as many charges.',
  ],
  Confused: [
    'A confused creature is mentally befuddled, cannot act normally, and cannot distinguish allies from enemies. A beneficial touch spell from an ally requires a successful melee touch attack. If attacked, the creature attacks its most recent attacker until that creature is dead or out of sight.',
    'At the beginning of each turn, roll d%: 01–25 act normally; 26–50 do nothing but babble; 51–75 deal 1d8 + Strength modifier damage to itself with the item in hand; 76–100 attack the nearest creature.',
    'A creature unable to perform the rolled action babbles instead. A confused creature does not make attacks of opportunity unless it is already devoted to attacking that target.',
  ],
  Cowering: [
    'The character is frozen in fear and can take no actions. A cowering character takes a –2 penalty to Armor Class and loses its Dexterity bonus to AC, if any.',
  ],
  Dazed: [
    'The creature is unable to act normally. A dazed creature can take no actions but takes no penalty to Armor Class. The condition typically lasts 1 round.',
  ],
  Dazzled: [
    'The creature cannot see well because its eyes are overstimulated. A dazzled creature takes a –1 penalty on attack rolls and sight-based Perception checks.',
  ],
  Dead: [
    'A character dies when its hit points fall to a negative amount equal to its Constitution score, its Constitution falls to 0, or an effect kills it outright. Its soul leaves its body.',
    'Dead characters cannot benefit from normal or magical healing, but magic can restore them to life. A dead body decays normally unless magically preserved.',
  ],
  Deafened: [
    'A deafened character cannot hear. It takes a –4 penalty on initiative checks, automatically fails sound-based Perception checks, takes a –4 penalty on opposed Perception checks, and has a 20% chance of spell failure when casting spells with verbal components.',
  ],
  Disabled: [
    'A conscious character with 0 hit points, or with negative hit points while stable, is disabled. It may take one move action or one standard action each round, but not both, and cannot take full-round actions. It can still take swift, immediate, and free actions and moves at half speed.',
    'A strenuous standard action deals 1 point of damage after completion unless the action increased the character’s hit points. A disabled character with negative hit points can recover naturally while helped; without help, it must make a daily DC 10 Constitution check after 8 hours of rest, penalized by its negative hit point total.',
  ],
  Dying: [
    'A dying creature is unconscious, near death, and can take no actions. A creature with negative hit points that has not stabilized is dying.',
    'On each turn after falling below 0 hit points, it makes a DC 10 Constitution check with a penalty equal to its negative hit point total. A natural 20 automatically succeeds. On a failure, it loses 1 hit point. It dies when its negative hit points equal its Constitution score.',
  ],
  'Energy Drained': [
    'The character gains one or more negative levels, which might become permanent. If it has at least as many negative levels as Hit Dice, it dies.',
  ],
  Entangled: [
    'The character is ensnared. It moves at half speed, cannot run or charge, takes a –2 penalty on attack rolls, and takes a –4 penalty to Dexterity.',
    'An entangled spellcaster must succeed at a concentration check (DC 15 + spell level) or lose the spell. Anchored bonds may prevent movement entirely.',
  ],
  Exhausted: [
    'An exhausted character moves at half speed, cannot run or charge, and takes a –6 penalty to Strength and Dexterity. After 1 hour of complete rest, it becomes fatigued. An already fatigued character becomes exhausted when subjected to another effect that causes fatigue.',
  ],
  Fascinated: [
    'A fascinated creature stands or sits quietly and takes no actions except paying attention to the fascinating effect. It takes a –4 penalty on reactive skill checks such as Perception.',
    'A potential threat allows a new saving throw. An obvious threat automatically breaks the effect. An ally can shake the creature free as a standard action.',
  ],
  Fatigued: [
    'A fatigued character cannot run or charge and takes a –2 penalty to Strength and Dexterity. Anything that would normally cause fatigue instead makes it exhausted. After 8 hours of complete rest, the condition ends.',
  ],
  'Flat-Footed': [
    'A character that has not yet acted in combat is flat-footed. It loses its Dexterity bonus to AC and CMD, if any, and cannot make attacks of opportunity unless it has Combat Reflexes or Uncanny Dodge.',
    'A flat-footed character cannot take immediate actions. Uncanny Dodge allows a character to retain its Dexterity bonus to AC and make attacks of opportunity before acting.',
  ],
  Frightened: [
    'A frightened creature flees from the source of its fear as best it can and may fight only if unable to flee. It takes a –2 penalty on attack rolls, saving throws, skill checks, and ability checks.',
    'It can and must use special abilities, including spells, if they are its only means of escape. Frightened is more severe than shaken and less severe than panicked.',
  ],
  Grappled: [
    'A grappled creature cannot move, takes a –4 penalty to Dexterity, and takes a –2 penalty on attack rolls and combat maneuver checks except checks made to grapple or escape. It cannot take actions that require two hands or make attacks of opportunity.',
    'Casting requires a concentration check (DC 10 + grappler’s CMB + spell level). The creature cannot use Stealth against its grappler. Becoming invisible grants a +2 circumstance bonus to CMD against the grapple but no other benefit.',
  ],
  Helpless: [
    'A helpless character is paralyzed, held, bound, sleeping, unconscious, or otherwise completely at an opponent’s mercy. It is treated as having Dexterity 0 (a –5 modifier). Melee attacks gain a +4 bonus; ranged attacks gain no special bonus.',
    'An adjacent enemy can deliver a coup de grace as a full-round action with a melee weapon, bow, or crossbow. The attack automatically hits and critically hits. If the target survives, it must make a Fortitude save (DC 10 + damage dealt) or die. Delivering a coup de grace provokes attacks of opportunity.',
  ],
  Incorporeal: [
    'An incorporeal creature has no physical body and is immune to nonmagical attack forms. It takes half damage from magic weapons, spells, spell-like effects, and supernatural effects, and full damage from force effects and other incorporeal creatures and effects.',
  ],
  Invisible: [
    'An invisible creature is visually undetectable. It gains a +2 bonus on attack rolls against sighted opponents and ignores those opponents’ Dexterity bonuses to Armor Class, if any.',
  ],
  Nauseated: [
    'A nauseated creature cannot attack, cast or concentrate on spells, or do anything else requiring attention. Its only action each turn is a single move action.',
  ],
  Panicked: [
    'A panicked creature drops everything held and flees at top speed from the source of its fear and any other dangers along a random path. It cannot take other actions and takes a –2 penalty on saving throws, skill checks, and ability checks.',
    'If cornered, it cowers and does not attack, usually using total defense. It can and must use special abilities, including spells, if they are its only means of escape. Panicked is more severe than shaken or frightened.',
  ],
  Paralyzed: [
    'A paralyzed character is frozen in place and unable to move or act. Its effective Strength and Dexterity scores are 0, and it is helpless, though it can take purely mental actions.',
    'A flying winged creature falls, and a swimmer may drown. Other creatures can move through its space, but each square it occupies counts as 2 squares of movement.',
  ],
  Petrified: [
    'A petrified character has been turned to stone and is considered unconscious. If cracks or breaks are rejoined before it returns to flesh, it is unharmed. Missing pieces result in corresponding permanent hit point loss or debilitation.',
  ],
  Pinned: [
    'A pinned creature cannot move, is denied its Dexterity bonus to AC, and takes an additional –4 penalty to Armor Class. It can attempt to free itself and can take verbal and mental actions, but cannot cast spells requiring somatic or material components.',
    'Other casting requires a concentration check (DC 10 + grappler’s CMB + spell level). Pinned is more severe than grappled, and the effects do not stack.',
  ],
  Prone: [
    'A prone attacker takes a –4 penalty on melee attack rolls and cannot use ranged weapons except crossbows. A prone defender gains a +4 bonus to Armor Class against ranged attacks but takes a –4 penalty to AC against melee attacks.',
    'Standing up is a move action that provokes attacks of opportunity.',
  ],
  Shaken: [
    'A shaken character takes a –2 penalty on attack rolls, saving throws, skill checks, and ability checks. Shaken is less severe than frightened or panicked.',
  ],
  Sickened: [
    'A sickened character takes a –2 penalty on attack rolls, weapon damage rolls, saving throws, skill checks, and ability checks.',
  ],
  Sinking: [
    'A ship at 0 or fewer hit points is sinking. It cannot move or attack and sinks completely after 10 rounds. Each additional hit dealing more than 25 damage reduces that time by 1 round.',
    'A fully sunken ship is destroyed. Magic such as make whole can remove the condition by raising the ship above 0 hit points; nonmagical repairs are generally too slow.',
  ],
  Stable: [
    'A stable character was dying but has stopped losing hit points and still has negative hit points. It is no longer dying but remains unconscious.',
    'If stabilized with help, it can attempt a DC 10 Constitution check each hour, penalized by its negative hit point total, to become conscious and disabled. If it stabilized without help, each failed hourly check costs 1 hit point.',
  ],
  Staggered: [
    'A staggered creature can take one move action or one standard action each round, but not both, and cannot take full-round actions. It can still take free, swift, and immediate actions.',
    'A creature whose nonlethal damage exactly equals its current hit points becomes staggered.',
  ],
  Stunned: [
    'A stunned creature drops everything held, cannot take actions, takes a –2 penalty to Armor Class, and loses its Dexterity bonus to AC, if any.',
    'Attackers gain a +4 bonus on attack rolls made to perform combat maneuvers against it.',
  ],
  Unconscious: [
    'An unconscious creature is knocked out and helpless. Unconsciousness can result from negative hit points that do not exceed its Constitution score, or from nonlethal damage in excess of its current hit points.',
  ],
  Cover: [
    'Cover grants a +4 bonus to Armor Class and a +2 bonus on Reflex saves against attacks that originate or burst from the other side of the cover. Cover can also prevent attacks of opportunity and allow Stealth checks.',
  ],
  Concealment: [
    'Concealment makes a target difficult to see and gives attacks against it a 20% miss chance. Total concealment gives a 50% miss chance, prevents opponents from targeting the creature by sight, and can allow Stealth checks.',
  ],
  Charging: [
    'Charging is a full-round action that lets a creature move up to twice its speed in a straight, unobstructed path and make one melee attack. The attack gains a +2 bonus, but the charger takes a –2 penalty to Armor Class until the start of its next turn.',
  ],
  'Fighting Defensively': [
    'When making a standard attack or full attack, a creature can take a –4 penalty on all attacks that round to gain a +2 dodge bonus to Armor Class until the start of its next turn.',
  ],
  'Total Defense': [
    'As a standard action, a creature gains a +4 dodge bonus to Armor Class for 1 round. It cannot combine total defense with fighting defensively or make attacks of opportunity while using total defense.',
  ],
}

export function conditionKey(name: string): string {
  return name.toLowerCase().replace(/[^a-z0-9]+/g, '-')
}
