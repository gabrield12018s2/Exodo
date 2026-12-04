import { Wrench, Axe, Music, Sun, Leaf, Sword, Hand, Shield, BowArrow, VenetianMask, Flame, Eye, BookOpen } from 'lucide-react';
const icons={artificer:Wrench,barbarian:Axe,bard:Music,cleric:Sun,druid:Leaf,fighter:Sword,monk:Hand,paladin:Shield,ranger:BowArrow,rogue:VenetianMask,sorcerer:Flame,warlock:Eye,wizard:BookOpen};
export default function ClassIcon({classKey}:{classKey:string}){const Icon=icons[classKey as keyof typeof icons]??BookOpen;return <Icon size={20} strokeWidth={1.6} aria-hidden="true"/>;}
