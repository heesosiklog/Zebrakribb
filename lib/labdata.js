'use client';
import { supabase } from './supabase';
import { expand, overrideMap, rotation } from './lab';
import { addDays } from './date';

// from~to 사이 Lab 일정 + 발표 순서 계산에 필요한 것 한 번에
export async function loadLab(from, to) {
  const [ev, ov, cfg, eq] = await Promise.all([
    supabase.from('lab_events').select('*').lte('date', to).or(`repeat.neq.none,date.gte.${from},data->>end_date.gte.${from}`),
    supabase.from('lab_event_overrides').select('*'),
    supabase.from('pgroup_configs').select('*'),
    supabase.from('equipment').select('*').order('sort')
  ]);
  const events = ev.data || []; const ovm = overrideMap(ov.data); const configs = cfg.data || [];
  const rot = {};
  events.filter((e) => (e.data || {}).pmode === 'rotate').forEach((e) => { rot[e.id] = rotation(e, ovm, configs, addDays(to, 0)); });
  return { events, ovm, configs, rot, list: expand(events, ovm, from, to), equipment: (eq.data || []).map((x) => x.name) };
}

export const isLow = (r) => r.low_at !== null && r.low_at !== undefined && r.qty !== null && r.qty !== undefined && Number(r.qty) <= Number(r.low_at);
export const STOCK_CATS = ['항체', '시약·키트', '소모품', '세포주·균주'];
export const chipLabel = (e) => (e.type === '미팅' ? (e.data.meetKind || '미팅') : e.type === '장비 예약' ? '장비' : e.type);
