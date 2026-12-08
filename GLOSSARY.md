# Wisdom Keeper

A card game about ancient Greek philosophy, in which players place cards for philosophers, schools of thought and ideas on a board.

## Language

### Cards

**Card**:
One playable piece of content: a Philosopher, a School or an Idea, with a name, description and picture.
_Avoid_: Model, tile

**Philosopher**:
A Card for a historical thinker. Each belongs to exactly one School.

**School**:
A Card for a school of thought. It has a founder and member Philosophers.
_Avoid_: Movement, tradition

**Idea**:
A Card for a doctrine or concept, attributed to one or more Philosophers and to a School.
_Avoid_: Concept, doctrine, theory

### Play

**Combination**:
A Philosopher played together with their School or with one of their Ideas. In Versus mode, a Combination scores points.
_Avoid_: Combo, pair, link

**Connection**:
In Historic mode, the line drawn on the board between two related Cards once both are placed. It is a visual element, not a scoring rule.

### Modes

**Historic mode**:
The single-player v1 mode, in which the player places every Philosopher before their birth year arrives on the timeline.

**Versus mode**:
The v2 mode in which two sides, a player against the computer or against another player, build Combinations to score points.
_Avoid_: PvP, battle mode

**Gallery**:
The part of the app for viewing every Card in 3D, as study material, outside of play.
_Avoid_: Collection, encyclopedia
