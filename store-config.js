/* Song upload (optional). Fill these three values after the 5-minute setup in SETUP-UPLOAD.md.
   Leave supabaseUrl empty to hide the upload button (the link field keeps working). */
window.STORE_CONFIG = {
  adminSalt: '53781988ea60102c344d9a0f',        // password lock for this page. Create both values with set-password.html
  adminHash: '560240fb33dc7366046df143bd53299eb5f5103a9d369528fb26706c9f287b47',
  supabaseUrl: '',      // e.g. https://abcdxyz.supabase.co
  anonKey: '',          // the "anon public" key (public by design)
  bucket: 'songs',
  maxMB: 12
};
