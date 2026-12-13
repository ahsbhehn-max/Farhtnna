/* Song upload (optional). Fill these three values after the 5-minute setup in SETUP-UPLOAD.md.
   Leave supabaseUrl empty to hide the upload button (the link field keeps working). */
window.STORE_CONFIG = {
  supabaseUrl: '',      // e.g. https://abcdxyz.supabase.co
  anonKey: '',          // the "anon public" key (public by design)
  bucket: 'songs',
  maxMB: 12
};
