import { useEffect, useMemo, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router-dom';
import {
  BrainCircuit,
  CircleAlert,
  Dumbbell,
  Loader2,
  Lock,
  RotateCcw,
  Send,
  Sparkles,
  Wallet,
  Zap
} from 'lucide-react';
import { useDatabase } from '@/stores/database';
import { useUi } from '@/stores/ui';
import { runAgent, AgentAccessError, AgentDisabledError, AgentLimitError } from '@/ai/runner';
import { formatNumber, toPersianDigits } from '@/lib/format';
import { relativeTime } from '@/lib/utils';
import type { ChatMessage } from '@/types';
import { Badge, Button, Card, PageHeader } from '@/components/ui';
import { cn } from '@/lib/utils';

const suggestions = [
  { key: 'suggest1', agent: 'fitness_trainer' },
  { key: 'suggest2', agent: 'nutrition_planner' },
  { key: 'suggest4', agent: 'recovery_assistant' },
  { key: 'suggest3', agent: 'progress_analyzer' }
] as const;

export default function AiChat() {
  const { t, i18n } = useTranslation();
  const fa = i18n.language === 'fa';
  const db = useDatabase();
  const toast = useUi((s) => s.toast);
  const saveConversation = useDatabase((s) => s.saveConversation);
  const deleteConversation = useDatabase((s) => s.deleteConversation);

  const me = db.users.find((u) => u.id === db.currentUserId);
  const basePath = me && ['coach'].includes(me.role) ? '/coach' : me && ['admin', 'manager', 'nutritionist', 'receptionist'].includes(me.role) ? '/admin' : '/app';

  const agents = useMemo(
    () =>
      db.agents.filter(
        (agent) => me && (me.role === 'admin' || agent.accessRole.includes(me.role))
      ),
    [db.agents, me]
  );

  const [agentCode, setAgentCode] = useState(agents[0]?.code ?? 'supervisor_router');
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [lastMeta, setLastMeta] = useState<{ provider: string; ms: number; costUsd: number; note?: string } | null>(null);
  const bottomRef = useRef<HTMLDivElement>(null);
  const scrollRef = useRef<HTMLDivElement>(null);

  const agent = db.agents.find((a) => a.code === agentCode);

  useEffect(() => {
    if (!me) return;
    const conversation = db.conversations.find((c) => c.userId === me.id && c.agentCode === agentCode);
    setMessages(conversation?.messages ?? []);
    setError('');
    setLastMeta(null);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [agentCode, me?.id]);

  useEffect(() => {
    const el = scrollRef.current;
    if (el) el.scrollTo({ top: el.scrollHeight, behavior: 'smooth' });
  }, [messages.length, busy]);

  if (!me) return null;

  const usage = db.aiUsage.filter((u) => u.agentId === agent?.id);
  const spend = usage.reduce((acc, u) => acc + u.costUsd, 0);

  const send = async (text: string) => {
    const content = text.trim();
    if (!content || busy || !agent) return;
    if (!agent.enabled) {
      setError(t('ai.disabledAgent'));
      return;
    }
    const userMessage: ChatMessage = { role: 'user', content, at: new Date().toISOString(), agentCode };
    const nextMessages = [...messages, userMessage];
    setMessages(nextMessages);
    setInput('');
    setError('');
    setBusy(true);
    try {
      const result = await runAgent({ agentCode, userId: me.id, messages: nextMessages });
      const assistantMessage: ChatMessage = {
        role: 'assistant',
        content: result.text,
        at: new Date().toISOString(),
        agentCode: result.agentCode,
        structured: result.structured
      };
      const finalMessages = [...nextMessages, assistantMessage];
      setMessages(finalMessages);
      setLastMeta({ provider: result.provider, ms: result.ms, costUsd: result.costUsd, note: result.note });
      saveConversation(me.id, agentCode, content.slice(0, 60), finalMessages);
    } catch (caught) {
      if (caught instanceof AgentDisabledError) setError(t('ai.disabledAgent'));
      else if (caught instanceof AgentAccessError) setError(fa ? 'دسترسی شما به این ایجنت مجاز نیست.' : 'You do not have access to this agent.');
      else if (caught instanceof AgentLimitError) setError(fa ? 'سقف هزینه ماهانه این ایجنت پر شده است. با مدیر تماس بگیرید.' : 'Monthly cost limit reached for this agent. Contact the admin.');
      else setError(t('ai.error'));
    } finally {
      setBusy(false);
    }
  };

  const clear = () => {
    if (!me) return;
    const conversation = db.conversations.find((c) => c.userId === me.id && c.agentCode === agentCode);
    if (conversation) deleteConversation(conversation.id);
    setMessages([]);
    setLastMeta(null);
  };

  const structuredPlanId =
    lastMeta && messages.at(-1)?.structured && typeof messages.at(-1)?.structured === 'object'
      ? ((messages.at(-1)!.structured as { planId?: string }).planId ?? null)
      : null;

  return (
    <div className="space-y-4">
      <PageHeader
        title={t('ai.title')}
        subtitle={t('ai.subtitle')}
        action={
          <Badge tone="teal">
            <Zap className="size-3.5" /> {t('ai.localEngine')}
          </Badge>
        }
      />

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-[280px_1fr]">
        <div className="min-w-0 space-y-3">
          <Card className="flex gap-1.5 overflow-x-auto !p-2.5 lg:block lg:max-h-[calc(100vh-16rem)] lg:space-y-1.5 lg:overflow-y-auto lg:!p-3">
            <p className="hidden items-center gap-1.5 px-1 pb-1 text-xs font-bold text-white/55 lg:flex">
              <BrainCircuit className="size-4 text-lime" /> {t('ai.chooseAgent')}
            </p>
            {agents.map((item) => {
              const allowed = item.enabled;
              const conversation = db.conversations.find((c) => c.userId === me.id && c.agentCode === item.code);
              return (
                <button
                  key={item.code}
                  onClick={() => setAgentCode(item.code)}
                  className={cn(
                    'flex w-auto shrink-0 items-center gap-2 rounded-xl px-2.5 py-2 text-right transition lg:w-full lg:items-start',
                    agentCode === item.code ? 'bg-lime/10 text-lime' : 'text-white/60 hover:bg-white/5'
                  )}
                >
                  <span className={cn('shrink-0 lg:mt-0.5', agentCode === item.code ? 'text-lime' : 'text-white/35')}>
                    {item.code === 'supervisor_router' ? <Sparkles className="size-4" /> : allowed ? <Dumbbell className="size-4" /> : <Lock className="size-4" />}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block whitespace-nowrap text-[11px] font-bold lg:truncate">{fa ? item.nameFa : item.nameEn}</span>
                    <span className="mt-0.5 hidden truncate text-[9px] text-white/30 lg:block">{fa ? item.descFa : item.descEn}</span>
                    {conversation && (
                      <span className="mt-0.5 hidden text-[9px] text-white/25 lg:block">{relativeTime(conversation.updatedAt, fa ? 'fa' : 'en')}</span>
                    )}
                  </span>
                  {!allowed && <Badge tone="coral">{fa ? 'غیرفعال' : 'Disabled'}</Badge>}
                </button>
              );
            })}
          </Card>

          {agent && (
            <Card className="hidden space-y-2 !p-3 lg:block">
              <div className="flex items-center justify-between text-[10px] text-white/35">
                <span>{t('ai.agent')}</span>
                <span dir="ltr">{agent.model}</span>
              </div>
              <div className="flex flex-wrap gap-1">
                {agent.tools.slice(0, 4).map((tool) => (
                  <span key={tool} className="rounded-md bg-white/5 px-1.5 py-0.5 text-[9px] text-white/35" dir="ltr">
                    {tool}
                  </span>
                ))}
              </div>
              <div className="flex items-center justify-between text-[10px] text-white/35">
                <span className="flex items-center gap-1"><Wallet className="size-3" /> {fa ? 'هزینه ماه' : 'Monthly cost'}</span>
                <span dir="ltr">${spend.toFixed(3)} / ${agent.monthlyLimitUsd}</span>
              </div>
              <div className="flex items-center justify-between text-[10px] text-white/35">
                <span>{fa ? 'اجرا' : 'Runs'}</span>
                <span>{formatNumber(agent.stats.runs, fa)}</span>
              </div>
            </Card>
          )}
        </div>

        <Card className="flex h-[calc(100dvh-24rem)] min-h-[340px] min-w-0 flex-col !p-0 lg:h-[calc(100vh-16rem)] lg:min-h-[440px]">
          <div className="flex min-w-0 items-center justify-between gap-2 border-b border-white/10 px-4 py-2.5">
            <div className="min-w-0">
              <p className="truncate text-xs font-bold">{agent ? (fa ? agent.nameFa : agent.nameEn) : '—'}</p>
              <p className="truncate text-[10px] text-white/30">{agent?.workflowId} · {fa ? 'حافظه گفتگو فعال' : 'conversation memory on'}</p>
            </div>
            <div className="flex shrink-0 items-center gap-1.5">
              {!agent?.enabled && <Badge tone="coral">{t('ai.disabledAgent')}</Badge>}
              <Button size="sm" variant="ghost" onClick={clear}>
                <RotateCcw className="size-3.5" /> {t('ai.newChat')}
              </Button>
            </div>
          </div>

          <div ref={scrollRef} className="flex-1 space-y-3 overflow-y-auto px-4 py-4">
            {messages.length === 0 && (
              <div className="space-y-3">
                <div className="flex items-start gap-2">
                  <span className="grid size-8 shrink-0 place-items-center rounded-full bg-lime/15 text-lime">
                    <Sparkles className="size-4" />
                  </span>
                  <div className="rounded-2xl rounded-tr-sm bg-white/5 px-3 py-2 text-xs leading-6 text-white/70">
                    {t('ai.greet')}
                  </div>
                </div>
                <div className="flex flex-wrap gap-1.5 pr-10">
                  {suggestions.map((suggestion) => (
                    <button
                      key={suggestion.key}
                      onClick={() => {
                        const target = agents.find((a) => a.code === suggestion.agent);
                        if (target) {
                          setAgentCode(target.code);
                          setTimeout(() => send(t(`ai.${suggestion.key}`)), 50);
                        } else {
                          send(t(`ai.${suggestion.key}`));
                        }
                      }}
                      className="rounded-lg border border-white/10 bg-white/[0.03] px-2.5 py-1 text-[11px] text-white/55 hover:border-lime/30 hover:text-lime"
                    >
                      {t(`ai.${suggestion.key}`)}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {messages.map((message, index) => {
              const own = message.role === 'user';
              return (
                <div key={`${message.at}-${index}`} className={cn('flex items-start gap-2', own && 'flex-row-reverse')}>
                  {!own && (
                    <span className="grid size-8 shrink-0 place-items-center rounded-full bg-lime/15 text-lime">
                      <Sparkles className="size-4" />
                    </span>
                  )}
                  <div
                    className={cn(
                      'max-w-[85%] whitespace-pre-line rounded-2xl px-3 py-2 text-xs leading-6',
                      own ? 'rounded-tl-sm bg-lime/15 text-white/85' : 'rounded-tr-sm bg-white/5 text-white/70'
                    )}
                  >
                    {fa ? toPersianDigits(message.content, true) : message.content}
                    {!own && message.agentCode && message.agentCode !== agentCode && (
                      <p className="mt-1.5 border-t border-white/10 pt-1 text-[9px] text-teal">
                        {fa ? 'پاسخ ایجنت: ' : 'Handled by: '}
                        {db.agents.find((a) => a.code === message.agentCode)?.nameFa ?? message.agentCode}
                      </p>
                    )}
                  </div>
                </div>
              );
            })}

            {busy && (
              <div className="flex items-center gap-2 text-[11px] text-white/40">
                <Loader2 className="size-3.5 animate-spin text-lime" /> {t('ai.thinking')}
              </div>
            )}

            {structuredPlanId && (
              <div className="rounded-xl border border-teal/25 bg-teal/5 p-3 text-[11px] text-white/60">
                <p className="font-bold text-teal">{fa ? 'خروجی ساختاریافته ثبت شد' : 'Structured output saved'}</p>
                <Link to={basePath === '/coach' ? '/coach/plans' : '/app/plan'} className="mt-1 inline-block text-lime hover:underline">
                  {fa ? 'مشاهده برنامه' : 'View plan'} →
                </Link>
              </div>
            )}

            {error && (
              <div className="flex items-center gap-2 rounded-xl border border-coral/25 bg-coral/5 px-3 py-2 text-[11px] text-coral">
                <CircleAlert className="size-4 shrink-0" /> {error}
              </div>
            )}
            <div ref={bottomRef} />
          </div>

          {lastMeta && (
            <div className="flex flex-wrap items-center gap-1.5 border-t border-white/5 px-4 py-1.5 text-[9px] text-white/25">
              <span dir="ltr">{lastMeta.provider}</span>·
              <span>{formatNumber(lastMeta.ms, fa)}ms</span>·
              <span dir="ltr">${lastMeta.costUsd.toFixed(4)}</span>
              {lastMeta.note && <span className="truncate">· {lastMeta.note}</span>}
            </div>
          )}

          <div className="border-t border-white/10 p-3">
            <div className="flex items-end gap-2">
              <textarea
                rows={1}
                className="input max-h-28 min-h-10 min-w-0 flex-1 resize-none py-2 text-xs leading-6"
                placeholder={t('ai.chatPlaceholder')}
                value={input}
                disabled={busy || !agent?.enabled}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && !e.shiftKey) {
                    e.preventDefault();
                    send(input);
                  }
                }}
              />
              <Button onClick={() => send(input)} disabled={busy || !input.trim() || !agent?.enabled}>
                {busy ? <Loader2 className="size-4 animate-spin" /> : <Send className="size-4" />}
                {t('ai.send')}
              </Button>
            </div>
            <p className="mt-1.5 text-[9px] leading-4 text-white/25">{t('ai.disclaimer')}</p>
          </div>
        </Card>
      </div>
    </div>
  );
}
