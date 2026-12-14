/* Song upload (optional). Fill these three values after the 5-minute setup in SETUP-UPLOAD.md.
   Leave supabaseUrl empty to hide the upload button (the link field keeps working). */
window.STORE_CONFIG = {
  adminSalt: '53781988ea60102c344d9a0f',        // password lock for this page. Create both values with set-password.html
  adminHash: '560240fb33dc7366046df143bd53299eb5f5103a9d369528fb26706c9f287b47',
  supabaseUrl: 'https://zfuniupjkcjbgjzqslwe.supabase.co',      // e.g. https://abcdxyz.supabase.co
  anonKey: 'sb_publishable_6BWihXggJ6KiOxHDanl7hg_8I9FPPbX',          // the "anon public" key (public by design)
  bucket: 'songs',
  imageBucket: 'images',   // for template photos (see SETUP-UPLOAD.md, step 2)
  maxMB: 12
};
