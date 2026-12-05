import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
  Award,
  Flag,
  Heart,
  Image as ImageIcon,
  Medal,
  MessageCircle,
  Send,
  ShieldCheck,
  Sparkles,
  Trash2,
  TrendingUp,
  Trophy,
  Users
} from 'lucide-react';
import { useDatabase } from '@/stores/database';
import { useUi } from '@/stores/ui';
import { challengeProgress, leaderboard } from '@/lib/gamification';
import { formatNumber, toPersianDigits } from '@/lib/format';
import { relativeTime } from '@/lib/utils';
import type { Post } from '@/types';
import { Avatar, Badge, Button, Card, EmptyState, PageHeader } from '@/components/ui';
import { cn } from '@/lib/utils';

export default function Community() {
  const { t, i18n } = useTranslation();
  const fa = i18n.language === 'fa';
  const db = useDatabase();
  const toast = useUi((s) => s.toast);
  const addPost = useDatabase((s) => s.addPost);
  const deletePost = useDatabase((s) => s.deletePost);
  const toggleLike = useDatabase((s) => s.toggleLike);
  const addComment = useDatabase((s) => s.addComment);
  const reportPost = useDatabase((s) => s.reportPost);
  const joinChallenge = useDatabase((s) => s.joinChallenge);

  const me = db.users.find((u) => u.id === db.currentUserId);
  const [tab, setTab] = useState<'feed' | 'challenges' | 'leaderboard'>('feed');
  const [text, setText] = useState('');
  const [kind, setKind] = useState<Post['kind']>('progress');
  const [openComments, setOpenComments] = useState<string | null>(null);
  const [commentText, setCommentText] = useState('');
  const [confirmDelete, setConfirmDelete] = useState<string | null>(null);

  const posts = [...db.posts].sort((a, b) => +new Date(b.createdAt) - +new Date(a.createdAt));
  const board = leaderboard(db);
  const challenges = db.challenges.filter((c) => c.endAt >= new Date().toISOString().slice(0, 10));

  if (!me) return null;

  const publish = () => {
    if (!text.trim()) {
      toast(t('community.placeholder'), 'error');
      return;
    }
    addPost(me.id, text.trim(), text.trim(), kind);
    setText('');
    toast(t('community.published'), 'success');
  };

  const userOf = (id: string) => db.users.find((u) => u.id === id);

  return (
    <div className="space-y-5">
      <PageHeader title={t('community.title')} subtitle={t('community.subtitle')} />

      <div className="flex gap-1.5 overflow-x-auto pb-1">
        {(
          [
            ['feed', t('community.feed'), <MessageCircle className="size-4" />],
            ['challenges', t('community.challenge'), <Flag className="size-4" />],
            ['leaderboard', t('community.leaderboard'), <Trophy className="size-4" />]
          ] as const
        ).map(([key, label, icon]) => (
          <button
            key={key}
            onClick={() => setTab(key)}
            className={cn(
              'flex shrink-0 items-center gap-1.5 rounded-xl px-3 py-2 text-xs transition',
              tab === key ? 'bg-lime text-ink-950' : 'bg-white/5 text-white/55 hover:bg-white/10'
            )}
          >
            {icon} {label}
          </button>
        ))}
      </div>

      {tab === 'feed' && (
        <div className="grid gap-5 lg:grid-cols-[1fr_320px]">
          <div className="space-y-4">
            <Card className="space-y-3">
              <div className="flex items-center gap-3">
                <Avatar name={fa ? me.nameFa : me.nameEn} />
                <p className="text-sm font-bold">{t('community.newPost')}</p>
              </div>
              <textarea
                className="input min-h-20 resize-y text-sm leading-6"
                placeholder={t('community.placeholder')}
                value={text}
                onChange={(e) => setText(e.target.value)}
              />
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex gap-1">
                  {(
                    [
                      ['progress', t('community.typeProgress')],
                      ['achievement', t('community.typeAchievement')],
                      ['general', t('community.typeGeneral')]
                    ] as const
                  ).map(([key, label]) => (
                    <button
                      key={key}
                      onClick={() => setKind(key)}
                      className={cn(
                        'rounded-lg px-2 py-1 text-[11px]',
                        kind === key ? 'bg-teal/20 text-teal' : 'bg-white/5 text-white/45'
                      )}
                    >
                      {label}
                    </button>
                  ))}
                </div>
                <Button size="sm" onClick={publish}>
                  <Send className="size-4" /> {t('community.publish')}
                </Button>
              </div>
            </Card>

            {posts.length === 0 ? (
              <EmptyState icon={<MessageCircle className="size-7" />} title={t('community.noPosts')} />
            ) : (
              posts.map((post) => {
                const author = userOf(post.userId);
                const liked = post.likes.includes(me.id);
                const showComments = openComments === post.id;
                const isOwn = post.userId === me.id;
                return (
                  <Card key={post.id} className="space-y-3">
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-center gap-2.5">
                        <Avatar name={author ? (fa ? author.nameFa : author.nameEn) : '؟'} />
                        <div>
                          <p className="text-xs font-bold">{author ? (fa ? author.nameFa : author.nameEn) : '—'}</p>
                          <p className="text-[10px] text-white/35">
                            {relativeTime(post.createdAt, fa ? 'fa' : 'en')}
                            {' · '}
                            <span className={post.kind === 'achievement' ? 'text-warn' : post.kind === 'progress' ? 'text-teal' : 'text-white/40'}>
                              {t(`community.type${post.kind.charAt(0).toUpperCase()}${post.kind.slice(1)}`)}
                            </span>
                          </p>
                        </div>
                      </div>
                      <div className="flex items-center gap-1">
                        {isOwn ? (
                          <button
                            onClick={() => setConfirmDelete(post.id)}
                            className="text-white/30 hover:text-coral"
                            title={t('community.deletePost')}
                          >
                            <Trash2 className="size-4" />
                          </button>
                        ) : (
                          <button
                            onClick={() => {
                              reportPost(post.id, me.id);
                              toast(t('community.reported'), 'info');
                            }}
                            className={cn('text-white/30 hover:text-warn', post.reported && 'text-warn')}
                            title={t('community.report')}
                          >
                            <Flag className="size-3.5" />
                          </button>
                        )}
                      </div>
                    </div>

                    <p className="whitespace-pre-line text-sm leading-7 text-white/75">{fa ? post.textFa : post.textEn}</p>

                    {post.reported && (
                      <Badge tone="muted">
                        <ShieldCheck className="size-3" /> {t('community.adminReview')}
                      </Badge>
                    )}

                    <div className="flex items-center gap-4 border-t border-white/5 pt-2 text-[11px]">
                      <button
                        onClick={() => toggleLike(post.id, me.id)}
                        className={cn('flex items-center gap-1.5 transition', liked ? 'text-coral' : 'text-white/40 hover:text-coral')}
                      >
                        <Heart className={cn('size-4', liked && 'fill-coral')} />
                        {formatNumber(post.likes.length, fa)}
                      </button>
                      <button
                        onClick={() => {
                          setOpenComments(showComments ? null : post.id);
                          setCommentText('');
                        }}
                        className="flex items-center gap-1.5 text-white/40 hover:text-teal"
                      >
                        <MessageCircle className="size-4" />
                        {formatNumber(post.comments.length, fa)}
                      </button>
                    </div>

                    {showComments && (
                      <div className="space-y-2 rounded-xl bg-white/[0.03] p-2.5">
                        {post.comments.map((comment) => {
                          const commenter = userOf(comment.userId);
                          return (
                            <div key={comment.id} className="flex items-start gap-2">
                              <Avatar name={commenter ? (fa ? commenter.nameFa : commenter.nameEn) : '؟'} size={24} />
                              <div>
                                <p className="text-[11px] font-bold text-white/70">
                                  {commenter ? (fa ? commenter.nameFa : commenter.nameEn) : '—'}
                                  <span className="mr-1.5 font-normal text-white/30">{relativeTime(comment.createdAt, fa ? 'fa' : 'en')}</span>
                                </p>
                                <p className="text-[11px] leading-5 text-white/55">{comment.text}</p>
                              </div>
                            </div>
                          );
                        })}
                        <div className="flex gap-2 pt-1">
                          <input
                            className="input py-1.5 text-xs"
                            placeholder={t('community.commentPlaceholder')}
                            value={commentText}
                            onChange={(e) => setCommentText(e.target.value)}
                            onKeyDown={(e) => {
                              if (e.key === 'Enter' && commentText.trim()) {
                                addComment(post.id, me.id, commentText.trim());
                                setCommentText('');
                              }
                            }}
                          />
                          <Button
                            size="sm"
                            onClick={() => {
                              if (!commentText.trim()) return;
                              addComment(post.id, me.id, commentText.trim());
                              setCommentText('');
                            }}
                          >
                            <Send className="size-3.5" />
                          </Button>
                        </div>
                      </div>
                    )}

                    {confirmDelete === post.id && (
                      <div className="flex items-center justify-between rounded-lg bg-coral/10 px-2.5 py-2 text-[11px]">
                        <span className="text-coral">{t('community.deleteConfirm')}</span>
                        <div className="flex gap-1.5">
                          <Button size="sm" variant="ghost" onClick={() => setConfirmDelete(null)}>
                            {t('common.cancel')}
                          </Button>
                          <Button
                            size="sm"
                            variant="danger"
                            onClick={() => {
                              deletePost(post.id);
                              setConfirmDelete(null);
                            }}
                          >
                            {t('progress.deleteLog')}
                          </Button>
                        </div>
                      </div>
                    )}
                  </Card>
                );
              })
            )}
          </div>

          <div className="space-y-4">
            <Card className="space-y-2">
              <p className="flex items-center gap-1.5 text-sm font-bold">
                <Users className="size-4 text-lime" /> {t('community.leaderboard')}
              </p>
              {board.slice(0, 6).map((row, index) => (
                <div
                  key={row.user.id}
                  className={cn(
                    'flex items-center gap-2 rounded-lg px-2 py-1.5 text-xs',
                    row.user.id === me.id ? 'bg-lime/10' : 'bg-white/[0.02]'
                  )}
                >
                  <span className={cn('w-5 text-center text-[11px] font-bold', index === 0 ? 'text-warn' : index === 1 ? 'text-white/70' : index === 2 ? 'text-brand-secondary light:text-warn' : 'text-white/35')}>
                    {index === 0 ? <Medal className="mx-auto size-4" /> : toPersianDigits(String(index + 1), fa)}
                  </span>
                  <Avatar name={fa ? row.user.nameFa : row.user.nameEn} size={24} />
                  <span className="flex-1 truncate text-white/65">
                    {fa ? row.user.nameFa : row.user.nameEn}
                    {row.user.id === me.id && <span className="mr-1 text-[9px] text-lime">({t('gamification.you')})</span>}
                  </span>
                  <span className="text-[11px] font-bold text-lime">{formatNumber(row.points, fa)}</span>
                </div>
              ))}
              <button onClick={() => setTab('leaderboard')} className="w-full pt-1 text-[11px] text-lime hover:underline">
                {t('member.seeAll')}
              </button>
            </Card>

            <Card className="space-y-2">
              <p className="flex items-center gap-1.5 text-sm font-bold">
                <ShieldCheck className="size-4 text-teal" /> {t('community.communityRules')}
              </p>
              <p className="text-[11px] leading-6 text-white/45">{t('community.rulesText')}</p>
            </Card>
          </div>
        </div>
      )}

      {tab === 'challenges' && (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {challenges.map((challenge) => {
            const joined = challenge.participants.includes(me.id);
            const progress = challengeProgress(db, challenge.id, me.id);
            const pct = Math.min(100, Math.round((progress / challenge.target) * 100));
            return (
              <Card key={challenge.id} className="space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="text-sm font-bold">{fa ? challenge.titleFa : challenge.titleEn}</p>
                    <p className="mt-1 text-[11px] leading-5 text-white/45">{fa ? challenge.descFa : challenge.descEn}</p>
                  </div>
                  <Badge tone="lime">
                    <Sparkles className="size-3" /> {t('community.challenge')}
                  </Badge>
                </div>
                <div className="space-y-1">
                  <div className="flex justify-between text-[10px] text-white/40">
                    <span>{formatNumber(progress, fa)} / {formatNumber(challenge.target, fa)} {fa ? challenge.unitFa : challenge.unitEn}</span>
                    <span>{toPersianDigits(String(pct), fa)}٪</span>
                  </div>
                  <div className="h-1.5 overflow-hidden rounded-full bg-white/10">
                    <div className="h-full rounded-full bg-gradient-to-l from-lime to-teal" style={{ width: `${pct}%` }} />
                  </div>
                </div>
                <div className="flex items-center justify-between">
                  <span className="flex items-center gap-1 text-[10px] text-white/35">
                    <Users className="size-3" /> {formatNumber(challenge.participants.length, fa)} {t('community.participants')}
                  </span>
                  <Button
                    size="sm"
                    variant={joined ? 'outline' : 'primary'}
                    disabled={joined}
                    onClick={() => {
                      joinChallenge(challenge.id, me.id);
                      toast(t('community.joined'), 'success');
                    }}
                  >
                    {joined ? t('community.joined') : t('community.joinChallenge')}
                  </Button>
                </div>
                <p className="text-[10px] text-white/25">
                  {new Intl.DateTimeFormat(fa ? 'fa-IR' : 'en-US', { dateStyle: 'medium' }).format(new Date(challenge.endAt))}
                </p>
              </Card>
            );
          })}
        </div>
      )}

      {tab === 'leaderboard' && (
        <Card className="space-y-2">
          <div className="flex items-center justify-between">
            <p className="text-sm font-bold">{t('community.leaderboard')}</p>
            <Badge tone="muted">{formatNumber(board.length, fa)} {t('community.participants')}</Badge>
          </div>
          {board.map((row, index) => (
            <div
              key={row.user.id}
              className={cn(
                'flex items-center gap-3 rounded-xl px-3 py-2',
                row.user.id === me.id ? 'bg-lime/10' : index < 3 ? 'bg-white/5' : 'bg-white/[0.02]'
              )}
            >
              <span className="w-6 text-center text-xs font-bold text-white/45">
                {index === 0 ? <Trophy className="mx-auto size-4 text-warn" /> : toPersianDigits(String(index + 1), fa)}
              </span>
              <Avatar name={fa ? row.user.nameFa : row.user.nameEn} />
              <div className="min-w-0 flex-1">
                <p className="truncate text-xs font-bold">
                  {fa ? row.user.nameFa : row.user.nameEn}
                  {row.user.id === me.id && <span className="mr-1 text-[9px] text-lime">({t('gamification.you')})</span>}
                </p>
                <p className="text-[10px] text-white/35">
                  {t('gamification.level')} {toPersianDigits(String(row.level), fa)} · {formatNumber(row.streak, fa)} {fa ? 'روز استمرار' : 'day streak'}
                </p>
              </div>
              <div className="text-left">
                <p className="text-sm font-extrabold text-lime">{formatNumber(row.points, fa)}</p>
                <p className="text-[9px] text-white/30">{t('gamification.points')}</p>
              </div>
            </div>
          ))}
          <div className="flex items-center gap-2 rounded-xl bg-white/5 px-3 py-2 text-[11px] text-white/40">
            <TrendingUp className="size-3.5 text-teal" />
            {fa ? 'رتبه‌بندی از رویدادهای واقعی سیستم (تمرین، تغذیه، حضور، آب و استمرار) محاسبه می‌شود.' : 'Ranking uses real system events (workouts, food, check-ins, water, streaks).'}
          </div>
        </Card>
      )}
    </div>
  );
}
