import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.102.0';

const client = createClient(
  'https://wzpysyebbhordwkfwmaw.supabase.co',
  'sb_publishable_yMJlYGHOUwc7pBi6nWqZEg_8WWMHblV',
  {auth:{persistSession:true,autoRefreshToken:true,detectSessionInUrl:true,flowType:'pkce'}}
);

function showRecovery() {
  const backdrop = document.querySelector('#modal');
  const content = document.querySelector('#modal-content');
  if (!backdrop || !content) return;
  content.innerHTML = `
    <span class="eyebrow">ACCOUNT / RECOVERY</span>
    <h2>设置新密码</h2>
    <p>请设置一个新的账户密码。建议使用独立且强度足够的密码。</p>
    <form class="form" id="recovery-form">
      <label>新密码<input id="recovery-password" type="password" minlength="8" required autocomplete="new-password"></label>
      <button type="submit">保存新密码</button>
    </form>`;
  backdrop.hidden = false;
  document.querySelector('#recovery-form').addEventListener('submit', async (event) => {
    event.preventDefault();
    const password = document.querySelector('#recovery-password').value;
    if (password.length < 8) return;
    const {error} = await client.auth.updateUser({password});
    const toast = document.querySelector('#toast');
    toast.textContent = error ? error.message : '密码已更新，请使用新密码重新登录。';
    toast.classList.add('show');
    if (!error) {
      backdrop.hidden = true;
      await client.auth.signOut();
    }
  });
}

client.auth.onAuthStateChange((event) => {
  if (event === 'PASSWORD_RECOVERY') showRecovery();
});
if (new URLSearchParams(location.search).get('type') === 'recovery') {
  client.auth.getSession().then(({data}) => { if (data.session) showRecovery(); });
}
