# Supabase 邮件模板（中英双语）

粘贴位置：Supabase → Authentication → Emails → Templates。
四个模板都已设计为「确认码优先、链接兜底」，与站内登录流程一致。
建议主题（Subject）也一并修改，每节开头已给出。

---

## 1. Confirm signup（注册确认）

**Subject**: `跬步 Kuibu 邮箱确认码：{{ .Token }} / Kuibu verification code`

```html
<h2>确认您的邮箱地址 / Confirm your email address</h2>

<p>感谢注册跬步 Kuibu！您的验证码是：</p>
<p>Thanks for signing up for Kuibu! Your verification code is:</p>

<p style="font-size: 28px; font-weight: bold; letter-spacing: 6px; margin: 16px 0;">{{ .Token }}</p>

<p>验证码 10 分钟内有效。您也可以点击下方链接直接完成确认：</p>
<p>The code is valid for 10 minutes. You can also confirm directly with the link below:</p>

<p><a href="{{ .ConfirmationURL }}">确认邮箱地址 / Confirm email address</a></p>

<p style="color: #888; font-size: 12px;">如果这不是您本人的操作，请忽略此邮件。</p>
<p style="color: #888; font-size: 12px;">If this wasn't you, please ignore this email.</p>
```

---

## 2. Reset password（重置密码）

**Subject**: `跬步 Kuibu 重设密码 / Reset your Kuibu password`

```html
<h2>重设密码 / Reset your password</h2>

<p>我们收到了重设您跬步 Kuibu 账号密码的请求。点击下方链接设置新密码：</p>
<p>We received a request to reset the password for your Kuibu account. Set a new password with the link below:</p>

<p><a href="{{ .ConfirmationURL }}">重设密码 / Reset password</a></p>

<p style="color: #888; font-size: 12px;">链接 30 分钟内有效且只能使用一次。如果不是您本人的操作，请忽略此邮件，您的密码不会更改。</p>
<p style="color: #888; font-size: 12px;">The link is valid for 30 minutes and can be used once. If this wasn't you, ignore this email — your password won't change.</p>
```

> 注意：重设密码是**链接**流程（不是验证码），因为需要在新密码页面输入两次密码，
> 带上会话跳转更顺畅。请在 Supabase 设置里把 Link expiry 配置为 1800 秒（30 分钟）。

---

## 3. Magic Link（魔法链接登录）

**Subject**: `跬步 Kuibu 登录验证码：{{ .Token }} / Kuibu login code`

```html
<h2>登录跬步 Kuibu / Sign in to Kuibu</h2>

<p>您的登录验证码是：</p>
<p>Your login code is:</p>

<p style="font-size: 28px; font-weight: bold; letter-spacing: 6px; margin: 16px 0;">{{ .Token }}</p>

<p>验证码 10 分钟内有效，只能使用一次。您也可以点击下方链接直接登录：</p>
<p>The code is valid for 10 minutes and can be used once. You can also sign in directly with the link below:</p>

<p><a href="{{ .ConfirmationURL }}">直接登录 / Sign in directly</a></p>

<p style="color: #888; font-size: 12px;">如果这不是您本人的操作，请忽略此邮件。</p>
<p style="color: #888; font-size: 12px;">If this wasn't you, please ignore this email.</p>
```

---

## 4. Change Email / Change Email Address（更改邮箱）

**Subject**: `跬步 Kuibu 邮箱更换确认 / Confirm your new email address`

```html
<h2>确认新邮箱地址 / Confirm your new email address</h2>

<p>我们收到了将您跬步 Kuibu 账号邮箱更换为 {{ .NewEmail }} 的请求。您的验证码是：</p>
<p>We received a request to change your Kuibu account email to {{ .NewEmail }}. Your code is:</p>

<p style="font-size: 28px; font-weight: bold; letter-spacing: 6px; margin: 16px 0;">{{ .Token }}</p>

<p>您也可以点击下方链接完成确认：</p>
<p>You can also confirm with the link below:</p>

<p><a href="{{ .ConfirmationURL }}">确认新邮箱 / Confirm new email</a></p>

<p style="color: #888; font-size: 12px;">如果这不是您本人的操作，请忽略此邮件，原邮箱保持不变。</p>
<p style="color: #888; font-size: 12px;">If this wasn't you, ignore this email — your current email stays unchanged.</p>
```

---

## 配套提醒（来自 docs/supabase-setup.md）

1. **OTP expiry 设为 600 秒**（10 分钟），与邮件文案一致（Authentication → Settings → Auth）
2. **重置链接 1800 秒**（30 分钟）：Link expiry 与 OTP expiry 是同一个设置时，邮件文案里把「30 分钟」改为「10 分钟」即可，二选一保持一致
3. 所有邮件发件人显示为 `noreply@kuibu.app`（Resend 域名验证完成后自动生效）
4. 用户界面语言为英文时也会收到双语邮件——双语模板对两边读者都可读，无需按用户语言拆分模板
