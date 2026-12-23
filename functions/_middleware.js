// 将字符串转换为 SHA-256 哈希值
async function sha256(message) {
  const msgBuffer = new TextEncoder().encode(message);
  const hashBuffer = await crypto.subtle.digest('SHA-256', msgBuffer);
  const hashArray = Array.from(new Uint8Array(hashBuffer));
  return hashArray.map((b) => b.toString(16).padStart(2, '0')).join('');
}

export async function onRequest(context) {
  const { env, next } = context;
  const response = await next();

  // 仅拦截并处理 HTML 页面响应
  const contentType = response.headers.get('content-type') || '';
  if (!contentType.includes('text/html')) {
    return response;
  }

  let html = await response.text();

  // 读取并加密环境变量
  const password = env.PASSWORD || '';
  const passwordHash = password ? await sha256(password) : '';

  const adminPassword = env.ADMINPASSWORD || '';
  const adminPasswordHash = adminPassword ? await sha256(adminPassword) : '';

  // 替换 HTML 中的占位符
  html = html
    .replaceAll('{{PASSWORD}}', passwordHash)
    .replaceAll('{{ADMINPASSWORD}}', adminPasswordHash);

  const headers = new Headers(response.headers);
  headers.delete('content-length');

  return new Response(html, {
    status: response.status,
    statusText: response.statusText,
    headers,
  });
}
