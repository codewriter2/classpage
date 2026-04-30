// ====== DATA STORE (LocalStorage) ======
const Store = {
    get(key) {
        try { return JSON.parse(localStorage.getItem(key)) || []; }
        catch { return []; }
    },
    set(key, data) { localStorage.setItem(key, JSON.stringify(data)); },
    getPosts() { return this.get('class_posts'); },
    savePosts(posts) { this.set('class_posts', posts); },
    getPhotos() { return this.get('class_photos'); },
    savePhotos(photos) { this.set('class_photos', photos); },
};

// ====== HELPERS ======
function genId() { return Date.now().toString(36) + Math.random().toString(36).slice(2, 7); }

function formatDate(ts) {
    const d = new Date(ts);
    const y = d.getFullYear(), m = String(d.getMonth()+1).padStart(2,'0');
    const day = String(d.getDate()).padStart(2,'0');
    const h = String(d.getHours()).padStart(2,'0'), min = String(d.getMinutes()).padStart(2,'0');
    return `${y}.${m}.${day} ${h}:${min}`;
}

function escapeHtml(str) {
    const div = document.createElement('div');
    div.textContent = str;
    return div.innerHTML;
}

function showToast(message, icon = '✅') {
    const toast = document.getElementById('toast');
    document.getElementById('toast-icon').textContent = icon;
    document.getElementById('toast-message').textContent = message;
    toast.classList.remove('hidden');
    requestAnimationFrame(() => toast.classList.add('show'));
    setTimeout(() => {
        toast.classList.remove('show');
        setTimeout(() => toast.classList.add('hidden'), 350);
    }, 2500);
}

// ====== TAB NAVIGATION ======
const navBtns = document.querySelectorAll('.nav-btn');
const tabContents = document.querySelectorAll('.tab-content');

navBtns.forEach(btn => {
    btn.addEventListener('click', () => {
        const tab = btn.dataset.tab;
        navBtns.forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        tabContents.forEach(t => t.classList.remove('active'));
        document.getElementById('tab-' + tab).classList.add('active');
        if (tab === 'home') renderHome();
    });
});

// ====== HOME RENDER ======
function renderHome() {
    const posts = Store.getPosts();
    const photos = Store.getPhotos();

    document.getElementById('total-posts').textContent = posts.length;
    document.getElementById('total-photos').textContent = photos.length;

    const now = new Date();
    document.getElementById('today-date').textContent =
        `${now.getMonth()+1}/${now.getDate()}`;

    // Recent posts (latest 3)
    const recentPostsEl = document.getElementById('recent-posts');
    if (posts.length === 0) {
        recentPostsEl.innerHTML = `<div class="empty-state"><div class="empty-icon">📝</div><p>아직 게시글이 없습니다.<br>첫 번째 글을 작성해보세요!</p></div>`;
    } else {
        const sorted = [...posts].sort((a,b) => b.createdAt - a.createdAt).slice(0, 3);
        recentPostsEl.innerHTML = sorted.map(p => {
            const commentCount = (p.comments || []).length;
            return `<div class="post-card" data-id="${p.id}">
                <div class="post-card-title">${escapeHtml(p.title)}</div>
                <div class="post-card-preview">${escapeHtml(p.content)}</div>
                <div class="post-card-meta">
                    <span>👤 ${escapeHtml(p.author)}</span>
                    <span>📅 ${formatDate(p.createdAt)}</span>
                    ${commentCount > 0 ? `<span class="comment-count">💬 ${commentCount}</span>` : ''}
                </div>
            </div>`;
        }).join('');
        recentPostsEl.querySelectorAll('.post-card').forEach(card => {
            card.addEventListener('click', () => openPostDetail(card.dataset.id));
        });
    }

    // Recent photos (latest 4)
    const recentPhotosEl = document.getElementById('recent-photos');
    if (photos.length === 0) {
        recentPhotosEl.innerHTML = `<div class="empty-state"><div class="empty-icon">📷</div><p>아직 사진이 없습니다.<br>추억을 공유해보세요!</p></div>`;
    } else {
        const sorted = [...photos].sort((a,b) => b.createdAt - a.createdAt).slice(0, 4);
        recentPhotosEl.innerHTML = sorted.map(p => `
            <div class="gallery-item" data-id="${p.id}">
                <img src="${p.dataUrl}" alt="${escapeHtml(p.caption)}" loading="lazy">
                <div class="gallery-overlay">
                    <p>${escapeHtml(p.caption)}</p>
                    <small>${escapeHtml(p.author)} · ${formatDate(p.createdAt)}</small>
                </div>
            </div>
        `).join('');
        recentPhotosEl.querySelectorAll('.gallery-item').forEach(item => {
            item.addEventListener('click', () => openPhotoModal(item.dataset.id));
        });
    }
}

// ====== BOARD (게시판) ======
const writeForm = document.getElementById('write-form');
const btnWritePost = document.getElementById('btn-write-post');
const btnCancelPost = document.getElementById('btn-cancel-post');
const btnSubmitPost = document.getElementById('btn-submit-post');

btnWritePost.addEventListener('click', () => {
    writeForm.classList.toggle('hidden');
    if (!writeForm.classList.contains('hidden')) {
        document.getElementById('post-author').focus();
    }
});

btnCancelPost.addEventListener('click', () => {
    writeForm.classList.add('hidden');
    clearPostForm();
});

btnSubmitPost.addEventListener('click', () => {
    const author = document.getElementById('post-author').value.trim();
    const title = document.getElementById('post-title').value.trim();
    const content = document.getElementById('post-content').value.trim();

    if (!author) { showToast('작성자를 입력하세요.', '⚠️'); return; }
    if (!title) { showToast('제목을 입력하세요.', '⚠️'); return; }
    if (!content) { showToast('내용을 입력하세요.', '⚠️'); return; }

    const posts = Store.getPosts();
    posts.push({ id: genId(), author, title, content, createdAt: Date.now(), comments: [] });
    Store.savePosts(posts);

    clearPostForm();
    writeForm.classList.add('hidden');
    renderPostList();
    renderHome();
    showToast('글이 등록되었습니다!', '📝');
});

function clearPostForm() {
    document.getElementById('post-author').value = '';
    document.getElementById('post-title').value = '';
    document.getElementById('post-content').value = '';
}

function renderPostList() {
    const posts = Store.getPosts();
    const postListEl = document.getElementById('post-list');

    if (posts.length === 0) {
        postListEl.innerHTML = `<div class="empty-state"><div class="empty-icon">📋</div><p>아직 게시글이 없습니다.<br>첫 번째 글을 작성해보세요!</p></div>`;
        return;
    }

    const sorted = [...posts].sort((a,b) => b.createdAt - a.createdAt);
    postListEl.innerHTML = sorted.map(p => {
        const commentCount = (p.comments || []).length;
        return `<div class="post-card" data-id="${p.id}">
            <div class="post-card-title">${escapeHtml(p.title)}</div>
            <div class="post-card-preview">${escapeHtml(p.content)}</div>
            <div class="post-card-meta">
                <span>👤 ${escapeHtml(p.author)}</span>
                <span>📅 ${formatDate(p.createdAt)}</span>
                ${commentCount > 0 ? `<span class="comment-count">💬 ${commentCount}</span>` : ''}
            </div>
        </div>`;
    }).join('');

    postListEl.querySelectorAll('.post-card').forEach(card => {
        card.addEventListener('click', () => openPostDetail(card.dataset.id));
    });
}

// ====== POST DETAIL ======
let currentPostId = null;

function openPostDetail(id) {
    const posts = Store.getPosts();
    const post = posts.find(p => p.id === id);
    if (!post) return;

    currentPostId = id;
    document.getElementById('detail-title').textContent = post.title;
    document.getElementById('detail-meta').textContent = `${post.author} · ${formatDate(post.createdAt)}`;
    document.getElementById('detail-body').textContent = post.content;

    renderComments(post);

    document.getElementById('post-modal').classList.remove('hidden');
    document.body.style.overflow = 'hidden';
}

function closePostModal() {
    document.getElementById('post-modal').classList.add('hidden');
    document.body.style.overflow = '';
    currentPostId = null;
}

document.getElementById('post-modal-close').addEventListener('click', closePostModal);
document.getElementById('post-modal').addEventListener('click', (e) => {
    if (e.target === e.currentTarget) closePostModal();
});

// Delete post
document.getElementById('btn-delete-post').addEventListener('click', () => {
    if (!currentPostId) return;
    if (!confirm('정말 삭제하시겠습니까?')) return;

    let posts = Store.getPosts();
    posts = posts.filter(p => p.id !== currentPostId);
    Store.savePosts(posts);

    closePostModal();
    renderPostList();
    renderHome();
    showToast('글이 삭제되었습니다.', '🗑️');
});

// ====== COMMENTS ======
function renderComments(post) {
    const listEl = document.getElementById('comments-list');
    const comments = post.comments || [];

    if (comments.length === 0) {
        listEl.innerHTML = '<p style="color:var(--text-muted);font-size:0.82rem;text-align:center;padding:10px;">아직 댓글이 없습니다.</p>';
    } else {
        listEl.innerHTML = comments.map(c => `
            <div class="comment-item">
                <div class="comment-item-header">
                    <span class="comment-item-author">${escapeHtml(c.author)}</span>
                    <span class="comment-item-date">${formatDate(c.createdAt)}</span>
                </div>
                <div class="comment-item-text">${escapeHtml(c.text)}</div>
            </div>
        `).join('');
    }
}

document.getElementById('btn-submit-comment').addEventListener('click', () => {
    if (!currentPostId) return;
    const author = document.getElementById('comment-author').value.trim();
    const text = document.getElementById('comment-text').value.trim();

    if (!author) { showToast('이름을 입력하세요.', '⚠️'); return; }
    if (!text) { showToast('댓글을 입력하세요.', '⚠️'); return; }

    const posts = Store.getPosts();
    const post = posts.find(p => p.id === currentPostId);
    if (!post) return;

    if (!post.comments) post.comments = [];
    post.comments.push({ author, text, createdAt: Date.now() });
    Store.savePosts(posts);

    document.getElementById('comment-author').value = '';
    document.getElementById('comment-text').value = '';

    renderComments(post);
    renderPostList();
    renderHome();
    showToast('댓글이 등록되었습니다!', '💬');
});

// ====== GALLERY (사진첩) ======
const uploadForm = document.getElementById('upload-form');
const btnUploadPhoto = document.getElementById('btn-upload-photo');
const btnCancelUpload = document.getElementById('btn-cancel-upload');
const btnSubmitUpload = document.getElementById('btn-submit-upload');
const photoInput = document.getElementById('photo-input');
const fileUploadArea = document.getElementById('file-upload-area');
const uploadPlaceholder = document.getElementById('upload-placeholder');
const uploadPreview = document.getElementById('upload-preview');

let selectedFiles = [];

btnUploadPhoto.addEventListener('click', () => {
    uploadForm.classList.toggle('hidden');
    if (!uploadForm.classList.contains('hidden')) {
        document.getElementById('photo-author').focus();
    }
});

btnCancelUpload.addEventListener('click', () => {
    uploadForm.classList.add('hidden');
    clearUploadForm();
});

fileUploadArea.addEventListener('click', () => photoInput.click());

fileUploadArea.addEventListener('dragover', (e) => {
    e.preventDefault();
    fileUploadArea.classList.add('drag-over');
});

fileUploadArea.addEventListener('dragleave', () => {
    fileUploadArea.classList.remove('drag-over');
});

fileUploadArea.addEventListener('drop', (e) => {
    e.preventDefault();
    fileUploadArea.classList.remove('drag-over');
    handleFiles(e.dataTransfer.files);
});

photoInput.addEventListener('change', () => {
    handleFiles(photoInput.files);
});

function handleFiles(files) {
    selectedFiles = [];
    const maxSize = 5 * 1024 * 1024; // 5MB

    Array.from(files).forEach(file => {
        if (!file.type.startsWith('image/')) return;
        if (file.size > maxSize) {
            showToast(`${file.name}은(는) 5MB를 초과합니다.`, '⚠️');
            return;
        }
        selectedFiles.push(file);
    });

    if (selectedFiles.length > 0) {
        uploadPlaceholder.classList.add('hidden');
        uploadPreview.classList.remove('hidden');
        uploadPreview.innerHTML = '';

        selectedFiles.forEach(file => {
            const reader = new FileReader();
            reader.onload = (e) => {
                const img = document.createElement('img');
                img.src = e.target.result;
                uploadPreview.appendChild(img);
            };
            reader.readAsDataURL(file);
        });
    }
}

function clearUploadForm() {
    document.getElementById('photo-author').value = '';
    document.getElementById('photo-caption').value = '';
    photoInput.value = '';
    selectedFiles = [];
    uploadPlaceholder.classList.remove('hidden');
    uploadPreview.classList.add('hidden');
    uploadPreview.innerHTML = '';
}

btnSubmitUpload.addEventListener('click', () => {
    const author = document.getElementById('photo-author').value.trim();
    const caption = document.getElementById('photo-caption').value.trim();

    if (!author) { showToast('작성자를 입력하세요.', '⚠️'); return; }
    if (!caption) { showToast('사진 설명을 입력하세요.', '⚠️'); return; }
    if (selectedFiles.length === 0) { showToast('사진을 선택하세요.', '⚠️'); return; }

    let processed = 0;
    const photos = Store.getPhotos();

    selectedFiles.forEach(file => {
        const reader = new FileReader();
        reader.onload = (e) => {
            // Resize image to save localStorage space
            resizeImage(e.target.result, 800, (resizedUrl) => {
                photos.push({
                    id: genId(),
                    author,
                    caption,
                    dataUrl: resizedUrl,
                    createdAt: Date.now()
                });
                processed++;
                if (processed === selectedFiles.length) {
                    Store.savePhotos(photos);
                    clearUploadForm();
                    uploadForm.classList.add('hidden');
                    renderGallery();
                    renderHome();
                    showToast(`사진 ${processed}장이 등록되었습니다!`, '📷');
                }
            });
        };
        reader.readAsDataURL(file);
    });
});

function resizeImage(dataUrl, maxWidth, callback) {
    const img = new Image();
    img.onload = () => {
        let w = img.width, h = img.height;
        if (w > maxWidth) {
            h = (maxWidth / w) * h;
            w = maxWidth;
        }
        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0, w, h);
        callback(canvas.toDataURL('image/jpeg', 0.8));
    };
    img.src = dataUrl;
}

function renderGallery() {
    const photos = Store.getPhotos();
    const gridEl = document.getElementById('gallery-grid');

    if (photos.length === 0) {
        gridEl.innerHTML = `<div class="empty-state"><div class="empty-icon">🖼️</div><p>아직 사진이 없습니다.<br>추억을 공유해보세요!</p></div>`;
        return;
    }

    const sorted = [...photos].sort((a,b) => b.createdAt - a.createdAt);
    gridEl.innerHTML = sorted.map(p => `
        <div class="gallery-item" data-id="${p.id}">
            <img src="${p.dataUrl}" alt="${escapeHtml(p.caption)}" loading="lazy">
            <div class="gallery-overlay">
                <p>${escapeHtml(p.caption)}</p>
                <small>${escapeHtml(p.author)} · ${formatDate(p.createdAt)}</small>
            </div>
            <button class="gallery-delete-btn" data-id="${p.id}" title="삭제">×</button>
        </div>
    `).join('');

    gridEl.querySelectorAll('.gallery-item img, .gallery-item .gallery-overlay').forEach(el => {
        el.addEventListener('click', (e) => {
            const item = e.target.closest('.gallery-item');
            openPhotoModal(item.dataset.id);
        });
    });

    gridEl.querySelectorAll('.gallery-delete-btn').forEach(btn => {
        btn.addEventListener('click', (e) => {
            e.stopPropagation();
            if (!confirm('이 사진을 삭제하시겠습니까?')) return;
            let photos = Store.getPhotos();
            photos = photos.filter(p => p.id !== btn.dataset.id);
            Store.savePhotos(photos);
            renderGallery();
            renderHome();
            showToast('사진이 삭제되었습니다.', '🗑️');
        });
    });
}

// ====== PHOTO MODAL ======
function openPhotoModal(id) {
    const photos = Store.getPhotos();
    const photo = photos.find(p => p.id === id);
    if (!photo) return;

    document.getElementById('modal-image').src = photo.dataUrl;
    document.getElementById('modal-image').alt = photo.caption;
    document.getElementById('modal-caption').textContent = photo.caption;
    document.getElementById('modal-meta').textContent = `${photo.author} · ${formatDate(photo.createdAt)}`;

    document.getElementById('photo-modal').classList.remove('hidden');
    document.body.style.overflow = 'hidden';
}

function closePhotoModal() {
    document.getElementById('photo-modal').classList.add('hidden');
    document.body.style.overflow = '';
}

document.getElementById('modal-close').addEventListener('click', closePhotoModal);
document.getElementById('photo-modal').addEventListener('click', (e) => {
    if (e.target === e.currentTarget) closePhotoModal();
});

// ====== KEYBOARD ======
document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
        closePhotoModal();
        closePostModal();
    }
});

// ====== INIT ======
function init() {
    renderHome();
    renderPostList();
    renderGallery();
}

init();
