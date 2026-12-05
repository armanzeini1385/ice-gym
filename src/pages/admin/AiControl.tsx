import { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
  Bot,
  BookOpen,
  CircleAlert,
  Clock,
  DollarSign,
  Pencil,
  Plus,
  Power,
  ScrollText,
  Trash2
} from 'lucide-react';
import { useDatabase } from '@/stores/database';
import { useUi } from '@/stores/ui';
import { aiUsageSummary } from '@/lib/selectors';
import { formatNumber } from '@/lib/format';
import { uid } from '@/lib/utils';
import { Badge, Button, Card, Input, Modal, PageHeader, Select, Textarea } from '@/components/ui';
import { cn } from '@/lib/utils';
import type { AiAgent, KnowledgeDoc } from '@/types';

const agentIcons: Record<string, string> = {
  supervisor: '🧭',
  onboarding_coach: '👋',
  workout_architect: '🏗️',
  nutrition_planner: '🥗',
  progress_analyst: '📈',
  recovery_coach: '🌙',
  food_scanner: '📷',
  video_coach: '🎬',
  community_moderator: '🛡️',
  coach_assistant: '📋',
  admin_insight: '📊',
  support_agent: '💬',
  growth_agent: '🚀'
};

const emptyDoc = (): KnowledgeDoc => ({
  id: '',
  titleFa: '',
  titleEn: '',
  category: 'club',
  contentFa: '',
  contentEn: '',
  updatedAt: new Date().toISOString()
});

export default function AiControl() {
  const { t, i18n } = useTranslation();
  const fa = i18n.language === 'fa';
  const db = useDatabase();
  const toast = useUi((s) => s.toast);
  const toggleAgent = useDatabase((s) => s.toggleAgent);
  const updateAgent = useDatabase((s) => s.updateAgent);
  const saveKnowledgeDoc = useDatabase((s) => s.saveKnowledgeDoc);
  const deleteKnowledgeDoc = useDatabase((s) => s.deleteKnowledgeDoc);
  const me = db.currentUserId ?? 'u-admin';

  const [tab, setTab] = useState<'agents' | 'usage' | 'knowledge'>('agents');
  const [editing, setEditing] = useState<AiAgent | null>(null);
  const [prompt, setPrompt] = useState('');
  const [model, setModel] = useState('');
  const [limit, setLimit] = useState('');
  const [timeoutSec, setTimeoutSec] = useState('');
  const [knowledgeOpen, setKnowledgeOpen] = useState(false);
  const [doc, setDoc] = useState<KnowledgeDoc>(emptyDoc());
  const [deleteDocId, setDeleteDocId] = useState<string | null>(null);

  const usage = useMemo(() => aiUsageSummary(db, 30), [db]);
  const logs = useMemo(
    () => [...db.aiUsage].sort((a, b) => b.at.localeCompare(a.at)).slice(0, 60),
    [db.aiUsage]
  );
  const enabledCount = db.agents.filter((agent) => agent.enabled).length;

  const openEditor = (agent: AiAgent) => {
    setEditing(agent);
    setPrompt(agent.systemPrompt);
    setModel(agent.model);
    setLimit(String(agent.monthlyLimitUsd));
    setTimeoutSec(String(agent.timeoutSec));
  };

  const saveAgent = () => {
    if (!editing) return;
    updateAgent(
      editing.id,
      {
        systemPrompt: prompt.trim() || editing.systemPrompt,
        model: model.trim() || editing.model,
        monthlyLimitUsd: Math.max(0, Number(limit) || 0),
        timeoutSec: Math.max(5, Number(timeoutSec) || 30)
      },
      me
    );
    toast(t('admin.promptSaved'), 'success');
    setEditing(null);
  };

  const openNewDoc = () => {
    setDoc(emptyDoc());
    setKnowledgeOpen(true);
  };

  const openEditDoc = (item: KnowledgeDoc) => {
    setDoc({ ...item });
    setKnowledgeOpen(true);
  };

  const saveDoc = () => {
    if (!doc.titleFa.trim() || !doc.contentFa.trim()) {
      toast(fa ? 'عنوان و محتوا الزامی است.' : 'Title and content are required.', 'error');
      return;
    }
    saveKnowledgeDoc({
      ...doc,
      id: doc.id || uid('kb'),
      titleEn: doc.titleEn || doc.titleFa,
      contentEn: doc.contentEn || doc.contentFa
    });
    toast(t('admin.knowledgeSaved'), 'success');
    setKnowledgeOpen(false);
  };

  const agentName = (agentId: string) => {
    const agent = db.agents.find((item) => item.id === agentId);
    return agent ? (fa ? agent.nameFa : agent.nameEn) : agentId;
  };

  return (
    <div className="space-y-5">
      <PageHeader
        title={t('admin.agentsTitle')}
        subtitle={fa ? 'فعال/غیرفعال کردن واقعی، نسخه‌بندی پرامپت، سقف هزینه و لاگ مصرف' : 'Real enable/disable, prompt versioning, cost limits and usage logs'}
        action={
          <Badge tone={enabledCount === db.agents.length ? 'teal' : 'amber'}>
            {formatNumber(enabledCount, fa)} / {formatNumber(db.agents.length, fa)} {t('admin.enabled')}
          </Badge>
        }
      />

      <div className="flex flex-wrap gap-1.5">
        {(
          [
            ['agents', t('admin.agentsTitle'), <Bot key="a" className="size-3.5" />],
            ['usage', t('admin.viewLogs'), <ScrollText key="u" className="size-3.5" />],
            ['knowledge', t('admin.knowledgeTitle'), <BookOpen key="k" className="size-3.5" />]
          ] as const
        ).map(([key, label, icon]) => (
          <button
            key={key}
            onClick={() => setTab(key)}
            className={cn('flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-[11px]', tab === key ? 'bg-lime text-ink-950' : 'bg-white/5 text-white/55')}
          >
            {icon}{label}
          </button>
        ))}
      </div>

      {tab === 'agents' && (
        <div className="grid gap-4 lg:grid-cols-2">
          {db.agents.map((agent) => {
            const agentRuns = db.aiUsage.filter((log) => log.agentId === agent.id);
            const monthCost = agentRuns
              .filter((log) => log.at.slice(0, 7) === new Date().toISOString().slice(0, 7))
              .reduce((sum, log) => sum + log.costUsd, 0);
            const limitPct = agent.monthlyLimitUsd ? Math.min(100, Math.round((monthCost / agent.monthlyLimitUsd) * 100)) : 0;
            return (
              <Card key={agent.id} className={cn('space-y-3', !agent.enabled && 'opacity-70')}>
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-start gap-2.5">
                    <span className="grid size-10 place-items-center rounded-xl bg-white/5 text-lg">
                      {agentIcons[agent.code] ?? '🤖'}
                    </span>
                    <div>
                      <p className="text-sm font-bold text-white/80">{fa ? agent.nameFa : agent.nameEn}</p>
                      <p className="mt-0.5 text-[10px] leading-4 text-white/35">{fa ? agent.descFa : agent.descEn}</p>
                      <div className="mt-1 flex flex-wrap gap-1">
                        <Badge tone={agent.enabled ? 'teal' : 'muted'}>{agent.enabled ? t('admin.enabled') : t('admin.disabled')}</Badge>
                        <Badge tone="neutral">{agent.model}</Badge>
                        <Badge tone="deep">v{formatNumber(agent.promptVersion, fa)}</Badge>
                      </div>
                    </div>
                  </div>
                  <button
                    onClick={() => {
                      toggleAgent(agent.id, !agent.enabled, me);
                      toast(agent.enabled ? t('admin.agentDisabled') : t('admin.agentEnabled'), 'success');
                    }}
                    className={cn(
                      'flex h-7 w-12 shrink-0 items-center rounded-full border p-0.5 transition',
                      agent.enabled ? 'justify-end border-teal/40 bg-teal/20' : 'justify-start border-white/10 bg-white/5'
                    )}
                    aria-label="toggle"
                  >
                    <span className={cn('grid size-6 place-items-center rounded-full', agent.enabled ? 'bg-teal text-ink-950' : 'bg-white/20 text-white/50')}>
                      <Power className="size-3" />
                    </span>
                  </button>
                </div>

                <div className="grid grid-cols-3 gap-2 text-center">
                  {[
                    [t('admin.runs'), formatNumber(agent.stats.runs, fa)],
                    [t('admin.errors'), formatNumber(agent.stats.errors, fa)],
                    [t('admin.avgLatency'), `${formatNumber(agent.stats.avgMs, fa)}ms`]
                  ].map(([label, value]) => (
                    <div key={String(label)} className="rounded-lg bg-white/5 px-2 py-1.5">
                      <p className="text-[11px] font-bold text-white/70">{value}</p>
                      <p className="text-[8px] text-white/30">{label}</p>
                    </div>
                  ))}
                </div>

                <div className="space-y-1">
                  <div className="flex items-center justify-between text-[9px] text-white/35">
                    <span>{t('admin.monthlyLimit')}: ${formatNumber(agent.monthlyLimitUsd, fa)}</span>
                    <span className={limitPct > 85 ? 'text-coral' : 'text-white/40'}>
                      ${monthCost.toFixed(2)} ({formatNumber(limitPct, fa)}٪)
                    </span>
                  </div>
                  <div className="h-1 overflow-hidden rounded-full bg-white/5">
                    <div className={limitPct > 85 ? 'h-full bg-coral' : limitPct > 60 ? 'h-full bg-warn' : 'h-full bg-teal'} style={{ width: `${limitPct}%` }} />
                  </div>
                </div>

                {agent.lastRunAt && (
                  <p className="flex items-center gap-1 text-[9px] text-white/30">
                    <Clock className="size-3" /> {t('admin.lastRun')}:{' '}
                    {new Intl.DateTimeFormat(fa ? 'fa-IR' : 'en-US', { dateStyle: 'short', timeStyle: 'short' }).format(new Date(agent.lastRunAt))}
                  </p>
                )}

                <div className="flex flex-wrap gap-1">
                  {agent.tools.slice(0, 4).map((tool) => (
                    <span key={tool} className="rounded bg-white/5 px-1.5 py-0.5 text-[8px] text-white/35">{tool}</span>
                  ))}
                </div>

                <Button size="sm" variant="outline" className="w-full" onClick={() => openEditor(agent)}>
                  <Pencil className="size-3.5" /> {t('admin.prompt')} · {t('admin.limits')}
                </Button>
              </Card>
            );
          })}
        </div>
      )}

      {tab === 'usage' && (
        <div className="space-y-4">
          <div className="grid gap-3 sm:grid-cols-4">
            {[
              [t('admin.runs'), formatNumber(usage.runs, fa), 'text-lime'],
              [t('admin.errors'), formatNumber(usage.errors, fa), 'text-coral'],
              [t('admin.cost'), `$${usage.cost.toFixed(2)}`, 'text-teal'],
              [t('admin.avgLatency'), `${formatNumber(usage.avgMs, fa)}ms`, 'text-lime-soft']
            ].map(([label, value, tone]) => (
              <Card key={String(label)} className="py-3 text-center">
                <p className={cn('text-xl font-extrabold', tone)}>{value}</p>
                <p className="mt-0.5 text-[9px] text-white/35">{label}</p>
              </Card>
            ))}
          </div>

          <Card className="space-y-2">
            <p className="text-sm font-bold">{t('admin.usageMonth')}</p>
            {usage.byAgent.filter((row) => row.runs > 0).map(({ agent, runs, cost }) => (
              <div key={agent.id} className="flex items-center justify-between rounded-lg bg-white/[0.03] px-3 py-1.5 text-[11px]">
                <span className="text-white/55">{fa ? agent.nameFa : agent.nameEn}</span>
                <span className="text-white/35">{formatNumber(runs, fa)} {t('admin.runs')} · ${cost.toFixed(3)}</span>
              </div>
            ))}
          </Card>

          <Card className="overflow-hidden p-0">
            <div className="max-h-[420px] overflow-auto">
              <table className="w-full min-w-[720px] text-right text-[10px]">
                <thead className="sticky top-0 bg-surface-1 text-white/35">
                  <tr>
                    <th className="px-3 py-2.5 font-medium">{t('admin.agentsTitle')}</th>
                    <th className="px-3 py-2.5 font-medium">{t('admin.provider')}</th>
                    <th className="px-3 py-2.5 font-medium">{t('admin.tokens')}</th>
                    <th className="px-3 py-2.5 font-medium">{t('admin.cost')}</th>
                    <th className="px-3 py-2.5 font-medium">{t('admin.latency')}</th>
                    <th className="px-3 py-2.5 font-medium">{t('admin.status')}</th>
                    <th className="px-3 py-2.5 font-medium">{t('admin.joined')}</th>
                  </tr>
                </thead>
                <tbody>
                  {logs.map((log) => (
                    <tr key={log.id} className="border-t border-white/5">
                      <td className="px-3 py-2 text-white/60">{agentName(log.agentId)}</td>
                      <td className="px-3 py-2 text-white/35">{log.provider}</td>
                      <td className="px-3 py-2 text-white/35">{formatNumber(log.tokensIn + log.tokensOut, fa)}</td>
                      <td className="px-3 py-2 text-white/40">${log.costUsd.toFixed(4)}</td>
                      <td className="px-3 py-2 text-white/35">{formatNumber(log.ms, fa)}ms</td>
                      <td className="px-3 py-2">
                        <Badge tone={log.ok ? 'teal' : 'coral'}>{log.ok ? t('admin.statusOk') : t('admin.statusError')}</Badge>
                      </td>
                      <td className="px-3 py-2 text-white/30">
                        {new Intl.DateTimeFormat(fa ? 'fa-IR' : 'en-US', { dateStyle: 'short', timeStyle: 'short' }).format(new Date(log.at))}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>
        </div>
      )}

      {tab === 'knowledge' && (
        <div className="space-y-4">
          <Card className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <BookOpen className="size-5 text-teal" />
              <div>
                <p className="text-sm font-bold">{t('admin.knowledgeTitle')}</p>
                <p className="text-[10px] text-white/35">{t('admin.ragStatus')}: {t('admin.vectorReady')}</p>
              </div>
            </div>
            <Button size="sm" onClick={openNewDoc}>
              <Plus className="size-4" /> {t('admin.addDoc')}
            </Button>
          </Card>

          <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
            {db.knowledge.map((item) => (
              <Card key={item.id} className="space-y-2">
                <div className="flex items-start justify-between gap-2">
                  <p className="text-xs font-bold text-white/75">{fa ? item.titleFa : item.titleEn}</p>
                  <Badge tone="neutral">
                    {{
                      exercise: fa ? 'تمرین' : 'Exercise',
                      nutrition: fa ? 'تغذیه' : 'Nutrition',
                      club: fa ? 'باشگاه' : 'Club',
                      equipment: fa ? 'تجهیزات' : 'Equipment',
                      faq: fa ? 'سوالات' : 'FAQ',
                      training: fa ? 'آموزش' : 'Training'
                    }[item.category]}
                  </Badge>
                </div>
                <p className="line-clamp-3 text-[10px] leading-5 text-white/40">{fa ? item.contentFa : item.contentEn}</p>
                <div className="flex gap-1.5">
                  <Button size="sm" variant="ghost" className="flex-1" onClick={() => openEditDoc(item)}>
                    <Pencil className="size-3" /> {fa ? 'ویرایش' : 'Edit'}
                  </Button>
                  <Button size="sm" variant="ghost" onClick={() => setDeleteDocId(item.id)}>
                    <Trash2 className="size-3" />
                  </Button>
                </div>
              </Card>
            ))}
          </div>
        </div>
      )}

      <Modal open={Boolean(editing)} onClose={() => setEditing(null)} title={editing ? (fa ? editing.nameFa : editing.nameEn) : ''} wide>
        {editing && (
          <div className="space-y-3">
            <div className="grid gap-3 sm:grid-cols-3">
              <label className="text-[11px] text-white/50">
                {t('admin.model')}
                <Input className="mt-1" dir="ltr" value={model} onChange={(e) => setModel(e.target.value)} />
              </label>
              <label className="text-[11px] text-white/50">
                {t('admin.monthlyLimit')} ($)
                <Input className="mt-1" dir="ltr" type="number" step="0.5" value={limit} onChange={(e) => setLimit(e.target.value)} />
              </label>
              <label className="text-[11px] text-white/50">
                {t('admin.timeout')} (s)
                <Input className="mt-1" dir="ltr" type="number" value={timeoutSec} onChange={(e) => setTimeoutSec(e.target.value)} />
              </label>
            </div>
            <label className="block text-[11px] text-white/50">
              {t('admin.prompt')} · {t('admin.promptVersion')} {formatNumber(editing.promptVersion, fa)}
              <Textarea className="mt-1 font-mono text-[11px] leading-5" rows={8} dir="ltr" value={prompt} onChange={(e) => setPrompt(e.target.value)} />
            </label>
            <div className="rounded-xl bg-white/5 p-2.5">
              <p className="text-[10px] font-bold text-white/50">{t('admin.accessRole')}: {editing.accessRole.join(' · ')}</p>
              <p className="mt-1 text-[9px] text-white/30">{fa ? 'ابزارها' : 'Tools'}: {editing.tools.join('، ')}</p>
            </div>
            <div className="max-h-28 space-y-1 overflow-y-auto">
              {(db.promptVersions[editing.id] ?? []).slice(0, 3).map((version) => (
                <div key={`${version.version}-${version.at}`} className="flex items-center justify-between rounded-lg bg-white/[0.03] px-2 py-1 text-[9px] text-white/35">
                  <span>v{formatNumber(version.version, fa)}</span>
                  <span>{new Intl.DateTimeFormat(fa ? 'fa-IR' : 'en-US', { dateStyle: 'short', timeStyle: 'short' }).format(new Date(version.at))}</span>
                </div>
              ))}
            </div>
            <div className="flex gap-2">
              <Button variant="ghost" className="flex-1" onClick={() => setEditing(null)}>{t('admin.cancel')}</Button>
              <Button className="flex-1" onClick={saveAgent}>{t('admin.savePrompt')}</Button>
            </div>
            <p className="flex items-start gap-1.5 text-[9px] leading-4 text-white/30">
              <CircleAlert className="mt-0.5 size-3 shrink-0" />
              {fa
                ? 'تغییر پرامپت نسخه جدید می‌سازد. غیرفعال کردن ایجنت اجرای آن را در سطح موتور واقعاً متوقف می‌کند.'
                : 'Changing the prompt creates a new version. Disabling an agent truly blocks its execution in the engine.'}
            </p>
          </div>
        )}
      </Modal>

      <Modal open={knowledgeOpen} onClose={() => setKnowledgeOpen(false)} title={doc.id ? (fa ? 'ویرایش سند' : 'Edit document') : t('admin.addDoc')} wide>
        <div className="space-y-3">
          <div className="grid gap-3 sm:grid-cols-2">
            <label className="text-[11px] text-white/50">
              {t('admin.docTitle')}
              <Input className="mt-1" value={doc.titleFa} onChange={(e) => setDoc({ ...doc, titleFa: e.target.value })} />
            </label>
            <label className="text-[11px] text-white/50">
              {t('admin.category')}
              <Select className="mt-1" value={doc.category} onChange={(e) => setDoc({ ...doc, category: e.target.value as KnowledgeDoc['category'] })}>
                <option value="exercise">{fa ? 'تمرین' : 'Exercise'}</option>
                <option value="nutrition">{fa ? 'تغذیه' : 'Nutrition'}</option>
                <option value="club">{fa ? 'باشگاه' : 'Club'}</option>
                <option value="equipment">{fa ? 'تجهیزات' : 'Equipment'}</option>
                <option value="faq">{fa ? 'سوالات متداول' : 'FAQ'}</option>
                <option value="training">{fa ? 'آموزش' : 'Training'}</option>
              </Select>
            </label>
          </div>
          <label className="block text-[11px] text-white/50">
            {t('admin.docContent')}
            <Textarea className="mt-1" rows={6} value={doc.contentFa} onChange={(e) => setDoc({ ...doc, contentFa: e.target.value })} />
          </label>
          <div className="flex gap-2">
            <Button variant="ghost" className="flex-1" onClick={() => setKnowledgeOpen(false)}>{t('admin.cancel')}</Button>
            <Button className="flex-1" onClick={saveDoc}>{t('admin.save')}</Button>
          </div>
        </div>
      </Modal>

      <Modal open={Boolean(deleteDocId)} onClose={() => setDeleteDocId(null)} title={t('admin.knowledgeTitle')}>
        <p className="text-xs text-white/55">{t('admin.deleteConfirm')}</p>
        <div className="mt-4 flex gap-2">
          <Button variant="ghost" className="flex-1" onClick={() => setDeleteDocId(null)}>{t('admin.cancel')}</Button>
          <Button
            variant="danger"
            className="flex-1"
            onClick={() => {
              if (deleteDocId) deleteKnowledgeDoc(deleteDocId);
              setDeleteDocId(null);
              toast(t('admin.knowledgeSaved'), 'success');
            }}
          >
            {t('admin.deleteMember')}
          </Button>
        </div>
      </Modal>

      <div className="flex items-center gap-2 text-[10px] text-white/30">
        <DollarSign className="size-3.5" />
        {fa
          ? 'هزینه‌ها بر پایه لاگ واقعی اجرا محاسبه می‌شوند؛ در حالت محلی هزینه صفر است.'
          : 'Costs come from real execution logs; local mode costs zero.'}
      </div>
    </div>
  );
}
