# Supabase 接入指南（跬步 Kuibu）

前端已完成全部接入代码。按本文档配置 Supabase 项目后，在 Vercel（或本地 `.env.local`）
加两个环境变量，登录功能即整体激活：

```
VITE_SUPABASE_URL=https://<your-project>.supabase.co
VITE_SUPABASE_ANON_KEY=<anon public key>
```

> 未配置这两个变量时，站点行为与从前完全一致（纯 localStorage，无登录入口）。
> anon key 是公开的——所有数据隔离由下面的行级安全（RLS）强制。
> service_role key 绝不能进入前端代码或仓库。

## 1. 建表与安全策略（SQL Editor 一次性执行）

```sql
-- ① profiles：注册触发器自动建档
create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text,
  avatar_url text,
  created_at timestamptz not null default now()
);

create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, display_name)
  values (new.id, coalesce(new.raw_user_meta_data->>'display_name', split_part(new.email, '@', 1)));
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- ② game_state：每个用户每个游戏一行存档
create table public.game_state (
  user_id uuid not null references auth.users(id) on delete cascade,
  game text not null,
  payload jsonb not null default '{}',
  updated_at timestamptz not null default now(),
  primary key (user_id, game)
);

-- ③ scores：排行榜数据源（先建表，排行榜 UI 后续上线）
create table public.scores (
  id bigint generated always as identity primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  game text not null,
  score int not null,
  meta jsonb,
  created_at timestamptz not null default now()
);

-- ④ RLS：默认全拒，再按需放行
alter table public.profiles enable row level security;
alter table public.game_state enable row level security;
alter table public.scores enable row level security;

-- profiles：本人可读写；所有人可读（排行榜要显示昵称）
create policy "profiles: read all" on public.profiles
  for select using (true);
create policy "profiles: update own" on public.profiles
  for update using (auth.uid() = id) with check (auth.uid() = id);

-- game_state / scores：严格只允许本人
create policy "game_state: own only" on public.game_state
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "scores: own only" on public.scores
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- ⑤ 排行榜视图：只暴露昵称+分数，绝不含邮箱
create or replace view public.leaderboard
with (security_invoker = false) as
select s.game, s.score, s.created_at, p.display_name
from public.scores s
join public.profiles p on p.id = s.user_id
order by s.game, s.score desc;
```

## 2. 认证设置（Authentication → Settings）

```
Site URL:               https://kuibu.app
Redirect URLs 白名单:    https://kuibu.app/**
                        http://localhost:5173/**   （本地开发用）
Email confirmation:     开启（Confirm email）
OTP expiry:             600 秒（10 分钟，与前端提示一致）
Refresh token rotation: 开启（默认）
```

## 3. 邮件发送：Resend SMTP（免费 100 封/天）

Supabase 内置 SMTP 仅适合测试（约 3–4 封/小时），生产必须自带：

1. 注册 [resend.com](https://resend.com) → Domains → 添加 `kuibu.app`
2. 按提示在域名 DNS（Vercel 或域名商控制台）添加 SPF / DKIM / DMARC 记录并验证
3. Resend → API Keys → 创建密钥；SMTP 凭据为：
   - Host: `smtp.resend.com`  Port: `465`（或 587）
   - User: `resend`  Password: `<你的 API Key>`
4. Supabase → Authentication → SMTP Settings → 启用 Custom SMTP，填入上述凭据
5. Email Templates：把确认/重置邮件标题和正文改成中文（模板变量见 Supabase 文档）

> 发件人将显示为 `noreply@kuibu.app`。域名验证后投递率远高于 Supabase 内置 SMTP，
> 对 QQ/163 邮箱尤其重要。

## 4. GitHub OAuth

1. GitHub → Settings → Developer settings → OAuth Apps → New OAuth App
   - Homepage: `https://kuibu.app`
   - Callback URL: `https://<your-project>.supabase.co/auth/v1/callback`
2. 拿到 Client ID；生成 Client Secret
3. Supabase → Authentication → Providers → GitHub → 启用，填入两者

> **为什么回调是 Supabase 的地址而不是 kuibu.app？** OAuth 有两次回跳：
> GitHub/Google 只负责把浏览器带回**登记过的回调**（Supabase 的
> `/auth/v1/callback`，因为换 token 的 Client Secret 在 Supabase 服务端）；
> Supabase 校验后再把浏览器重定向到你的站点
> （`https://kuibu.app/auth/callback`，登记在 Supabase 的 Redirect URLs
> 白名单，见第 2 节）。GitHub 和 Google 完全一致。

## 5. Google OAuth（面向海外用户；大陆需梯子）

1. [Google Cloud Console](https://console.cloud.google.com) → API 和服务 → 凭据 →
   创建 OAuth 客户端 ID（Web）
   - 已授权的 JavaScript 来源：`https://kuibu.app`
   - 已授权的重定向 URI：`https://<your-project>.supabase.co/auth/v1/callback`
2. Supabase → Authentication → Providers → Google → 启用，填入两者

## 6. 本地开发

```bash
cp .env.example .env.local   # 填入两个值
npm run dev
```

注意：本地登录时邮件里的确认/重置链接指向 Site URL（kuibu.app）。本地调试这些流程，
可临时把 Site URL 改成 `http://localhost:5173`，或在 Supabase 控制台手动确认用户。
