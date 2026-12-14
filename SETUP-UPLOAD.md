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
