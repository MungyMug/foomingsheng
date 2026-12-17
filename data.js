// ------------------------------------------------------------
//  SITE CONTENT
//  Edit this file to change projects/text. No other code needed.
//  image: put a screenshot in /assets and write e.g. 'assets/teragrowth.jpg'
//         (leave '' to use the generated cover)
//  gif:   optional animated version; plays when the card is hovered
//         and is only downloaded then (e.g. 'assets/teragrowth.gif')
//  gallery: optional list of stills; cycles through them while hovered
//         (use instead of gif when there is no gameplay clip)
//  Order: shown top to bottom in this order.
// ------------------------------------------------------------
window.SITE = {
  projects: [
    {
      title: 'Shroomy Doomy',
      kicker: 'Team project · Team Fruitloops',
      engine: 'Custom C++ Engine',
      role: 'Gameplay Designer & Programmer',
      color: '#c792ea',
      image: 'assets/shroomy-doomy.jpg',
      gif: 'assets/shroomy-doomy.gif',
      featured: true,
      summary:
        'A turn-based dungeon crawler where you fight on tiles, loot ingredients and cook them into power-ups. Built from scratch on our team’s own C++ engine: no Unity, no Unreal, every system designed and written by us.',
      points: [
        'Designed and built the inventory and crafting (cooking) systems.',
        'Balanced tile-based combat and power-ups.',
        'Built ImGui debug tools that made iteration faster for the whole team.'
      ],
      tags: ['C++', 'Custom engine', 'ImGui', 'Systems design'],
      links: [
        { label: 'Download (Windows)', url: 'https://drive.google.com/file/d/1TajmPXO_IW86nq-eiV9f48q4w1DkAdVg/view?usp=drive_link' }
      ]
    },
    {
      title: 'Buggy Ducky',
      kicker: '19-person team · Patch Notes v1.0',
      engine: 'Unity',
      role: 'Level Designer',
      color: '#7aa2ff',
      image: 'assets/buggy-ducky.jpg',
      gallery: ['assets/buggy-ducky.jpg', 'assets/buggy-ducky-2.jpg', 'assets/buggy-ducky-3.jpg'],
      summary:
        'An escape-room puzzle game where you break out of an asylum by deliberately breaking the game. Every room is a new bug, and each patch note “fixes” the world in ways that make it even more broken.',
      points: [
        'Designed room layouts and puzzle flow to show off each new “bug” mechanic.',
        'Worked with programmers and artists so glitches felt intentional and fun.',
        'Ran playtests and iterated so puzzles rewarded experimentation.',
        'Set each room’s mood with lighting, sound and environmental storytelling.',
        'Ranked #48 of 470 for Theme Integration in the Patch Notes v1.0 jam.'
      ],
      tags: ['Unity', 'Level design', 'Puzzle design', 'Playtesting'],
      links: [
        { label: 'Play in browser', url: 'https://tablefortwenty.itch.io/buggy-ducky' }
      ]
    },
    {
      title: 'Goblin Scoops',
      kicker: 'Solo · Jame Gam #48',
      engine: 'Unity 3D',
      role: 'Designer & Developer',
      color: '#5ef2c2',
      image: 'assets/goblin-scoops.jpg',
      gif: 'assets/goblin-scoops.gif',
      summary:
        'A short, tough 3D arcade duel. Strafe, throw cones and block your way to beating the Goblin.',
      points: [
        'Designed the core loop, pacing and enemy mechanics.',
        'Shipped a complete, playable 3D game to a jam of 200+ participants, with positive community feedback.'
      ],
      tags: ['Unity', 'C#', 'Combat design', 'Game jam'],
      links: [
        { label: 'Download on itch.io', url: 'https://mungymug.itch.io/goblin-scoops' },
        { label: 'Source', url: 'https://github.com/MungyMug/Jame-Gam-48' }
      ]
    },
    {
      title: 'Dim Sum Hustlers',
      kicker: 'Team project · One of my first games',
      engine: 'Alpha Engine (C++)',
      role: 'Gameplay Programmer & Game Designer',
      color: '#ff9f5b',
      image: 'assets/dim-sum-hustlers.jpg',
      gif: 'assets/dim-sum-hustlers.gif',
      summary:
        'A 2D isometric cooking rush inspired by Overcooked: race the clock to prepare and serve dim sum across three levels. Built in C++ on SIT’s in-house Alpha Engine.',
      points: [
        'Designed and built the core cooking loop: recipes, timers, plating and serving.',
        'Designed three level layouts, each testing coordination in a different way.',
        'Tuned order frequency, score thresholds and time pressure for pacing.'
      ],
      tags: ['C++', 'Alpha Engine', 'Core loop', 'Level design'],
      links: []
    },
    {
      title: 'TeraGrowth',
      kicker: 'Solo · Spring 2D Jam ’25 · 48 hours',
      engine: 'Unity 2D',
      role: 'Designer & Developer',
      color: '#ffd166',
      image: 'assets/teragrowth.jpg',
      summary:
        'A cozy clicker where you grow a living terrarium from a single seed: water plants, clear pests and watch the jar fill with life.',
      points: [
        'Designed and built the player systems, balancing and progression.',
        'Delivered a playable prototype in 48 hours that met every jam constraint.'
      ],
      tags: ['Unity', 'C#', 'Progression', 'Game jam'],
      links: [
        { label: 'Play in browser', url: 'https://mungymug.itch.io/teragrowth' },
        { label: 'Source', url: 'https://github.com/MungyMug/Spring-2D-Jam-25' }
      ]
    },
    {
      title: 'AI-Generated Quests',
      kicker: 'Research · ChatGPT as a quest system',
      engine: 'Unity + OpenAI API',
      role: 'Systems Designer & Technical Researcher',
      color: '#ff6b5b',
      image: 'assets/ai-quests.jpg',
      summary:
        'Can a large language model replace a hand-built quest system? We wired ChatGPT into a Unity prototype and stress-tested it across models, temperatures and scene sizes.',
      points: [
        'Built the Unity–API integration and the automated test harness (3,600+ trials).',
        'Designed the structured prompts and JSON schema the quests were generated from.',
        'Analysed results and co-authored the paper: GPT-4.1 hit ~73% reliability, smaller models far less.'
      ],
      tags: ['Unity', 'Quest design', 'LLMs', 'Research'],
      links: [
        { label: 'Read the paper (PDF)', url: 'assets/ai-quests-research-paper.pdf' }
      ]
    },
    {
      title: 'Procedural Dungeons',
      kicker: 'Research · Procedural level generation',
      engine: 'Unity 2D',
      role: 'Systems & Level Design Research',
      color: '#5ec8f2',
      image: 'assets/procedural-dungeons.jpg',
      gif: 'assets/procedural-dungeons.gif',
      summary:
        'Generating replayable 2D dungeons that still play well. Compared room-first and corridor-first generation, then used BFS depth scoring to control pacing, enemies and loot.',
      points: [
        'Implemented room-first and corridor-first generators with door linking and spawn logic.',
        'Built BFS-based depth tiers to scale difficulty from the entrance outward.',
        'Validated every map: 100% connected after checks, under 5% room overlap, up to 50 rooms.'
      ],
      tags: ['Unity', 'C#', 'Procedural generation', 'Level design'],
      links: [
        { label: 'Unity demo', url: 'https://drive.google.com/drive/folders/1xNjZg2x9MV4wNJtgb_fR7L5TB5Fd4p6U?usp=sharing' }
      ]
    }
  ]
};
