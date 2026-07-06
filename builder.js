import { auth, db, ref, set, push, query, orderByChild, equalTo, get, remove } from './firebase-config.js';
import { friendlyError, showToast, escapeHtml } from './utils.js';

let builderHeroImage = null;
let builderThemeColor = '#4F8CFF';
let userWebsites = [];

export function getBuilderHeroImage() { return builderHeroImage; }
export function getBuilderThemeColor() { return builderThemeColor; }

export function selectColor(el) {
    document.querySelectorAll('.color-option').forEach(c => c.classList.remove('active'));
    el.classList.add('active');
    builderThemeColor = el.dataset.color;
    updatePreview();
}

export function handleHeroImage(input) {
    const file = input.files[0];
    if (!file) return;
    if (file.size > 1024 * 1024) { showToast('Image too large. Max 1MB.'); return; }
    const reader = new FileReader();
    reader.onload = (e) => {
        builderHeroImage = e.target.result;
        document.getElementById('heroImagePreview').src = builderHeroImage;
        document.getElementById('heroImagePreview').classList.add('show');
        document.getElementById('heroImagePlaceholder').classList.add('hidden');
        document.getElementById('heroImageUpload').classList.add('has-image');
        document.getElementById('heroRemoveImg').style.display = 'flex';
        updatePreview();
    };
    reader.readAsDataURL(file);
}

export function removeHeroImage() {
    builderHeroImage = null;
    document.getElementById('heroImageInput').value = '';
    document.getElementById('heroImagePreview').src = '';
    document.getElementById('heroImagePreview').classList.remove('show');
    document.getElementById('heroImagePlaceholder').classList.remove('hidden');
    document.getElementById('heroImageUpload').classList.remove('has-image');
    document.getElementById('heroRemoveImg').style.display = 'none';
    updatePreview();
}

function generateSiteHTML(data) {
    const c = data.themeColor || '#4F8CFF';
    const cDark = darkenColor(c, 20);
    const cLight = c + '15';
    return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>${escapeHtml(data.title || 'My Website')}</title>
<style>
*{margin:0;padding:0;box-sizing:border-box}
body{font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Inter,sans-serif;background:#f8fafc;color:#1e293b;line-height:1.6}
.container{max-width:900px;margin:0 auto;padding:0 20px}
.hero{background:linear-gradient(135deg,${c}20,${c}08);padding:80px 20px 60px;text-align:center;border-bottom:1px solid #e2e8f0}
.hero h1{font-size:clamp(28px,5vw,44px);font-weight:800;color:${c};margin-bottom:12px;letter-spacing:-1px}
.hero p{font-size:18px;color:#64748b;max-width:500px;margin:0 auto}
.hero-img{max-width:100%;max-height:350px;border-radius:20px;margin-top:30px;box-shadow:0 20px 60px rgba(0,0,0,0.1)}
.about{padding:60px 20px;background:#fff}
.about h2{font-size:28px;font-weight:700;margin-bottom:20px;color:${c}}
.about p{font-size:16px;color:#475569;line-height:1.8;max-width:700px}
.features{padding:60px 20px;background:${cLight}}
.features h2{font-size:28px;font-weight:700;margin-bottom:30px;text-align:center;color:${c}}
.feature-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(250px,1fr));gap:20px;max-width:800px;margin:0 auto}
.feature-card{background:#fff;padding:28px;border-radius:16px;box-shadow:0 4px 12px rgba(0,0,0,0.05);border:1px solid #e2e8f0;text-align:center}
.feature-card .icon{font-size:36px;margin-bottom:12px}
.feature-card h3{font-size:18px;font-weight:700;margin-bottom:8px;color:#1e293b}
.feature-card p{color:#64748b;font-size:14px}
.contact{padding:60px 20px;background:#fff;text-align:center}
.contact h2{font-size:28px;font-weight:700;margin-bottom:30px;color:${c}}
.contact-grid{display:flex;flex-wrap:wrap;gap:20px;justify-content:center;max-width:600px;margin:0 auto}
.contact-item{background:${cLight};padding:20px 28px;border-radius:14px;border:1px solid ${c}20;min-width:200px}
.contact-item .label{font-size:12px;font-weight:700;color:${c};text-transform:uppercase;letter-spacing:0.5px;margin-bottom:4px}
.contact-item .value{font-size:15px;font-weight:600;color:#1e293b}
.footer{padding:30px 20px;text-align:center;background:#1e293b;color:#94a3b8;font-size:14px}
.footer a{color:${c};text-decoration:none;font-weight:600}
@media(max-width:640px){.hero{padding:50px 16px 40px}.about,.features,.contact{padding:40px 16px}}
</style>
</head>
<body>
<section class="hero">
<div class="container">
<h1>${escapeHtml(data.title || 'My Website')}</h1>
<p>${escapeHtml(data.tagline || 'Welcome to my page')}</p>
${data.heroImage ? `<img src="${data.heroImage}" class="hero-img" alt="Hero">` : ''}
${data.heroText ? `<p style="margin-top:24px;font-size:16px;color:#475569;max-width:600px;margin-left:auto;margin-right:auto">${escapeHtml(data.heroText)}</p>` : ''}
</div>
</section>
${data.aboutText ? `<section class="about"><div class="container"><h2>About</h2><p>${escapeHtml(data.aboutText).replace(/\n/g,'<br>')}</p></div></section>` : ''}
<section class="features"><div class="container"><h2>What We Offer</h2><div class="feature-grid">
${data.feature1 ? `<div class="feature-card"><div class="icon">✨</div><h3>${escapeHtml(data.feature1)}</h3><p>Quality service you can trust</p></div>` : ''}
${data.feature2 ? `<div class="feature-card"><div class="icon">🚀</div><h3>${escapeHtml(data.feature2)}</h3><p>Fast and reliable delivery</p></div>` : ''}
${data.feature3 ? `<div class="feature-card"><div class="icon">💎</div><h3>${escapeHtml(data.feature3)}</h3><p>Premium quality guaranteed</p></div>` : ''}
</div></div></section>
<section class="contact"><div class="container"><h2>Get In Touch</h2><div class="contact-grid">
${data.contactPhone ? `<div class="contact-item"><div class="label">Phone</div><div class="value">${escapeHtml(data.contactPhone)}</div></div>` : ''}
${data.contactEmail ? `<div class="contact-item"><div class="label">Email</div><div class="value">${escapeHtml(data.contactEmail)}</div></div>` : ''}
${data.contactAddress ? `<div class="contact-item"><div class="label">Address</div><div class="value">${escapeHtml(data.contactAddress)}</div></div>` : ''}
</div></div></section>
<footer class="footer"><div class="container"><div style="display:flex;align-items:center;justify-content:center;gap:8px;flex-wrap:wrap"><div style="width:28px;height:28px;background:${c};border-radius:8px;display:flex;align-items:center;justify-content:center;font-weight:800;color:white;font-size:14px">Q</div><span>Built with <a href="${window.location.origin}${window.location.pathname}">Quinzo</a> &middot; ${new Date().getFullYear()}</span></div></div></footer>
</body>
</html>`;
}

function darkenColor(hex, percent) {
    const num = parseInt(hex.replace('#',''),16);
    const amt = Math.round(2.55 * percent);
    const R = Math.max((num >> 16) - amt, 0);
    const G = Math.max((num >> 8 & 0x00FF) - amt, 0);
    const B = Math.max((num & 0x0000FF) - amt, 0);
    return '#' + (0x1000000 + R*0x10000 + G*0x100 + B).toString(16).slice(1);
}

export function updatePreview() {
    const data = {
        title: document.getElementById('siteTitle').value,
        tagline: document.getElementById('siteTagline').value,
        heroImage: builderHeroImage,
        heroText: document.getElementById('heroText').value,
        aboutText: document.getElementById('aboutText').value,
        feature1: document.getElementById('feature1').value,
        feature2: document.getElementById('feature2').value,
        feature3: document.getElementById('feature3').value,
        contactPhone: document.getElementById('contactPhone').value,
        contactEmail: document.getElementById('contactEmail').value,
        contactAddress: document.getElementById('contactAddress').value,
        themeColor: builderThemeColor
    };
    const html = generateSiteHTML(data);
    const iframe = document.getElementById('previewIframe');
    const blob = new Blob([html], { type: 'text/html' });
    iframe.src = URL.createObjectURL(blob);
}

export async function publishWebsite(currentUser) {
    if (!currentUser) { showToast('Please sign in to publish a website'); return; }
    const title = document.getElementById('siteTitle').value.trim();
    if (!title) { showToast('Please enter a website title'); return; }
    const btn = document.getElementById('publishSiteBtn');
    btn.disabled = true; btn.textContent = 'Publishing...';
    try {
        const siteData = {
            title: title,
            tagline: document.getElementById('siteTagline').value,
            heroImage: builderHeroImage,
            heroText: document.getElementById('heroText').value,
            aboutText: document.getElementById('aboutText').value,
            feature1: document.getElementById('feature1').value,
            feature2: document.getElementById('feature2').value,
            feature3: document.getElementById('feature3').value,
            contactPhone: document.getElementById('contactPhone').value,
            contactEmail: document.getElementById('contactEmail').value,
            contactAddress: document.getElementById('contactAddress').value,
            themeColor: builderThemeColor,
            userId: currentUser.uid,
            createdAt: Date.now()
        };
        const siteRef = push(ref(db, 'websites'));
        await set(siteRef, siteData);
        const siteUrl = `${window.location.origin}${window.location.pathname}?site=${siteRef.key}`;
        document.getElementById('siteLinkInput').value = siteUrl;
        document.getElementById('previewLinkBox').style.display = 'flex';
        showToast('Website published! Link generated below.');
    } catch (error) {
        showToast(friendlyError(error.code, 'Failed to publish website.'));
    } finally {
        btn.disabled = false; btn.textContent = '🚀 Publish Website';
    }
}

export function copySiteLink() {
    const input = document.getElementById('siteLinkInput');
    input.select();
    try {
        navigator.clipboard.writeText(input.value).then(() => {
            showToast('Website link copied!');
        }).catch(() => {
            document.execCommand('copy');
            showToast('Website link copied!');
        });
    } catch (e) {
        document.execCommand('copy');
        showToast('Website link copied!');
    }
}

export async function loadMyWebsites(currentUser) {
    if (!currentUser) return;
    try {
        const websitesQuery = query(ref(db, 'websites'), orderByChild('userId'), equalTo(currentUser.uid));
        const snapshot = await get(websitesQuery);
        const list = document.getElementById('myWebsitesList');
        const section = document.getElementById('myWebsitesSection');
        if (!snapshot.exists()) {
            section.style.display = 'block';
            list.innerHTML = '<div class="empty-state"><div class="icon">🌐</div><p>No websites yet. Build your first one above!</p></div>';
            return;
        }
        section.style.display = 'block';
        const sites = [];
        snapshot.forEach((child) => { sites.push({ id: child.key, ...child.val() }); });
        userWebsites = sites.sort((a,b) => b.createdAt - a.createdAt);
        list.innerHTML = userWebsites.map(site => {
            const siteUrl = `${window.location.origin}${window.location.pathname}?site=${site.id}`;
            return `<div class="website-card">
                <img src="${site.heroImage || 'https://ui-avatars.com/api/?name=' + encodeURIComponent(site.title?.substring(0,2) || 'W') + '&background=' + (site.themeColor?.replace('#','') || '4F8CFF') + '&color=fff&size=100'}" class="website-thumb">
                <div class="website-info">
                    <div class="website-title">${escapeHtml(site.title)}</div>
                    <div class="website-url">${siteUrl}</div>
                    <div class="website-date">${new Date(site.createdAt).toLocaleDateString()}</div>
                </div>
                <div class="website-actions">
                    <button class="website-view" onclick="window.open('${siteUrl}', '_blank')">View</button>
                    <button class="website-copy" onclick="navigator.clipboard.writeText('${siteUrl}'); showToast('Link copied!')">Copy</button>
                    <button class="website-delete" onclick="window.deleteWebsite('${site.id}')">Delete</button>
                </div>
            </div>`;
        }).join('');
    } catch (error) {
        console.error('Load websites error:', error);
    }
}

export async function deleteWebsite(siteId) {
    if (!confirm('Delete this website?')) return;
    try {
        await remove(ref(db, 'websites/' + siteId));
        showToast('Website deleted');
        loadMyWebsites(auth.currentUser);
    } catch (error) {
        showToast(friendlyError(error.code, 'Failed to delete website.'));
    }
}

export function handleSiteParam() {
    const urlParams = new URLSearchParams(window.location.search);
    const siteId = urlParams.get('site');
    if (!siteId) return false;
    // Hide the main app while loading to prevent flash
    document.body.style.visibility = 'hidden';
    get(ref(db, 'websites/' + siteId)).then(snapshot => {
        if (snapshot.exists()) {
            const data = snapshot.val();
            const html = generateSiteHTML(data);
            document.open();
            document.write(html);
            document.close();
        } else {
            document.body.style.visibility = 'visible';
            document.body.innerHTML = '<div style="display:flex;align-items:center;justify-content:center;height:100vh;font-family:Inter,sans-serif"><div style="text-align:center"><div style="font-size:64px;margin-bottom:16px">😕</div><h1 style="color:#1e293b;margin-bottom:8px">Website Not Found</h1><p style="color:#64748b">This link may be expired or invalid.</p><a href="' + window.location.pathname + '" style="display:inline-block;margin-top:20px;padding:12px 24px;background:#4F8CFF;color:white;text-decoration:none;border-radius:12px;font-weight:700">Go to Quinzo</a></div></div>';
        }
    }).catch((err) => {
        console.error('Site load error:', err);
        document.body.style.visibility = 'visible';
        document.body.innerHTML = '<div style="display:flex;align-items:center;justify-content:center;height:100vh;font-family:Inter,sans-serif"><div style="text-align:center"><div style="font-size:64px;margin-bottom:16px">⚠️</div><h1 style="color:#1e293b;margin-bottom:8px">Connection Error</h1><p style="color:#64748b">Unable to load this website. Please check your connection.</p><button onclick="location.reload()" style="display:inline-block;margin-top:20px;padding:12px 24px;background:#4F8CFF;color:white;border:none;border-radius:12px;font-weight:700;cursor:pointer;font-family:inherit">Try Again</button></div></div>';
    });
    return true;
}
