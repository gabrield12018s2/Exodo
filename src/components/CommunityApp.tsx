"use client";
import "./theme-menu.css";
import "./compact-shell.css";
import {Sun as DayIcon,Moon as NightIcon,Crown as ClassicIcon} from "lucide-react";

import { useEffect, useState, useRef } from "react";
import type { DragEvent } from "react";
import { saveNavigationOrder } from "@/lib/communityAdmin";
import type { User as AuthUser } from "@supabase/supabase-js";

import {
  Trophy,
  Gem,
  Hash,
  Plus,
  Settings,
  ChevronDown,
  ChevronRight,
  Users,
  ScrollText,
  CalendarDays,
  Store,
  Sparkles,
  FlaskConical,
  Swords,
  Backpack,
  Coins,
  BookOpen,
  Map,
  Megaphone,
  Crown,
  User,
  Menu,
  MessageSquare,
  Headphones,
  UserPlus,
  LoaderCircle,
  ArrowLeft,
  Shield,
  ExternalLink,
} from "lucide-react";

import {
  getCategories,
  getChannels,
  getCommunityMembers,
  getMyRole,
} from "@/lib/communities";

import type {
  Community,
  Category,
  Channel,
  ChannelType,
  CommunityMember,
  CommunityRole,
  Profile,
} from "@/lib/communities";

import BoardDirectory from "@/components/boards/BoardDirectory";
import { Ranking } from "@/components/characters/Equipment";
import DmRanking from "@/components/missions/DmRanking";
import Missions from "@/components/missions/Missions";
import {listCharacters, type Character} from "@/lib/characters";
import {listTeams, teamColor, type Team} from "@/lib/communityTeams";
import {createClient} from "@/lib/supabase/client";
import SheetStarter from "@/components/characters/SheetStarter";
import Characters from "@/components/characters/Characters";
import CharacterRules from "@/components/characters/CharacterRules";
import Guide from "@/components/guide/Guide";
import Market from "@/components/market/Market";
import ShopCatalogSettings from "@/components/market/ShopCatalogSettings";
import {Bank,RestrictionsPanel} from "@/components/economy/OwnerTools";
import Treasury from "@/components/economy/Treasury";
import { OfficialButton } from "@/components/official/OfficialPanel";
import InviteModal from "@/components/InviteModal";
import ProfileModal from "@/components/ProfileModal";
import CommunitySettings, { type Section } from "@/components/settings/CommunitySettings";

// ==================================================
// ICONOS SEGÚN TIPO DE CANAL
// ==================================================

const channelIcons = {
  text: Hash,
  announcement: Megaphone,
  forum: MessageSquare,
  missions: ScrollText,
  mission_publish: Megaphone,
  calendar: CalendarDays,
  characters: Users,
  ranking: Trophy,
  dm_ranking: Trophy,
  shop: Store,
  general_shop: Store,
  inventory: Backpack,
  treasury: Coins,
  character_rules: Settings,
  wiki: BookOpen,
  guide: BookOpen,
  maps: Map,
  chronicles: BookOpen,
  voice_link: Headphones,
};

const roleNames: Record<CommunityRole, string> = {
  owner: "Propietario",
  admin: "Administrador",
  dm: "Dungeon Master",
  player: "Aventurero",
};

const moduleDescriptions: Record<ChannelType, string> = {
  text: "Canal de conversación.",
  announcement: "Anuncios oficiales de la comunidad.",
  forum: "Publicaciones y discusiones.",
  missions: "Explora las aventuras disponibles.",
  mission_publish: "Crea y publica tus aventuras.",
  calendar: "Organiza tus próximas partidas.",
  characters: "Administra tus personajes.",
  ranking: "Clasificación por valor de equipamiento.",
  dm_ranking: "Misiones completadas y recompensas entregadas.",
  shop: "Compra objetos y equipamiento.",
  general_shop: "Explora los catálogos de la Tienda General.",
  inventory: "Consulta tus objetos adquiridos.",
  treasury: "Administra tu oro y transacciones.",
  character_rules: "Configura las reglas de personajes.",
  guide: "Conoce cómo funciona la comunidad.",
  wiki: "Descubre las historias y reglas del mundo.",
  maps: "Explora las regiones de la campaña.",
  chronicles: "Revive las aventuras de la comunidad.",
  voice_link: "Accede a una llamada externa.",
};

// ==================================================
// PROPIEDADES DEL COMPONENTE
// ==================================================

interface CommunityAppProps {
  user: AuthUser;
  community: Community;
  communities: Community[];
  onSelectCommunity: (community: Community) => void;
  onBack: () => void;
  onCommunityUpdated: (community: Community) => void;
}

// ==================================================
// COMPONENTE PRINCIPAL
// ==================================================

const ownerSections=[['owner-restrictions','Restricciones'],['owner-bank','Banco'],['owner-shops','Tiendas']];
export default function CommunityApp({
  user,
  community: initialCommunity,
  communities,
  onSelectCommunity,
  onBack,
  onCommunityUpdated,
}: CommunityAppProps) {

  const [community, setCommunity] = useState(initialCommunity);
  useEffect(() => { setCommunity(initialCommunity); }, [initialCommunity]);
  const [categories, setCategories] =
    useState<Category[]>([]);

  const [channels, setChannels] =
    useState<Channel[]>([]);

  const [members, setMembers] =
    useState<CommunityMember[]>([]);

  const [role, setRole] =
    useState<CommunityRole | null>(null);

  const [selectedChannel, setSelectedChannel] =
    useState<Channel | null>(null);

  const [mySheets, setMySheets] = useState<Character[]>([]);
  const [boardsOpen,setBoardsOpen]=useState(false);
  const [liveBoardsOpen,setLiveBoardsOpen]=useState(false);
  const [activeSheet, setActiveSheet] = useState<Character|null>(null);
  const [sheetFolderClosed, setSheetFolderClosed] = useState(false);
  const [sheetListError, setSheetListError] = useState("");
  const sheetScope = useRef("");
  const sheetScopeKey = `${community.id}:${user.id}`;
  async function refreshMySheets() {
    const scope = sheetScopeKey;
    try {
      const own = (await listCharacters(community.id)).filter(c=>c.user_id===user.id&&!c.is_archived);
      const db=createClient(); const ids=new Set<string>();
      for(let i=0;i<own.length;i+=100){const q=await db.from('character_sheets').select('character_id').in('character_id',own.slice(i,i+100).map(c=>c.id));if(q.error)throw q.error;for(const row of q.data??[])ids.add(row.character_id);}
      if(sheetScope.current===scope){setMySheets(own.filter(c=>ids.has(c.id)));setSheetListError("");}
    } catch(e) {if(sheetScope.current===scope)setSheetListError(e&&typeof e==='object'&&'message' in e?String(e.message):'No se pudieron cargar las hojas.');}
  }
  useEffect(()=>{sheetScope.current=sheetScopeKey;setMySheets([]);setBoardsOpen(false);setLiveBoardsOpen(false);setActiveSheet(null);setSheetFolderClosed(false);setSheetListError("");void refreshMySheets();return()=>{sheetScope.current="";};},[sheetScopeKey]);
  function openSheet(c:Character){setBoardsOpen(false);setLiveBoardsOpen(false);setActiveSheet(c);setSheetFolderClosed(false);void refreshMySheets();if(window.innerWidth<=500)setSidebarOpen(false);}
  const [collapsedCategories, setCollapsedCategories] =
    useState<string[]>([]);

  const [sidebarOpen, setSidebarOpen] =
    useState(true);

  const [inviteOpen, setInviteOpen] =
    useState(false);

  const [profileOpen, setProfileOpen] = useState(false);

  const [settingsSection, setSettingsSection] = useState<Section | null>(null);
  const [memberTeams, setMemberTeams] = useState<Team[]>([]);
  useEffect(() => {
    let active = true;
    const load = () => listTeams(community.id).then(rows => { if(active) setMemberTeams(rows); }).catch(() => { if(active) setMemberTeams([]); });
    void load();
    const timer = window.setInterval(load, 10000);
    window.addEventListener("focus", load);
    return () => { active = false; window.clearInterval(timer); window.removeEventListener("focus", load); };
  }, [community.id, settingsSection]);
  const [communityMenuOpen, setCommunityMenuOpen] = useState(false);

  const [loading, setLoading] =
    useState(true);

  const [error, setError] =
    useState("");

  type DragItem = {kind: "channel" | "category"; id: string};
  const drag = useRef<DragItem | null>(null);
  const savingOrder = useRef(false);
  const [dragging, setDragging] = useState<DragItem | null>(null);
  const [dropMark, setDropMark] = useState("");
  const [orderBusy, setOrderBusy] = useState(false);
  const [orderError, setOrderError] = useState("");

  const myProfile = members.find((member) => member.user_id === user.id)?.profile;

  const displayName =
    myProfile?.display_name ||
    myProfile?.username ||
    user.user_metadata.full_name ||
    user.user_metadata.name ||
    user.user_metadata.user_name ||
    "Aventurero";

  const avatarUrl =
    myProfile?.avatar_url || user.user_metadata.avatar_url;

  const isAdmin =
    role === "owner" || role === "admin";

  // ==================================================
  // CARGAR INFORMACIÓN DE LA COMUNIDAD
  // ==================================================

  useEffect(() => {
    let active = true;

    async function loadCommunity() {
      setLoading(true);
      setError("");
      setRole(null);
      setCategories([]);
      setChannels([]);
      setMembers([]);
      setSelectedChannel(null);
      setCollapsedCategories([]);
      setInviteOpen(false);
      setProfileOpen(false);
      setSettingsSection(null);
      setCommunityMenuOpen(false);

      try {
        const [
          categoryData,
          channelData,
          memberData,
          myRole,
        ] = await Promise.all([
          getCategories(community.id),
          getChannels(community.id),
          getCommunityMembers(community.id),
          getMyRole(community.id),
        ]);

        if (!active) return;

        setCategories(categoryData);
        setChannels(channelData);
        setMembers(memberData);
        setRole(myRole);

        const defaultChannel =
          channelData.find(channel => channel.type === "guide") ||
          channelData.find(
            (channel) =>
              channel.name === "general" &&
              channel.type === "text"
          ) ||
          channelData.find(
            (channel) => channel.type === "text"
          ) ||
          channelData[0] ||
          null;

        const params=new URLSearchParams(window.location.search);
        const same=params.get('community')===community.id;
        const id=same?params.get('canal'):null;
        let restored=channelData.find(c=>c.id===id&&c.type!=='inventory');
        const shop=channelData.find(c=>c.type==='general_shop'&&(id===c.id+':common'||id===c.id+':potions'));
        if(shop&&id)restored={...shop,id,name:id.endsWith(':common')?'Tienda común':'Tienda de pociones'};
        const ownerName=ownerSections.find(([key])=>key===id)?.[1];
        if(myRole==='owner'&&id&&ownerName)restored={id,name:ownerName,type:'character_rules',community_id:community.id,category_id:null,description:'',position:0,external_url:null,created_at:'',updated_at:''};
        setSelectedChannel(restored||defaultChannel);
        const sheet=same&&params.get('personaje');
        const board=same&&params.get('tablero');
        if(sheet&&myRole){
          try{
            const rows=await listCharacters(community.id);
            if(!active)return;
            const found=rows.find(x=>x.id===sheet&&!x.is_archived);
            if(found)setActiveSheet(found);
            else setSheetListError('No se encontró la hoja solicitada.');
          }catch{if(active)setSheetListError('No se pudo abrir la hoja solicitada.')}
        }else if(board&&myRole&&channelData.some(c=>c.type==='missions')){
          setBoardId(board==='lista'?null:board);
          setBoardsOpen(true);
        }

      } catch (err: unknown) {
        if (!active) return;

        setError(
          err &&
          typeof err === "object" &&
          "message" in err
            ? String(err.message)
            : "No se pudo cargar la comunidad."
        );

      } finally {
        if (active) setLoading(false);
      }
    }

    void loadCommunity();

    return () => {
      active = false;
    };

  }, [community.id]);

  // ==================================================
  // MOSTRAR U OCULTAR CATEGORÍAS
  // ==================================================

  const [boardId,setBoardId]=useState<string|null>(null);
  useEffect(()=>{
    if(loading||error||!role)return;
    const url=new URL(window.location.href);
    const params=url.searchParams;
    params.set('community',community.id);
    for(const key of ['canal','personaje','tablero'])params.delete(key);
    if(boardsOpen||liveBoardsOpen)params.set('tablero',boardId||'lista');
    else if(activeSheet)params.set('personaje',activeSheet.id);
    else if(selectedChannel)params.set('canal',selectedChannel.id);
    if(url.href!==window.location.href)window.history.replaceState(window.history.state,'',url.href);
  },[loading,error,role,community.id,boardsOpen,liveBoardsOpen,boardId,activeSheet,selectedChannel]);
  function backToSelector() { onBack(); }
  function openSettings(section: Section) { setCommunityMenuOpen(false); setSettingsSection(section); }
  async function refreshSettings() {
    const [cats, chans, people, currentRole] = await Promise.all([getCategories(community.id), getChannels(community.id), getCommunityMembers(community.id), getMyRole(community.id)]);
    setCategories(cats); setChannels(chans); setMembers(people); setRole(currentRole);
    setSelectedChannel(old => chans.find(c => c.id === old?.id) || chans.find(c => c.type === 'guide') || chans.find(c => c.type === 'text') || chans[0] || null);
  }
  function toggleCategory(categoryId: string) {
    setCollapsedCategories((previous) =>
      previous.includes(categoryId)
        ? previous.filter((id) => id !== categoryId)
        : [...previous, categoryId]
    );
  }

  // ==================================================
  // RENDERIZAR CANALES
  // ==================================================

  function endDrag() { drag.current = null; setDragging(null); setDropMark(""); }
  function startDrag(event: DragEvent, item: DragItem) {
    if (!isAdmin || savingOrder.current) { event.preventDefault(); return; }
    drag.current = item; setDragging(item); setOrderError("");
    event.dataTransfer.effectAllowed = "move";
    event.dataTransfer.setData("text/plain", item.id);
  }
  function hoverDrop(event: DragEvent, mark: string) {
    event.preventDefault(); event.stopPropagation();
    event.dataTransfer.dropEffect = "move"; setDropMark(mark);
  }
  function afterHalf(event: DragEvent) {
    const rect = event.currentTarget.getBoundingClientRect();
    return event.clientY > rect.top + rect.height / 2;
  }
  async function commitOrder(nextCats: Category[], nextChannels: Channel[]) {
    if (savingOrder.current || !isAdmin) return;
    savingOrder.current = true; setOrderBusy(true); setOrderError("");
    try {
      await saveNavigationOrder(community.id, nextCats, nextChannels);
      setCategories(nextCats); setChannels(nextChannels);
      setSelectedChannel(old => nextChannels.find(c => c.id === old?.id) || null);
    } catch (err) {
      setOrderError(err && typeof err === "object" && "message" in err ? String(err.message) : "No se pudo guardar el orden.");
    } finally { savingOrder.current = false; setOrderBusy(false); }
  }
  function dropChannel(event: DragEvent, categoryId: string | null, targetId?: string) {
    if (drag.current?.kind !== "channel") return;
    event.preventDefault(); event.stopPropagation();
    const sourceId = drag.current.id; const after = afterHalf(event); endDrag();
    if (sourceId === targetId || !isAdmin || savingOrder.current) return;
    const source = channels.find(c => c.id === sourceId); if (!source) return;
    const remaining = channels.filter(c => c.id !== sourceId);
    const group = remaining.filter(c => c.category_id === categoryId);
    const index = targetId ? group.findIndex(c => c.id === targetId) : group.length;
    group.splice(index < 0 ? group.length : index + (targetId && after ? 1 : 0), 0, {...source, category_id: categoryId});
    const next = [null, ...categories.map(c => c.id)].flatMap(id =>
      (id === categoryId ? group : remaining.filter(c => c.category_id === id)).map((c, position) => ({...c, position})));
    if (categoryId) setCollapsedCategories(old => old.filter(id => id !== categoryId));
    void commitOrder(categories.map((c, position) => ({...c, position})), next);
  }
  function dropCategory(event: DragEvent, targetId: string) {
    if (drag.current?.kind !== "category") return;
    event.preventDefault(); event.stopPropagation();
    const sourceId = drag.current.id; const after = afterHalf(event); endDrag();
    if (sourceId === targetId || !isAdmin || savingOrder.current) return;
    const source = categories.find(c => c.id === sourceId); if (!source) return;
    const next = categories.filter(c => c.id !== sourceId);
    const index = next.findIndex(c => c.id === targetId); if (index < 0) return;
    next.splice(index + (after ? 1 : 0), 0, source);
    void commitOrder(next.map((c, position) => ({...c, position})), [null, ...next.map(c => c.id)].flatMap(id => channels.filter(c => c.category_id === id).map((c, position) => ({...c, position}))));
  }

  function renderChannel(channel: Channel) {
    if(channel.type==='general_shop'){
      const sections=[{id:channel.id,name:'Tienda mágica',Icon:Sparkles},{id:channel.id+':common',name:'Tienda común',Icon:Swords},{id:channel.id+':potions',name:'Tienda de pociones',Icon:FlaskConical}];
      return <>{sections.map(({id,name,Icon})=><button key={id} type="button" draggable={id===channel.id&&isAdmin&&!orderBusy} onDragStart={e=>startDrag(e,{kind:'channel',id:channel.id})} onDragEnd={endDrag} onDragOver={e=>{if(drag.current?.kind==='channel'&&drag.current.id!==channel.id)hoverDrop(e,`ch-${channel.id}-${afterHalf(e)?'after':'before'}`)}} onDrop={e=>dropChannel(e,channel.category_id,channel.id)} className={`channel ${!boardsOpen&&!liveBoardsOpen&&!activeSheet&&selectedChannel?.id===id?'selected':''}`} onClick={()=>{setBoardsOpen(false);setLiveBoardsOpen(false);setActiveSheet(null);setSelectedChannel({...channel,id,name});if(window.innerWidth<=500)setSidebarOpen(false)}}><Icon size={17}/><span>{name}</span></button>)}</>;
    }
    const Icon = channelIcons[channel.type] || Hash;

    return (
      <button
        key={channel.id}
        draggable={isAdmin && !orderBusy}
        onDragStart={e => startDrag(e, {kind: "channel", id: channel.id})}
        onDragEnd={endDrag}
        onDragOver={e => { if (drag.current?.kind === "channel" && drag.current.id !== channel.id) hoverDrop(e, `ch-${channel.id}-${afterHalf(e) ? "after" : "before"}`); }}
        onDrop={e => dropChannel(e, channel.category_id, channel.id)}
        data-drop={dropMark === `ch-${channel.id}-before` ? "before" : dropMark === `ch-${channel.id}-after` ? "after" : undefined}
        className={`channel ${
          !boardsOpen && !liveBoardsOpen && !activeSheet && selectedChannel?.id === channel.id
            ? "selected"
            : ""
        }`}
        onClick={() => {
          setBoardsOpen(false);setLiveBoardsOpen(false);setActiveSheet(null);
          setSelectedChannel(channel);

          if (window.innerWidth <= 500) {
            setSidebarOpen(false);
          }
        }}
      >
        <Icon size={17} />
        <span>{channel.name}</span>
      </button>
    );
  }

  const CurrentIcon = (boardsOpen || liveBoardsOpen) ? Map : activeSheet ? ScrollText : selectedChannel
    ? channelIcons[selectedChannel.type] || Hash
    : Gem;

  const isChat =
    selectedChannel?.type === "text" ||
    selectedChannel?.type === "announcement";

  const staff = members.filter(
    (member) => member.role !== "player"
  );

  const players = members.filter(
    (member) => member.role === "player"
  );

  const visibleTeams = memberTeams.filter(t => t.community_id === community.id);
  const unassignedPlayers = players.filter(m => !visibleTeams.some(t => t.member_ids.includes(m.user_id)));
  function renderMember(member: CommunityMember) {
    const isStaff = member.role !== "player";
    const name = member.profile?.display_name || member.profile?.username ||
      (member.user_id === user.id ? displayName : "Usuario sin perfil");
    const photo = member.profile?.avatar_url || (member.user_id === user.id ? avatarUrl : null);
    const FallbackIcon = member.role === "owner" ? Crown : isStaff ? Shield : User;

    return (
      <div className="member" key={member.user_id}>
        <div className={`avatar${isStaff ? " dm-avatar" : ""}`} style={{ overflow: "hidden" }}>
          <FallbackIcon size={18} />
          {typeof photo === "string" && /^https?:\/\//i.test(photo) && (
            <img src={photo} alt={`Avatar de ${name}`} className="discord-avatar"
              style={{ position: "absolute", inset: 0 }}
              onError={(event) => { event.currentTarget.style.display = "none"; }} />
          )}
        </div>
        <div className="member-info" style={{minWidth:0,flex:1}}>
          <div style={{display:"flex",alignItems:"center",flexWrap:"wrap",gap:4}}>
            <span className={isStaff ? "dm-name" : undefined} style={{overflowWrap:"anywhere"}}>{name}</span>
            {visibleTeams.filter(t=>t.member_ids.includes(member.user_id)).map(t=><span key={t.id} title={t.name} style={{fontSize:10,lineHeight:1.3,padding:"2px 6px",borderRadius:999,border:`1px solid ${teamColor(t.color)}`,background:`${teamColor(t.color)}20`,color:teamColor(t.color),fontWeight:600,overflowWrap:"anywhere",maxWidth:"100%"}}>{t.name}</span>)}
          </div>
          <small>{roleNames[member.role]}</small>
        </div>
      </div>
    );
  }

  // ==================================================
  // INTERFAZ PRINCIPAL
  // ==================================================

  return (
    <div className="exodo xcShell">

      {/* BARRA DE COMUNIDADES */}

      <aside className="communities">

        <button
          className="brand"
          style={{ display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 4, flexShrink: 0 }}
          onClick={backToSelector}
          title="Mis comunidades"
        >
          <span style={{ fontSize: 8, fontWeight: 600, letterSpacing: "0.12em", lineHeight: 1, whiteSpace: "nowrap" }}>ÉXODO</span>
          <Gem size={27} />
        </button>

        <button type="button" className="icon-button xcMenu" aria-label="Mostrar u ocultar menú" title="Mostrar u ocultar menú" aria-expanded={sidebarOpen} onClick={()=>setSidebarOpen(open=>!open)}><Menu size={20}/></button>
        <OfficialButton />
        <div className="community-divider" />

        {communities.map((original) => { const item = original.id === community.id ? community : original; return (
          <button
            key={item.id}
            className={`server ${
              item.id === community.id
                ? "active-server"
                : ""
            }`}
            title={item.name}
            onClick={() => { if(item.id !== community.id) onSelectCommunity(item); }}
          >
            {item.icon_url ? (
              <img
                src={item.icon_url}
                alt={item.name}
                className="server-image"
              />
            ) : (
              item.name.charAt(0).toUpperCase()
            )}
          </button>
        ); })}

        <button
          className="server add-server"
          onClick={backToSelector}
          title="Crear o unirse a comunidad"
        >
          <Plus size={22} />
        </button>

        <div className="spacer" />

        

      </aside>

      {/* MENÚ LATERAL */}

      {sidebarOpen && (
        <aside className="sidebar">

          <button
            type="button"
            className="server-header"
            style={{ width: "100%", textAlign: "left" }}
            onClick={() => setCommunityMenuOpen((previous) => !previous)}
            aria-expanded={communityMenuOpen}
            aria-controls="community-actions"
          >
            <div>
              <h2>{community.name}</h2>
              <span>Comunidad de rol</span>
            </div>
            {communityMenuOpen ? <ChevronDown size={17} style={{ transform: "rotate(180deg)" }} /> : <ChevronDown size={17} />}
          </button>

          {community.banner_url && <img className="community-sidebar-banner" src={community.banner_url} alt="Portada de comunidad" />}
          {communityMenuOpen && (
            <div id="community-actions" className="community-admin-actions" style={{ paddingBottom: 12, borderBottom: "1px solid var(--border)", background: "var(--surface)" }}
              onKeyDown={(event) => { if (event.key === "Escape") setCommunityMenuOpen(false); }}>
              {isAdmin && !loading && !error && (
                <>
                  <button className="invite-button" onClick={() => { setCommunityMenuOpen(false); setInviteOpen(true); }}>
                    <UserPlus size={17} /> Invitar jugadores
                  </button>
                  <button className="channel" onClick={() => openSettings("general")}><Settings size={16} /> Configuración de comunidad</button>
                  <button className="channel" onClick={() => openSettings("channels")}><Hash size={16} /> Crear canal</button>
                  <button className="channel" onClick={() => openSettings("channels")}><Plus size={16} /> Crear categoría</button>
                  <button className="channel" onClick={() => openSettings("members")}><Users size={16} /> Administrar miembros</button>
                  <button className="channel" onClick={() => openSettings("roles")}><Shield size={16} /> Roles y permisos</button>
                  <button className="channel" onClick={() => openSettings("invites")}><UserPlus size={16} /> Administrar invitaciones</button>
                </>
              )}
              {!loading && !error && role && role !== "owner" && (
                <button className="channel" onClick={() => openSettings("danger")}><ArrowLeft size={16} /> Abandonar comunidad</button>
              )}
              <button className="channel" onClick={backToSelector}><ArrowLeft size={16} /> Mis comunidades</button>
            </div>
          )}

          <nav className="navigation" aria-busy={orderBusy}>
          {isAdmin && !loading && !error && !communityMenuOpen && (
            <div className="community-admin-actions" style={{padding: "0 0 10px"}}>
              <button className="invite-button" onClick={() => setInviteOpen(true)}>
                <UserPlus size={17} /> Invitar jugadores
              </button>
            </div>
          )}

            {orderBusy && <p className="navigation-order-status" role="status">Guardando orden...</p>}
            {orderError && <p className="exodo-form-error" role="alert">{orderError}</p>}

            {loading ? (
              <div className="sidebar-loading">
                <LoaderCircle
                  size={22}
                  className="loading-icon"
                />
                <span>Cargando canales...</span>
              </div>
            ) : error ? (
              <p className="exodo-form-error">
                {error}
              </p>
            ) : (
              <>

                {dragging?.kind === "channel" && <div className="navigation-drop-zone" data-drop={dropMark === "root" ? "inside" : undefined} onDragOver={e => hoverDrop(e, "root")} onDrop={e => dropChannel(e, null)}>Sin categoría</div>}
                {/* CANALES SIN CATEGORÍA */}

                {channels
                  .filter((channel) => channel.type !== "inventory" && !channel.category_id)
                  .map(channel=><div key={channel.id}>{renderChannel(channel)}{channel.type==="missions"&&role&&<button className={`channel ${boardsOpen?"selected":""}`} onClick={()=>{setLiveBoardsOpen(false);setBoardId(null);setBoardsOpen(true);setActiveSheet(null);if(window.innerWidth<=500)setSidebarOpen(false);}}><Map size={17}/><span>Tableros</span></button>}</div>)}

                {/* CATEGORÍAS PERSONALIZADAS */}

                {categories.filter(category => role !== "player" || !["ADMINISTRACIÓN", "ADMINISTRACION"].includes(category.name.trim().toUpperCase()) || channels.some(ch => ch.category_id === category.id)).map((category) => {

                  const collapsed =
                    collapsedCategories.includes(
                      category.id
                    );

                  return (
                    <div
                      className="channel-group"
                      key={category.id}
                    >

                      <button
                        className="group-title category-toggle"
                        draggable={isAdmin && !orderBusy}
                        onDragStart={e => startDrag(e, {kind: "category", id: category.id})}
                        onDragEnd={endDrag}
                        onDragOver={e => { if (drag.current?.kind === "channel") hoverDrop(e, `cat-${category.id}-inside`); else if (drag.current?.kind === "category" && drag.current.id !== category.id) hoverDrop(e, `cat-${category.id}-${afterHalf(e) ? "after" : "before"}`); }}
                        onDrop={e => { if (drag.current?.kind === "channel") dropChannel(e, category.id); else dropCategory(e, category.id); }}
                        data-drop={dropMark === `cat-${category.id}-before` ? "before" : dropMark === `cat-${category.id}-after` ? "after" : dropMark === `cat-${category.id}-inside` ? "inside" : undefined}
                        onClick={() =>
                          toggleCategory(category.id)
                        }
                      >
                        {collapsed ? (
                          <ChevronRight size={12} />
                        ) : (
                          <ChevronDown size={12} />
                        )}

                        <span>{category.name}</span>
                      </button>

                      {!collapsed &&
                        channels
                          .filter(
                            (channel) =>
                              channel.type !== "inventory" && channel.category_id ===
                              category.id
                          )
                          .map(channel=><div key={channel.id}>{renderChannel(channel)}{channel.type==="missions"&&role&&<button className={`channel ${boardsOpen?"selected":""}`} onClick={()=>{setLiveBoardsOpen(false);setBoardId(null);setBoardsOpen(true);setActiveSheet(null);if(window.innerWidth<=500)setSidebarOpen(false);}}><Map size={17}/><span>Tableros</span></button>}</div>)}

                      {dragging?.kind === "channel" && !collapsed && <div className="navigation-drop-zone" data-drop={dropMark === `end-${category.id}` ? "inside" : undefined} onDragOver={e => hoverDrop(e, `end-${category.id}`)} onDrop={e => dropChannel(e, category.id)}>Mover al final</div>}

                    </div>
                  );
                })}

                {role==='owner'&&<div className="channel-group"><div className="group-title">PROPIETARIO</div>{ownerSections.map(([id,name])=><button key={id} className={`channel ${!activeSheet&&!boardsOpen&&selectedChannel?.id===id?'selected':''}`} onClick={()=>{setBoardsOpen(false);setLiveBoardsOpen(false);setActiveSheet(null);setSelectedChannel({id,name,type:'character_rules',community_id:community.id,category_id:null,description:'',position:0,external_url:null,created_at:'',updated_at:''});if(window.innerWidth<=500)setSidebarOpen(false)}}><Shield size={17}/><span>{name}</span></button>)}</div>}
                <div className="channel-group ex-my-sheets">
                  <button className="group-title category-toggle" onClick={()=>setSheetFolderClosed(v=>!v)} aria-expanded={!sheetFolderClosed}>{sheetFolderClosed?<ChevronRight size={12}/>:<ChevronDown size={12}/>}<span>Mis hojas</span></button>
                  {!sheetFolderClosed&&<>{sheetListError?<button className="channel" onClick={()=>void refreshMySheets()}>Reintentar carga</button>:mySheets.length===0?<small className="ex-sheet-empty">Sin hojas todavía</small>:mySheets.map(c=><button key={c.id} className={`channel ${activeSheet?.id===c.id?'selected':''}`} onClick={()=>openSheet(c)}><ScrollText size={17}/><span>{c.name}</span></button>)}</>}
                </div>

              </>
            )}

          </nav>

          {/* PERFIL DEL USUARIO */}

          <div className="profile">

            <div className="avatar">

              {avatarUrl ? (
                <img
                  src={avatarUrl}
                  alt="Avatar de Discord"
                  className="discord-avatar"
                />
              ) : (
                <User size={19} />
              )}

              <span className="online-dot" />

            </div>

            <div className="profile-info">
              <strong>{displayName}</strong>
              <span>
                {role ? roleNames[role] : "Discord"}
              </span>
            </div>

            <ThemeSwitch/>
            <button
              className="icon-button"
              onClick={() => setProfileOpen(true)}
              disabled={loading || !!error}
              title="Configuración del perfil"
              aria-label="Configuración del perfil"
            >
              <Settings size={17} />
            </button>

          </div>

        </aside>
      )}

      {/* CONTENIDO PRINCIPAL */}

      <main className="main">

        <h1 className="xcScreenTitle">
            {liveBoardsOpen ? "Tableros activos" : boardsOpen ? "Tableros" : activeSheet?.name || (selectedChannel?.type==='general_shop'?(selectedChannel.id.endsWith(':potions')?'Tienda de pociones':selectedChannel.id.endsWith(':common')?'Tienda común':'Tienda mágica'):selectedChannel?.name) || community.name}
          </h1>

        {loading ? (

          <div className="empty-module">
            <LoaderCircle
              size={35}
              className="loading-icon"
            />

            <h2>Cargando comunidad</h2>
            <p>Preparando tu mundo...</p>
          </div>

        ) : error ? (

          <div className="empty-module">

            <Shield size={40} />

            <h2>No se pudo cargar la comunidad</h2>

            <p>{error}</p>

            <button
              className="exodo-secondary-button"
              onClick={backToSelector}
            >
              <ArrowLeft size={16} />
              Volver a comunidades
            </button>

          </div>

        ) : (boardsOpen || liveBoardsOpen) && role ? (
          <BoardDirectory initialId={boardId} onNavigate={setBoardId} key={`${community.id}:${user.id}:boards`} communityId={community.id} userId={user.id} role={role} members={members}/>
        ) : activeSheet && role ? (
          <SheetStarter key={`${community.id}:${activeSheet.id}`} characterId={activeSheet.id} communityId={community.id} editable={(activeSheet.user_id===user.id||role==='owner'||role==='admin'||role==='dm')&&!activeSheet.is_archived} staffEdit={role==='owner'||role==='admin'||role==='dm'} characterName={activeSheet.name} imageUrl={activeSheet.image_url} fullPage onCreated={()=>void refreshMySheets()} />
        ) : !selectedChannel ? (

          <div className="empty-module">

            <Hash size={42} />

            <h2>No hay canales disponibles</h2>

            <p>
              Esta comunidad todavía no tiene canales.
            </p>

          </div>

        ) : selectedChannel.type === "guide" && role ? (
          <Guide key={`${community.id}:${user.id}`} communityId={community.id} role={role} />
        ) : selectedChannel.type === "dm_ranking" && role && role !== "player" ? (
          <DmRanking key={community.id} communityId={community.id} />
        ) : selectedChannel.type === "ranking" && role ? (
          <Ranking key={`${community.id}:${user.id}`} communityId={community.id} userId={user.id} />
        ) : (selectedChannel.type === "missions" || selectedChannel.type === "mission_publish") && role ? (
          <Missions key={`${community.id}:${user.id}:${selectedChannel.type}`} mode={selectedChannel.type === "mission_publish" ? "publish" : "available"} communityId={community.id} userId={user.id} role={role} members={members} />
        ) : selectedChannel.type === "characters" && role ? (
          <Characters key={`${community.id}:${user.id}`} communityId={community.id} userId={user.id} role={role} members={members} onOpenSheet={openSheet} onCharactersChanged={()=>void refreshMySheets()} />
        ) : (selectedChannel.type === "shop" || selectedChannel.type === "general_shop" || selectedChannel.type === "inventory") && role ? (
          <Market key={`${community.id}:${user.id}:${selectedChannel.type}:${selectedChannel.id}`} communityId={community.id} userId={user.id} role={role} members={members} mode={selectedChannel.type} shopSection={selectedChannel.type==='general_shop'?(selectedChannel.id.endsWith(':potions')?'potions':selectedChannel.id.endsWith(':common')?'common':'magic'):undefined} />
        ) : selectedChannel.id === "owner-restrictions" && role === "owner" ? (
          <RestrictionsPanel key={community.id} communityId={community.id}/>
        ) : selectedChannel.id === "owner-shops" && role === "owner" ? (
          <ShopCatalogSettings key={community.id} communityId={community.id}/>
        ) : selectedChannel.id === "owner-bank" && role === "owner" ? (
          <Bank key={community.id} communityId={community.id} members={members}/>
        ) : selectedChannel.type === "character_rules" && role === "owner" ? (
          <CharacterRules key={community.id} communityId={community.id} />
        ) : selectedChannel.type === "treasury" && role === "owner" ? (
          <Treasury key={`${community.id}:${user.id}`} communityId={community.id} userId={user.id} role={role} members={members} />
        ) : isChat ? (

          <>

            <div className="chat">

              <div className="welcome">

                <div className="welcome-icon">
                  <CurrentIcon size={32} />
                </div>

                <h2>
                  Bienvenido a #{selectedChannel.name}
                </h2>

                <p>
                  {selectedChannel.description ||
                    `Este es el comienzo de #${selectedChannel.name}.`}
                </p>

              </div>

              <div className="date-divider">
                Inicio de la conversación
              </div>

              <div className="channel-empty-state">

                <MessageSquare size={26} />

                <p>
                  Utiliza Discord para conversar. El chat de Éxodo queda para una etapa posterior.
                </p>

              </div>

            </div>

            <div className="composer">

              <button
                className="icon-button"
                disabled
              >
                <Plus size={21} />
              </button>

              <input
                placeholder="Chat disponible próximamente"
                disabled
              />

              <MessageSquare size={19} />

            </div>

          </>

        ) : (

          <div className="module">

            <div className="empty-module">

              <CurrentIcon size={45} />

              <h2>{selectedChannel.name}</h2>

              <p>
                {selectedChannel.description ||
                  moduleDescriptions[selectedChannel.type]}
              </p>

              {selectedChannel.type === "voice_link" &&
              selectedChannel.external_url &&
              /^https?:\/\//i.test(
                selectedChannel.external_url
              ) ? (

                <a
                  href={selectedChannel.external_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="exodo-primary-button"
                >
                  Abrir llamada
                  <ExternalLink size={16} />
                </a>

              ) : (

                <span className="module-coming-soon">
                  Módulo en desarrollo
                </span>

              )}

            </div>

          </div>

        )}

      </main>

      {/* PANEL DE MIEMBROS */}

      <aside className={`members ${activeSheet?"ex-sheet-hide-members":""}`}>

        <h3>
          EQUIPO DE DIRECCIÓN — {staff.length}
        </h3>

        {staff.map(renderMember)}

        {visibleTeams.map(t => {
          const group = players.filter(m => t.member_ids.includes(m.user_id));
          if (!group.length) return null;
          return <section key={t.id} style={{marginTop:12}}><h3 style={{color:teamColor(t.color),borderLeft:`3px solid ${teamColor(t.color)}`,paddingLeft:8}}>{t.name.toUpperCase()} — {group.length}</h3>{group.map(renderMember)}</section>;
        })}
        {(unassignedPlayers.length > 0 || !visibleTeams.length) && <section><h3>{visibleTeams.length ? "SIN EQUIPO" : "AVENTUREROS"} — {unassignedPlayers.length}</h3>{unassignedPlayers.map(renderMember)}</section>}

      </aside>

      {settingsSection && role && <CommunitySettings community={community} categories={categories} channels={channels} members={members} role={role} userId={user.id} initial={settingsSection} onClose={() => setSettingsSection(null)} onRefresh={refreshSettings} onCommunity={c => { setCommunity(c); onCommunityUpdated(c); }} onExit={onBack} />}
      {/* VENTANA DEL PERFIL PERSONAL */}

      {profileOpen && (
        <ProfileModal
          onClose={() => setProfileOpen(false)}
          onSaved={(profile: Profile) => {
            setMembers((previous) =>
              previous.map((member) =>
                member.user_id === profile.id
                  ? { ...member, profile }
                  : member
              )
            );
          }}
        />
      )}

      {/* VENTANA DE INVITACIONES */}

      {inviteOpen && isAdmin && (
        <InviteModal
          key={community.id}
          community={community}
          onClose={() => setInviteOpen(false)}
        />
      )}

    </div>
  );
}


const themes=[
 {key:'snow',name:'Nieve',Icon:DayIcon,image:'invierno'},
 {key:'night',name:'Catedral',Icon:NightIcon,image:'catedral'},
 {key:'classic',name:'Clásico',Icon:ClassicIcon,image:'clasico'}
];
function ThemeSwitch(){
 const [theme,setTheme]=useState('snow'),[open,setOpen]=useState(false);
 const root=useRef<HTMLDivElement>(null),trigger=useRef<HTMLButtonElement>(null);
 const current=themes.find(t=>t.key===theme)??themes[0];
 useEffect(()=>{setTheme(document.documentElement.dataset.exTheme||'snow')},[]);
 useEffect(()=>{
  if(!open)return;
  function outside(e:PointerEvent){if(!root.current?.contains(e.target as Node))setOpen(false)}
  document.addEventListener('pointerdown',outside);
  return ()=>document.removeEventListener('pointerdown',outside);
 },[open]);
 function close(){setOpen(false);trigger.current?.focus()}
 return <div className="ex-looks" ref={root} onBlur={e=>{if(!e.currentTarget.contains(e.relatedTarget as Node))setOpen(false)}}
 onKeyDown={e=>{if(e.key==='Escape'&&open){e.stopPropagation();close()}}}>
  <button ref={trigger} type="button" aria-label={'Cambiar tema. Actual '+current.name} title={'Tema · '+current.name} aria-expanded={open} onClick={()=>setOpen(!open)}>
   <current.Icon size={16}/><ChevronDown size={12}/>
  </button>
  {open&&<div role="group" aria-label="Tema de Éxodo" className="ex-looks-list">
    <strong>Apariencia</strong>
    {themes.map(({key,name,Icon,image})=><button type="button" key={key} data-tone={key} aria-pressed={theme===key}
     style={{backgroundImage:'linear-gradient(90deg,#030305ed,#060609aa 52%,#02020333),url(/exodo-'+image+'.webp)'}}
     onClick={()=>{document.documentElement.dataset.exTheme=key;setTheme(key);try{localStorage.setItem('exodo.theme',key)}catch{}close()}}>
     <Icon size={16}/>{name}<span aria-hidden="true">{theme===key?'✓':''}</span>
    </button>)}
  </div>}
 </div>
}
