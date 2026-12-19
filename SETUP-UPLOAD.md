# تفعيل رفع الأغاني (مرة وحدة، حوالي 5 دقائق)

1. افتح supabase.com وسجّل دخول (مجاني)، واضغط **New project**. اختار أي اسم وكلمة سر، وانتظر دقيقة لحد ما يجهز.
2. من القائمة اليسار اضغط **SQL Editor** ثم **New query**، والصق هذا الكود واضغط **Run**:

```sql
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('songs', 'songs', true, 12582912,
  array['audio/mpeg','audio/mp4','audio/x-m4a','audio/aac','audio/wav','audio/ogg','audio/webm'])
on conflict (id) do nothing;

create policy "anyone can upload songs" on storage.objects
  for insert to anon with check (bucket_id = 'songs');
```

هذا بيسمح للزوار **بالرفع فقط**، بدون حذف أو تعديل أو عرض قائمة الملفات، وبحد 12 ميجا وللصوت فقط.

3. من **Project Settings** ثم **API**: انسخ **Project URL** و**anon public key**.
4. افتح ملف `store-config.js` وحط القيمتين:

```js
supabaseUrl: 'https://xxxx.supabase.co',
anonKey: 'eyJ...',
```

5. ارفع الملف المعدّل على GitHub. زر "اختر أغنية من جوالك" بيظهر تلقائيًا بالمتجر.

الـ anon key مفتاح عام بطبيعته ومش سري. الحماية بتجي من سياسة الرفع فقط اللي فوق. المجاني بيعطيك 1 جيجا تخزين، فراقب الاستهلاك من لوحة Supabase.

---

## إضافة: رفع صور القوالب من لوحة الأدمن

شغّل هذا الكود مرة وحدة في **SQL Editor** (نفس طريقة الأغاني):

```sql
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('images', 'images', true, 5242880,
  array['image/jpeg','image/png','image/webp'])
on conflict (id) do nothing;

create policy "anyone can upload images" on storage.objects
  for insert to anon with check (bucket_id = 'images');
```

الصور بتنضغط تلقائيًا (أقصى 1400 بكسل) قبل الرفع، وبتنحط بالرابط الخاص بكل دعوة. لو ما اخترت صورة بتظهر صورة القالب الأصلية.

---

## إضافة: دعواتي بروابط ثابتة قابلة للتعديل

شغّل هذا الكود مرة وحدة في **SQL Editor** (New query ثم Run). بيعمل جدول للدعوات بدون ما أي حدا يقدر يشوف القائمة أو يعدّل دعوة غير اللي معه مفتاح تعديلها:

```sql
create table if not exists public.invites (
  id text primary key default substr(replace(gen_random_uuid()::text,'-',''),1,16),
  edit_key text not null,
  data jsonb not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
alter table public.invites enable row level security;

create or replace function public.create_invite(p_data jsonb) returns jsonb
language plpgsql security definer set search_path = public as $$
declare v_id text; v_key text;
begin
  if p_data is null or pg_column_size(p_data) > 20000 then raise exception 'bad data'; end if;
  v_key := replace(gen_random_uuid()::text,'-','');
  insert into invites(edit_key, data) values (v_key, p_data) returning id into v_id;
  return jsonb_build_object('id', v_id, 'key', v_key);
end $$;

create or replace function public.get_invite(p_id text) returns jsonb
language sql stable security definer set search_path = public as $$
  select data from invites where id = p_id
$$;

create or replace function public.update_invite(p_id text, p_key text, p_data jsonb) returns boolean
language plpgsql security definer set search_path = public as $$
begin
  if p_data is null or pg_column_size(p_data) > 20000 then raise exception 'bad data'; end if;
  update invites set data = p_data, updated_at = now() where id = p_id and edit_key = p_key;
  return found;
end $$;

revoke all on function public.create_invite(jsonb), public.get_invite(text), public.update_invite(text,text,jsonb) from public;
grant execute on function public.create_invite(jsonb), public.get_invite(text), public.update_invite(text,text,jsonb) to anon;
```

بعدها كل دعوة جديدة بتاخد رابط قصير مثل `white.html?i=abc123...` وبتنحفظ بقائمة «دعواتي» بلوحة الأدمن. التعديل بيحدّث نفس الرابط.

ملاحظة: مفتاح التعديل بيتخزّن بمتصفحك فقط (مع القائمة)، فخذ «نسخة احتياطية» من لوحة الأدمن من وقت لوقت.


---

## إضافة: رابط قصير باسم العروسين (مثل liltana.store/ahmad-sara)

شغّل هذا الكود مرة وحدة بـ **SQL Editor** (بيحدّث دالة إنشاء الدعوة عشان تقبل اسم الرابط):

```sql
drop function if exists public.create_invite(jsonb);

create or replace function public.create_invite(p_data jsonb, p_slug text default null) returns jsonb
language plpgsql security definer set search_path = public as $$
declare v_id text; v_key text;
begin
  if p_data is null or pg_column_size(p_data) > 20000 then raise exception 'bad data'; end if;
  v_key := replace(gen_random_uuid()::text,'-','');
  if p_slug is not null then
    if p_slug !~ '^[a-z0-9][a-z0-9-]{2,40}$' or p_slug in ('admin','index','white','pink','lace','sage','store','404') then
      raise exception 'bad slug';
    end if;
    insert into invites(id, edit_key, data) values (p_slug, v_key, p_data) returning id into v_id;
  else
    insert into invites(edit_key, data) values (v_key, p_data) returning id into v_id;
  end if;
  return jsonb_build_object('id', v_id, 'key', v_key);
end $$;

grant execute on function public.create_invite(jsonb, text) to anon;
```

الصفحة `404.html` هي اللي بتفتح الدعوة لما حدا يدخل على `liltana.store/ahmad-sara`، وبعدها العنوان بيضل نظيف بالمتصفح.


---

## إضافة: حذف دعوة نهائيًا من لوحة الأدمن

شغّل هذا الكود مرة وحدة بـ **SQL Editor**. بيضيف زر «حذف نهائي» بقائمة «دعواتي»، وبيحذف الدعوة ورابطها من السيرفر (فقط لمن معه مفتاح التعديل):

```sql
create or replace function public.delete_invite(p_id text, p_key text) returns boolean
language plpgsql security definer set search_path = public as $$
begin
  delete from invites where id = p_id and edit_key = p_key;
  return found;
end $$;

revoke all on function public.delete_invite(text, text) from public;
grant execute on function public.delete_invite(text, text) to anon;
```


> ملاحظة للقالب الأخضر: إذا كنت شغّلت كود `create_invite` من قبل، أعد تشغيله بعد إضافة `'sage'` لقائمة الأسماء المحجوزة (موجودة فيه هلأ) عشان ما حدا يحجز رابط /sage.
