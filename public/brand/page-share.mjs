// Generated from src/browser/page-share.ts; edit the source and run scripts/stack-share-assets.mjs --write.
// MIT. Only published metadata belongs in a share. Never use form values or the current query.
import { currentShareURL } from './page-share-url.mjs';
async function preparePageSharing() {
    const canonical = document.querySelector('link[rel=canonical]')?.href;
    if (!canonical)
        return;
    const title = document.title;
    const description = document.querySelector('meta[name=description]')?.content ?? '';
    const image = document.querySelector('meta[property="og:image"]')?.content ?? '';
    const url = await currentShareURL(canonical, title, description, image).catch(() => null);
    if (!url)
        return;
    for (const container of document.querySelectorAll('[data-page-share],.profile-share')) {
        const copy = container.querySelector('[data-page-copy],[data-copy-profile]');
        const share = container.querySelector('[data-page-native],[data-share-profile]');
        const output = container.querySelector('[data-share-status]');
        const fallback = container.querySelector('[data-share-fallback]');
        const input = fallback?.querySelector('input');
        if (!copy || !share || !output || !fallback || !input)
            continue;
        const success = (method) => {
            if (container.hasAttribute('data-share-events'))
                container.dispatchEvent(new CustomEvent('page-share:success', { bubbles: true, detail: { method } }));
        };
        input.value = url;
        container.hidden = false;
        copy.hidden = false;
        copy.addEventListener('click', async () => {
            copy.disabled = true;
            try {
                await navigator.clipboard.writeText(url);
                output.textContent = 'Link copied.';
                fallback.hidden = true;
                success('copy');
            }
            catch {
                fallback.hidden = false;
                input.focus();
                input.select();
                output.textContent = 'Copy the selected page URL using your browser.';
            }
            finally {
                copy.disabled = false;
            }
        });
        if (typeof navigator.share !== 'function')
            continue;
        share.hidden = false;
        share.addEventListener('click', async () => {
            share.disabled = true;
            try {
                await navigator.share({ title, text: description, url });
                output.textContent = '';
                success('native');
            }
            catch (error) {
                if (error instanceof Error && error.name === 'AbortError')
                    return;
                fallback.hidden = false;
                output.textContent = 'Sharing is unavailable here. Copy the page link below.';
            }
            finally {
                share.disabled = false;
            }
        });
    }
}
await preparePageSharing();
