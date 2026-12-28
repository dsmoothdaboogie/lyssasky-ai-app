import { useCallback, useEffect, useRef } from 'react';
import { useSearchParams } from 'react-router-dom';
import { apiSetLeadLang } from '../firebase/api';
import { useFunnelState } from '../funnel/useFunnelState';
import { parseLang, type Lang } from './lang';
import { useLang } from './useLang';

/**
 * Keeps the lead's stored language in step with the screen, so later AI text
 * and emails follow it. The lead comes from funnel state, or from an emailed
 * link (?lead=&token=) on another device. Best-effort: a failed update never
 * blocks the switch.
 */
export function useLeadLanguageSync(): (l: Lang) => void {
  const { setLang } = useLang();
  const { leadId: stateLead } = useFunnelState();
  const [params] = useSearchParams();
  const leadId = stateLead ?? params.get('lead');
  const token = params.get('token') ?? undefined;
  const linkLang = params.get('lang');
  const synced = useRef(false);

  const push = useCallback((l: Lang) => {
    if (leadId) apiSetLeadLang(leadId, l, token).catch(() => {});
  }, [leadId, token]);

  useEffect(() => {
    if (synced.current || !leadId || !linkLang) return;
    synced.current = true;
    push(parseLang(linkLang));
  }, [leadId, linkLang, push]);

  return useCallback((l: Lang) => { setLang(l); push(l); }, [setLang, push]);
}
