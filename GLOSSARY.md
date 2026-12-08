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

**Complete School**:
A School played in a player's Area together with all of its Philosophers.

**Deck**:
The single shared, face-down stack holding the one copy of each Card that hasn't been drawn yet.

**Agora**:
The open row of face-up Cards that players may draw from instead of the Deck.
_Avoid_: Market, river, open row

**Hand**:
The Cards a player holds and hasn't played yet, hidden from the opponent.

**Area**:
A player's own part of the table, where the Cards they play are laid out and their Combinations form.
_Avoid_: Tableau, board, Stoa

**Connection**:
In Historic mode, the line drawn on the board between two related Cards once both are placed. It is a visual element, not a scoring rule.

**Quiz**:
In Historic mode, a multiple-choice question about the philosophy, offered as a chance to avoid the time penalty when a Philosopher is placed late. Versus mode has no Quizzes.
_Avoid_: Trivia, test

### Modes

**Historic mode**:
The single-player v1 mode, in which the player places every Philosopher before their birth year arrives on the timeline.

**Versus mode**:
The v2 mode in which two sides, a player against the computer or against another player, build Combinations to score points.
_Avoid_: PvP, battle mode

**Computer**:
The program-controlled side in a Versus mode game. It sees only what a human player in its seat would see.
_Avoid_: AI, bot, CPU

**Room**:
An online Versus mode game between two players, joined by opening the link its host shares.
_Avoid_: Lobby, match, session

**Host**:
The player who opens a Room and shares its link. The Host's side keeps the game and decides whether each move is legal.
_Avoid_: Server, owner, player 1

**Guest**:
The one player who joins a Room through its link. A Room has exactly one Guest, and it sees only what its own seat may know.
_Avoid_: Client, joiner, player 2

**Gallery**:
The part of the app for viewing every Card in 3D, as study material, outside of play.
_Avoid_: Collection, encyclopedia
