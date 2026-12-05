// Generates supabase/migrations/0003_seed.sql from the real application seed data.
import { build } from 'esbuild';
import { writeFileSync, mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';

const root = new URL('..', import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1');
const dir = mkdtempSync(join(tmpdir(), 'keivan-seed-'));
const entry = join(dir, 'entry.ts');
const out = join(dir, 'bundle.mjs');

writeFileSync(
  entry,
  `
import { seedExercises } from ${JSON.stringify(join(root, 'src/data/exercises.ts'))};
import { seedFoods, seedEquipment, seedAchievements, seedMembershipPlans } from ${JSON.stringify(join(root, 'src/data/catalog.ts'))};
import { seedKnowledge } from ${JSON.stringify(join(root, 'src/data/knowledge.ts'))};
import { seedAgents } from ${JSON.stringify(join(root, 'src/data/agents.ts'))};
export { seedExercises, seedFoods, seedEquipment, seedAchievements, seedMembershipPlans, seedKnowledge, seedAgents };
`,
  'utf8'
);

await build({
  entryPoints: [entry],
  bundle: true,
  format: 'esm',
  platform: 'node',
  outfile: out,
  logLevel: 'silent'
});

const m = await import(pathToFileURL(out).href + '?v=' + Date.now());

const q = (value) => (value == null ? 'null' : `'${String(value).replace(/'/g, "''")}'`);
const arr = (values) =>
  values && values.length
    ? `array[${values.map((v) => q(v)).join(', ')}]::text[]`
    : `'{}'::text[]`;
const num = (value) => (Number.isFinite(Number(value)) ? String(Number(value)) : '0');

const categoryMap = {
  chest: ['سینه', 'Chest'],
  back: ['پشت', 'Back'],
  shoulders: ['سرشانه', 'Shoulders'],
  arms: ['بازو', 'Arms'],
  legs: ['پا', 'Legs'],
  glutes: ['باسن', 'Glutes'],
  core: ['مرکز بدن', 'Core'],
  cardio: ['هوازی', 'Cardio'],
  full_body: ['تمام بدن', 'Full body'],
  mobility: ['تحرک', 'Mobility']
};

const tagMapFa = {
  protein: 'پروتئین',
  carb: 'کربوهیدرات',
  grain: 'غلات',
  meat: 'گوشت',
  dairy: 'لبنیات',
  breakfast: 'صبحانه',
  lunch: 'ناهار',
  dinner: 'شام',
  snack: 'میان‌وعده',
  fat: 'چربی',
  fruit: 'میوه',
  vegetable: 'سبزیجات',
  drink: 'نوشیدنی',
  legume: 'حبوبات',
  fastfood: 'فست‌فود'
};

const lines = [];
const p = (text = '') => lines.push(text);

p('-- KEIVAN FITNESS — seed configuration and real content libraries');
p('-- Generated from src/data seed by scripts/generate-seed.mjs. Safe to re-run.');
p('');

p('-- Club identity');
p(`insert into public.club_settings (
  id, club_name_fa, club_name_en, slogan_fa, slogan_en, phone, instagram,
  address_fa, address_en, hours_fa, hours_en, map_url, ai_provider,
  n8n_configured, openai_configured, notification_email, notification_sms,
  maintenance_mode, data_retention_days
) values (
  true,
  'مجموعه ورزشی کیوان صدرا', 'Keivan Sadra Sports Complex',
  'بدن تو. هدف تو. مربی هوش مصنوعی تو.', 'Your Body. Your Goals. Your AI Coach.',
  '09173390032', 'k1.gym.sport',
  'شیراز، صدرا، گرین لند — مجموعه ورزشی کیوان',
  'Sadra, Green Land, Shiraz — Keivan Sports Complex',
  'شنبه تا چهارشنبه ۶ صبح تا ۱۲ شب • پنجشنبه ۶ صبح تا ۱۲ شب',
  'Sat–Wed 6 AM – 12 AM • Thu 6 AM – 12 AM',
  'https://www.google.com/maps/place/%D9%85%D8%AC%D9%85%D9%88%D8%B9%D9%87+%D9%88%D8%B1%D8%B2%D8%B4%DB%8C+%DA%A9%DB%8C%D9%88%D8%A7%D9%86/@29.7938922,52.4895909,17z',
  'local', false, false, false, false, false, 365
)
on conflict (id) do update set
  club_name_fa = excluded.club_name_fa,
  club_name_en = excluded.club_name_en,
  slogan_fa = excluded.slogan_fa,
  slogan_en = excluded.slogan_en,
  phone = excluded.phone,
  instagram = excluded.instagram,
  address_fa = excluded.address_fa,
  address_en = excluded.address_en,
  hours_fa = excluded.hours_fa,
  hours_en = excluded.hours_en,
  map_url = excluded.map_url,
  updated_at = now();`);
p('');

p('-- Membership plans');
for (const plan of m.seedMembershipPlans) {
  p(`insert into public.membership_plans (name_fa, name_en, duration_days, price, features_fa, features_en, sort_order)
select ${q(plan.nameFa)}, ${q(plan.nameEn)}, ${num(plan.durationDays)}, ${num(plan.price)},
  ${arr(plan.featuresFa)}, ${arr(plan.featuresEn)}, ${num(m.seedMembershipPlans.indexOf(plan))}
where not exists (select 1 from public.membership_plans where name_en = ${q(plan.nameEn)});`);
}
p('');

p('-- Exercise library');
for (const e of m.seedExercises) {
  const [catFa, catEn] = categoryMap[e.category] ?? [e.category, e.category];
  p(`insert into public.exercises (
  id, slug, name_fa, name_en, category_fa, category_en, level, equipment,
  primary_muscles_fa, primary_muscles_en, secondary_muscles_fa, secondary_muscles_en,
  instructions_fa, instructions_en, mistakes_fa, mistakes_en, alternatives, image, active
) values (
  ${q(e.id)}, ${q(e.slug)}, ${q(e.nameFa)}, ${q(e.nameEn)}, ${q(catFa)}, ${q(catEn)},
  ${q(e.level)}, ${arr(e.equipment)},
  ${arr(e.primaryMusclesFa)}, ${arr(e.primaryMusclesEn)},
  ${arr(e.secondaryMusclesFa)}, ${arr(e.secondaryMusclesEn)},
  ${arr(e.instructionsFa)}, ${arr(e.instructionsEn)},
  ${arr(e.mistakesFa)}, ${arr(e.mistakesEn)}, ${arr(e.alternatives)}, ${q(e.image ?? null)}, true
)
on conflict (id) do update set
  name_fa = excluded.name_fa, name_en = excluded.name_en,
  category_fa = excluded.category_fa, category_en = excluded.category_en,
  level = excluded.level, equipment = excluded.equipment,
  primary_muscles_fa = excluded.primary_muscles_fa, primary_muscles_en = excluded.primary_muscles_en,
  secondary_muscles_fa = excluded.secondary_muscles_fa, secondary_muscles_en = excluded.secondary_muscles_en,
  instructions_fa = excluded.instructions_fa, instructions_en = excluded.instructions_en,
  mistakes_fa = excluded.mistakes_fa, mistakes_en = excluded.mistakes_en,
  alternatives = excluded.alternatives, updated_at = now();`);
}
p('');

p('-- Food library');
for (const f of m.seedFoods) {
  const tag = f.tags?.[0] ?? 'general';
  p(`insert into public.food_items (
  id, name_fa, name_en, category_fa, category_en, kcal, protein, carbs, fat, unit_fa, unit_en, active
) values (
  ${q(f.id)}, ${q(f.nameFa)}, ${q(f.nameEn)}, ${q(tagMapFa[tag] ?? tag)}, ${q(tag)},
  ${num(f.kcal)}, ${num(f.protein)}, ${num(f.carbs)}, ${num(f.fat)},
  ${q(f.servingFa)}, ${q(f.servingEn)}, true
)
on conflict (id) do update set
  name_fa = excluded.name_fa, name_en = excluded.name_en,
  category_fa = excluded.category_fa, category_en = excluded.category_en,
  kcal = excluded.kcal, protein = excluded.protein, carbs = excluded.carbs, fat = excluded.fat,
  unit_fa = excluded.unit_fa, unit_en = excluded.unit_en;`);
}
p('');

p('-- Equipment guide');
for (const e of m.seedEquipment) {
  p(`insert into public.equipment (
  id, slug, name_fa, name_en, category_fa, category_en,
  muscles_fa, muscles_en, how_fa, how_en, mistakes_fa, mistakes_en, alternatives, image
) values (
  ${q(e.id)}, ${q(e.slug)}, ${q(e.nameFa)}, ${q(e.nameEn)}, ${q(e.categoryFa)}, ${q(e.categoryEn)},
  ${arr(e.musclesFa)}, ${arr(e.musclesEn)}, ${arr(e.howFa)}, ${arr(e.howEn)},
  ${arr(e.mistakesFa)}, ${arr(e.mistakesEn)}, ${arr(e.alternatives)}, ${q(e.image ?? null)}
)
on conflict (id) do update set
  name_fa = excluded.name_fa, name_en = excluded.name_en,
  category_fa = excluded.category_fa, category_en = excluded.category_en,
  muscles_fa = excluded.muscles_fa, muscles_en = excluded.muscles_en,
  how_fa = excluded.how_fa, how_en = excluded.how_en,
  mistakes_fa = excluded.mistakes_fa, mistakes_en = excluded.mistakes_en,
  alternatives = excluded.alternatives, updated_at = now();`);
}
p('');

p('-- Achievements');
const points = {
  'ach-first-workout': 20,
  'ach-streak-7': 50,
  'ach-streak-30': 150,
  'ach-volume-10': 80,
  'ach-nutrition-week': 60,
  'ach-pr-hunter': 70,
  'ach-community-star': 50,
  'ach-challenge': 100,
  'ach-recovery': 40,
  'ach-ai-explorer': 30
};
for (const a of m.seedAchievements) {
  p(`insert into public.achievements (id, key, title_fa, title_en, description_fa, description_en, icon, points)
values (${q(a.id)}, ${q(a.key)}, ${q(a.titleFa)}, ${q(a.titleEn)}, ${q(a.descFa)}, ${q(a.descEn)}, ${q(a.icon)}, ${num(points[a.id] ?? 25)})
on conflict (id) do update set
  key = excluded.key, title_fa = excluded.title_fa, title_en = excluded.title_en,
  description_fa = excluded.description_fa, description_en = excluded.description_en,
  icon = excluded.icon, points = excluded.points;`);
}
p('');

p('-- AI agent registry (13 agents)');
for (const a of m.seedAgents) {
  p(`insert into public.ai_agents (
  code, workflow_id, name_fa, name_en, desc_fa, desc_en, model, enabled, system_prompt,
  prompt_version, tools, timeout_sec, monthly_limit_usd, access_role, icon, stats
)
select
  ${q(a.code)}, ${q(a.workflowId)}, ${q(a.nameFa)}, ${q(a.nameEn)}, ${q(a.descFa)}, ${q(a.descEn)},
  ${q(a.model)}, ${a.enabled ? 'true' : 'false'}, ${q(a.systemPrompt)}, ${num(a.promptVersion)},
  ${arr(a.tools)}, ${num(a.timeoutSec)}, ${num(a.monthlyLimitUsd)},
  array[${a.accessRole.map((r) => q(r)).join(', ')}]::public.user_role[],
  ${q(a.icon)}, '{"runs":0,"errors":0,"avgMs":0}'::jsonb
where not exists (select 1 from public.ai_agents where code = ${q(a.code)});`);
}
p('');
p(`insert into public.prompt_versions (agent_id, version, prompt)
select id, prompt_version, system_prompt from public.ai_agents
on conflict (agent_id, version) do nothing;`);
p('');

p('-- Knowledge base');
for (const k of m.seedKnowledge) {
  p(`insert into public.knowledge_docs (title_fa, title_en, category, content_fa, content_en)
select ${q(k.titleFa)}, ${q(k.titleEn)}, ${q(k.category)}::public.knowledge_category, ${q(k.contentFa)}, ${q(k.contentEn)}
where not exists (select 1 from public.knowledge_docs where title_fa = ${q(k.titleFa)});`);
}
p('');

writeFileSync(
  new URL('../supabase/migrations/0003_seed.sql', import.meta.url),
  lines.join('\n'),
  'utf8'
);

console.log(
  `seed written: exercises=${m.seedExercises.length} foods=${m.seedFoods.length} equipment=${m.seedEquipment.length} achievements=${m.seedAchievements.length} agents=${m.seedAgents.length} knowledge=${m.seedKnowledge.length}`
);
