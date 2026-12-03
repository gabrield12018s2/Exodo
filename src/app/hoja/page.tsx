'use client';
import {useEffect,useState} from 'react';
import AuthGate from '@/components/AuthGate';
import SheetStarter from '@/components/characters/SheetStarter';
import {createClient} from '@/lib/supabase/client';
import type {Character} from '@/lib/characters';
export default function Page(){return <AuthGate>{user=><FullSheet userId={user.id}/>}</AuthGate>}
function FullSheet({userId}:{userId:string}){const [character,C]=useState<Character|null>(null),[error,E]=useState('');useEffect(()=>{let alive=true;const id=new URLSearchParams(window.location.search).get('personaje');if(!id){E('Personaje no indicado.');return}void (async()=>{const {data,error}=await createClient().from('characters').select('*').eq('id',id).single();if(!alive)return;if(error||!data)E('No tienes acceso a esta hoja.');else C(data as Character)})();return()=>{alive=false}},[userId]);return <main style={{padding:16,minHeight:'100vh'}}>{error?<p role="alert">{error}</p>:character?<SheetStarter characterId={character.id} communityId={character.community_id} characterName={character.name} imageUrl={character.image_url} editable={character.user_id===userId&&!character.is_archived} fullPage/>:<p>Cargando hoja…</p>}</main>}
