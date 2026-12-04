import type {Level} from './dnd2024';
const subclassSpells:Record<string,string[][]>={
  "Alquimista": [
    [
      "Healing Word",
      "Ray of Sickness"
    ],
    [
      "Flaming Sphere",
      "Melf's Acid Arrow"
    ],
    [
      "Gaseous Form",
      "Mass Healing Word"
    ],
    [
      "Death Ward",
      "Vitriolic Sphere"
    ],
    [
      "Cloudkill",
      "Raise Dead"
    ]
  ],
  "Armero": [
    [
      "Magic Missile",
      "Thunderwave"
    ],
    [
      "Mirror Image",
      "Shatter"
    ],
    [
      "Hypnotic Pattern",
      "Lightning Bolt"
    ],
    [
      "Fire Shield",
      "Greater Invisibility"
    ],
    [
      "Passwall",
      "Wall of Force"
    ]
  ],
  "Artillero": [
    [
      "Shield",
      "Thunderwave"
    ],
    [
      "Scorching Ray",
      "Shatter"
    ],
    [
      "Fireball",
      "Wind Wall"
    ],
    [
      "Ice Storm",
      "Wall of Fire"
    ],
    [
      "Cone of Cold",
      "Wall of Force"
    ]
  ],
  "Herrero de batalla": [
    [
      "Heroism",
      "Shield"
    ],
    [
      "Shining Smite",
      "Warding Bond"
    ],
    [
      "Aura of Vitality",
      "Conjure Barrage"
    ],
    [
      "Aura of Purity",
      "Fire Shield"
    ],
    [
      "Banishing Smite",
      "Mass Cure Wounds"
    ]
  ],
  "Cartógrafo": [
    [
      "Faerie Fire",
      "Guiding Bolt",
      "Healing Word"
    ],
    [
      "Locate Object",
      "Mind Spike"
    ],
    [
      "Call Lightning",
      "Clairvoyance"
    ],
    [
      "Banishment",
      "Locate Creature"
    ],
    [
      "Teleportation Circle",
      "Scrying"
    ]
  ],
  "Reanimador": [
    [
      "False Life",
      "Spare the Dying",
      "Witch Bolt"
    ],
    [
      "Blindness/Deafness",
      "Enhance Ability"
    ],
    [
      "Animate Dead",
      "Lightning Bolt"
    ],
    [
      "Blight",
      "Death Ward"
    ],
    [
      "Antilife Shell",
      "Raise Dead"
    ]
  ]
};
export function artificerGranted(levels:Level[]):string[]{const ls=levels.filter(l=>l.class_key==='artificer');if(!ls.length)return [];const sub=ls.find(l=>l.subclass)?.subclass??'';return [...new Set(['Mending',...(subclassSpells[sub]??[]).slice(0,[3,5,9,13,17].filter(n=>ls.length>=n).length).flat()])];}
