const opening = document.getElementById('opening');
const statusMessage = document.getElementById('status');
const course = document.getElementById('course');

async function showCourse() {
  // The fragment stays in the browser. Static hosting receives only ciphertext.
  const linkKey = new URLSearchParams(location.hash.slice(1)).get('key');
  if (!linkKey || !/^[A-Za-z0-9_-]{43}$/.test(linkKey)) {
    statusMessage.textContent = '请用收到的完整课件链接打开。';
    return;
  }

  try {
    const keyBytes = Uint8Array.from(
      atob(linkKey.replace(/-/g, '+').replace(/_/g, '/') + '='),
      character => character.charCodeAt(0),
    );
    const key = await crypto.subtle.importKey('raw', keyBytes, 'AES-GCM', false, ['decrypt']);
    const response = await fetch('course.bin?v=659626ddaf23');
    if (!response.ok) throw new Error('Course could not be loaded');

    // Layout is the initialization vector followed by ciphertext and its authentication tag.
    const bytes = new Uint8Array(await response.arrayBuffer());
    const compressed = await crypto.subtle.decrypt({
      name: 'AES-GCM',
      iv: bytes.subarray(0, 12),
    }, key, bytes.subarray(12));
    const markupStream = new Blob([compressed]).stream().pipeThrough(new DecompressionStream('gzip'));
    const markup = await new Response(markupStream).text();
    course.addEventListener('load', () => course.focus(), { once: true });
    course.srcdoc = markup;
    course.hidden = false;
    opening.hidden = true;
  } catch {
    statusMessage.textContent = '课件暂时打不开。请检查完整链接，或稍后重新加载。';
  }
}

showCourse();
window.addEventListener('hashchange', () => location.reload());
