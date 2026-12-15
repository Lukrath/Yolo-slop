# How things are done

## From idea to live
```mermaid
flowchart TD
  A[Idea or feedback] --> B{What kind?}
  B -->|New game| C[new-game: smallest fun version]
  B -->|Feels off| D[feel: measure, then fix]
  B -->|Voice or line| E[voices: edit and re-record]
  B -->|Feature or bug| F[Build it]
  C --> G[ship: test, push, check the live page]
  D --> G
  E --> G
  F --> G
  G --> H[Playtest on computer and iPhone]
  H -->|Notes in one list| A
  H -->|Happy, or chat is long| I[handoff: update the status sheet]
  I --> J[Fresh chat for the next big thing]
```

## What happens when a hit lands in Kitebound
```mermaid
flowchart LR
  A[Attack pressed] --> B[Step toward target]
  B --> C[Weapon follows its keyframes]
  C --> D{Weapon touches a foe?}
  D -->|No| C
  D -->|Yes| E[Freeze, flinch, knockback, sound]
  E --> F{Foe already carries another element?}
  F -->|No| G[Element sticks to foe]
  F -->|Yes| H[Reaction goes off]
```

## Who does what
| You | Claude |
|---|---|
| Pick the idea, play it, say what feels off | Design, code, test, ship |
| Photos of anything wrong on the phone | Find the cause and fix it |
| Yes or no before anything is deleted | Keep notes and status current |
